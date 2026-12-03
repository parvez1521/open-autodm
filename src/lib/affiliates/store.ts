/**
 * Creator affiliate program — database layer (service-role only).
 *
 * Every function takes a Supabase client so tests can inject the
 * in-memory fake (tests/helpers/fake-supabase.ts). RLS is enabled
 * with NO user policies on all five tables, so only the service
 * client can read/write them — ownership is enforced in the API
 * layer, like social_accounts and fish_cloned_voices.
 *
 * FAIL-OPEN CONTRACT: recordClick, recordReferral and
 * recordEarningForPayment never throw. A tracking failure must
 * never break a redirect, a signup or a payment — they return null
 * and the caller carries on.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import {
  computeCommissionMinor,
  generateReferralCode,
  isValidReferralCode,
  type PayoutDetailsInput,
} from "@/lib/affiliates";
import type { BillingOrderRow } from "@/lib/billing/persistence";

export interface AffiliateRow {
  id: string;
  user_id: string;
  code: string;
  status: string;
  payout_upi: string | null;
  payout_bank_name: string | null;
  payout_account_holder: string | null;
  payout_account_number: string | null;
  payout_ifsc: string | null;
  created_at: string;
}

export interface AffiliateClickRow {
  id: string;
  affiliate_id: string;
  code: string;
  clicked_at: string;
}

export interface AffiliateReferralRow {
  id: string;
  affiliate_id: string;
  referred_user_id: string;
  source: "link" | "code";
  referral_code: string;
  referred_at: string;
  converted_at: string | null;
  first_paid_at: string | null;
}

export interface AffiliateEarningRow {
  id: string;
  referral_id: string;
  affiliate_id: string;
  provider_order_id: string;
  provider: string;
  plan_id: string;
  amount_minor: number;
  commission_minor: number;
  currency: "INR" | "USD";
  status: "pending" | "approved" | "paid";
  payout_reference: string | null;
  paid_at: string | null;
  created_at: string;
}

export interface AffiliateStats {
  clicks: number;
  signups: number;
  conversions: number;
  earnedMinor: number;
  pendingMinor: number;
  paidMinor: number;
  currency: "INR" | "USD";
}

const AFFILIATE_COLS =
  "id, user_id, code, status, payout_upi, payout_bank_name, payout_account_holder, payout_account_number, payout_ifsc, created_at";
const REFERRAL_COLS =
  "id, affiliate_id, referred_user_id, source, referral_code, referred_at, converted_at, first_paid_at";
const EARNING_COLS =
  "id, referral_id, affiliate_id, provider_order_id, provider, plan_id, amount_minor, commission_minor, currency, status, payout_reference, paid_at, created_at";

export async function findAffiliateByCode(
  db: SupabaseClient,
  code: string,
): Promise<AffiliateRow | null> {
  if (!isValidReferralCode(code)) return null;
  const { data, error } = await db
    .from("affiliates")
    .select(AFFILIATE_COLS)
    .eq("code", code)
    .maybeSingle();
  if (error || !data) return null;
  return data as unknown as AffiliateRow;
}

export async function getAffiliateByUserId(
  db: SupabaseClient,
  userId: string,
): Promise<AffiliateRow | null> {
  const { data, error } = await db
    .from("affiliates")
    .select(AFFILIATE_COLS)
    .eq("user_id", userId)
    .maybeSingle();
  if (error || !data) return null;
  return data as unknown as AffiliateRow;
}

/** A fresh 6-digit code no affiliate holds yet (retries on collision). */
export async function generateUniqueAffiliateCode(
  db: SupabaseClient,
  attempts = 10,
): Promise<string> {
  for (let i = 0; i < attempts; i++) {
    const code = generateReferralCode();
    const existing = await findAffiliateByCode(db, code);
    if (!existing) return code;
  }
  throw new Error("Could not generate a unique affiliate code.");
}

/**
 * Join the program: one affiliate row per user. Idempotent — a user
 * who already joined gets their existing row back.
 */
export async function createAffiliate(
  db: SupabaseClient,
  userId: string,
): Promise<AffiliateRow> {
  const existing = await getAffiliateByUserId(db, userId);
  if (existing) return existing;
  for (let attempt = 0; attempt < 3; attempt++) {
    const code = await generateUniqueAffiliateCode(db);
    const { error } = await db.from("affiliates").insert({
      user_id: userId,
      code,
      status: "active",
    });
    if (!error) {
      const created = await getAffiliateByUserId(db, userId);
      if (created) return created;
      throw new Error("Affiliate row could not be read back after insert.");
    }
    // 23505 = the code (or the user) was taken in a race — retry.
    if ((error as { code?: string }).code !== "23505") throw error;
    const raced = await getAffiliateByUserId(db, userId);
    if (raced) return raced;
  }
  throw new Error("Could not create the affiliate record.");
}

/** Record one click on a referral link. Never throws. */
export async function recordClick(
  db: SupabaseClient,
  code: string,
): Promise<AffiliateClickRow | null> {
  try {
    const affiliate = await findAffiliateByCode(db, code);
    if (!affiliate || affiliate.status !== "active") return null;
    const { error } = await db.from("affiliate_clicks").insert({
      affiliate_id: affiliate.id,
      code,
    });
    if (error) return null;
    return { id: "", affiliate_id: affiliate.id, code, clicked_at: new Date().toISOString() };
  } catch {
    return null;
  }
}

/**
 * Record a referral once per referred user. Idempotent — a second
 * call for the same user returns the original row, so a returning
 * user can never be re-attributed. Never throws.
 */
export async function recordReferral(
  db: SupabaseClient,
  input: {
    affiliateId: string;
    referredUserId: string;
    source: "link" | "code";
    referralCode: string;
  },
): Promise<AffiliateReferralRow | null> {
  try {
    const { data: existing } = await db
      .from("affiliate_referrals")
      .select(REFERRAL_COLS)
      .eq("referred_user_id", input.referredUserId)
      .maybeSingle();
    if (existing) return existing as unknown as AffiliateReferralRow;
    const { error } = await db.from("affiliate_referrals").insert({
      affiliate_id: input.affiliateId,
      referred_user_id: input.referredUserId,
      source: input.source,
      referral_code: input.referralCode,
    });
    if (error) {
      // Race: another request recorded this user first.
      if ((error as { code?: string }).code === "23505") {
        const { data: raced } = await db
          .from("affiliate_referrals")
          .select(REFERRAL_COLS)
          .eq("referred_user_id", input.referredUserId)
          .maybeSingle();
        return (raced as unknown as AffiliateReferralRow | null) ?? null;
      }
      return null;
    }
    const { data: created } = await db
      .from("affiliate_referrals")
      .select(REFERRAL_COLS)
      .eq("referred_user_id", input.referredUserId)
      .maybeSingle();
    return (created as unknown as AffiliateReferralRow | null) ?? null;
  } catch {
    return null;
  }
}

export async function getAffiliateStats(
  db: SupabaseClient,
  affiliateId: string,
): Promise<AffiliateStats> {
  const empty: AffiliateStats = {
    clicks: 0,
    signups: 0,
    conversions: 0,
    earnedMinor: 0,
    pendingMinor: 0,
    paidMinor: 0,
    currency: "INR",
  };
  try {
    const [{ count: clicks }, { data: referrals }, { data: earnings }] = await Promise.all([
      db.from("affiliate_clicks").select("id", { count: "exact", head: true }).eq("affiliate_id", affiliateId),
      db.from("affiliate_referrals").select("id, converted_at").eq("affiliate_id", affiliateId),
      db.from("affiliate_earnings").select("commission_minor, currency, status").eq("affiliate_id", affiliateId),
    ]);
    const referralRows = (referrals ?? []) as { converted_at: string | null }[];
    const earningRows = (earnings ?? []) as { commission_minor: number; currency: string; status: string }[];
    return {
      ...empty,
      clicks: clicks ?? 0,
      signups: referralRows.length,
      conversions: referralRows.filter((r) => r.converted_at !== null).length,
      earnedMinor: earningRows.reduce((s, e) => s + Number(e.commission_minor ?? 0), 0),
      pendingMinor: earningRows
        .filter((e) => e.status === "pending" || e.status === "approved")
        .reduce((s, e) => s + Number(e.commission_minor ?? 0), 0),
      paidMinor: earningRows
        .filter((e) => e.status === "paid")
        .reduce((s, e) => s + Number(e.commission_minor ?? 0), 0),
      currency: (earningRows[0]?.currency === "USD" ? "USD" : "INR") as "INR" | "USD",
    };
  } catch {
    return empty;
  }
}

/**
 * Webhook hook: after a VERIFIED, applied payment for a workspace,
 * pay the affiliate who referred that workspace's owner 30% of the
 * order amount. Renewals are new provider orders, so they earn
 * again; redeliveries are safe (UNIQUE referral + provider order).
 * Never throws — billing must never fail because tracking did.
 * Returns the earning, or null when nothing was earned.
 */
export async function recordEarningForPayment(
  db: SupabaseClient,
  input: { workspaceId: string; order: BillingOrderRow },
): Promise<{ earning: AffiliateEarningRow; referral: AffiliateReferralRow } | null> {
  try {
    const commission = computeCommissionMinor(input.order.amountMinor);
    if (commission <= 0) return null;

    const { data: members } = await db
      .from("workspace_memberships")
      .select("user_id, role")
      .eq("workspace_id", input.workspaceId);
    const memberRows = (members ?? []) as { user_id: string; role: string }[];
    if (memberRows.length === 0) return null;
    const owners = memberRows.filter((m) => m.role === "owner");
    const candidates = owners.length > 0 ? owners : memberRows;

    let referral: AffiliateReferralRow | null = null;
    for (const candidate of candidates) {
      const { data } = await db
        .from("affiliate_referrals")
        .select(REFERRAL_COLS)
        .eq("referred_user_id", candidate.user_id)
        .maybeSingle();
      if (data) {
        referral = data as unknown as AffiliateReferralRow;
        break;
      }
    }
    if (!referral) return null;

    const { error: insertError } = await db.from("affiliate_earnings").insert({
      referral_id: referral.id,
      affiliate_id: referral.affiliate_id,
      provider_order_id: input.order.providerOrderId,
      provider: input.order.provider,
      plan_id: input.order.planId,
      amount_minor: input.order.amountMinor,
      commission_minor: commission,
      currency: input.order.currency,
      status: "pending",
    });
    if (insertError && (insertError as { code?: string }).code !== "23505") return null;

    const { data: earning } = await db
      .from("affiliate_earnings")
      .select(EARNING_COLS)
      .eq("referral_id", referral.id)
      .eq("provider_order_id", input.order.providerOrderId)
      .maybeSingle();
    if (!earning) return null;

    // First conversion only: later renewals earn again but do not
    // rewrite the first-conversion timestamps.
    if (!referral.converted_at) {
      const now = new Date().toISOString();
      await db
        .from("affiliate_referrals")
        .update({ converted_at: now, first_paid_at: now })
        .eq("id", referral.id);
      referral = { ...referral, converted_at: now, first_paid_at: now };
    }
    return { earning: earning as unknown as AffiliateEarningRow, referral };
  } catch {
    return null;
  }
}

export interface PendingEarning extends AffiliateEarningRow {
  affiliateCode: string;
  payoutUpi: string | null;
  payoutBankName: string | null;
  payoutAccountHolder: string | null;
  payoutAccountNumber: string | null;
  payoutIfsc: string | null;
  referredUserId: string;
}

/** Admin: every pending earning, enriched with the affiliate's payout details. */
export async function listPendingEarnings(db: SupabaseClient): Promise<PendingEarning[]> {
  const { data: earnings, error } = await db
    .from("affiliate_earnings")
    .select(EARNING_COLS)
    .eq("status", "pending")
    .order("created_at", { ascending: true });
  if (error || !earnings) return [];
  const rows = earnings as unknown as AffiliateEarningRow[];
  if (rows.length === 0) return [];

  const { data: affiliates } = await db
    .from("affiliates")
    .select("id, code, payout_upi, payout_bank_name, payout_account_holder, payout_account_number, payout_ifsc")
    .in("id", [...new Set(rows.map((r) => r.affiliate_id))]);
  const affiliateById = new Map(
    ((affiliates ?? []) as (AffiliateRow & { code: string })[]).map((a) => [a.id, a]),
  );
  const { data: referrals } = await db
    .from("affiliate_referrals")
    .select("id, referred_user_id")
    .in("id", [...new Set(rows.map((r) => r.referral_id))]);
  const referralById = new Map(
    ((referrals ?? []) as { id: string; referred_user_id: string }[]).map((r) => [r.id, r.referred_user_id]),
  );
  return rows.map((r) => {
    const a = affiliateById.get(r.affiliate_id);
    return {
      ...r,
      affiliateCode: a?.code ?? "—",
      payoutUpi: a?.payout_upi ?? null,
      payoutBankName: a?.payout_bank_name ?? null,
      payoutAccountHolder: a?.payout_account_holder ?? null,
      payoutAccountNumber: a?.payout_account_number ?? null,
      payoutIfsc: a?.payout_ifsc ?? null,
      referredUserId: referralById.get(r.referral_id) ?? "",
    };
  });
}

/**
 * Admin: mark a batch of one affiliate's pending earnings paid.
 * All earnings must share one currency. Writes the payout row
 * after the earnings update. Throws on validation errors — the
 * route turns them into 400s.
 */
export async function markPayoutPaid(
  db: SupabaseClient,
  input: { affiliateId: string; earningIds: string[]; reference: string; paidBy: string | null },
): Promise<{ amountMinor: number; currency: "INR" | "USD"; count: number }> {
  const reference = input.reference.trim();
  if (reference === "") throw new Error("A payout reference is required.");
  if (input.earningIds.length === 0) throw new Error("No earnings selected.");
  const { data: earnings, error } = await db
    .from("affiliate_earnings")
    .select("id, commission_minor, currency, status")
    .in("id", input.earningIds)
    .eq("affiliate_id", input.affiliateId)
    .eq("status", "pending");
  if (error) throw error;
  const rows = (earnings ?? []) as { id: string; commission_minor: number; currency: string; status: string }[];
  if (rows.length === 0) throw new Error("No pending earnings match that selection.");
  if (rows.length !== input.earningIds.length) {
    throw new Error("Some selected earnings are no longer pending.");
  }
  const currency = rows[0]!.currency;
  if (!rows.every((r) => r.currency === currency)) {
    throw new Error("A payout covers one currency only — split INR and USD.");
  }
  const amountMinor = rows.reduce((s, r) => s + Number(r.commission_minor ?? 0), 0);
  const paidAt = new Date().toISOString();
  const { error: updateError } = await db
    .from("affiliate_earnings")
    .update({ status: "paid", payout_reference: reference, paid_at: paidAt })
    .in("id", input.earningIds)
    .eq("affiliate_id", input.affiliateId)
    .eq("status", "pending");
  if (updateError) throw updateError;
  const { error: payoutError } = await db.from("affiliate_payouts").insert({
    affiliate_id: input.affiliateId,
    amount_minor: amountMinor,
    currency,
    reference,
    earning_ids: input.earningIds,
    paid_by: input.paidBy,
    paid_at: paidAt,
  });
  if (payoutError) throw payoutError;
  return { amountMinor, currency: currency as "INR" | "USD", count: rows.length };
}

/** Save the affiliate's own payout details (UPI and/or bank). */
export async function updatePayoutDetails(
  db: SupabaseClient,
  affiliateId: string,
  input: PayoutDetailsInput,
): Promise<void> {
  const { error } = await db
    .from("affiliates")
    .update({
      payout_upi: (input.upi ?? "").trim() || null,
      payout_bank_name: (input.bankName ?? "").trim() || null,
      payout_account_holder: (input.accountHolder ?? "").trim() || null,
      payout_account_number: (input.accountNumber ?? "").trim() || null,
      payout_ifsc: (input.ifsc ?? "").trim().toUpperCase() || null,
    })
    .eq("id", affiliateId);
  if (error) throw error;
}
