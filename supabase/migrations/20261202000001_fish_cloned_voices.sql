-- Creator Studio voice cloning (owner order, 2026-12-02):
-- per-user records for Fish Audio voice clones created in
-- Voiceover Studio. The Fish model itself lives in the OWNER's
-- Fish account (the worker key is his; visibility is always
-- private); this table only maps a user to their clone ids so
-- the Studio can list, preview, generate with and delete them.
-- The audio sample itself is never stored — it goes to Fish
-- once at creation and then is gone.
--
-- RLS is enabled with NO user policies (service-role only;
-- ownership is enforced in the API layer, like social_accounts).
--
-- APPLY: Supabase dashboard → project open-autodm-staging →
-- SQL Editor → paste this whole file → Run. Until this is
-- applied, POST /api/studio/voiceover/fish-clone returns a typed
-- clone_storage_unavailable error and creates nothing on Fish.

CREATE TABLE IF NOT EXISTS public.fish_cloned_voices (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  fish_voice_id   TEXT        NOT NULL,
  title           TEXT        NOT NULL,
  state           TEXT        NOT NULL DEFAULT 'created' CHECK (state IN ('created', 'trained', 'failed')),
  sample_language TEXT        NOT NULL DEFAULT 'en' CHECK (sample_language IN ('en', 'hi')),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, fish_voice_id)
);

CREATE INDEX IF NOT EXISTS idx_fish_cloned_voices_user
  ON public.fish_cloned_voices (user_id, created_at DESC);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'fish_cloned_voices_updated_at') THEN
    CREATE TRIGGER fish_cloned_voices_updated_at
      BEFORE UPDATE ON public.fish_cloned_voices
      FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
  END IF;
END $$;

ALTER TABLE public.fish_cloned_voices ENABLE ROW LEVEL SECURITY;
