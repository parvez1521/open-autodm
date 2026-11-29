-- ═══════════════════════════════════════════════════════════════════════════
-- Security audit 2026-11-29 — HIGH H-3: Facebook channel tenant isolation.
--
-- facebook_pages had no composite FK and no workspace policy, so a member
-- of workspace A could attach a victim's Page to their own automations:
-- the …000032 INSERT WITH CHECK only verifies membership in A, never
-- ownership of the Page. This migration mirrors the Instagram composite
-- FKs from 20260730000032_tenant_data_isolation.sql for the Facebook
-- channel, and adds workspace-arm policies on facebook_pages, contacts
-- and recipient_opt_outs.
--
-- DEPENDENCY: requires the tenancy helpers from
-- 20260730000024_tenancy_core.sql (workspace_role / is_workspace_member /
-- has_workspace_role). If those do not exist live, apply …000024 first.
--
-- BACKFILL / FK-FAILURE NOTE (read before applying): the composite FKs
-- below are added NOT VALID. They are enforced for every NEW or UPDATED
-- row immediately, but existing rows are not checked until a follow-up
-- VALIDATE CONSTRAINT runs. That is deliberate: live rows can violate
-- the FK in two plausible ways, and a failing migration must not block
-- the deploy:
--   (a) facebook_pages.workspace_id is NULL for Pages connected before
--       the workspace-aware connect flow (the callback only stamps it
--       when the OAuth state carries a workspace). The backfill below
--       stamps it only when the owning user has EXACTLY ONE workspace
--       membership (deterministic); multi-workspace owners stay NULL.
--   (b) child rows whose workspace_id is NULL (unbackfilled legacy rows)
--       skip the check under MATCH SIMPLE — safe, but they stay
--       unprotected until stamped.
-- The DO block at the end RAISES NOTICE with the remaining violation
-- counts per table (it never fails the migration). Once every count is
-- 0, run the VALIDATE CONSTRAINT statements in §5 (kept commented out
-- here so the migration itself cannot fail on live data).
-- ═══════════════════════════════════════════════════════════════════════════

-- ── 1. Backfill facebook_pages.workspace_id (deterministic cases only) ──
-- The owning user has exactly one workspace membership: that workspace
-- is unambiguous. Multi-workspace owners stay NULL (ambiguous evidence
-- must never be silently assigned — same rule as …000032 §B).
UPDATE public.facebook_pages p
SET workspace_id = m.workspace_id
FROM (
  SELECT user_id, MIN(workspace_id) AS workspace_id
  FROM public.workspace_memberships
  GROUP BY user_id
  HAVING COUNT(*) = 1
) m
WHERE p.workspace_id IS NULL AND p.user_id = m.user_id;

-- ── 2. Backfill child workspace_id from the owning Page (FB rows) ────────
-- Re-runs the …000032 Instagram backfill too (NULL rows only, so it is
-- idempotent) for rows created since …000032 ran.
UPDATE public.automations t
  SET workspace_id = p.workspace_id
  FROM public.facebook_pages p
  WHERE t.facebook_page_id = p.id AND t.workspace_id IS NULL AND p.workspace_id IS NOT NULL;
UPDATE public.automations t
  SET workspace_id = a.workspace_id
  FROM public.instagram_accounts a
  WHERE a.id = t.instagram_account_id AND t.workspace_id IS NULL AND a.workspace_id IS NOT NULL;

UPDATE public.contacts t
  SET workspace_id = p.workspace_id
  FROM public.facebook_pages p
  WHERE t.facebook_page_id = p.id AND t.workspace_id IS NULL AND p.workspace_id IS NOT NULL;
UPDATE public.contacts t
  SET workspace_id = a.workspace_id
  FROM public.instagram_accounts a
  WHERE a.id = t.instagram_account_id AND t.workspace_id IS NULL AND a.workspace_id IS NOT NULL;

UPDATE public.dm_jobs t
  SET workspace_id = p.workspace_id
  FROM public.facebook_pages p
  WHERE t.facebook_page_id = p.id AND t.workspace_id IS NULL AND p.workspace_id IS NOT NULL;
UPDATE public.dm_jobs t
  SET workspace_id = a.workspace_id
  FROM public.instagram_accounts a
  WHERE a.id = t.instagram_account_id AND t.workspace_id IS NULL AND a.workspace_id IS NOT NULL;

UPDATE public.dm_sent_log t
  SET workspace_id = p.workspace_id
  FROM public.facebook_pages p
  WHERE t.facebook_page_id = p.id AND t.workspace_id IS NULL AND p.workspace_id IS NOT NULL;
UPDATE public.dm_sent_log t
  SET workspace_id = a.workspace_id
  FROM public.instagram_accounts a
  WHERE a.id = t.instagram_account_id AND t.workspace_id IS NULL AND a.workspace_id IS NOT NULL;

UPDATE public.automation_sessions t
  SET workspace_id = p.workspace_id
  FROM public.facebook_pages p
  WHERE t.facebook_page_id = p.id AND t.workspace_id IS NULL AND p.workspace_id IS NOT NULL;
UPDATE public.automation_sessions t
  SET workspace_id = a.workspace_id
  FROM public.instagram_accounts a
  WHERE a.id = t.instagram_account_id AND t.workspace_id IS NULL AND a.workspace_id IS NOT NULL;

UPDATE public.dm_rate_events t
  SET workspace_id = p.workspace_id
  FROM public.facebook_pages p
  WHERE t.facebook_page_id = p.id AND t.workspace_id IS NULL AND p.workspace_id IS NOT NULL;
UPDATE public.dm_rate_events t
  SET workspace_id = a.workspace_id
  FROM public.instagram_accounts a
  WHERE a.id = t.instagram_account_id AND t.workspace_id IS NULL AND a.workspace_id IS NOT NULL;

UPDATE public.recipient_opt_outs t
  SET workspace_id = p.workspace_id
  FROM public.facebook_pages p
  WHERE t.facebook_page_id = p.id AND t.workspace_id IS NULL AND p.workspace_id IS NOT NULL;
UPDATE public.recipient_opt_outs t
  SET workspace_id = a.workspace_id
  FROM public.instagram_accounts a
  WHERE a.id = t.instagram_account_id AND t.workspace_id IS NULL AND a.workspace_id IS NOT NULL;

-- ── 3. UNIQUE (workspace_id, id) target + composite FKs (NOT VALID) ──────
CREATE UNIQUE INDEX IF NOT EXISTS uq_facebook_pages_workspace_id_id
  ON public.facebook_pages (workspace_id, id);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_automations_workspace_facebook_page' AND conrelid = 'public.automations'::regclass) THEN
    ALTER TABLE public.automations ADD CONSTRAINT fk_automations_workspace_facebook_page
      FOREIGN KEY (workspace_id, facebook_page_id)
      REFERENCES public.facebook_pages (workspace_id, id) ON DELETE CASCADE NOT VALID;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_contacts_workspace_facebook_page' AND conrelid = 'public.contacts'::regclass) THEN
    ALTER TABLE public.contacts ADD CONSTRAINT fk_contacts_workspace_facebook_page
      FOREIGN KEY (workspace_id, facebook_page_id)
      REFERENCES public.facebook_pages (workspace_id, id) ON DELETE CASCADE NOT VALID;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_dm_jobs_workspace_facebook_page' AND conrelid = 'public.dm_jobs'::regclass) THEN
    ALTER TABLE public.dm_jobs ADD CONSTRAINT fk_dm_jobs_workspace_facebook_page
      FOREIGN KEY (workspace_id, facebook_page_id)
      REFERENCES public.facebook_pages (workspace_id, id) ON DELETE CASCADE NOT VALID;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_dm_sent_log_workspace_facebook_page' AND conrelid = 'public.dm_sent_log'::regclass) THEN
    ALTER TABLE public.dm_sent_log ADD CONSTRAINT fk_dm_sent_log_workspace_facebook_page
      FOREIGN KEY (workspace_id, facebook_page_id)
      REFERENCES public.facebook_pages (workspace_id, id) ON DELETE CASCADE NOT VALID;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_automation_sessions_workspace_facebook_page' AND conrelid = 'public.automation_sessions'::regclass) THEN
    ALTER TABLE public.automation_sessions ADD CONSTRAINT fk_automation_sessions_workspace_facebook_page
      FOREIGN KEY (workspace_id, facebook_page_id)
      REFERENCES public.facebook_pages (workspace_id, id) ON DELETE CASCADE NOT VALID;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_dm_rate_events_workspace_facebook_page' AND conrelid = 'public.dm_rate_events'::regclass) THEN
    ALTER TABLE public.dm_rate_events ADD CONSTRAINT fk_dm_rate_events_workspace_facebook_page
      FOREIGN KEY (workspace_id, facebook_page_id)
      REFERENCES public.facebook_pages (workspace_id, id) ON DELETE CASCADE NOT VALID;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_recipient_opt_outs_workspace_facebook_page' AND conrelid = 'public.recipient_opt_outs'::regclass) THEN
    ALTER TABLE public.recipient_opt_outs ADD CONSTRAINT fk_recipient_opt_outs_workspace_facebook_page
      FOREIGN KEY (workspace_id, facebook_page_id)
      REFERENCES public.facebook_pages (workspace_id, id) ON DELETE CASCADE NOT VALID;
  END IF;
END $$;

-- ── 4. facebook_pages policies + grants (mirror instagram_accounts D2) ───
-- facebook_pages had RLS on with zero policies and zero grants (deny-all
-- for authenticated reads). SELECT is member-scoped, DELETE is
-- owner/admin/member — exactly the instagram_accounts D2 pattern — with
-- the legacy NULL-workspace arm (owner by user_id) for unbound Pages.
REVOKE ALL ON TABLE public.facebook_pages FROM PUBLIC, anon, authenticated;
GRANT SELECT, DELETE ON TABLE public.facebook_pages TO authenticated;
GRANT ALL ON TABLE public.facebook_pages TO service_role;

DROP POLICY IF EXISTS "Users can view own facebook pages" ON public.facebook_pages;
CREATE POLICY "Users can view own facebook pages"
  ON public.facebook_pages FOR SELECT TO authenticated
  USING (public.is_workspace_member(workspace_id)
         OR (workspace_id IS NULL AND (SELECT auth.uid()) = user_id));
DROP POLICY IF EXISTS "Users can delete own facebook pages" ON public.facebook_pages;
CREATE POLICY "Users can delete own facebook pages"
  ON public.facebook_pages FOR DELETE TO authenticated
  USING (public.has_workspace_role(workspace_id, ARRAY['owner','admin','member']::public.workspace_role[])
         OR (workspace_id IS NULL AND (SELECT auth.uid()) = user_id));

-- ── 5. Workspace arm on the FB contacts / opt-outs SELECT policies ───────
-- The legacy arm (Page owned by the caller) stays for NULL-workspace
-- rows; the workspace arm covers stamped rows. Policies on one table
-- for one command are OR-ed, so the Instagram policies are unaffected.
DROP POLICY IF EXISTS "Users can view own facebook contacts" ON public.contacts;
CREATE POLICY "Users can view own facebook contacts"
  ON public.contacts FOR SELECT TO authenticated
  USING (
    public.is_workspace_member(workspace_id)
    OR (workspace_id IS NULL AND facebook_page_id IN (
      SELECT id FROM public.facebook_pages WHERE user_id = (SELECT auth.uid())
    ))
  );

DROP POLICY IF EXISTS "Users can view own facebook recipient opt outs" ON public.recipient_opt_outs;
CREATE POLICY "Users can view own facebook recipient opt outs"
  ON public.recipient_opt_outs FOR SELECT TO authenticated
  USING (
    public.is_workspace_member(workspace_id)
    OR (workspace_id IS NULL AND EXISTS (
      SELECT 1 FROM public.facebook_pages p
      WHERE p.id = recipient_opt_outs.facebook_page_id AND p.user_id = (SELECT auth.uid())
    ))
  );

-- ── 6. Violation report (NOTICE only — never fails the migration) ────────
-- Rows counted here are the ones a follow-up VALIDATE CONSTRAINT would
-- reject. Fix them (stamp the Page's workspace_id, or delete the row)
-- and then run §7.
DO $$
DECLARE
  v_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_count FROM public.automations a
    WHERE a.facebook_page_id IS NOT NULL AND a.workspace_id IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM public.facebook_pages p WHERE p.workspace_id = a.workspace_id AND p.id = a.facebook_page_id);
  RAISE NOTICE 'H-3 violations automations: %', v_count;
  SELECT COUNT(*) INTO v_count FROM public.contacts c
    WHERE c.facebook_page_id IS NOT NULL AND c.workspace_id IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM public.facebook_pages p WHERE p.workspace_id = c.workspace_id AND p.id = c.facebook_page_id);
  RAISE NOTICE 'H-3 violations contacts: %', v_count;
  SELECT COUNT(*) INTO v_count FROM public.dm_jobs j
    WHERE j.facebook_page_id IS NOT NULL AND j.workspace_id IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM public.facebook_pages p WHERE p.workspace_id = j.workspace_id AND p.id = j.facebook_page_id);
  RAISE NOTICE 'H-3 violations dm_jobs: %', v_count;
  SELECT COUNT(*) INTO v_count FROM public.dm_sent_log l
    WHERE l.facebook_page_id IS NOT NULL AND l.workspace_id IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM public.facebook_pages p WHERE p.workspace_id = l.workspace_id AND p.id = l.facebook_page_id);
  RAISE NOTICE 'H-3 violations dm_sent_log: %', v_count;
  SELECT COUNT(*) INTO v_count FROM public.automation_sessions s
    WHERE s.facebook_page_id IS NOT NULL AND s.workspace_id IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM public.facebook_pages p WHERE p.workspace_id = s.workspace_id AND p.id = s.facebook_page_id);
  RAISE NOTICE 'H-3 violations automation_sessions: %', v_count;
  SELECT COUNT(*) INTO v_count FROM public.dm_rate_events e
    WHERE e.facebook_page_id IS NOT NULL AND e.workspace_id IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM public.facebook_pages p WHERE p.workspace_id = e.workspace_id AND p.id = e.facebook_page_id);
  RAISE NOTICE 'H-3 violations dm_rate_events: %', v_count;
  SELECT COUNT(*) INTO v_count FROM public.recipient_opt_outs o
    WHERE o.facebook_page_id IS NOT NULL AND o.workspace_id IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM public.facebook_pages p WHERE p.workspace_id = o.workspace_id AND p.id = o.facebook_page_id);
  RAISE NOTICE 'H-3 violations recipient_opt_outs: %', v_count;
END $$;

-- ── 7. FOLLOW-UP (run manually once every §6 count is 0) ─────────────────
-- ALTER TABLE public.automations VALIDATE CONSTRAINT fk_automations_workspace_facebook_page;
-- ALTER TABLE public.contacts VALIDATE CONSTRAINT fk_contacts_workspace_facebook_page;
-- ALTER TABLE public.dm_jobs VALIDATE CONSTRAINT fk_dm_jobs_workspace_facebook_page;
-- ALTER TABLE public.dm_sent_log VALIDATE CONSTRAINT fk_dm_sent_log_workspace_facebook_page;
-- ALTER TABLE public.automation_sessions VALIDATE CONSTRAINT fk_automation_sessions_workspace_facebook_page;
-- ALTER TABLE public.dm_rate_events VALIDATE CONSTRAINT fk_dm_rate_events_workspace_facebook_page;
-- ALTER TABLE public.recipient_opt_outs VALIDATE CONSTRAINT fk_recipient_opt_outs_workspace_facebook_page;
