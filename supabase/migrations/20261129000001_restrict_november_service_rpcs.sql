-- ═══════════════════════════════════════════════════════════════════════════
-- Security audit 2026-11-29 — HIGH H-2.
--
-- The four SECURITY DEFINER RPCs introduced by the November 2026 feature
-- migrations were granted to service_role only, but PostgreSQL's default
-- is EXECUTE to PUBLIC for new functions — so anon/authenticated callers
-- could invoke them through PostgREST rpc (no auth.uid() check inside):
--   * increment_tracked_link_clicks — inflate any tracked link's clicks
--   * check_and_record_fb_dm_rate_limit — burn/poison any Page's DM
--     rate-limit bucket (DoS on sending)
--   * record_fb_contact_interaction / update_fb_contact_profile — insert
--     or update contacts for any Facebook Page
-- Same REVOKE-then-GRANT pattern as migration
-- 20260730000013_restrict_service_role_rpcs.sql. Idempotent: safe to
-- re-run. Verify live afterwards with the H-5 check file
-- (opendm-security-live-verify-2026-11-29.sql).
-- ═══════════════════════════════════════════════════════════════════════════

REVOKE ALL ON FUNCTION public.increment_tracked_link_clicks(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_tracked_link_clicks(UUID) TO service_role;

REVOKE ALL ON FUNCTION public.check_and_record_fb_dm_rate_limit(UUID, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_and_record_fb_dm_rate_limit(UUID, INTEGER) TO service_role;

REVOKE ALL ON FUNCTION public.record_fb_contact_interaction(UUID, TEXT, TEXT, TEXT, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_fb_contact_interaction(UUID, TEXT, TEXT, TEXT, UUID) TO service_role;

REVOKE ALL ON FUNCTION public.update_fb_contact_profile(UUID, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.update_fb_contact_profile(UUID, TEXT, TEXT) TO service_role;
