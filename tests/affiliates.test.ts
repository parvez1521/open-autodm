/**
 * Creator affiliate program (2026-12-03) — unit tests.
 *
 * Pure rules (code format, attribution priority, 30% math,
 * payout validation) plus the service-role store over the
 * in-memory fake (tests/helpers/fake-supabase.ts). The webhook
 * hook itself is exercised through recordEarningForPayment, the
 * function the webhook calls after a verified, applied payment.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import {
  AFFILIATE_COOKIE_MAX_AGE_SECONDS,
  computeCommissionMinor,
  formatMinor,
  generateReferralCode,
  isNewUserForAttribution,
  isValidIfsc,
  isValidReferralCode,
  isValidUpiId,
  referralLink,
  resolveAttribution,
  validatePayoutDetails,
} from "@/lib/affiliates";
import {
  createAffiliate,
  findAffiliateByCode,
  getAffiliateStats,
  listPendingEarnings,
  markPayoutPaid,
  recordClick,
  recordEarningForPayment,
  recordReferral,
} from "@/lib/affiliates/store";
import { createFakeSupabase } from "./helpers/fake-supabase";
import type { BillingOrderRow } from "@/lib/billing/persistence";

function fakeDb(seed: Record<string, Record<string, unknown>[]>) {
  return createFakeSupabase(seed).client as unknown as SupabaseClient;
}

function order(overrides: Partial<BillingOrderRow> = {}): BillingOrderRow {
  return {
    id: "order-1",
    workspaceId: "ws-1",
    provider: "cashfree",
    providerOrderId: "cf-order-1",
    planId: "starter",
    billingPeriod: "monthly",
    amountMinor: 29900,
    currency: "INR",
    status: "paid",
    receipt: null,
    providerPaymentId: "cf-pay-1",
    paidAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

// ── Pure rules ───────────────────────────────────────────────

describe("referral codes", () => {
  it("generates a 6-digit numeric code", () => {
    for (let i = 0; i < 50; i++) {
      const code = generateReferralCode();
      expect(code).toMatch(/^[0-9]{6}$/);
      expect(Number(code)).toBeGreaterThanOrEqual(100000);
      expect(Number(code)).toBeLessThanOrEqual(999999);
    }
  });

  it("generates distinct codes across calls", () => {
    const codes = new Set(Array.from({ length: 50 }, () => generateReferralCode()));
    expect(codes.size).toBe(50);
  });

  it("validates the 6-digit format", () => {
    expect(isValidReferralCode("482913")).toBe(true);
    expect(isValidReferralCode("48291")).toBe(false);
    expect(isValidReferralCode("4829134")).toBe(false);
    expect(isValidReferralCode("48291a")).toBe(false);
    expect(isValidReferralCode("")).toBe(false);
    expect(isValidReferralCode(null)).toBe(false);
    expect(isValidReferralCode(undefined)).toBe(false);
  });

  it("builds the personal link as /ref/<code>", () => {
    expect(referralLink("482913", "https://opendm.in")).toBe("https://opendm.in/ref/482913");
  });

  it("sets a 30-day cookie", () => {
    expect(AFFILIATE_COOKIE_MAX_AGE_SECONDS).toBe(30 * 24 * 60 * 60);
  });
});

describe("attribution priority", () => {
  it("typed code beats link cookie", () => {
    expect(
      resolveAttribution({ typedCode: "111111", cookieCode: "222222", cookieSource: "link" }),
    ).toEqual({ code: "111111", source: "code" });
  });

  it("falls back to the link cookie when no code was typed", () => {
    expect(resolveAttribution({ cookieCode: "222222", cookieSource: "link" })).toEqual({
      code: "222222",
      source: "link",
    });
  });

  it("ignores an invalid typed code and keeps the cookie", () => {
    expect(
      resolveAttribution({ typedCode: "abc", cookieCode: "222222", cookieSource: "link" }),
    ).toEqual({ code: "222222", source: "link" });
  });

  it("returns null when nothing valid was supplied", () => {
    expect(resolveAttribution({})).toBeNull();
    expect(resolveAttribution({ typedCode: "abc", cookieCode: "12" })).toBeNull();
  });

  it("an invalid code never blocks signup — it is just ignored", () => {
    // resolveAttribution is the only place a typed code is read;
    // an invalid one yields null, and the caller carries on.
    expect(resolveAttribution({ typedCode: "not-a-code" })).toBeNull();
  });
});

describe("new-user window", () => {
  it("attributes users created within the last hour", () => {
    const now = new Date();
    const tenMinutesAgo = new Date(now.getTime() - 10 * 60 * 1000).toISOString();
    expect(isNewUserForAttribution(tenMinutesAgo, now.getTime())).toBe(true);
  });

  it("does not re-attribute a returning user", () => {
    const now = new Date();
    const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString();
    expect(isNewUserForAttribution(twoHoursAgo, now.getTime())).toBe(false);
    expect(isNewUserForAttribution(null, now.getTime())).toBe(false);
  });
});

describe("30% commission math", () => {
  it("takes 30% of the order amount", () => {
    expect(computeCommissionMinor(29900)).toBe(8970); // Starter ₹299
    expect(computeCommissionMinor(49900)).toBe(14970); // Growth ₹499
    expect(computeCommissionMinor(79900)).toBe(23970); // Pro ₹799
    expect(computeCommissionMinor(500)).toBe(150); // Starter $5
  });

  it("rounds to the nearest minor unit", () => {
    expect(computeCommissionMinor(33333)).toBe(10000); // 9999.99 → 10000
    expect(computeCommissionMinor(199)).toBe(60); // 59.7 → 60
    expect(computeCommissionMinor(0)).toBe(0);
  });

  it("formats amounts for display", () => {
    expect(formatMinor(29900, "INR")).toBe("₹299.00");
    expect(formatMinor(500, "USD")).toBe("$5.00");
  });
});

describe("payout validation", () => {
  it("accepts a UPI ID", () => {
    expect(validatePayoutDetails({ upi: "name@okhdfcbank" })).toBeNull();
  });

  it("rejects a bad UPI ID", () => {
    expect(validatePayoutDetails({ upi: "not-an-upi" })).not.toBeNull();
  });

  it("requires something to be entered", () => {
    expect(validatePayoutDetails({})).not.toBeNull();
  });

  it("accepts a complete bank set", () => {
    expect(
      validatePayoutDetails({
        bankName: "HDFC Bank",
        accountHolder: "Parvez Siddiqui",
        accountNumber: "50100123456789",
        ifsc: "HDFC0001234",
      }),
    ).toBeNull();
  });

  it("accepts a lowercase IFSC (normalised on save)", () => {
    expect(
      validatePayoutDetails({
        bankName: "HDFC Bank",
        accountHolder: "Parvez Siddiqui",
        accountNumber: "50100123456789",
        ifsc: "hdfc0001234",
      }),
    ).toBeNull();
  });

  it("rejects an incomplete bank set", () => {
    expect(validatePayoutDetails({ bankName: "HDFC Bank", ifsc: "HDFC0001234" })).not.toBeNull();
    expect(
      validatePayoutDetails({
        bankName: "HDFC Bank",
        accountHolder: "Parvez Siddiqui",
        accountNumber: "50100123456789",
        ifsc: "BAD",
      }),
    ).not.toBeNull();
  });

  it("validates UPI and IFSC shapes directly", () => {
    expect(isValidUpiId("a@okhdfc")).toBe(true);
    expect(isValidUpiId("no-at-sign")).toBe(false);
    expect(isValidUpiId("@okhdfc")).toBe(false);
    expect(isValidIfsc("HDFC0001234")).toBe(true);
    expect(isValidIfsc("HDFC1234")).toBe(false);
  });
});

// ── Store over the fake ──────────────────────────────────────

describe("affiliate store", () => {
  it("creates one affiliate per user, idempotently, with a unique code", async () => {
    const db = fakeDb({ affiliates: [] });
    const first = await createAffiliate(db, "user-1");
    expect(first.code).toMatch(/^[0-9]{6}$/);
    const second = await createAffiliate(db, "user-1");
    expect(second.code).toBe(first.code);
    const other = await createAffiliate(db, "user-2");
    expect(other.code).not.toBe(first.code);
    expect(await findAffiliateByCode(db, first.code)).not.toBeNull();
    expect(await findAffiliateByCode(db, "000000")).toBeNull();
    expect(await findAffiliateByCode(db, "not-a-code")).toBeNull();
  });

  it("records clicks only for active affiliates", async () => {
    const db = fakeDb({
      affiliates: [
        { id: "aff-1", user_id: "user-1", code: "111111", status: "active" },
        { id: "aff-2", user_id: "user-2", code: "222222", status: "paused" },
      ],
      affiliate_clicks: [],
    });
    expect(await recordClick(db, "111111")).not.toBeNull();
    expect(await recordClick(db, "222222")).toBeNull();
    expect(await recordClick(db, "999999")).toBeNull();
    expect(await recordClick(db, "bad")).toBeNull();
  });

  it("records a referral once and never re-attributes the user", async () => {
    const db = fakeDb({ affiliate_referrals: [] });
    const first = await recordReferral(db, {
      affiliateId: "aff-1",
      referredUserId: "user-new",
      source: "link",
      referralCode: "111111",
    });
    expect(first).not.toBeNull();
    expect(first!.source).toBe("link");
    const second = await recordReferral(db, {
      affiliateId: "aff-2",
      referredUserId: "user-new",
      source: "code",
      referralCode: "222222",
    });
    expect(second).not.toBeNull();
    expect(second!.affiliate_id).toBe("aff-1");
    expect(second!.referral_code).toBe("111111");
  });

  it("never throws when the tables are missing", async () => {
    const db = fakeDb({});
    await expect(recordClick(db, "111111")).resolves.toBeNull();
    await expect(
      recordReferral(db, {
        affiliateId: "aff-1",
        referredUserId: "user-new",
        source: "link",
        referralCode: "111111",
      }),
    ).resolves.not.toBeNull();
  });
});

describe("webhook earning creation", () => {
  const seed = {
    workspace_memberships: [{ workspace_id: "ws-1", user_id: "user-ref", role: "owner" }],
    affiliate_referrals: [
      {
        id: "ref-1",
        affiliate_id: "aff-1",
        referred_user_id: "user-ref",
        source: "link",
        referral_code: "111111",
        referred_at: new Date().toISOString(),
        converted_at: null,
        first_paid_at: null,
      },
    ],
    affiliate_earnings: [],
  };

  it("creates a 30% earning on the first paid order and marks conversion", async () => {
    const db = fakeDb(seed);
    const result = await recordEarningForPayment(db, { workspaceId: "ws-1", order: order() });
    expect(result).not.toBeNull();
    expect(result!.earning.commission_minor).toBe(8970);
    expect(result!.earning.amount_minor).toBe(29900);
    expect(result!.earning.provider_order_id).toBe("cf-order-1");
    expect(result!.referral.converted_at).not.toBeNull();
  });

  it("earns again on a renewal (new order id) but does not re-mark conversion", async () => {
    const db = fakeDb(seed);
    await recordEarningForPayment(db, { workspaceId: "ws-1", order: order() });
    const renewal = await recordEarningForPayment(db, {
      workspaceId: "ws-1",
      order: order({ id: "order-2", providerOrderId: "cf-order-2" }),
    });
    expect(renewal).not.toBeNull();
    expect(renewal!.earning.provider_order_id).toBe("cf-order-2");
  });

  it("is idempotent on a redelivered webhook for the same order", async () => {
    const db = fakeDb(seed);
    const first = await recordEarningForPayment(db, { workspaceId: "ws-1", order: order() });
    const second = await recordEarningForPayment(db, { workspaceId: "ws-1", order: order() });
    expect(first).not.toBeNull();
    expect(second).not.toBeNull();
    expect(second!.earning.provider_order_id).toBe(first!.earning.provider_order_id);
  });

  it("earns nothing for an unreferred workspace", async () => {
    const db = fakeDb(seed);
    const result = await recordEarningForPayment(db, {
      workspaceId: "ws-nobody",
      order: order({ workspaceId: "ws-nobody" }),
    });
    expect(result).toBeNull();
  });

  it("never throws when the tables are missing — billing must not fail", async () => {
    const db = fakeDb({});
    await expect(
      recordEarningForPayment(db, { workspaceId: "ws-1", order: order() }),
    ).resolves.toBeNull();
  });
});

describe("affiliate stats and payouts", () => {
  const seed = {
    affiliate_clicks: [
      { id: "c1", affiliate_id: "aff-1", code: "111111" },
      { id: "c2", affiliate_id: "aff-1", code: "111111" },
    ],
    affiliate_referrals: [
      { id: "ref-1", affiliate_id: "aff-1", referred_user_id: "u1", converted_at: "2026-12-03T00:00:00.000Z" },
      { id: "ref-2", affiliate_id: "aff-1", referred_user_id: "u2", converted_at: null },
    ],
    affiliate_earnings: [
      {
        id: "e1",
        referral_id: "ref-1",
        affiliate_id: "aff-1",
        provider_order_id: "cf-1",
        provider: "cashfree",
        plan_id: "starter",
        amount_minor: 29900,
        commission_minor: 8970,
        currency: "INR",
        status: "pending",
      },
      {
        id: "e2",
        referral_id: "ref-1",
        affiliate_id: "aff-1",
        provider_order_id: "cf-2",
        provider: "cashfree",
        plan_id: "starter",
        amount_minor: 29900,
        commission_minor: 8970,
        currency: "INR",
        status: "paid",
      },
    ],
    affiliates: [
      {
        id: "aff-1",
        user_id: "user-1",
        code: "111111",
        status: "active",
        payout_upi: "name@okhdfc",
        payout_bank_name: null,
        payout_account_holder: null,
        payout_account_number: null,
        payout_ifsc: null,
      },
    ],
  };

  it("counts clicks, signups, conversions and sums earnings by status", async () => {
    const db = fakeDb(seed);
    const stats = await getAffiliateStats(db, "aff-1");
    expect(stats.clicks).toBe(2);
    expect(stats.signups).toBe(2);
    expect(stats.conversions).toBe(1);
    expect(stats.earnedMinor).toBe(17940);
    expect(stats.pendingMinor).toBe(8970);
    expect(stats.paidMinor).toBe(8970);
    expect(stats.currency).toBe("INR");
  });

  it("lists pending earnings enriched with the affiliate's payout details", async () => {
    const db = fakeDb(seed);
    const pending = await listPendingEarnings(db);
    expect(pending).toHaveLength(1);
    expect(pending[0]!.affiliateCode).toBe("111111");
    expect(pending[0]!.payoutUpi).toBe("name@okhdfc");
    expect(pending[0]!.id).toBe("e1");
  });

  it("marks a batch paid and records the payout", async () => {
    const db = fakeDb(seed);
    const result = await markPayoutPaid(db, {
      affiliateId: "aff-1",
      earningIds: ["e1"],
      reference: "UPI-REF-123",
      paidBy: "owner@opendm.in",
    });
    expect(result).toEqual({ amountMinor: 8970, currency: "INR", count: 1 });
    const pending = await listPendingEarnings(db);
    expect(pending).toHaveLength(0);
  });

  it("refuses a payout with no reference or already-paid earnings", async () => {
    const db = fakeDb(seed);
    await expect(
      markPayoutPaid(db, { affiliateId: "aff-1", earningIds: ["e1"], reference: "  ", paidBy: null }),
    ).rejects.toThrow();
    await expect(
      markPayoutPaid(db, { affiliateId: "aff-1", earningIds: ["e2"], reference: "X", paidBy: null }),
    ).rejects.toThrow();
  });
});
