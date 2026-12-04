/**
 * P0 readiness (owner decisions, 2026-11-30) — source-level pins.
 *
 * These tests do not render pages or touch the network; they assert
 * the branch's copy, flags and routes match the owner's five
 * decisions. They exist so the P0 state survives future edits:
 *  - P0-1 signup OPEN (PUBLIC_SIGNUP_ENABLED defaults ON)
 *  - P0-2 checkout gate follows the live flags (billing-copy
 *    audit, 2026-12-02 — supersedes the 2026-11-30 "still being
 *    switched on" pin: checkout IS live now, so the homepage
 *    must say so in SSR and keep the switched-on copy only for
 *    the closed gate)
 *  - P0-3 Meta app is OpenDM's own (FAQ + onboarding + login)
 *  - P0-4 /refund exists, linked from footers; /privacy redirects
 *  - P0-5 LIVE (2026-12-03): support@opendm.in is the public
 *    contact email — mailbox verified receiving (Cloudflare Email
 *    Routing) — and the old Gmail appears nowhere in src
 *  - Trial is 30 days (TRIAL_DAYS), no 15-day copy remains
 *  - P0-9 app.opendm.in redirects to opendm.in (middleware)
 *  - P0-10 no open-source / self-hosted wording in customer-facing src
 */
import { describe, it, expect } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { TRIAL_DAYS, SELECTED_TRIAL_OPTION_ID } from '@/lib/billing/catalogue';
import { DEFAULT_SAAS_FLAGS, readSaasFlags } from '@/lib/billing/flags';

const SRC = path.join(process.cwd(), 'src');

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), 'utf8');
}

function collectSrcFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...collectSrcFiles(full));
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full);
  }
  return out;
}

describe('P0-1 signup is open', () => {
  it('PUBLIC_SIGNUP_ENABLED defaults ON', () => {
    expect(DEFAULT_SAAS_FLAGS.publicSignupEnabled).toBe(true);
    expect(readSaasFlags({}).publicSignupEnabled).toBe(true);
    expect(readSaasFlags({ PUBLIC_SIGNUP_ENABLED: 'false' }).publicSignupEnabled).toBe(false);
  });
  it('homepage has no waitlist and points Get started at /get-started', () => {
    const page = read('src/components/home/LandingPage.tsx');
    expect(page).not.toMatch(/waitlist/i);
    expect(page).not.toMatch(/invite-only/i);
    expect(page).toContain('Create your free account');
    expect(page).toContain('href="/get-started"');
  });
  it('privacy policy states public registration', () => {
    expect(read('src/app/privacy-policy/page.tsx')).toContain('Anyone may register publicly');
  });
});

describe('P0-2 checkout gate follows the live flags (billing-copy audit, 2026-12-02)', () => {
  it('homepage server wrapper reads the billing flags and passes them to the landing component', () => {
    // The wrapper is the pricing page's pattern: it reads the
    // SAME state the checkout route enforces and passes
    // checkoutLive / trialAvailable down, so the SSR HTML
    // already carries the live wording. force-dynamic keeps the
    // flags a request-time read on the worker — a static
    // prerender would bake the closed gate in, because the
    // build box has no BILLING_ENABLED set.
    const wrapper = read('src/app/page.tsx');
    expect(wrapper).toContain('readBillingFlags');
    expect(wrapper).toContain('resolveActiveBillingProvider');
    expect(wrapper).toContain('checkoutLive');
    expect(wrapper).toContain('trialAvailable');
    expect(wrapper).toContain('force-dynamic');
    expect(wrapper).toContain('LandingPage');
  });
  it('landing pricing intro carries both variants, gated on checkoutLive', () => {
    // The live variant renders while checkout is live; the
    // switched-on variants render ONLY while the gate is closed
    // (checkoutLive false, or trialAvailable-only). The old
    // null-until-fetch fallback is gone: the initial state comes
    // from the server-passed props, never null.
    const page = read('src/components/home/LandingPage.tsx');
    expect(page).toContain('Checkout is live');
    expect(page).toContain('Checkout is being switched on');
    expect(page).toContain('checkoutLive');
    expect(page).not.toContain('Checkout is live, and you can pay securely');
  });
  it('homepage FAQ answer is gated the same way, and its JSON-LD is built from the gated list', () => {
    const faq = read('src/components/home/FaqSection.tsx');
    expect(faq).toContain('getFaqs');
    expect(faq).toContain('FREE_FAQ_ANSWER_LIVE');
    expect(faq).toContain('FREE_FAQ_ANSWER_GATED');
    const page = read('src/components/home/LandingPage.tsx');
    expect(page).toContain('faqPageJsonLd(getFaqs(');
    expect(page).toContain('FaqSection checkoutLive=');
  });
  it('pricing page keeps the switched-on banner while checkout is closed', () => {
    expect(read('src/components/pricing/PricingClient.tsx')).toContain('Checkout is being switched on');
  });
});

describe('P0-3 Meta app is OpenDM\u2019s own', () => {
  it('FAQ answers No and lists exactly three permissions', () => {
    const faq = read('src/components/home/FaqSection.tsx');
    expect(faq).toContain("No. OpenDM runs on OpenDM's own Meta app");
    expect(faq).toContain('exactly three Instagram permissions');
    expect(faq).not.toContain('runs on your own Meta app');
  });
  it('onboarding names OpenDM\u2019s own Meta app and the three permissions', () => {
    const page = read('src/app/(saas)/onboarding/page.tsx');
    expect(page).toContain("OpenDM's own Meta app");
    expect(page).toContain('basic profile access, managing messages and managing comments');
    expect(page).not.toMatch(/PUBLIC_SIGNUP_ENABLED|RPC|migration|owner directive/i);
  });
});

describe('P0-4 refund page', () => {
  it('/refund exists, states email cancellation, and is linked from footers', () => {
    expect(fs.existsSync(path.join(process.cwd(), 'src/app/refund/page.tsx'))).toBe(true);
    const refund = read('src/app/refund/page.tsx');
    expect(refund).toContain('How to cancel a paid plan');
    // P0-5 LIVE (2026-12-03): the mailbox is verified, so the
    // refund page uses the live support address.
    expect(refund).toContain('support@opendm.in');
    expect(read('src/components/home/LandingPage.tsx')).toContain('href="/refund"');
    expect(read('src/components/legal/LegalLayout.tsx')).toContain("href: '/refund'");
  });
  it('/privacy redirects to /privacy-policy', () => {
    const config = read('next.config.ts');
    expect(config).toContain('source: "/privacy"');
    expect(config).toContain('destination: "/privacy-policy"');
  });
});

describe('P0-5 support email LIVE (mailbox verified 2026-12-03)', () => {
  it('support@opendm.in is the contact email in src, old Gmail nowhere', () => {
    for (const file of collectSrcFiles(SRC)) {
      expect(fs.readFileSync(file, 'utf8')).not.toContain('work.techhacksai@gmail.com');
    }
    expect(read('src/components/dashboard/SessionFooter.tsx')).toContain('SUPPORT_EMAIL = "support@opendm.in"');
    expect(read('src/app/support/page.tsx')).toContain('mailto:support@opendm.in');
  });
});

describe('15-day trial', () => {
  it('TRIAL_DAYS is 15 with the no-card auto-downgrade option', () => {
    expect(TRIAL_DAYS).toBe(15);
    expect(SELECTED_TRIAL_OPTION_ID).toBe('15d-no-card-then-checkout-auto-downgrade-to-free');
  });
  it('no 30-day trial copy remains in src', () => {
    for (const file of collectSrcFiles(SRC)) {
      const src = fs.readFileSync(file, 'utf8');
      expect(src).not.toMatch(/30-day free trial|30 days free/);
    }
  });
});

describe('P0-9 app.opendm.in retires to opendm.in', () => {
  it('middleware 301-redirects the old host, preserving path', () => {
    const mw = read('src/middleware.ts');
    expect(mw).toContain("request.nextUrl.hostname === 'app.opendm.in'");
    expect(mw).toContain("new URL(request.nextUrl.pathname + request.nextUrl.search, 'https://opendm.in')");
    expect(mw).toContain('301');
  });
});

describe('P0-10 no open-source / self-hosted customer-facing copy', () => {
  it('no open-source wording in src; self-hosted only in code comments', () => {
    for (const file of collectSrcFiles(SRC)) {
      const src = fs.readFileSync(file, 'utf8');
      expect(src).not.toMatch(/open-source/i);
      const selfHosted = src.match(/self-hosted/gi) ?? [];
      // The only allowed hits are code comments, never rendered copy.
      for (const line of src.split('\n')) {
        if (/self-hosted/i.test(line)) expect(line.trim().startsWith('*') || line.trim().startsWith('//')).toBe(true);
      }
      expect(selfHosted.length).toBeLessThanOrEqual(1);
    }
  });
});

describe('P0 review fixes (2026-11-30)', () => {
  it('C1: entitlements are ENFORCED by default for the hosted service', () => {
    expect(DEFAULT_SAAS_FLAGS.entitlementsEnforced).toBe(true);
    expect(readSaasFlags({}).entitlementsEnforced).toBe(true);
    expect(readSaasFlags({ ENTITLEMENTS_ENFORCED: 'false' }).entitlementsEnforced).toBe(false);
  });
  it('C2: pricing gates the trial on a server-computed trialAvailable (BILLING_ENABLED)', () => {
    const wrapper = read('src/app/(saas)/pricing/page.tsx');
    expect(wrapper).toContain('trialAvailable');
    expect(wrapper).toContain('flags.billingEnabled');
    const client = read('src/components/pricing/PricingClient.tsx');
    expect(client).toContain('trialAvailable');
    expect(client).toContain('Free trial opens once billing is switched on');
  });
  it('C2: homepage intro is flag-driven from /api/public/site-state', () => {
    expect(fs.existsSync(path.join(process.cwd(), 'src/app/api/public/site-state/route.ts'))).toBe(true);
    const route = read('src/app/api/public/site-state/route.ts');
    expect(route).toContain('trialAvailable');
    expect(route).toContain('checkoutLive');
    expect(read('src/components/home/LandingPage.tsx')).toContain('/api/public/site-state');
  });
  it('C3: retired-host redirect runs before getUser and covers /auth/callback', () => {
    const mw = read('src/middleware.ts');
    const hostCheck = mw.indexOf("hostname === 'app.opendm.in'");
    const getUser = mw.indexOf('await supabase.auth.getUser()');
    expect(hostCheck).toBeGreaterThan(-1);
    expect(getUser).toBeGreaterThan(-1);
    expect(hostCheck).toBeLessThan(getUser);
    expect(mw).not.toContain('|auth/');
  });
  it('H1: Terms has a billing/trial/refund section and no MIT boilerplate', () => {
    const terms = read('src/app/terms/page.tsx');
    expect(terms).toContain('6. Plans, Free Trial, Billing');
    expect(terms).toContain('15-day free trial');
    expect(terms).toContain('never charged');
    expect(terms).toContain('November 30, 2026');
    expect(terms).not.toContain('THE SOFTWARE IS PROVIDED');
    expect(terms).not.toContain('AUTHORS, OPERATORS, OR COPYRIGHT HOLDERS');
  });
  it('H4: /refund states cancellation takes effect at the end of the paid period', () => {
    expect(read('src/app/refund/page.tsx')).toContain('end of your');
    expect(read('src/app/refund/page.tsx')).toContain('current paid period');
  });
  it('M1: get-started closed render names no flag and no invite', () => {
    const page = read('src/app/(saas)/get-started/page.tsx');
    const closed = page.slice(page.indexOf('signup-disabled'));
    expect(closed).not.toContain('PUBLIC_SIGNUP_ENABLED');
    expect(closed).not.toMatch(/invit/i);
  });
});
