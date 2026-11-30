-- Cross-platform posting, Phase P0 (owner order, 2026-11-30):
-- Publish section + Facebook Page video only. Fully free (₹0).
--
-- Tables follow the plan (~/workspace/your_files/
-- opendm-cross-posting-plan-2026-11-30.md §7):
--   cross_post_drafts  — one upload = one draft (video + owner).
--   cross_post_targets — one row per platform per draft. P0 creates
--     only platform='facebook' rows; the platform CHECK already lists
--     the later platforms (instagram/youtube/linkedin/tiktok/x) so
--     later phases need no constraint migration.
--   social_account_id is polymorphic BY DESIGN: for
--     platform='facebook' it holds the facebook_pages row id; for
--     later platforms it will hold the social_accounts row id. No FK
--     can point at two tables, so there is deliberately none — the
--     processor treats a missing account row as a terminal failure
--     ("Facebook Page is no longer connected") instead of crashing.
--
-- job_queue gains the 'cross_post' job type (the old CHECK only
-- allowed 'auto_dm' / 'follow_up').
--
-- Storage: a public 'cross-post-videos' bucket (Meta must fetch the
-- video from a public URL — the Worker never carries video bytes).
-- 50 MB per file (Supabase free-plan cap), video MIME types only,
-- owner-folder policies mirroring card-images.
--
-- cleanup_cross_post_videos() deletes the stored file 7 days after
-- the draft was created (delete_after), once every target is terminal
-- — the free tier is 1 GB total, so files must not accumulate. Called
-- from the cron route next to cleanup_old_rows().
--
-- RLS: enabled with NO user policies on both tables (service-role
-- only; ownership is enforced in the API layer, like the rest of
-- the service-role data path). Must be applied to the STAGING DB via
-- the Supabase dashboard SQL editor.

-- ── Drafts ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.cross_post_drafts (
  id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  workspace_id      UUID        REFERENCES public.workspaces(id) ON DELETE CASCADE,
  title             TEXT        NOT NULL,
  storage_path      TEXT        NOT NULL,
  video_url         TEXT,
  file_size_bytes   BIGINT      NOT NULL CHECK (file_size_bytes > 0 AND file_size_bytes <= 52428800),
  duration_sec      NUMERIC,
  width             INTEGER,
  height            INTEGER,
  status            TEXT        NOT NULL DEFAULT 'publishing'
                    CHECK (status IN ('draft', 'ready', 'publishing', 'published', 'partial', 'failed')),
  delete_after      TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '7 days'),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cross_post_drafts_user_created
  ON public.cross_post_drafts (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_cross_post_drafts_workspace
  ON public.cross_post_drafts (workspace_id) WHERE workspace_id IS NOT NULL;

-- ── Targets ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.cross_post_targets (
  id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  draft_id          UUID        NOT NULL REFERENCES public.cross_post_drafts(id) ON DELETE CASCADE,
  platform          TEXT        NOT NULL
                    CHECK (platform IN ('facebook', 'instagram', 'youtube', 'linkedin', 'tiktok', 'x')),
  social_account_id UUID        NOT NULL,
  status            TEXT        NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'processing', 'published', 'failed')),
  fields            JSONB       NOT NULL DEFAULT '{}'::jsonb,
  platform_post_id  TEXT,
  platform_post_url TEXT,
  error_message     TEXT,
  attempts          INTEGER     NOT NULL DEFAULT 0,
  published_at      TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cross_post_targets_draft
  ON public.cross_post_targets (draft_id);
CREATE INDEX IF NOT EXISTS idx_cross_post_targets_status
  ON public.cross_post_targets (status) WHERE status IN ('pending', 'processing');

-- ── updated_at triggers (same handle_updated_at() as the other tables) ──
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'cross_post_drafts_updated_at') THEN
    CREATE TRIGGER cross_post_drafts_updated_at
      BEFORE UPDATE ON public.cross_post_drafts
      FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'cross_post_targets_updated_at') THEN
    CREATE TRIGGER cross_post_targets_updated_at
      BEFORE UPDATE ON public.cross_post_targets
      FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
  END IF;
END $$;

ALTER TABLE public.cross_post_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cross_post_targets ENABLE ROW LEVEL SECURITY;

-- ── job_queue: allow the cross_post job type ─────────────────────────────
ALTER TABLE public.job_queue DROP CONSTRAINT IF EXISTS job_queue_job_type_check;
ALTER TABLE public.job_queue
  ADD CONSTRAINT job_queue_job_type_check
  CHECK (job_type IN ('auto_dm', 'follow_up', 'cross_post'));

-- ── Storage bucket for cross-post videos ─────────────────────────────────
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('cross-post-videos', 'cross-post-videos', true, 52428800,
        ARRAY['video/mp4', 'video/quicktime', 'video/webm', 'video/x-msvideo'])
ON CONFLICT (id) DO NOTHING;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Auth users upload own cross-post videos') THEN
    CREATE POLICY "Auth users upload own cross-post videos"
      ON storage.objects FOR INSERT TO authenticated
      WITH CHECK (
        bucket_id = 'cross-post-videos'
        AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
      );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Public read cross-post videos') THEN
    CREATE POLICY "Public read cross-post videos"
      ON storage.objects FOR SELECT TO public USING (bucket_id = 'cross-post-videos');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Auth users update own cross-post videos') THEN
    CREATE POLICY "Auth users update own cross-post videos"
      ON storage.objects FOR UPDATE TO authenticated
      USING (
        bucket_id = 'cross-post-videos'
        AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
      )
      WITH CHECK (
        bucket_id = 'cross-post-videos'
        AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
      );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Auth users delete own cross-post videos') THEN
    CREATE POLICY "Auth users delete own cross-post videos"
      ON storage.objects FOR DELETE TO authenticated
      USING (
        bucket_id = 'cross-post-videos'
        AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
      );
  END IF;
END $$;

-- ── 7-day file cleanup (called from the cron route) ──────────────────────
-- Deleting the storage.objects row removes the file itself. Only drafts
-- whose targets are all terminal are cleaned — a failed target the user
-- may still retry keeps its video until the draft is resolved or the
-- user deletes it. Returns how many files were removed.
CREATE OR REPLACE FUNCTION public.cleanup_cross_post_videos()
RETURNS INTEGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  removed INTEGER := 0;
BEGIN
  WITH expired AS (
    SELECT d.storage_path
    FROM public.cross_post_drafts d
    WHERE d.delete_after < NOW()
      AND d.status IN ('published', 'partial', 'failed')
      AND NOT EXISTS (
        SELECT 1 FROM public.cross_post_targets t
        WHERE t.draft_id = d.id AND t.status IN ('pending', 'processing')
      )
  ),
  deleted AS (
    DELETE FROM storage.objects o
    USING expired e
    WHERE o.bucket_id = 'cross-post-videos' AND o.name = e.storage_path
    RETURNING o.name
  )
  SELECT COUNT(*) INTO removed FROM deleted;
  RETURN removed;
END;
$$;

GRANT EXECUTE ON FUNCTION public.cleanup_cross_post_videos() TO service_role;
