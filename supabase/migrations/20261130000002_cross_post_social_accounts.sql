-- Cross-platform posting, Phase P2 (owner order, 2026-11-30):
-- YouTube + LinkedIn accounts live in `social_accounts` (the plan's
-- §7 table). Instagram/Facebook keep their existing tables.
--
-- Tokens are AES-256-GCM encrypted with TOKEN_ENCRYPTION_KEY (the
-- same pattern as instagram_accounts / facebook_pages) and never
-- logged. RLS is enabled with NO user policies (service-role only;
-- ownership is enforced in the API layer, like the rest of the
-- service-role data path). Must be applied to the STAGING DB via
-- the Supabase dashboard SQL editor.

CREATE TABLE IF NOT EXISTS public.social_accounts (
  id                    UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  workspace_id          UUID        REFERENCES public.workspaces(id) ON DELETE CASCADE,
  platform              TEXT        NOT NULL CHECK (platform IN ('youtube', 'linkedin', 'tiktok', 'x')),
  platform_user_id      TEXT        NOT NULL,
  display_name          TEXT,
  avatar_url            TEXT,
  access_token_encrypted TEXT       NOT NULL,
  refresh_token_encrypted TEXT,
  token_expires_at      TIMESTAMPTZ,
  scopes                TEXT,
  is_active             BOOLEAN     NOT NULL DEFAULT true,
  last_error            TEXT,
  connected_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (platform, platform_user_id)
);

CREATE INDEX IF NOT EXISTS idx_social_accounts_user_platform
  ON public.social_accounts (user_id, platform, is_active);
CREATE INDEX IF NOT EXISTS idx_social_accounts_workspace
  ON public.social_accounts (workspace_id) WHERE workspace_id IS NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'social_accounts_updated_at') THEN
    CREATE TRIGGER social_accounts_updated_at
      BEFORE UPDATE ON public.social_accounts
      FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
  END IF;
END $$;

ALTER TABLE public.social_accounts ENABLE ROW LEVEL SECURITY;
