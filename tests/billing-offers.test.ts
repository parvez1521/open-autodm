/**
 * Christmas + New Year offer (owner, 2026-12-05).
 *
 * Pins:
 *  - Engine windows in IST: before Christmas nothing is active,
 *    exact start/end instants, the Christmas → New Year handover
 *    (no gap, no overlap), and nothing after 5 Jan 2027.
 *  - Discount math: INR floors to a whole rupee (₹299 → ₹224,
 *    ₹499 → ₹374, ₹799 → ₹599), USD to the cent ($5 → $3.75,
 *    $9 → $6.75, $15 → $11.25); Free and Enterprise never discount.
 *  - First-month-only: a renewal (workspace that has already paid)
 *    is full price even inside a window; a trial conversion and a
 *    lapsed trial (never paid) still discount.
 *  - Checkout route (Cashfree): the order amount persisted and
 *    sent to the provider is the discounted figure only inside a
 *    window, and the response carries the offer.
 *  - Pricing columns + banner: discounted price with the original
 *    struck through, the "first month only" line, and the banner
 *    only while a window is active.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { transformSync } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { createFakeSupabase, type FakeSupabase } from './helpers/fake-supabase';
import { getPlan } from '@/lib/billing/catalogue';
import {
  OFFERS,
  discountedMonthlyMinor,
  formatOfferEndLabel,
  getActiveOffer,
  hasPaidBeforeSubscription,
  isOfferActive,
  offerBannerCopy,
  priceForFirstMonth,
  renewalAmountMinor,
  toActiveOffer,
  type ActiveOffer,
} from '@/lib/billing/offers';

// ── Engine: windows (IST) ─────────────────────────────────────────────

describe('offer engine — windows', () => {
  const christmas = OFFERS[0]!;
  const newYear = OFFERS[1]!;

  it('has exactly the two approved offers, Christmas then New Year', () => {
    expect(OFFERS.map((o) => o.id)).toEqual(['christmas-2026', 'new-year-2027']);
    expect(OFFERS.map((o) => o.discountPct)).toEqual([25, 25]);
    expect(OFFERS.map((o) => o.label)).toEqual(['Christmas offer', 'New Year offer']);
  });

  it('nothing is active before 15 Dec (today, 5 Dec, shows no banner)', () => {
    expect(getActiveOffer(new Date('2026-12-05T12:00:00+05:30'))).toBeNull();
    expect(getActiveOffer(new Date('2026-12-14T12:00:00+05:30'))).toBeNull();
  });

  it('Christmas starts exactly at 15 Dec 00:00 IST (one second before is out)', () => {
    expect(isOfferActive(christmas, new Date('2026-12-14T23:59:59+05:30'))).toBe(false);
    expect(isOfferActive(christmas, new Date('2026-12-15T00:00:00+05:30'))).toBe(true);
    const active = getActiveOffer(new Date('2026-12-15T00:00:00+05:30'));
    expect(active?.id).toBe('christmas-2026');
  });

  it('Christmas is active mid-window and ends exactly at 25 Dec 23:59:59.999 IST', () => {
    expect(getActiveOffer(new Date('2026-12-20T12:00:00+05:30'))?.id).toBe('christmas-2026');
    expect(isOfferActive(christmas, new Date('2026-12-25T23:59:59.999+05:30'))).toBe(true);
    expect(isOfferActive(christmas, new Date('2026-12-26T00:00:00+05:30'))).toBe(false);
  });

  it('New Year auto-starts on 26 Dec 00:00 IST — no gap, no overlap', () => {
    const handover = new Date('2026-12-25T23:59:59.999+05:30');
    expect(getActiveOffer(handover)?.id).toBe('christmas-2026');
    const next = new Date('2026-12-26T00:00:00+05:30');
    expect(getActiveOffer(next)?.id).toBe('new-year-2027');
    expect(getActiveOffer(new Date('2027-01-01T12:00:00+05:30'))?.id).toBe('new-year-2027');
  });

  it('New Year ends exactly at 5 Jan 2027 23:59:59.999 IST, then nothing', () => {
    expect(isOfferActive(newYear, new Date('2027-01-05T23:59:59.999+05:30'))).toBe(true);
    expect(isOfferActive(newYear, new Date('2027-01-06T00:00:00+05:30'))).toBe(false);
    expect(getActiveOffer(new Date('2027-01-06T00:00:00+05:30'))).toBeNull();
  });

  it('end labels render in IST: "25 Dec" and "5 Jan"', () => {
    expect(formatOfferEndLabel(christmas)).toBe('25 Dec');
    expect(formatOfferEndLabel(newYear)).toBe('5 Jan');
    expect(toActiveOffer(christmas).endsLabel).toBe('25 Dec');
  });
});

// ── Engine: discount math ─────────────────────────────────────────────

describe('offer engine — discount math', () => {
  it('INR floors to a whole rupee: 299 → 224, 499 → 374, 799 → 599', () => {
    expect(discountedMonthlyMinor(29900, 25, 'INR')).toBe(22400);
    expect(discountedMonthlyMinor(49900, 25, 'INR')).toBe(37400);
    expect(discountedMonthlyMinor(79900, 25, 'INR')).toBe(59900);
  });

  it('USD floors to the cent: $5 → $3.75, $9 → $6.75, $15 → $11.25', () => {
    expect(discountedMonthlyMinor(500, 25, 'USD')).toBe(375);
    expect(discountedMonthlyMinor(900, 25, 'USD')).toBe(675);
    expect(discountedMonthlyMinor(1500, 25, 'USD')).toBe(1125);
  });

  it('display-only currencies floor to the minor unit like USD', () => {
    // Starter EUR €5 → €3.75.
    expect(discountedMonthlyMinor(500, 25, 'EUR')).toBe(375);
  });

  it('priceForFirstMonth discounts every self-serve paid plan inside the window', () => {
    const at = new Date('2026-12-20T12:00:00+05:30');
    const starter = priceForFirstMonth(getPlan('starter'), 'INR', at);
    expect(starter).toMatchObject({ amountMinor: 22400, originalMinor: 29900 });
    expect(starter.offer?.id).toBe('christmas-2026');
    expect(priceForFirstMonth(getPlan('creator-pro'), 'INR', at).amountMinor).toBe(37400);
    expect(priceForFirstMonth(getPlan('agency'), 'INR', at).amountMinor).toBe(59900);
    expect(priceForFirstMonth(getPlan('starter'), 'USD', at).amountMinor).toBe(375);
    expect(priceForFirstMonth(getPlan('creator-pro'), 'USD', at).amountMinor).toBe(675);
    expect(priceForFirstMonth(getPlan('agency'), 'USD', at).amountMinor).toBe(1125);
  });

  it('priceForFirstMonth is full price outside every window', () => {
    const at = new Date('2026-12-10T12:00:00+05:30');
    const starter = priceForFirstMonth(getPlan('starter'), 'INR', at);
    expect(starter).toMatchObject({ amountMinor: 29900, originalMinor: 29900, offer: null });
  });

  it('Free and Enterprise never discount, even inside a window', () => {
    const at = new Date('2026-12-20T12:00:00+05:30');
    expect(priceForFirstMonth(getPlan('free'), 'INR', at)).toMatchObject({
      amountMinor: 0,
      offer: null,
    });
    expect(priceForFirstMonth(getPlan('enterprise'), 'INR', at)).toMatchObject({
      amountMinor: 0,
      offer: null,
    });
  });

  it('renewalAmountMinor is always the full catalogue price', () => {
    expect(renewalAmountMinor(getPlan('starter'), 'INR')).toBe(29900);
    expect(renewalAmountMinor(getPlan('creator-pro'), 'INR')).toBe(49900);
    expect(renewalAmountMinor(getPlan('agency'), 'USD')).toBe(1500);
  });

  it('firstPaidPurchase false pays full price even inside a window', () => {
    const at = new Date('2026-12-20T12:00:00+05:30');
    const priced = priceForFirstMonth(getPlan('starter'), 'INR', at, {
      firstPaidPurchase: false,
    });
    expect(priced).toMatchObject({ amountMinor: 29900, originalMinor: 29900, offer: null });
  });

  it('hasPaidBeforeSubscription reads the paid amount, not the status', () => {
    expect(hasPaidBeforeSubscription(null)).toBe(false);
    // Trial (and lapsed trial): amountMinor 0 — never paid.
    expect(hasPaidBeforeSubscription({ amountMinor: 0 })).toBe(false);
    // Any paid subscription writes the paid amount.
    expect(hasPaidBeforeSubscription({ amountMinor: 29900 })).toBe(true);
  });

  it('banner copy carries the label, the percent, the end date and the renewal truth', () => {
    const offer = toActiveOffer(OFFERS[0]!);
    const copy = offerBannerCopy(offer);
    expect(copy.heading).toBe('Christmas offer — 25% off your first month');
    expect(copy.body).toContain('25% off the first month on every paid plan');
    expect(copy.body).toContain('Ends 25 Dec');
    expect(copy.body).toContain('First month only — from month 2, the regular price applies.');
  });
});

// ── Checkout route (Cashfree) ───────────────────────────────────────────
// Same discipline as tests/billing-cashfree-live.test.ts: synthetic
// credentials only, an in-memory fake Supabase, a stubbed fetch —
// no real Cashfree account, no network, no database. Fake timers
// pin "now" inside/outside the windows; the route reads new Date().

const holder = vi.hoisted(() => ({
  db: null as unknown,
  user: null as { id: string; email?: string } | null,
}));
vi.mock('@/lib/supabase/service', () => ({
  createServiceClient: () => holder.db,
}));
vi.mock('@/lib/auth', () => ({
  getAuthenticatedUser: async () => holder.user,
  unauthorized: () =>
    Response.json({ error: 'Unauthorized', message: 'Valid session required' }, { status: 401 }),
}));

import { POST as checkoutPOST } from '@/app/api/billing/checkout/route';

const CF_ID = 'cf_test_synthetic123';
const CF_SECRET = 'synthetic-cashfree-secret';
const PHONE = '9876543210';
const OWNER = { id: 'user-owner', email: 'owner@example.com' };
const WS1 = 'ws-1';

let fake: FakeSupabase;
let cfLastCreate: { body: Record<string, unknown> } | null = null;

function stubCashfreeFetch() {
  vi.stubGlobal('fetch', async (url: string, init: Record<string, unknown>) => {
    const u = String(url);
    const create = u.match(/^https:\/\/(sandbox|api)\.cashfree\.com\/pg\/orders$/);
    if (create && init.method === 'POST') {
      const sent = JSON.parse(init.body as string) as {
        order_id: string;
        order_amount: number;
        order_currency: string;
      };
      cfLastCreate = { body: sent as unknown as Record<string, unknown> };
      return {
        ok: true,
        status: 200,
        json: async () => ({
          cf_order_id: 777001,
          order_id: sent.order_id,
          order_amount: sent.order_amount,
          order_currency: sent.order_currency,
          order_status: 'ACTIVE',
          payment_session_id: `session_${sent.order_id}`,
        }),
      };
    }
    throw new Error(`unexpected fetch in test: ${u}`);
  });
}

const ENV_KEYS = [
  'BILLING_ENABLED',
  'PAYMENTS_LIVE_MODE',
  'CASHFREE_CLIENT_ID',
  'CASHFREE_CLIENT_SECRET',
  'CASHFREE_ENV',
] as const;
let savedEnv: Record<string, string | undefined> = {};
function setEnv(values: Record<string, string>): void {
  for (const k of ENV_KEYS) delete process.env[k];
  for (const [k, v] of Object.entries(values)) process.env[k] = v;
}

function subRow(overrides: Record<string, unknown>): Record<string, unknown> {
  return {
    id: 'sub-1',
    workspace_id: WS1,
    plan_id: 'starter',
    lifecycle_status: 'active',
    provider: null,
    provider_subscription_id: null,
    billing_period: 'monthly',
    amount_minor: 29900,
    currency: 'INR',
    current_period_start: '2026-12-01T00:00:00.000Z',
    current_period_end: '2027-01-01T00:00:00.000Z',
    trial_ends_at: null,
    last_provider_event_at: null,
    ...overrides,
  };
}

function baseSeed(subscriptions: Record<string, unknown>[] = []) {
  return {
    workspace_memberships: [{ workspace_id: WS1, user_id: OWNER.id, role: 'owner' }],
    subscriptions,
    billing_orders: [] as Record<string, unknown>[],
    billing_events: [] as Record<string, unknown>[],
  };
}

function checkoutReq(payload: unknown): Request {
  return new Request('https://app.opendm.in/api/billing/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

async function doCheckout(
  planId: string,
  currency?: string,
): Promise<{ res: Response; body: Record<string, unknown> }> {
  const res = await checkoutPOST(
    checkoutReq({
      planId,
      workspaceId: WS1,
      customerPhone: PHONE,
      ...(currency ? { currency } : {}),
    }),
  );
  const body = (await res.json()) as Record<string, unknown>;
  return { res, body };
}

describe('POST /api/billing/checkout — offer', () => {
  beforeEach(() => {
    savedEnv = {};
    for (const k of ENV_KEYS) savedEnv[k] = process.env[k];
    holder.user = OWNER;
    cfLastCreate = null;
    stubCashfreeFetch();
    setEnv({
      BILLING_ENABLED: 'true',
      PAYMENTS_LIVE_MODE: 'true',
      CASHFREE_CLIENT_ID: CF_ID,
      CASHFREE_CLIENT_SECRET: CF_SECRET,
    });
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    for (const k of ENV_KEYS) {
      if (savedEnv[k] === undefined) delete process.env[k];
      else process.env[k] = savedEnv[k];
    }
    vi.unstubAllGlobals();
  });

  it('inside the Christmas window the first purchase charges the discounted amount', async () => {
    vi.setSystemTime(new Date('2026-12-20T12:00:00+05:30'));
    fake = createFakeSupabase(baseSeed());
    holder.db = fake.client;
    const { res, body } = await doCheckout('starter');
    expect(res.status).toBe(200);
    expect((body.offer as ActiveOffer | null)?.id).toBe('christmas-2026');
    // Cashfree takes major units: ₹224.
    expect(cfLastCreate?.body.order_amount).toBe(224);
    expect(cfLastCreate?.body.order_currency).toBe('INR');
    expect(fake.rows('billing_orders')).toHaveLength(1);
    expect(fake.rows('billing_orders')[0]).toMatchObject({
      workspace_id: WS1,
      provider: 'cashfree',
      plan_id: 'starter',
      amount_minor: 22400,
      currency: 'INR',
    });
  });

  it('inside the window a USD checkout charges $3.75', async () => {
    vi.setSystemTime(new Date('2026-12-20T12:00:00+05:30'));
    fake = createFakeSupabase(baseSeed());
    holder.db = fake.client;
    const { res, body } = await doCheckout('starter', 'USD');
    expect(res.status).toBe(200);
    expect((body.offer as ActiveOffer | null)?.id).toBe('christmas-2026');
    expect(cfLastCreate?.body.order_amount).toBe(3.75);
    expect(fake.rows('billing_orders')[0]).toMatchObject({
      amount_minor: 375,
      currency: 'USD',
    });
  });

  it('outside every window the same checkout charges full price, no offer', async () => {
    vi.setSystemTime(new Date('2026-12-10T12:00:00+05:30'));
    fake = createFakeSupabase(baseSeed());
    holder.db = fake.client;
    const { res, body } = await doCheckout('starter');
    expect(res.status).toBe(200);
    expect(body.offer).toBeNull();
    expect(cfLastCreate?.body.order_amount).toBe(299);
    expect(fake.rows('billing_orders')[0]).toMatchObject({ amount_minor: 29900 });
  });

  it('New Year auto-starts on 26 Dec — no deploy, no manual step', async () => {
    vi.setSystemTime(new Date('2026-12-26T00:00:00+05:30'));
    fake = createFakeSupabase(baseSeed());
    holder.db = fake.client;
    const { res, body } = await doCheckout('creator-pro');
    expect(res.status).toBe(200);
    expect((body.offer as ActiveOffer | null)?.id).toBe('new-year-2027');
    expect(cfLastCreate?.body.order_amount).toBe(374);
    expect(fake.rows('billing_orders')[0]).toMatchObject({ amount_minor: 37400 });
  });

  it('a renewal inside the window pays FULL price (first month only)', async () => {
    vi.setSystemTime(new Date('2026-12-20T12:00:00+05:30'));
    fake = createFakeSupabase(
      baseSeed([subRow({ plan_id: 'starter', lifecycle_status: 'active', amount_minor: 29900 })]),
    );
    holder.db = fake.client;
    const { res, body } = await doCheckout('starter');
    expect(res.status).toBe(200);
    expect(body.offer).toBeNull();
    expect(cfLastCreate?.body.order_amount).toBe(299);
    expect(fake.rows('billing_orders')[0]).toMatchObject({ amount_minor: 29900 });
  });

  it('a trial-to-paid conversion inside the window DOES discount', async () => {
    vi.setSystemTime(new Date('2026-12-20T12:00:00+05:30'));
    fake = createFakeSupabase(
      baseSeed([
        subRow({
          plan_id: 'starter',
          lifecycle_status: 'trialing',
          amount_minor: 0,
          trial_ends_at: '2027-01-04T00:00:00.000Z',
        }),
      ]),
    );
    holder.db = fake.client;
    const { res, body } = await doCheckout('starter');
    expect(res.status).toBe(200);
    expect((body.offer as ActiveOffer | null)?.id).toBe('christmas-2026');
    expect(fake.rows('billing_orders')[0]).toMatchObject({ amount_minor: 22400 });
  });

  it('a lapsed trial (never paid) inside the window DOES discount', async () => {
    vi.setSystemTime(new Date('2026-12-20T12:00:00+05:30'));
    fake = createFakeSupabase(
      baseSeed([
        subRow({
          plan_id: 'starter',
          lifecycle_status: 'expired',
          amount_minor: 0,
          trial_ends_at: '2026-12-10T00:00:00.000Z',
        }),
      ]),
    );
    holder.db = fake.client;
    const { res } = await doCheckout('starter');
    expect(res.status).toBe(200);
    expect(fake.rows('billing_orders')[0]).toMatchObject({ amount_minor: 22400 });
  });

  it('Growth inside the window charges ₹374 (not ₹499)', async () => {
    vi.setSystemTime(new Date('2026-12-20T12:00:00+05:30'));
    fake = createFakeSupabase(baseSeed());
    holder.db = fake.client;
    const { res } = await doCheckout('creator-pro');
    expect(res.status).toBe(200);
    expect(fake.rows('billing_orders')[0]).toMatchObject({ amount_minor: 37400 });
  });
});

// ── Pricing columns + banner ────────────────────────────────────────────
// Same esbuild render harness as tests/pricing-trial-enterprise-form.test.ts.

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
    const mod = (await import(`./.p13-tmp/${name}`)) as Record<string, React.ComponentType<Record<string, unknown>>>;
    const Component = mod[exportName]!;
    return renderToStaticMarkup(React.createElement(Component, props));
  } finally {
    fs.unlinkSync(path.join(tmpDir, name));
  }
}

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

const CHRISTMAS_OFFER = getActiveOffer(new Date('2026-12-20T12:00:00+05:30'));

function planColumnProps(planId: string, currency: string, activeOffer: ActiveOffer | null) {
  return {
    plan: getPlan(planId as never),
    currency,
    signedIn: false,
    trialAvailable: true,
    currentPlanId: null,
    activeOffer,
    onEnterpriseContact: () => {},
  };
}

describe('pricing columns — offer rendering', () => {
  it('Starter INR shows ₹224 with ₹299 struck through + the first-month line', async () => {
    const html = await renderNamedComponent(
      'src/components/pricing/PricingClient.tsx',
      'PlanColumn',
      planColumnProps('starter', 'INR', CHRISTMAS_OFFER),
    );
    expect(html).toContain('₹224');
    expect(html).toContain('₹299');
    expect(html).toContain('line-through');
    expect(html).toContain('Christmas offer — first month only, then ₹299 / mo.');
    expect(html).toContain('Ends 25 Dec');
  });

  it('Growth USD shows $6.75 with $9 struck through', async () => {
    const html = await renderNamedComponent(
      'src/components/pricing/PricingClient.tsx',
      'PlanColumn',
      planColumnProps('creator-pro', 'USD', CHRISTMAS_OFFER),
    );
    expect(html).toContain('$6.75');
    expect(html).toContain('$9');
    expect(html).toContain('line-through');
  });

  it('Pro INR shows ₹599 with ₹799 struck through', async () => {
    const html = await renderNamedComponent(
      'src/components/pricing/PricingClient.tsx',
      'PlanColumn',
      planColumnProps('agency', 'INR', CHRISTMAS_OFFER),
    );
    expect(html).toContain('₹599');
    expect(html).toContain('₹799');
  });

  it('without an offer the column shows the full price and no strike-through', async () => {
    const html = await renderNamedComponent(
      'src/components/pricing/PricingClient.tsx',
      'PlanColumn',
      planColumnProps('starter', 'INR', null),
    );
    expect(html).toContain('₹299');
    expect(html).not.toContain('line-through');
    expect(html).not.toContain('first month only');
  });

  it('Free and Enterprise never show a discount, even with an active offer', async () => {
    const free = await renderNamedComponent(
      'src/components/pricing/PricingClient.tsx',
      'PlanColumn',
      planColumnProps('free', 'INR', CHRISTMAS_OFFER),
    );
    expect(free).toContain('₹0');
    expect(free).not.toContain('line-through');
    const enterprise = await renderNamedComponent(
      'src/components/pricing/PricingClient.tsx',
      'PlanColumn',
      planColumnProps('enterprise', 'INR', CHRISTMAS_OFFER),
    );
    expect(enterprise).toContain('Custom pricing');
    expect(enterprise).not.toContain('line-through');
  });

  it('the /pricing banner renders only while a window is active', async () => {
    const withOffer = await renderComponent('src/components/pricing/PricingClient.tsx', {
      checkoutLive: true,
      trialAvailable: true,
      welcome: false,
      activeOffer: CHRISTMAS_OFFER,
    });
    expect(withOffer).toContain('data-testid="offer-banner"');
    expect(withOffer).toContain('Christmas offer — 25% off your first month');
    expect(withOffer).toContain('Ends 25 Dec');
    expect(withOffer).toContain('First month only — from month 2, the regular price applies.');

    const withoutOffer = await renderComponent('src/components/pricing/PricingClient.tsx', {
      checkoutLive: true,
      trialAvailable: true,
      welcome: false,
      activeOffer: null,
    });
    expect(withoutOffer).not.toContain('data-testid="offer-banner"');
    expect(withoutOffer).not.toContain('25% off your first month');
  });
});
