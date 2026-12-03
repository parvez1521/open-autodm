/**
 * Creator affiliate program — pure rules (owner decisions, 2026-12-03).
 *
 *   - 30% commission, RECURRING: every paid order (renewals are new
 *     one-time orders) earns 30% while the referred customer stays
 *     subscribed.
 *   - 30-day attribution window (cookie).
 *   - One 6-digit NUMERIC referral code per affiliate; the personal
 *     link is /ref/<code>. A code typed at signup beats a link
 *     cookie.
 *
 * No I/O here — the store layer (src/lib/affiliates/store.ts) does
 * the database work and the routes do the cookies. Everything in
 * this file is unit-testable without a database. Randomness uses
 * Web Crypto (browser + Node), never node:crypto — this module is
 * imported by client components (the auth forms) and node:crypto
 * cannot be bundled for the browser.
 */

/** Web-Crypto random int in [min, max) — the default code source. */
function webRandomInt(min: number, max: number): number {
  const bytes = new Uint32Array(1);
  globalThis.crypto.getRandomValues(bytes);
  return min + (bytes[0]! % (max - min));
}

/** Commission rate: 30% of every successful payment, incl. renewals. */
export const AFFILIATE_COMMISSION_RATE = 0.3;

/** Attribution cookie name (link clicks + typed codes share it). */
export const AFFILIATE_COOKIE = "odm_ref";
/** Attribution cookie source: 'link' (from /ref) or 'code' (typed). */
export const AFFILIATE_COOKIE_SOURCE = "odm_ref_src";

/** Attribution window: 30 days, in seconds (cookie max-age). */
export const AFFILIATE_COOKIE_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

/** A referral only counts for a brand-new user (created this recently). */
export const AFFILIATE_NEW_USER_WINDOW_MS = 60 * 60 * 1000;

/** True when `code` is a 6-digit numeric referral code. */
export function isValidReferralCode(code: string | null | undefined): code is string {
  return typeof code === "string" && /^[0-9]{6}$/.test(code);
}

/** One random 6-digit code (100000–999999; never a leading zero). */
export function generateReferralCode(random: (min: number, max: number) => number = webRandomInt): string {
  return String(random(100000, 1000000));
}

/** The affiliate's personal referral link. */
export function referralLink(code: string, origin: string): string {
  return `${origin.replace(/\/$/, "")}/ref/${code}`;
}

/**
 * Attribution priority: a code typed at signup beats a link cookie.
 * Either side may be absent or invalid — an invalid code is ignored
 * silently and never blocks signup.
 */
export function resolveAttribution(input: {
  typedCode?: string | null;
  cookieCode?: string | null;
  cookieSource?: string | null;
}): { code: string; source: "link" | "code" } | null {
  if (isValidReferralCode(input.typedCode)) {
    return { code: input.typedCode, source: "code" };
  }
  if (isValidReferralCode(input.cookieCode)) {
    return {
      code: input.cookieCode,
      source: input.cookieSource === "code" ? "code" : "link",
    };
  }
  return null;
}

/** True when the user is new enough for a referral to attach. */
export function isNewUserForAttribution(createdAt: string | null | undefined, now = Date.now()): boolean {
  if (!createdAt) return false;
  const createdMs = Date.parse(createdAt);
  if (Number.isNaN(createdMs)) return false;
  return now - createdMs >= 0 && now - createdMs <= AFFILIATE_NEW_USER_WINDOW_MS;
}

/**
 * Commission on one payment, in minor units (paise/cents), rounded
 * to the nearest minor unit. 30% of ₹299.00 (29900) = ₹89.70 (8970).
 */
export function computeCommissionMinor(amountMinor: number): number {
  if (!Number.isFinite(amountMinor) || amountMinor <= 0) return 0;
  return Math.round(amountMinor * AFFILIATE_COMMISSION_RATE);
}

/** Format minor units as a display amount (₹299.00 / $5.00). */
export function formatMinor(amountMinor: number, currency: "INR" | "USD"): string {
  const major = amountMinor / 100;
  if (currency === "USD") {
    return `$${major.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  return `₹${major.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** UPI IDs look like name@bank (2+ chars each side). */
export function isValidUpiId(value: string): boolean {
  return /^[\w.\-]{1,}@[a-zA-Z]{2,}$/.test(value.trim());
}

/** IFSC: 4 letters, 0, then 6 alphanumerics. */
export function isValidIfsc(value: string): boolean {
  return /^[A-Z]{4}0[A-Z0-9]{6}$/.test(value.trim().toUpperCase());
}

export interface PayoutDetailsInput {
  upi?: string | null;
  bankName?: string | null;
  accountHolder?: string | null;
  accountNumber?: string | null;
  ifsc?: string | null;
}

/**
 * Validate payout details: either a UPI ID, or a complete bank set
 * (bank name + account holder + 9–18 digit account number + IFSC).
 * Returns the error message, or null when valid.
 */
export function validatePayoutDetails(input: PayoutDetailsInput): string | null {
  const upi = (input.upi ?? "").trim();
  const bankName = (input.bankName ?? "").trim();
  const holder = (input.accountHolder ?? "").trim();
  const number = (input.accountNumber ?? "").trim();
  const ifsc = (input.ifsc ?? "").trim();
  const hasBank = bankName !== "" || holder !== "" || number !== "" || ifsc !== "";
  if (upi === "" && !hasBank) return "Add a UPI ID or bank details.";
  if (upi !== "" && !isValidUpiId(upi)) return "That UPI ID does not look right — it should read like name@bank.";
  if (hasBank) {
    if (bankName === "" || holder === "" || number === "" || ifsc === "") {
      return "Bank payouts need the bank name, account holder, account number and IFSC.";
    }
    if (!/^[0-9]{9,18}$/.test(number)) return "The account number should be 9 to 18 digits.";
    // Case-insensitive: the store uppercases on save.
    if (!isValidIfsc(ifsc.toUpperCase())) return "That IFSC does not look right — 4 letters, 0, then 6 characters.";
  }
  return null;
}
