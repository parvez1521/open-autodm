-- ═══════════════════════════════════════════════════════════════════════════
-- Security audit 2026-11-29 — HIGH H-4: workspace_memberships direct-write
-- bypass of the RPC privilege-escalation guards.
--
-- change_member_role (20260730000031) forbids an admin from granting
-- 'owner', from modifying an owner, and from demoting the last owner —
-- but an admin with direct PostgREST table access could simply INSERT /
-- UPDATE a workspace_memberships row with role='owner', because the
-- policies checked only the ACTOR's role, never the NEW row's role.
--
-- This migration:
--   (1) tightens the INSERT/UPDATE WITH CHECK so a non-owner can never
--       create or grant the 'owner' role, and tightens the UPDATE USING
--       so a non-owner can never modify an owner row (mirrors the RPC);
--   (2) adds a BEFORE trigger that rejects demoting or removing the
--       last owner — the count check the RPC already does, now enforced
--       for direct table writes too (the …000024 header note said this
--       "cannot be a plain policy … NOT enforced by these policies").
-- The RPCs remain the preferred write path; this closes the bypass
-- around them. Idempotent: DROP POLICY / DROP TRIGGER IF EXISTS first.
-- ═══════════════════════════════════════════════════════════════════════════

-- ── 1. INSERT: actor must be owner/admin AND may only create 'owner' ─────
--    rows when the actor is the owner.
DROP POLICY IF EXISTS memberships_insert_owner_admin ON public.workspace_memberships;
CREATE POLICY memberships_insert_owner_admin ON public.workspace_memberships
  FOR INSERT TO authenticated
  WITH CHECK (
    public.workspace_role(workspace_id) = ANY (ARRAY['owner','admin']::public.workspace_role[])
    AND (role <> 'owner' OR public.workspace_role(workspace_id) = 'owner')
  );

-- ── 2. UPDATE: actor must be owner/admin; a non-owner may neither ────────
--    touch an owner row (USING, old row) nor grant 'owner' (WITH CHECK,
--    new row).
DROP POLICY IF EXISTS memberships_update_owner_admin ON public.workspace_memberships;
CREATE POLICY memberships_update_owner_admin ON public.workspace_memberships
  FOR UPDATE TO authenticated
  USING (
    public.has_workspace_role(workspace_id, ARRAY['owner','admin']::public.workspace_role[])
    AND (role <> 'owner' OR public.workspace_role(workspace_id) = 'owner')
  )
  WITH CHECK (
    public.has_workspace_role(workspace_id, ARRAY['owner','admin']::public.workspace_role[])
    AND (role <> 'owner' OR public.workspace_role(workspace_id) = 'owner')
  );

-- ── 3. Last-owner guard trigger (same count logic as change_member_role ───
--    / remove_member in 20260730000031). SECURITY DEFINER so the count
--    sees every membership row regardless of the caller's RLS view.
CREATE OR REPLACE FUNCTION public.prevent_workspace_last_owner_loss()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_owner_count BIGINT;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    -- Only a demotion out of 'owner' can orphan the workspace.
    IF OLD.role = 'owner'::public.workspace_role AND NEW.role <> 'owner'::public.workspace_role THEN
      SELECT count(*) INTO v_owner_count FROM public.workspace_memberships
      WHERE workspace_id = OLD.workspace_id AND role = 'owner'::public.workspace_role;
      IF v_owner_count <= 1 THEN
        RAISE EXCEPTION 'cannot demote the last owner of a workspace';
      END IF;
    END IF;
    RETURN NEW;
  END IF;
  IF TG_OP = 'DELETE' THEN
    IF OLD.role = 'owner'::public.workspace_role THEN
      SELECT count(*) INTO v_owner_count FROM public.workspace_memberships
      WHERE workspace_id = OLD.workspace_id AND role = 'owner'::public.workspace_role;
      IF v_owner_count <= 1 THEN
        RAISE EXCEPTION 'cannot remove the last owner of a workspace; transfer ownership or delete the workspace instead';
      END IF;
    END IF;
    RETURN OLD;
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;
REVOKE ALL ON FUNCTION public.prevent_workspace_last_owner_loss() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.prevent_workspace_last_owner_loss() TO authenticated, service_role;

DROP TRIGGER IF EXISTS trg_workspace_memberships_last_owner ON public.workspace_memberships;
CREATE TRIGGER trg_workspace_memberships_last_owner
  BEFORE UPDATE OF role OR DELETE ON public.workspace_memberships
  FOR EACH ROW EXECUTE FUNCTION public.prevent_workspace_last_owner_loss();
