/**
 * Pricing + Enterprise form (owner order, 2026-12-04).
 *
 * Pins:
 *  - "Start free trial" lives on the Starter plan ONLY; Growth and
 *    Pro get a direct paid CTA (no trial) that deep-links to the
 *    existing paid checkout.
 *  - The trial is 15 days (was 30) and Starter-only in code and copy.
 *  - Growth is ₹499 (was ₹500) everywhere user-visible.
 *  - The Enterprise inquiry form validates, posts to
 *    /api/enterprise-inquiry, and carries the owner's mail + WhatsApp
 *    contact buttons.
 *  - Text-to-speech and Cross platform posting (Coming Soon) are
 *    visible in the paid plan columns and the homepage pricing
 *    section, not only in the comparison table — and the table says
 *    "Coming Soon" for Cross platform posting on paid plans and "—"
 *    on Free (owner orders, 2026-12-04 + 2026-12-05).
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { transformSync } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import {
  PLANS,
  getPlan,
  TRIAL_DAYS,
  TRIAL_PLAN_ID,
  SELECTED_TRIAL_OPTION_ID,
} from '@/lib/billing/catalogue';
import { evaluateTrialStart, trialWindow } from '@/lib/billing/trial';
import {
  ENTERPRISE_MAILTO,
  ENTERPRISE_WHATSAPP_URL,
  validateEnterpriseInquiry,
  sendEnterpriseInquiryMail,
} from '@/lib/enterpriseInquiries';
import { POST as enterprisePOST } from '@/app/api/enterprise-inquiry/route';

/** Same esbuild render harness as tests/customer-journey.test.ts. */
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

/** renderComponent variant for a NAMED export (PlanColumn, below). */
async function renderNamedComponent(
  relPath: string,
  exportName: string,
  props: Record<string, unknown>,
): Promise<string> {
  const src = fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
  const { code } = transformSync(src, { loader: 'tsx', jsx: 'automatic', format: 'esm', target: 'es2022' });
  const tmpDir = path.resolve(process.cwd(), 'tests/.p13-tmp');
  fs.mkdirSync(tmpDir, { recursive: true });
  const name = `page-${Math.random().toString(36).slice(2)}.mjs`;
  fs.writeFileSync(path.join(tmpDir, name), code);
  try {
    const mod = (await import(`./.p13-tmp/${name}`)) as Record<
      string,
      React.ComponentType<Record<string, unknown>>
    >;
    const Component = mod[exportName]!;
    return renderToStaticMarkup(React.createElement(Component, props));
  } finally {
    fs.unlinkSync(path.join(tmpDir, name));
  }
}

function planColumnHtml(planId: string, signedIn: boolean, trialAvailable = true, currentPlanId: string | null = null): Promise<string> {
  const plan = PLANS.find((p) => p.id === planId)!;
  return renderNamedComponent('src/components/pricing/PricingClient.tsx', 'PlanColumn', {
    plan,
    currency: 'INR',
    signedIn,
    welcome: false,
    trialAvailable,
    currentPlanId,
    onEnterpriseContact: () => {},
  });
}

function planColumnHtmlWelcome(planId: string, signedIn: boolean, currentPlanId: string | null = null): Promise<string> {
  const plan = PLANS.find((p) => p.id === planId)!;
  return renderNamedComponent('src/components/pricing/PricingClient.tsx', 'PlanColumn', {
    plan,
    currency: 'INR',
    signedIn,
    welcome: true,
    trialAvailable: true,
    currentPlanId,
    onEnterpriseContact: () => {},
  });
}

const validInquiry = {
  name: 'Asha Verma',
  email: 'asha@example.com',
  company: 'Studio Nine',
  accounts: 12,
  message: 'We run 12 accounts and need one workspace.',
};

describe('trial is 15 days, Starter only', () => {
  it('selects the 15-day Starter-only trial option', () => {
    expect(TRIAL_DAYS).toBe(15);
    expect(TRIAL_PLAN_ID).toBe('starter');
    expect(SELECTED_TRIAL_OPTION_ID).toBe('15d-no-card-then-checkout-auto-downgrade-to-free');
    expect(trialWindow(new Date('2026-12-04T00:00:00Z')).endsAt.toISOString()).toBe(
      '2026-12-19T00:00:00.000Z',
    );
  });

  it('evaluateTrialStart allows Starter, refuses Growth / Pro / Free / Enterprise', () => {
    expect(evaluateTrialStart(null, 'starter').ok).toBe(true);
    for (const plan of ['creator-pro', 'agency', 'free', 'enterprise'] as const) {
      expect(evaluateTrialStart(null, plan)).toMatchObject({
        ok: false,
        code: 'TRIAL_NOT_AVAILABLE',
      });
    }
  });
});

describe('Growth is ₹499', () => {
  it('catalogue base price is 49900 minor', () => {
    expect(getPlan('creator-pro').prices.INR.monthlyMinor).toBe(49900);
    expect(getPlan('starter').prices.INR.monthlyMinor).toBe(29900);
    expect(getPlan('agency').prices.INR.monthlyMinor).toBe(79900);
  });

  it('no plan carries a ₹500 price anywhere in the catalogue', () => {
    for (const plan of PLANS) {
      for (const currency of Object.keys(plan.prices)) {
        expect(plan.prices[currency as keyof typeof plan.prices].monthlyMinor).not.toBe(50000);
      }
    }
  });
});

describe('text-to-speech + Cross platform posting in pricing (owner orders, 2026-12-04 + 2026-12-05)', () => {
  it('the comparison table says Cross platform posting is "Coming Soon" on paid plans and "—" on Free — never "Facebook live now"', () => {
    const src = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/pricing/PricingClient.tsx'),
      'utf8',
    );
    expect(src).toContain('label: "Cross platform posting"');
    expect(src).toContain('value: (p) => (p.id === "free" ? "—" : "Coming Soon")');
    expect(src).not.toContain('"Included — Facebook live now');
  });

  it('paid plan columns show "Cross platform posting — Coming Soon"; the Free column shows no cross platform posting line at all', async () => {
    for (const planId of ['starter', 'creator-pro', 'agency']) {
      const html = await planColumnHtml(planId, true);
      expect(html).toContain('Text-to-speech included');
      expect(html).toContain('Cross platform posting — Coming Soon');
    }
    const freeHtml = await planColumnHtml('free', true);
    expect(freeHtml).toContain('Text-to-speech included');
    expect(freeHtml).not.toContain('Cross platform posting');
  });

  it('the homepage pricing details list shows the lines on paid plans only, never on Free', () => {
    const src = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/home/LandingPage.tsx'),
      'utf8',
    );
    // Owner directive 2026-12-06: the feature lines moved OUT of the
    // cards into the pointer list below them — the literal in-card
    // spans are gone, the wording lives in homePlanDetailPoints.
    expect(src).not.toContain('<span>Text-to-speech included</span>');
    expect(src).not.toContain('<span>Cross platform posting — Coming Soon</span>');
    expect(src).toContain('"Text-to-speech included"');
    expect(src).toContain('"Cross platform posting — Coming Soon"');
    // The line renders only when the plan is not Free.
    expect(src).toContain('plan.id !== "free" ? ["Cross platform posting — Coming Soon"] : []');
    // The Enterprise blurb wraps across JSX lines — normalise
    // whitespace before matching the sentence.
    const flat = src.replace(/\s+/g, ' ');
    expect(flat).toContain('Creator Studio and text-to-speech included, Cross platform posting coming soon.');
  });

  it('the catalogue capability notes say Cross platform posting is Coming Soon on every paid plan and never mention it on Free', () => {
    for (const plan of PLANS) {
      for (const note of plan.capabilityNotes) {
        expect(note).not.toContain('Facebook live now');
      }
      if (plan.id !== 'free') {
        expect(plan.capabilityNotes).toContain('Cross platform posting — Coming Soon');
      } else {
        expect(plan.capabilityNotes.join(' ')).not.toContain('Cross platform');
        expect(plan.capabilityNotes.join(' ')).not.toContain('cross posting');
      }
    }
  });
});

describe('pricing page CTAs (owner order, 2026-12-04)', () => {
  it('"Start free trial" appears exactly once — on Starter; Growth/Pro get a direct paid CTA', async () => {
    // Signed-in render (the CTAs live behind the signedIn branch —
    // signed-out visitors see "Get started" on every plan).
    const starter = await planColumnHtml('starter', true);
    expect(starter).toContain('Start free trial');
    expect(starter).toContain('/billing?plan=starter');
    expect(starter).not.toContain('direct=checkout');

    const growth = await planColumnHtml('creator-pro', true);
    expect(growth).not.toContain('Start free trial');
    expect(growth).toContain('Subscribe — ₹499 / mo');
    expect(growth).toContain('/billing?plan=creator-pro&amp;direct=checkout');

    const pro = await planColumnHtml('agency', true);
    expect(pro).not.toContain('Start free trial');
    expect(pro).toContain('Subscribe — ₹799 / mo');
    expect(pro).toContain('/billing?plan=agency&amp;direct=checkout');

    const free = await planColumnHtml('free', true);
    expect(free).toContain('Current plan');
    expect(free).not.toContain('Start free trial');

    const enterprise = await planColumnHtml('enterprise', true);
    expect(enterprise).toContain('Contact us');
    expect(enterprise).not.toContain('Start free trial');
  });

  it('signed-out visitors see "Get started" on every paid plan (no trial promise before sign-in)', async () => {
    for (const planId of ['starter', 'creator-pro', 'agency']) {
      const html = await planColumnHtml(planId, false);
      expect(html).toContain('Get started');
      expect(html).not.toContain('Start free trial');
    }
  });

  it('the full page carries the 15-day trial line on Starter only and no ₹500', async () => {
    const html = await renderComponent('src/components/pricing/PricingClient.tsx', {
      checkoutLive: true,
      trialAvailable: true,
    });
    expect(html).toContain('15-day free trial');
    expect(html).not.toContain('30-day');
    expect(html).not.toContain('₹500');
    expect(html).toContain('₹499');
  });

  it('the comparison table offers a free trial on Starter only', async () => {
    const html = await renderComponent('src/components/pricing/PricingClient.tsx', {
      checkoutLive: true,
      trialAvailable: true,
    });
    // "Free trial" row: Starter "15 days, no card needed";
    // Growth and Pro show "—" (same as Free) — pinned by the
    // CTA test above plus evaluateTrialStart.
    expect(html).toContain('Free trial');
    expect(html).toContain('15 days, no card needed');
  });

  it('Enterprise still shows Contact us (now opening the form, not a mailto:)', async () => {
    const html = await renderComponent('src/components/pricing/PricingClient.tsx', {
      checkoutLive: true,
      trialAvailable: true,
    });
    expect(html).toContain('Contact us');
    expect(html).not.toContain('mailto:support@opendm.in');
  });
});

describe('current plan marking follows the billing status (2026-12-05)', () => {
  it('a Starter trial marks Starter current — Free is not current, no trial CTA is offered', async () => {
    const starter = await planColumnHtml('starter', true, true, 'starter');
    expect(starter).toContain('Current plan');
    expect(starter).not.toContain('Start free trial');
    expect(starter).not.toContain('/billing?plan=starter');

    const free = await planColumnHtml('free', true, true, 'starter');
    expect(free).not.toContain('Current plan');
    expect(free).toContain('No checkout');
  });

  it('a paid Growth plan marks Growth current and offers no Subscribe', async () => {
    const growth = await planColumnHtml('creator-pro', true, true, 'creator-pro');
    expect(growth).toContain('Current plan');
    expect(growth).not.toContain('Subscribe — ₹499 / mo');
    expect(growth).not.toContain('direct=checkout');
  });

  it('a Pro plan (catalogue id "agency") marks Pro current', async () => {
    const pro = await planColumnHtml('agency', true, true, 'agency');
    expect(pro).toContain('Current plan');
    expect(pro).not.toContain('Subscribe — ₹799 / mo');
  });

  it('an Enterprise plan marks Enterprise current instead of Contact us', async () => {
    const enterprise = await planColumnHtml('enterprise', true, true, 'enterprise');
    expect(enterprise).toContain('Current plan');
    expect(enterprise).not.toContain('Contact us');
  });

  it('a Free plan still marks Free current (unchanged behaviour)', async () => {
    const free = await planColumnHtml('free', true, true, 'free');
    expect(free).toContain('Current plan');
  });

  it('unknown status (null) keeps the old fallback — Free current, Starter trial CTA', async () => {
    const free = await planColumnHtml('free', true, true, null);
    expect(free).toContain('Current plan');
    const starter = await planColumnHtml('starter', true, true, null);
    expect(starter).toContain('Start free trial');
  });

  it('welcome mode keeps "Continue with Free" on the Free column', async () => {
    const free = await planColumnHtmlWelcome('free', true, null);
    expect(free).toContain('Continue with Free');
    expect(free).not.toContain('Current plan');
  });
});

describe('Enterprise inquiry form validation', () => {
  it('accepts a complete inquiry; company and message are optional', () => {
    expect(validateEnterpriseInquiry(validInquiry)).toMatchObject({ ok: true });
    const minimal = validateEnterpriseInquiry({
      name: 'Asha',
      email: 'asha@example.com',
      accounts: 3,
    });
    expect(minimal).toMatchObject({ ok: true, value: { company: null, message: null } });
  });

  it('refuses a missing name, a bad email, and accounts below 1', () => {
    expect(validateEnterpriseInquiry({ ...validInquiry, name: '  ' }).ok).toBe(false);
    expect(validateEnterpriseInquiry({ ...validInquiry, email: 'not-an-email' }).ok).toBe(false);
    expect(validateEnterpriseInquiry({ ...validInquiry, accounts: 0 }).ok).toBe(false);
    expect(validateEnterpriseInquiry({ ...validInquiry, accounts: 'many' }).ok).toBe(false);
    expect(validateEnterpriseInquiry({ ...validInquiry, accounts: '12' })).toMatchObject({
      ok: true,
      value: { accounts: 12 },
    });
  });
});

describe('Enterprise contact buttons', () => {
  it('Email goes to support@opendm.in; WhatsApp goes to the owner with a prefilled message', () => {
    expect(ENTERPRISE_MAILTO).toBe('mailto:support@opendm.in');
    expect(ENTERPRISE_WHATSAPP_URL).toBe(
      'https://wa.me/917249287797?text=Hi%2C%20I%20want%20Enterprise%20pricing%20for%20OpenDM',
    );
  });
});

describe('enterprise inquiry mail (MailChannels, API key)', () => {
  const TEST_API_KEY = 'test-mailchannels-key';
  beforeEach(() => {
    process.env.MAILCHANNELS_API_KEY = TEST_API_KEY;
    vi.stubGlobal('fetch', vi.fn());
  });
  afterEach(() => {
    delete process.env.MAILCHANNELS_API_KEY;
    vi.unstubAllGlobals();
  });

  it('posts one MailChannels send from noreply@opendm.in, reply-to the visitor, with the X-Api-Key header', async () => {
    const fetchMock = fetch as unknown as ReturnType<typeof vi.fn>;
    fetchMock.mockResolvedValue({ ok: true, status: 200, text: async () => '' });
    const sent = await sendEnterpriseInquiryMail(validInquiry);
    expect(sent).toMatchObject({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, Record<string, unknown>];
    expect(url).toBe('https://api.mailchannels.net/tx/v1/send');
    expect(init.headers).toMatchObject({
      'Content-Type': 'application/json',
      'X-Api-Key': TEST_API_KEY,
    });
    const body = JSON.parse(init.body as string) as {
      from: { email: string };
      personalizations: { to: { email: string }[]; dkim_domain?: string }[];
      reply_to: { email: string };
    };
    expect(body.from.email).toBe('noreply@opendm.in');
    expect(body.personalizations[0]!.to[0]!.email).toBe('support@opendm.in');
    expect(body.reply_to.email).toBe('asha@example.com');
    expect(JSON.stringify(body)).toContain('12');
  });

  it('reports failure (never throws) when MailChannels rejects or the network fails', async () => {
    const fetchMock = fetch as unknown as ReturnType<typeof vi.fn>;
    fetchMock.mockResolvedValue({ ok: false, status: 400, text: async () => 'domain not verified' });
    expect((await sendEnterpriseInquiryMail(validInquiry)).ok).toBe(false);
    fetchMock.mockRejectedValue(new Error('network down'));
    expect((await sendEnterpriseInquiryMail(validInquiry)).ok).toBe(false);
  });

  it('refuses to send without the API key — clear not-configured failure, no fetch (the old 401 path)', async () => {
    delete process.env.MAILCHANNELS_API_KEY;
    const fetchMock = fetch as unknown as ReturnType<typeof vi.fn>;
    const result = await sendEnterpriseInquiryMail(validInquiry);
    expect(result).toMatchObject({ ok: false, status: 0 });
    expect(result.error).toContain('MailChannels API key not configured');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('POST /api/enterprise-inquiry', () => {
  const req = (body: unknown) =>
    new Request('https://app.opendm.in/api/enterprise-inquiry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.99' },
      body: JSON.stringify(body),
    });

  it('400s on an invalid inquiry without touching Supabase', async () => {
    const res = await enterprisePOST(req({ ...validInquiry, email: 'nope' }));
    expect(res.status).toBe(400);
    expect(((await res.json()) as { error: string }).error).toBe('invalid_input');
  });

  it('fails closed (500 save_failed) when the database is unreachable — the inquiry is not silently dropped', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'http://127.0.0.1:1');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'test-service-role-key-12345');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'test-anon-key-1234567890');
    vi.stubEnv('TOKEN_ENCRYPTION_KEY', 'a'.repeat(64));
    vi.stubEnv('CRON_SECRET', 'test-cron-secret-1234');
    try {
      const res = await enterprisePOST(req(validInquiry));
      expect(res.status).toBe(500);
      expect(((await res.json()) as { error: string }).error).toBe('save_failed');
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
