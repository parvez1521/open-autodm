/**
 * Phase 13 — entitlement service tests.
 * Pins: plan resolution (incl. Free default for missing/unknown/inactive),
 * every capped limit dimension at/over limit, log-only mode still computes,
 * catalogue-driven limit changes take effect without code change.
 * (DMs are capped at 1,000/month on Free since the owner's 2026-12-02
 * decision — reversing the 2026-11-09 removal for Free only — and
 * unlimited on paid plans; pinned in their own describe.)
 */
import { describe, it, expect } from 'vitest';
import {
  resolveEntitlement,
  checkEntitlement,
  evaluateAllEntitlements,
  type WorkspaceSubscription,
} from '@/lib/entitlements/service';
import { getPlan } from '@/lib/billing/catalogue';
import type { SaasFlags } from '@/lib/billing/flags';

const ENFORCED: SaasFlags = { publicSignupEnabled: false, entitlementsEnforced: true };
const LOG_ONLY: SaasFlags = { publicSignupEnabled: false, entitlementsEnforced: false };

const active = (planId: string): WorkspaceSubscription => ({ workspaceId: 'ws-1', planId, status: 'active' });

describe('entitlements: plan resolution', () => {
  it('resolves an active paid subscription to its catalogue plan', () => {
    const r = resolveEntitlement(active('creator-pro'));
    expect(r.plan.id).toBe('creator-pro');
    expect(r.resolution).toBe('active-subscription');
    expect(r.dataRetentionDays).toBe(getPlan('creator-pro').dataRetentionDays);
    expect(r.supportLevel).toBe(getPlan('creator-pro').supportLevel);
  });
  it('resolves a trialing subscription to its plan', () => {
    const r = resolveEntitlement({ workspaceId: 'ws-1', planId: 'starter', status: 'trialing' });
    expect(r.plan.id).toBe('starter');
    expect(r.resolution).toBe('trialing-subscription');
  });
  it('missing subscription ⇒ Free default (DMs capped at 1,000/month there — owner, 2026-12-02)', () => {
    for (const sub of [null, undefined, { workspaceId: 'w', planId: null, status: null }] as const) {
      const r = resolveEntitlement(sub as never);
      expect(r.plan.id).toBe('free');
      expect(r.resolution).toBe('free-default-no-subscription');
      expect(r.plan.limits.dmsPerMonth).toBe(getPlan('free').limits.dmsPerMonth);
      // Owner decision, 2026-12-02: the Free default's DM limit is
      // 1,000/month — resolution to Free DOES cap DM volume again
      // (reversing the 2026-11-09 removal for Free only).
      expect(r.plan.limits.dmsPerMonth).toBe(1000);
    }
  });
  it('unknown plan id ⇒ Free default', () => {
    const r = resolveEntitlement(active('platinum-ultra'));
    expect(r.plan.id).toBe('free');
    expect(r.resolution).toBe('free-default-unknown-plan');
  });
  it('cancelled / expired / past_due / paused / incomplete ⇒ Free default', () => {
    for (const status of ['cancelled', 'expired', 'past_due', 'paused', 'incomplete'] as const) {
      const r = resolveEntitlement({ workspaceId: 'ws-1', planId: 'agency', status });
      expect(r.plan.id, status).toBe('free');
      expect(r.resolution).toBe('free-default-inactive-subscription');
    }
  });
});

describe('entitlements: limit dimensions', () => {
  const free = getPlan('free');
  const cases: { dimension: Parameters<typeof checkEntitlement>[1]; usage: Record<string, number>; limit: number }[] = [
    { dimension: 'instagramAccounts', usage: { instagramAccounts: free.limits.instagramAccounts }, limit: free.limits.instagramAccounts },
    // dmsPerMonth is NOT in this loop: its limit differs by plan
    // (Free 1,000/month since 2026-12-02, null/unlimited on paid
    // plans), so it cannot share the single Free-limit loop — it
    // has its own describe below. activeAutomations stays out
    // because it is null (unlimited) on every plan since the
    // owner's 2026-11-10 decision, so there is no at-limit state
    // to pin here.
    { dimension: 'aiDrafting', usage: { aiDraftingThisMonth: free.limits.aiDraftingGenerationsPerMonth }, limit: free.limits.aiDraftingGenerationsPerMonth },
    { dimension: 'scriptWriter', usage: { scriptWriterThisMonth: free.limits.scriptWriterGenerationsPerMonth }, limit: free.limits.scriptWriterGenerationsPerMonth },
    { dimension: 'teamSeats', usage: { teamSeatsUsed: free.limits.teamSeats }, limit: free.limits.teamSeats },
    { dimension: 'followUpsPerMonth', usage: { followUpsThisMonth: free.limits.followUpsPerMonth }, limit: free.limits.followUpsPerMonth },
    { dimension: 'workspaces', usage: { workspacesOwned: free.limits.workspaces }, limit: free.limits.workspaces },
  ];
  for (const c of cases) {
    it(`${c.dimension}: at limit blocks one more; one below allows`, () => {
      const atLimit = checkEntitlement(null, c.dimension, c.usage, { flags: ENFORCED });
      expect(atLimit.limit).toBe(c.limit);
      expect(atLimit.allowed).toBe(false);
      expect(atLimit.effectiveAllowed).toBe(false);
      const belowKey = Object.keys(c.usage)[0]!;
      const below = checkEntitlement(null, c.dimension, { [belowKey]: c.limit - 1 }, { flags: ENFORCED });
      expect(below.allowed).toBe(true);
      expect(below.reason).toBe('within-limit');
    });
    it(`${c.dimension}: over limit reports over/at-limit reason with limit+used`, () => {
      const belowKey = Object.keys(c.usage)[0]!;
      const over = checkEntitlement(null, c.dimension, { [belowKey]: c.limit + 5 }, { flags: ENFORCED });
      expect(over.allowed).toBe(false);
      expect(over.used).toBe(c.limit + 5);
      expect(over.limit).toBe(c.limit);
    });
  }
  it('paid plan DM check: unlimited there too (owner, 2026-11-09)', () => {
    const r = checkEntitlement(active('agency'), 'dmsPerMonth', { dmsThisMonth: 1000 }, { flags: ENFORCED });
    expect(r.allowed).toBe(true);
    expect(r.limit).toBeNull();
    expect(r.planId).toBe('agency');
  });
  it('requested > 1 is accounted (batch connect)', () => {
    const r = checkEntitlement(active('creator-pro'), 'instagramAccounts', { instagramAccounts: 2 }, { requested: 2, flags: ENFORCED });
    expect(r.allowed).toBe(false); // 2 used + 2 requested > 3 limit
  });
});

describe('entitlements: automations are unlimited (owner decision, 2026-11-10)', () => {
  it('no automation count blocks a workspace — Free default, ENFORCED mode', () => {
    const r = checkEntitlement(null, 'activeAutomations', { activeAutomations: 999_999 }, { flags: ENFORCED });
    expect(r.limit).toBeNull();
    expect(r.allowed).toBe(true);
    expect(r.effectiveAllowed).toBe(true);
    expect(r.reason).toBe('within-limit');
  });
  it('no automation count blocks a workspace — paid plan, ENFORCED mode', () => {
    const r = checkEntitlement(active('starter'), 'activeAutomations', { activeAutomations: 999_999 }, { flags: ENFORCED });
    expect(r.limit).toBeNull();
    expect(r.allowed).toBe(true);
    expect(r.effectiveAllowed).toBe(true);
  });
  it('evaluateAll reports the automations check as unlimited + allowed at extreme usage', () => {
    const { checks } = evaluateAllEntitlements(null, { activeAutomations: 999_999 }, { flags: ENFORCED });
    const auto = checks.find((c) => c.dimension === 'activeAutomations');
    expect(auto?.limit).toBeNull();
    expect(auto?.allowed).toBe(true);
    expect(auto?.effectiveAllowed).toBe(true);
  });
});

describe('entitlements: DMs capped at 1,000/month on Free, unlimited on paid plans (owner, 2026-12-02)', () => {
  it('Free default at 999 used allows one more (999 + 1 <= 1,000)', () => {
    const r = checkEntitlement(null, 'dmsPerMonth', { dmsThisMonth: 999 }, { flags: ENFORCED });
    expect(r.limit).toBe(1000);
    expect(r.allowed).toBe(true);
    expect(r.effectiveAllowed).toBe(true);
    expect(r.reason).toBe('within-limit');
  });
  it('Free default at exactly 1,000 used blocks one more (at-limit)', () => {
    const r = checkEntitlement(null, 'dmsPerMonth', { dmsThisMonth: 1000 }, { flags: ENFORCED });
    expect(r.limit).toBe(1000);
    expect(r.allowed).toBe(false);
    expect(r.effectiveAllowed).toBe(false);
    expect(r.reason).toBe('at-limit');
    expect(r.used).toBe(1000);
  });
  it('Free default over 1,000 used blocks (already past the cap)', () => {
    const r = checkEntitlement(null, 'dmsPerMonth', { dmsThisMonth: 1001 }, { flags: ENFORCED });
    expect(r.limit).toBe(1000);
    expect(r.allowed).toBe(false);
    // Service reason rule: blocked + used >= limit ⇒ 'at-limit'
    // ('over-limit' is only for used < limit with requested > 1).
    expect(r.reason).toBe('at-limit');
    expect(r.used).toBe(1001);
  });
  it('no DM volume blocks a workspace — paid plan, ENFORCED mode', () => {
    const r = checkEntitlement(active('starter'), 'dmsPerMonth', { dmsThisMonth: 999_999_999 }, { flags: ENFORCED });
    expect(r.limit).toBeNull();
    expect(r.allowed).toBe(true);
    expect(r.effectiveAllowed).toBe(true);
  });
  it('evaluateAll reports the DM check as capped + blocked on Free at the cap', () => {
    const { checks } = evaluateAllEntitlements(null, { dmsThisMonth: 1000 }, { flags: ENFORCED });
    const dm = checks.find((c) => c.dimension === 'dmsPerMonth');
    expect(dm?.limit).toBe(1000);
    expect(dm?.allowed).toBe(false);
    expect(dm?.effectiveAllowed).toBe(false);
  });
  it('owner-free comp bypasses the cap (owner, 2026-11-15)', () => {
    const r = checkEntitlement(null, 'dmsPerMonth', { dmsThisMonth: 999_999 }, { flags: ENFORCED, ownerFree: true });
    expect(r.limit).toBeNull();
    expect(r.allowed).toBe(true);
    expect(r.effectiveAllowed).toBe(true);
  });
});

describe('entitlements: log-only mode', () => {
  // These two pins exercise the block path, so they use a dimension
  // that is still capped (instagramAccounts: Free 1). A DM check
  // computes "blocked" the same way on Free since 2026-12-02
  // (1,000/month cap); paid plans stay unlimited.
  it('ENTITLEMENTS_ENFORCED=false still COMPUTES the decision but passes through', () => {
    const r = checkEntitlement(null, 'instagramAccounts', { instagramAccounts: 999999 }, { flags: LOG_ONLY });
    expect(r.allowed).toBe(false); // computed honestly
    expect(r.enforced).toBe(false);
    expect(r.effectiveAllowed).toBe(true); // pass-through
    expect(r.limit).toBe(getPlan('free').limits.instagramAccounts);
  });
  it('flipping the flag changes effectiveAllowed without changing the computed decision', () => {
    const usage = { instagramAccounts: 999999 };
    const off = checkEntitlement(null, 'instagramAccounts', usage, { flags: LOG_ONLY });
    const on = checkEntitlement(null, 'instagramAccounts', usage, { flags: ENFORCED });
    expect(off.allowed).toBe(on.allowed);
    expect(off.effectiveAllowed).toBe(true);
    expect(on.effectiveAllowed).toBe(false);
  });
  it('evaluateAll covers all eight dimensions', () => {
    const { checks, resolved } = evaluateAllEntitlements(active('starter'), {}, { flags: LOG_ONLY });
    expect(resolved.plan.id).toBe('starter');
    expect(checks).toHaveLength(8);
  });
});

describe('entitlements: catalogue-driven limits', () => {
  it('a catalogue limit change takes effect with no service code change', async () => {
    // The service reads getPlan() at call time; mutating the catalogue
    // object (as an owner-approved catalogue edit would) is immediately
    // reflected. Restored in finally so other tests are unaffected.
    // Owner decision, 2026-12-02: the Free catalogue value is now
    // 1,000 (not null) — this test temporarily sets a smaller cap of
    // 7, proving the service reads the catalogue live, either way.
    const plan = getPlan('free') as { limits: { dmsPerMonth: number | null } };
    const original = plan.limits.dmsPerMonth;
    try {
      plan.limits.dmsPerMonth = 7;
      const r = checkEntitlement(null, 'dmsPerMonth', { dmsThisMonth: 7 }, { flags: ENFORCED });
      expect(r.limit).toBe(7);
      expect(r.allowed).toBe(false);
    } finally {
      plan.limits.dmsPerMonth = original;
    }
    const after = checkEntitlement(null, 'dmsPerMonth', { dmsThisMonth: 7 }, { flags: ENFORCED });
    expect(after.limit).toBe(original);
    expect(after.allowed).toBe(true);
  });
});

// ── Period lapse (Bug 1 fix, owner-approved 2026-11-09) ───────────
// Payments are one-time orders with NO autopay: once the recorded
// current_period_end passes, the paid plan stops granting until a
// renewal payment writes a later end. Before this fix, resolution
// granted on status='active' alone (public-readiness-audit.md Bug 1:
// "paid plans never expire").
describe('entitlements: period lapse (Bug 1, 2026-11-09)', () => {
  const NOW = new Date('2026-11-09T10:00:00Z');
  const PAST = '2026-11-08T10:00:00Z';
  const FUTURE = '2026-12-09T10:00:00Z';

  it('active + period end in the past ⇒ Free with resolution free-default-period-ended', () => {
    const r = resolveEntitlement(
      { workspaceId: 'ws-1', planId: 'creator-pro', status: 'active', currentPeriodEnd: PAST },
      NOW,
    );
    expect(r.plan.id).toBe('free');
    expect(r.resolution).toBe('free-default-period-ended');
    expect(r.entitled).toBe(true);
  });

  it('active + period end in the future ⇒ paid plan still grants', () => {
    const r = resolveEntitlement(
      { workspaceId: 'ws-1', planId: 'creator-pro', status: 'active', currentPeriodEnd: FUTURE },
      NOW,
    );
    expect(r.plan.id).toBe('creator-pro');
    expect(r.resolution).toBe('active-subscription');
  });

  it('active + no recorded period end ⇒ paid plan still grants (no lapse evidence — pre-fix behaviour)', () => {
    const withNull = resolveEntitlement(
      { workspaceId: 'ws-1', planId: 'creator-pro', status: 'active', currentPeriodEnd: null },
      NOW,
    );
    expect(withNull.plan.id).toBe('creator-pro');
    const omitted = resolveEntitlement({ workspaceId: 'ws-1', planId: 'creator-pro', status: 'active' }, NOW);
    expect(omitted.plan.id).toBe('creator-pro');
  });

  it('active + unparseable period end ⇒ paid plan still grants (never strip on bad evidence)', () => {
    const r = resolveEntitlement(
      { workspaceId: 'ws-1', planId: 'creator-pro', status: 'active', currentPeriodEnd: 'not-a-date' },
      NOW,
    );
    expect(r.plan.id).toBe('creator-pro');
  });

  it('trialing + current period end in the past ⇒ Free (period ended)', () => {
    const r = resolveEntitlement(
      { workspaceId: 'ws-1', planId: 'starter', status: 'trialing', currentPeriodEnd: PAST },
      NOW,
    );
    expect(r.plan.id).toBe('free');
    expect(r.resolution).toBe('free-default-period-ended');
  });

  it('checkEntitlement honours the lapse: usage over the FREE limit blocks once the paid period has ended', () => {
    const lapsed = { workspaceId: 'ws-1', planId: 'creator-pro', status: 'active' as const, currentPeriodEnd: PAST };
    const live = { ...lapsed, currentPeriodEnd: FUTURE };
    // creator-pro allows 3 Instagram accounts; Free allows 1. At 2 used:
    expect(
      checkEntitlement(live, 'instagramAccounts', { instagramAccounts: 2 }, { flags: ENFORCED, now: NOW }).allowed,
    ).toBe(true);
    const blocked = checkEntitlement(lapsed, 'instagramAccounts', { instagramAccounts: 2 }, { flags: ENFORCED, now: NOW });
    expect(blocked.planId).toBe('free');
    expect(blocked.allowed).toBe(false);
    expect(blocked.limit).toBe(getPlan('free').limits.instagramAccounts);
  });
});
