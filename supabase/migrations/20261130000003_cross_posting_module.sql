-- Cross-posting module (2026-11-30): full publishing module on top of the
-- P0–P3 cross-posting core. FILE ONLY — apply to the STAGING DB via the
-- Supabase dashboard SQL editor (like migrations 20261130000001/2).
-- Do NOT apply to any production DB.
--
-- 1. Platform CHECKs widened to all 15 platforms (cross_post_targets +
--    social_accounts). 'x' and 'google_business' are listed so the
--    registry can report them honestly as unavailable — they have no
--    publisher and the create API rejects them.
-- 2. social_accounts gains a `metadata` JSONB column for provider config
--    that does not fit the shared columns (Telegram bot username, Discord
--    channel name, Bluesky handle/service URL, Mastodon instance URL,
--    WordPress username). It never holds a secret.
-- 3. cross_post_drafts gains post_kind ('video'|'image'|'text'),
--    global_caption (shared composer caption) and scheduled_at, and the
--    status CHECK gains 'scheduled'. Existing video drafts keep working
--    (post_kind defaults to 'video', scheduled_at stays NULL).
-- 4. New table cross_post_attempts: one row per terminal publishing
--    outcome, so the Activity view shows real history (not only the
--    latest error on the target row).
-- 5. New table cross_post_media: the media library catalogue. Files live
--    in Storage (cross-post-videos for video, cross-post-images for
--    images); this table is the pickable catalogue.
-- 6. New public bucket cross-post-images (images for the composer and
--    for image posts), same owner-folder policies as cross-post-videos.
--
-- RLS is enabled with NO user policies on the new tables (service-role
-- only; ownership is enforced in the API layer, like the rest of the
-- publish tables).

-- ── 1. Widen the platform CHECKs ─────────────────────────────────────────
DO $$
DECLARE c RECORD;
BEGIN
  FOR c IN
    SELECT conname FROM pg_constraint
    WHERE conrelid = 'public.cross_post_targets'::regclass AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%platform%'
  LOOP
    EXECUTE format('ALTER TABLE public.cross_post_targets DROP CONSTRAINT %I', c.conname);
  END LOOP;
END $$;
ALTER TABLE public.cross_post_targets
  ADD CONSTRAINT cross_post_targets_platform_check
  CHECK (platform IN ('facebook', 'instagram', 'youtube', 'linkedin', 'tiktok', 'x',
                      'threads', 'pinterest', 'reddit', 'telegram', 'bluesky',
                      'mastodon', 'discord', 'wordpress', 'google_business'));

DO $$
DECLARE c RECORD;
BEGIN
  FOR c IN
    SELECT conname FROM pg_constraint
    WHERE conrelid = 'public.social_accounts'::regclass AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%platform%'
  LOOP
    EXECUTE format('ALTER TABLE public.social_accounts DROP CONSTRAINT %I', c.conname);
  END LOOP;
END $$;
ALTER TABLE public.social_accounts
  ADD CONSTRAINT social_accounts_platform_check
  CHECK (platform IN ('youtube', 'linkedin', 'tiktok', 'x',
                      'threads', 'pinterest', 'reddit', 'telegram', 'bluesky',
                      'mastodon', 'discord', 'wordpress', 'google_business'));

-- ── 2. social_accounts metadata ──────────────────────────────────────────
ALTER TABLE public.social_accounts
  ADD COLUMN IF NOT EXISTS metadata JSONB NOT NULL DEFAULT '{}';

-- ── 3. Drafts: post kind, shared caption, scheduling ─────────────────────
ALTER TABLE public.cross_post_drafts
  ADD COLUMN IF NOT EXISTS post_kind TEXT NOT NULL DEFAULT 'video'
    CHECK (post_kind IN ('video', 'image', 'text'));
ALTER TABLE public.cross_post_drafts
  ADD COLUMN IF NOT EXISTS global_caption TEXT;
ALTER TABLE public.cross_post_drafts
  ADD COLUMN IF NOT EXISTS scheduled_at TIMESTAMPTZ;

-- Text posts carry no file: storage_path becomes nullable and the
-- file-size CHECK allows 0 (a text draft has file_size_bytes = 0).
ALTER TABLE public.cross_post_drafts ALTER COLUMN storage_path DROP NOT NULL;
DO $$
DECLARE c RECORD;
BEGIN
  FOR c IN
    SELECT conname FROM pg_constraint
    WHERE conrelid = 'public.cross_post_drafts'::regclass AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%file_size_bytes%'
  LOOP
    EXECUTE format('ALTER TABLE public.cross_post_drafts DROP CONSTRAINT %I', c.conname);
  END LOOP;
END $$;
ALTER TABLE public.cross_post_drafts
  ADD CONSTRAINT cross_post_drafts_file_size_bytes_check
  CHECK (file_size_bytes >= 0 AND file_size_bytes <= 52428800);

DO $$
DECLARE c RECORD;
BEGIN
  FOR c IN
    SELECT conname FROM pg_constraint
    WHERE conrelid = 'public.cross_post_drafts'::regclass AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%status%'
  LOOP
    EXECUTE format('ALTER TABLE public.cross_post_drafts DROP CONSTRAINT %I', c.conname);
  END LOOP;
END $$;
ALTER TABLE public.cross_post_drafts
  ADD CONSTRAINT cross_post_drafts_status_check
  CHECK (status IN ('draft', 'ready', 'scheduled', 'publishing', 'published', 'partial', 'failed'));

CREATE INDEX IF NOT EXISTS idx_cross_post_drafts_scheduled
  ON public.cross_post_drafts (scheduled_at) WHERE status = 'scheduled';

-- ── 4. Publishing attempts log ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.cross_post_attempts (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  target_id       UUID        NOT NULL REFERENCES public.cross_post_targets(id) ON DELETE CASCADE,
  draft_id        UUID        NOT NULL REFERENCES public.cross_post_drafts(id) ON DELETE CASCADE,
  user_id         UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  attempt_no      INTEGER     NOT NULL DEFAULT 1,
  outcome         TEXT        NOT NULL CHECK (outcome IN ('published', 'failed')),
  http_status     INTEGER,
  api_response    JSONB,
  error_message   TEXT,
  platform_post_url TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cross_post_attempts_target
  ON public.cross_post_attempts (target_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_cross_post_attempts_draft
  ON public.cross_post_attempts (draft_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_cross_post_attempts_user
  ON public.cross_post_attempts (user_id, created_at DESC);

ALTER TABLE public.cross_post_attempts ENABLE ROW LEVEL SECURITY;

-- ── 5. Media library catalogue ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.cross_post_media (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  workspace_id    UUID        REFERENCES public.workspaces(id) ON DELETE CASCADE,
  storage_path    TEXT        NOT NULL,
  media_kind      TEXT        NOT NULL CHECK (media_kind IN ('video', 'image')),
  mime_type       TEXT        NOT NULL,
  file_size_bytes BIGINT      NOT NULL CHECK (file_size_bytes > 0),
  width           INTEGER,
  height          INTEGER,
  duration_sec    NUMERIC,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cross_post_media_user
  ON public.cross_post_media (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_cross_post_media_workspace
  ON public.cross_post_media (workspace_id) WHERE workspace_id IS NOT NULL;

ALTER TABLE public.cross_post_media ENABLE ROW LEVEL SECURITY;

-- ── 6. Storage bucket for cross-post images ──────────────────────────────
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('cross-post-images', 'cross-post-images', true, 52428800,
        ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
ON CONFLICT (id) DO NOTHING;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Auth users upload own cross-post images') THEN
    CREATE POLICY "Auth users upload own cross-post images"
      ON storage.objects FOR INSERT TO authenticated
      WITH CHECK (
        bucket_id = 'cross-post-images'
        AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
      );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Public read cross-post images') THEN
    CREATE POLICY "Public read cross-post images"
      ON storage.objects FOR SELECT TO public USING (bucket_id = 'cross-post-images');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Auth users update own cross-post images') THEN
    CREATE POLICY "Auth users update own cross-post images"
      ON storage.objects FOR UPDATE TO authenticated
      USING (
        bucket_id = 'cross-post-images'
        AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
      )
      WITH CHECK (
        bucket_id = 'cross-post-images'
        AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
      );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Auth users delete own cross-post images') THEN
    CREATE POLICY "Auth users delete own cross-post images"
      ON storage.objects FOR DELETE TO authenticated
      USING (
        bucket_id = 'cross-post-images'
        AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
      );
  END IF;
END $$;
