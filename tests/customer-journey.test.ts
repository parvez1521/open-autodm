/**
 * Phase 13 — customer journey tests.
 * Pins: the 18-step journey model, flag gating (signup disabled by
 * default, billing routes inert by default), prototype page rendering
 * under default flags, and the onboarding state machine's ordering.
 */
import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { transformSync } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

/**
 * The suite runs in node env with no JSX transform (vitest.config.ts), so
 * page .tsx files are transformed with esbuild (jsx: automatic) into a
 * temp module and really rendered with react-dom/server. This exercises
 * the actual page components, not copies of them.
 */
async function renderPage(relPath: string): Promise<string> {
  const src = fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
  const { code } = transformSync(src, { loader: 'tsx', jsx: 'automatic', format: 'esm', target: 'es2022' });
  // Written inside the project so vite/vitest resolves the @/ alias and
  // the pages' .ts lib imports exactly as the app build would.
  const tmpDir = path.resolve(process.cwd(), 'tests/.p13-tmp');
  fs.mkdirSync(tmpDir, { recursive: true });
  const name = `page-${Math.random().toString(36).slice(2)}.mjs`;
  fs.writeFileSync(path.join(tmpDir, name), code);
  try {
    const mod = (await import(`./.p13-tmp/${name}`)) as { default: React.ComponentType };
    return renderToStaticMarkup(React.createElement(mod.default));
  } finally {
    fs.unlinkSync(path.join(tmpDir, name));
  }
}

/** renderPage variant for components that take props (e.g. the
 * pricing client, whose checkoutLive boolean comes from the server
 * wrapper page). */
async function renderComponent(relPath: string, props: Record<string, unknown>): Promise<string> {
  const src = fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
  const { code } = transformSync(src, { loader: 'tsx', jsx: 'automatic', format: 'esm', target: 'es2022' });
  const tmpDir = path.resolve(process.cwd(), 'tests/.p13-tmp');
  fs.mkdirSync(tmpDir, { recursive: true });
  const name = `page-${Math.random().toString(36).slice(2)}.mjs`;
  fs.writeFileSync(path.join(tmpDir, name), code);
  try {
    const mod = (await import(`./.p13-tmp/${name}`)) as {
      default: React.ComponentType<Record<string, unknown>>;
    };
    return renderToStaticMarkup(React.createElement(mod.default, props));
  } finally {
    fs.unlinkSync(path.join(tmpDir, name));
  }
}
import {
  JOURNEY_STEPS,
  ONBOARDING_STEP_IDS,
  initialOnboardingState,
  nextOnboardingStep,
  completeOnboardingStep,
  isOnboardingComplete,
  isStepReachable,
} from '@/lib/tenancy/journey';
import { readSaasFlags, readBillingFlags, DEFAULT_SAAS_FLAGS } from '@/lib/billing/flags';

describe('journey model', () => {
  it('has exactly 18 steps in canonical order 1..18', () => {
    expect(JOURNEY_STEPS).toHaveLength(18);
    expect(JOURNEY_STEPS.map((s) => s.order)).toEqual(Array.from({ length: 18 }, (_, i) => i + 1));
    expect(new Set(JOURNEY_STEPS.map((s) => s.id)).size).toBe(18);
  });
  it('marks which steps exist today vs new', () => {
    const byId = new Map(JOURNEY_STEPS.map((s) => [s.id, s]));
    expect(byId.get('landing')!.availability).toBe('exists-today');
    expect(byId.get('first-automation')!.availability).toBe('exists-today');
    expect(byId.get('signup')!.availability).toBe('new-saas');
    expect(byId.get('pricing')!.availability).toBe('new-saas');
    expect(byId.get('checkout')!.availability).toBe('new-saas');
    expect(byId.get('instagram-connect')!.availability).toBe('partial-today');
  });
});

describe('flag gating', () => {
  it('signup flag defaults ON (owner decision 2026-11-30); entitlements now default ON too (P0 review C1)', () => {
    expect(DEFAULT_SAAS_FLAGS).toEqual({ publicSignupEnabled: true, entitlementsEnforced: true });
    expect(readSaasFlags({})).toEqual({ publicSignupEnabled: true, entitlementsEnforced: true });
    expect(readSaasFlags({ ENTITLEMENTS_ENFORCED: 'false' }).entitlementsEnforced).toBe(false);
    expect(readSaasFlags({ PUBLIC_SIGNUP_ENABLED: 'true' }).publicSignupEnabled).toBe(true);
    expect(readSaasFlags({ PUBLIC_SIGNUP_ENABLED: 'false' }).publicSignupEnabled).toBe(false);
  });
  it('flag-off (PUBLIC_SIGNUP_ENABLED=false): signup journey steps are unreachable', () => {
    const closed = { PUBLIC_SIGNUP_ENABLED: 'false' };
    expect(isStepReachable('signup', closed)).toBe(false);
    expect(isStepReachable('email-verification', closed)).toBe(false);
    expect(isStepReachable('workspace-creation', closed)).toBe(false);
    expect(isStepReachable('billing-dashboard', {})).toBe(false);
    expect(isStepReachable('checkout', {})).toBe(false);
    expect(isStepReachable('cancellation', {})).toBe(false);
  });
  it('flag-off: ungated steps stay reachable (landing, pricing, onboarding info)', () => {
    expect(isStepReachable('landing', {})).toBe(true);
    expect(isStepReachable('pricing', {})).toBe(true);
    expect(isStepReachable('meta-permissions-explained', {})).toBe(true);
  });
  it('checkout needs BOTH billing enabled and live mode', () => {
    expect(isStepReachable('checkout', { BILLING_ENABLED: 'true' })).toBe(false);
    expect(isStepReachable('checkout', { BILLING_ENABLED: 'true', PAYMENTS_LIVE_MODE: 'true' })).toBe(true);
    expect(readBillingFlags({ BILLING_ENABLED: 'true' }).billingEnabled).toBe(true);
  });
  it('signup is reachable by default (open signup) and closes only with PUBLIC_SIGNUP_ENABLED=false', () => {
    expect(isStepReachable('signup', {})).toBe(true);
    expect(isStepReachable('signup', { PUBLIC_SIGNUP_ENABLED: 'false' })).toBe(false);
  });
});

describe('prototype pages under default flags (signup open since 2026-11-30)', () => {
  it('signup page renders the form under default flags, with no disabled state', async () => {
    const html = await renderPage('src/app/(saas)/get-started/page.tsx');
    expect(html).toContain('signup-form');
    expect(html).not.toContain('signup-disabled');
    expect(html).not.toContain('Signup is not open yet');
  });
  it('billing page renders the inert state while BILLING_ENABLED is off', async () => {
    const html = await renderPage('src/app/(main)/billing/page.tsx');
    expect(html).toContain('billing-inert');
    expect(html).toContain('Billing is not enabled');
  });
  it('pricing page renders every catalogue plan at the owner-approved prices', async () => {
    // The route file is now a thin server wrapper (it computes the
    // checkoutLive gate from the billing flags); the harness renders
    // the client component it loads, with checkout CLOSED but the
    // trial AVAILABLE — the BILLING_ENABLED-on, PAYMENTS_LIVE_MODE-off
    // posture (trial startable, checkout not live).
    const html = await renderComponent('src/components/pricing/PricingClient.tsx', {
      checkoutLive: false,
      trialAvailable: true,
    });
    for (const id of ['free', 'starter', 'creator-pro', 'agency', 'enterprise']) {
      expect(html).toContain(`plan-${id}`);
    }
    // Round 5 (2026-11-08): the owner approved the prices, so the
    // DRAFT labelling is gone; Enterprise renders custom + Contact
    // Us instead of a figure, and the trial offer is on the page.
    expect(html).not.toContain('DRAFT');
    expect(html).not.toContain('draft-unapproved');
    // UPDATED 2026-11-09 (persona-QA fix 6): the word 'approved'
    // used to reach this page via the rendered catalogue-status
    // value in the internal attribution line; that line is removed
    // (see the fix-6 note below), so the status word no longer
    // appears in the render at all. The DRAFT-labelling assertions
    // above still pin the approved-prices posture.
    expect(html).not.toContain('approved');
    expect(html).toContain('₹299');
    // Owner instruction, 2026-11-08 ~19:38 IST: ONE currency per
    // visitor (the server render is the INR default — no $ figure
    // may appear alongside), monthly only (no annual text), Free
    // carries 1,000 auto DMs/month and the limited Studio (owner
    // decision, 2026-12-02 — reversing the 2026-11-09 removal of
    // all DM caps for the Free plan only; paid plans stay unlimited).
    expect(html).not.toContain('$5');
    expect(html).not.toContain('$9');
    expect(html).not.toContain('$15');
    expect(html).not.toContain('Annual');
    // Owner decision, 2026-12-02: Free shows its 1,000/month cap
    // ("1,000 auto DMs / month"); paid plans still read "Unlimited".
    expect(html).toContain('Unlimited auto DMs / month');
    expect(html).toContain('1,000 auto DMs / month');
    expect(html).toContain('Creator Studio (limited)');
    expect(html).toContain('Custom pricing');
    expect(html).toContain('For Business / Agency');
    expect(html).toContain('Contact us');
    expect(html).toContain('15-day free trial');
    // While checkout is closed, the header says so (the sentence is
    // gated on the server-side billing state — see the next test).
    expect(html).toContain('Checkout is being switched on');
  });
  it('pricing drops the "being switched on" note once checkout is live (2026-11-08 fix)', async () => {
    // The note was STATIC copy until this fix: it kept claiming no
    // plan could be purchased after the owner wired Cashfree and
    // turned the billing flags on. The server wrapper now passes
    // checkoutLive (BILLING_ENABLED + PAYMENTS_LIVE_MODE + a
    // configured provider — the checkout route's own gate) and the
    // sentence renders only while that gate is closed.
    const html = await renderComponent('src/components/pricing/PricingClient.tsx', {
      checkoutLive: true,
      trialAvailable: true,
    });
    expect(html).not.toContain('Checkout is being switched on');
    expect(html).not.toContain('no plan can be purchased');
    // UPDATED 2026-11-09 (persona-QA fix 6, owner-approved): the
    // catalogue attribution line ("Catalogue status: approved —
    // these prices were set by the owner… The hosted service
    // itself is in preparation…") was internal bookkeeping on a
    // public page and no longer renders in ANY state. The
    // checkout-honesty assertions above are unchanged.
    expect(html).not.toContain('Catalogue status');
    expect(html).not.toContain('these prices were set by the');
    for (const id of ['free', 'starter', 'creator-pro', 'agency', 'enterprise']) {
      expect(html).toContain(`plan-${id}`);
    }
  });
  it('pricing hides the trial offer when BILLING_ENABLED is off (P0 review C2, 2026-11-30)', async () => {
    // The trial route answers 503 BILLING_DISABLED in this state,
    // so the page must not advertise a trial or offer a trial
    // button — the "Start free trial" CTA becomes "Get started".
    const html = await renderComponent('src/components/pricing/PricingClient.tsx', {
      checkoutLive: false,
      trialAvailable: false,
    });
    expect(html).not.toContain('Starts with a 15-day free trial');
    expect(html).not.toContain('Start free trial');
    expect(html).toContain('Free trial opens once billing is switched on');
    expect(html).toContain('Opens with billing');
  });
  it('onboarding page renders the 4-step user guide in order (P0-8 rewrite, 2026-11-30)', async () => {
    // The P0 rewrite replaced the journey-checklist rendering with a
    // plain 4-step user guide, so this pins the guide's own titles in
    // order instead of the internal journey step titles.
    const html = await renderPage('src/app/(saas)/onboarding/page.tsx');
    const titles = [
      'Create your account',
      'Choose a plan',
      'Connect Instagram',
      'Turn on your first automation',
    ];
    const positions = titles.map((t) => html.indexOf(t));
    for (const p of positions) expect(p).toBeGreaterThanOrEqual(0);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });
});

describe('onboarding state machine', () => {
  it('starts at workspace-creation and is incomplete', () => {
    const s = initialOnboardingState();
    expect(nextOnboardingStep(s)).toBe('workspace-creation');
    expect(isOnboardingComplete(s)).toBe(false);
  });
  it('advances strictly in order; out-of-order completion is rejected', () => {
    let s = initialOnboardingState();
    const early = completeOnboardingStep(s, 'instagram-connect');
    expect(early.advanced).toBe(false);
    expect(early.state.completed).toEqual([]);
    for (const id of ONBOARDING_STEP_IDS) {
      const r = completeOnboardingStep(s, id);
      expect(r.advanced, id).toBe(true);
      s = r.state;
    }
    expect(isOnboardingComplete(s)).toBe(true);
    expect(nextOnboardingStep(s)).toBeNull();
  });
  it('re-completing a step and unknown steps are no-ops', () => {
    const s = completeOnboardingStep(initialOnboardingState(), 'workspace-creation').state;
    expect(completeOnboardingStep(s, 'workspace-creation').advanced).toBe(false);
    expect(completeOnboardingStep(s, 'checkout').advanced).toBe(false); // not an onboarding step
  });
});
