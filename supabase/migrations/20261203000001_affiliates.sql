-- Creator affiliate program (owner order, 2026-12-03):
-- creators refer new OpenDM users and earn 30% recurring commission
-- on every paid order (including renewals — renewals are new
-- one-time Cashfree orders) while the referred customer stays
-- subscribed. 30-day attribution window.
--
-- How a referral works:
--   * Each affiliate gets ONE 6-digit numeric code (e.g. 482913),
--     generated at join time and unique-checked in code with a
--     UNIQUE backstop here.
--   * Two ways to refer: the personal link /ref/<code> (sets a
--     30-day cookie and redirects to /), or the code typed at
--     signup (SignupForm / LoginForm write the same cookie; a typed
--     code overwrites a link cookie, so typed beats link).
--   * /auth/callback records the referral once, only for a brand-new
--     user (created within the last hour) with no existing referral.
--   * The billing webhook (after a verified, applied payment)
--     creates an affiliate_earnings row = 30% of the order amount.
--     UNIQUE (referral_id, provider_order_id) makes redeliveries
--     safe; renewals are new provider orders, so they earn again.
--
-- Payouts are MANUAL: the affiliate enters a UPI ID or bank details
-- on their dashboard; the owner marks a batch paid (with a
-- reference) from /admin/affiliates. No automated money movement.
--
-- RLS is enabled with NO user policies (service-role only;
-- ownership is enforced in the API layer, like social_accounts
-- and fish_cloned_voices).
--
-- APPLY: Supabase dashboard → project open-autodm-staging →
-- SQL Editor → paste this whole file → Run. Until this is applied,
-- /ref/<code> still redirects (fail-open), signup attribution is
-- skipped, and the webhook hook no-ops — billing itself is never
-- blocked by a missing affiliates table.

CREATE TABLE IF NOT EXISTS public.affiliates (
  id                      UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                 UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  code                    TEXT        NOT NULL CHECK (code ~ '^[0-9]{6}$'),
  status                  TEXT        NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'banned')),
  payout_upi              TEXT,
  payout_bank_name        TEXT,
  payout_account_holder   TEXT,
  payout_account_number   TEXT,
  payout_ifsc             TEXT,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id),
  UNIQUE (code)
);

CREATE TABLE IF NOT EXISTS public.affiliate_clicks (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  affiliate_id  UUID        NOT NULL REFERENCES public.affiliates(id) ON DELETE CASCADE,
  code          TEXT        NOT NULL,
  clicked_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.affiliate_referrals (
  id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  affiliate_id     UUID        NOT NULL REFERENCES public.affiliates(id) ON DELETE CASCADE,
  referred_user_id UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  source           TEXT        NOT NULL CHECK (source IN ('link', 'code')),
  referral_code    TEXT        NOT NULL,
  referred_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  converted_at     TIMESTAMPTZ,
  first_paid_at    TIMESTAMPTZ,
  UNIQUE (referred_user_id)
);

CREATE TABLE IF NOT EXISTS public.affiliate_earnings (
  id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  referral_id       UUID        NOT NULL REFERENCES public.affiliate_referrals(id) ON DELETE CASCADE,
  affiliate_id      UUID        NOT NULL REFERENCES public.affiliates(id) ON DELETE CASCADE,
  provider_order_id TEXT        NOT NULL,
  provider          TEXT        NOT NULL,
  plan_id           TEXT        NOT NULL,
  amount_minor      BIGINT      NOT NULL CHECK (amount_minor >= 0),
  commission_minor  BIGINT      NOT NULL CHECK (commission_minor >= 0),
  currency          TEXT        NOT NULL CHECK (currency IN ('INR', 'USD')),
  status            TEXT        NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'paid')),
  payout_reference  TEXT,
  paid_at           TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (referral_id, provider_order_id)
);

CREATE TABLE IF NOT EXISTS public.affiliate_payouts (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  affiliate_id UUID        NOT NULL REFERENCES public.affiliates(id) ON DELETE CASCADE,
  amount_minor BIGINT      NOT NULL CHECK (amount_minor >= 0),
  currency     TEXT        NOT NULL CHECK (currency IN ('INR', 'USD')),
  reference    TEXT        NOT NULL,
  earning_ids  UUID[]      NOT NULL DEFAULT '{}',
  paid_by      TEXT,
  paid_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_affiliate_clicks_affiliate
  ON public.affiliate_clicks (affiliate_id, clicked_at DESC);
CREATE INDEX IF NOT EXISTS idx_affiliate_referrals_affiliate
  ON public.affiliate_referrals (affiliate_id, referred_at DESC);
CREATE INDEX IF NOT EXISTS idx_affiliate_earnings_affiliate
  ON public.affiliate_earnings (affiliate_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_affiliate_earnings_status
  ON public.affiliate_earnings (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_affiliate_payouts_affiliate
  ON public.affiliate_payouts (affiliate_id, paid_at DESC);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'affiliates_updated_at') THEN
    CREATE TRIGGER affiliates_updated_at
      BEFORE UPDATE ON public.affiliates
      FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
  END IF;
END $$;

ALTER TABLE public.affiliates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affiliate_clicks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affiliate_referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affiliate_earnings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affiliate_payouts ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.affiliates FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.affiliate_clicks FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.affiliate_referrals FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.affiliate_earnings FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.affiliate_payouts FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.affiliates TO service_role;
GRANT ALL ON TABLE public.affiliate_clicks TO service_role;
GRANT ALL ON TABLE public.affiliate_referrals TO service_role;
GRANT ALL ON TABLE public.affiliate_earnings TO service_role;
GRANT ALL ON TABLE public.affiliate_payouts TO service_role;
