-- ═══════════════════════════════════════════════════════════════════════════
-- open-autoDM - Revoke public execute privileges on privileged RPCs
--
-- PostgreSQL grants EXECUTE on newly created functions to PUBLIC by default,
-- which allows Supabase's anon and authenticated roles to invoke SECURITY
-- DEFINER RPCs directly via PostgREST (/rest/v1/rpc/*) and bypass RLS.
--
-- This migration revokes PUBLIC, anon, and authenticated execute privileges
-- on all six backend-only SECURITY DEFINER RPCs, explicitly re-grants
-- EXECUTE to service_role, and updates default privileges in public so
-- future functions do not inherit public execute access.
--
-- Trigger functions (public.handle_new_user, public.handle_updated_at) are
-- intentionally left untouched.
-- ═══════════════════════════════════════════════════════════════════════════

-- ── 1. Revoke default PUBLIC / anon / authenticated execute privileges ──────
REVOKE ALL ON FUNCTION public.increment_automation_dms_sent(UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.claim_due_jobs(INTEGER) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.check_and_record_dm_rate_limit(UUID, INTEGER) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.cleanup_old_rows() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.record_contact_interaction(UUID, TEXT, TEXT, TEXT, UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.update_contact_profile(UUID, TEXT, TEXT, BOOLEAN) FROM PUBLIC, anon, authenticated;

-- ── 2. Explicitly re-grant EXECUTE to service_role (idempotent) ─────────────
GRANT EXECUTE ON FUNCTION public.increment_automation_dms_sent(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.claim_due_jobs(INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION public.check_and_record_dm_rate_limit(UUID, INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION public.cleanup_old_rows() TO service_role;
GRANT EXECUTE ON FUNCTION public.record_contact_interaction(UUID, TEXT, TEXT, TEXT, UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.update_contact_profile(UUID, TEXT, TEXT, BOOLEAN) TO service_role;

-- ── 3. Prevent future public functions from inheriting public execute ───────
-- Revoke both Supabase's per-schema public default and PostgreSQL's built-in
-- global default EXECUTE grant to PUBLIC (per-schema REVOKE alone cannot
-- override the global default in PostgreSQL).
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon, authenticated;
