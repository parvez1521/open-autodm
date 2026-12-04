-- Enterprise inquiries (owner order, 2026-12-04):
-- the Enterprise "Contact us" button opens a form instead of a
-- dead mailto: link. Submitting saves the inquiry here and emails
-- the details to the owner (support@opendm.in) via MailChannels.
--
-- mail_status: 'pending' at insert, then 'sent' or 'failed' once
-- the MailChannels attempt returns — a failed send is never silent,
-- the owner-only admin page surfaces it. The inquiry itself is
-- never lost when mail fails.
--
-- RLS is enabled with NO user policies (service-role only;
-- ownership is enforced in the API/admin layer, like
-- enterprise affiliates and fish_cloned_voices).
--
-- APPLY: Supabase dashboard → project open-autodm-staging →
-- SQL Editor → paste this whole file → Run. Until this is applied,
-- the form returns a plain error (the inquiry cannot be saved) —
-- the button still opens the form, and the mailto/WhatsApp buttons
-- below it keep working.

CREATE TABLE IF NOT EXISTS public.enterprise_inquiries (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT        NOT NULL,
  email       TEXT        NOT NULL,
  company     TEXT,
  accounts    INTEGER     NOT NULL CHECK (accounts >= 1),
  message     TEXT,
  mail_status TEXT        NOT NULL DEFAULT 'pending' CHECK (mail_status IN ('pending', 'sent', 'failed')),
  mail_error  TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_enterprise_inquiries_created
  ON public.enterprise_inquiries (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_enterprise_inquiries_mail_status
  ON public.enterprise_inquiries (mail_status, created_at DESC);

ALTER TABLE public.enterprise_inquiries ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.enterprise_inquiries FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.enterprise_inquiries TO service_role;
