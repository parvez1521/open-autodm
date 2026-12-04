/**
 * Enterprise inquiries — owner order 2026-12-04.
 *
 * The Enterprise "Contact us" button opens a form (name, email,
 * company, how many Instagram accounts they run, message) instead of
 * a dead mailto: link. Submitting saves the inquiry to Supabase and
 * emails the details to the owner.
 *
 * MAIL PATH — Cloudflare Workers + MailChannels (free plan, API key):
 * the app already runs on a Cloudflare Worker; the send is attempted
 * from the API route with the MAILCHANNELS_API_KEY worker secret as
 * the `X-Api-Key` header. The tx API rejects sends without a key
 * (HTTP 401 — proven live 2026-12-04: the first keyless attempt
 * failed exactly that way). The row records mail_status
 * ('sent' | 'failed') so a failed send is never silent — the
 * owner-only admin page surfaces it.
 *
 * DNS (done 2026-12-04, Cloudflare dashboard/API):
 *   1. TXT `_mailchannels.opendm.in` → `v=mc1 auth=bukeda3x`
 *      (domain lockdown — MailChannels only accepts mail from this
 *      Worker account for opendm.in. The old `cfid=` format was
 *      retired by MailChannels on 2024-08-31 and authorizes nobody.)
 *   2. SPF on opendm.in merged:
 *      `v=spf1 include:_spf.mx.cloudflare.net include:relay.mailchannels.net ~all`
 *      (do NOT create a second SPF record — one SPF record per domain)
 *   3. Optional hardening — DKIM: generate a key pair, publish the
 *      public key as TXT `mailchannels._domainkey.opendm.in`, and set
 *      the private key as the MAILCHANNELS_DKIM_PRIVATE_KEY worker
 *      secret. The send below includes the DKIM signature only when
 *      that secret is set; without it the mail still sends unsigned.
 * Without the key secret set, the send below returns a clear
 * not-configured failure (never throws, never sends without the key)
 * and the inquiry is saved with mail_status 'failed' — nothing is
 * lost, and the admin page shows it.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import { createLogger } from "@/lib/logger";
import { normalizeWaitlistEmail } from "@/lib/waitlist";

const logger = createLogger("enterprise-inquiry");

/** The inbox the inquiry mail goes to (verified live + receiving). */
export const ENTERPRISE_SUPPORT_EMAIL = "support@opendm.in";
export const ENTERPRISE_MAILTO = `mailto:${ENTERPRISE_SUPPORT_EMAIL}`;

/** Owner's WhatsApp (given by the owner, 2026-12-04). */
export const ENTERPRISE_WHATSAPP_NUMBER = "917249287797";
export const ENTERPRISE_WHATSAPP_MESSAGE = "Hi, I want Enterprise pricing for OpenDM";
export const ENTERPRISE_WHATSAPP_URL =
  `https://wa.me/${ENTERPRISE_WHATSAPP_NUMBER}?text=${encodeURIComponent(ENTERPRISE_WHATSAPP_MESSAGE)}`;

export interface EnterpriseInquiryInput {
  name: string;
  email: string;
  company: string | null;
  accounts: number;
  message: string | null;
}

export type EnterpriseInquiryErrors = Partial<Record<"name" | "email" | "company" | "accounts" | "message", string>>;

const MAX_NAME = 100;
const MAX_COMPANY = 100;
const MAX_MESSAGE = 2000;
const MAX_ACCOUNTS = 10000;

function asText(raw: unknown, max: number): string | null {
  if (typeof raw !== "string") return null;
  const text = raw.trim();
  if (text.length === 0 || text.length > max) return null;
  return text;
}

/**
 * Validate a submitted inquiry. Pure — the API route and the tests
 * both import it. `accounts` accepts a JSON number or a numeric
 * string (form inputs post strings).
 */
export function validateEnterpriseInquiry(
  body: unknown,
): { ok: true; value: EnterpriseInquiryInput } | { ok: false; errors: EnterpriseInquiryErrors } {
  const errors: EnterpriseInquiryErrors = {};
  const fields = (body ?? {}) as Record<string, unknown>;

  const name = asText(fields.name, MAX_NAME);
  if (!name) errors.name = "Enter your name.";
  const email = normalizeWaitlistEmail(fields.email);
  if (!email) errors.email = "Enter a valid email address.";
  let company: string | null = null;
  if (fields.company !== undefined && fields.company !== null && String(fields.company).trim() !== "") {
    company = asText(fields.company, MAX_COMPANY);
    if (!company) errors.company = "Company name is too long.";
  }
  let accounts: number | null = null;
  const rawAccounts = fields.accounts;
  const parsedAccounts =
    typeof rawAccounts === "number"
      ? rawAccounts
      : typeof rawAccounts === "string" && rawAccounts.trim() !== ""
        ? Number(rawAccounts.trim())
        : NaN;
  if (Number.isInteger(parsedAccounts) && parsedAccounts >= 1 && parsedAccounts <= MAX_ACCOUNTS) {
    accounts = parsedAccounts;
  } else {
    errors.accounts = "Enter how many accounts you run (1 or more).";
  }
  let message: string | null = null;
  if (fields.message !== undefined && fields.message !== null && String(fields.message).trim() !== "") {
    message = asText(fields.message, MAX_MESSAGE);
    if (!message) errors.message = "Message is too long.";
  }

  if (!name || !email || accounts === null || Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }
  return { ok: true, value: { name, email, company, accounts, message } };
}

export type EnterpriseMailStatus = "pending" | "sent" | "failed";

export interface EnterpriseInquiryRow extends EnterpriseInquiryInput {
  id: string;
  mail_status: EnterpriseMailStatus;
  mail_error: string | null;
  created_at: string;
}

/** Insert an inquiry row (mail_status 'pending'). Never throws — null on failure. */
export async function saveEnterpriseInquiry(
  db: SupabaseClient,
  input: EnterpriseInquiryInput,
): Promise<EnterpriseInquiryRow | null> {
  try {
    const { data, error } = await db
      .from("enterprise_inquiries")
      .insert({
        name: input.name,
        email: input.email,
        company: input.company,
        accounts: input.accounts,
        message: input.message,
        mail_status: "pending",
      })
      .select("id, name, email, company, accounts, message, mail_status, mail_error, created_at")
      .single();
    if (error || !data) {
      logger.error({ error: error?.message }, "enterprise inquiry insert failed");
      return null;
    }
    return data as EnterpriseInquiryRow;
  } catch (err) {
    logger.error({ error: err instanceof Error ? err.message : String(err) }, "enterprise inquiry insert failed");
    return null;
  }
}

/** Record the mail outcome on a saved row. Never throws. */
export async function markEnterpriseInquiryMail(
  db: SupabaseClient,
  id: string,
  status: Exclude<EnterpriseMailStatus, "pending">,
  mailError: string | null,
): Promise<void> {
  try {
    const { error } = await db
      .from("enterprise_inquiries")
      .update({ mail_status: status, mail_error: mailError })
      .eq("id", id);
    if (error) logger.error({ error: error.message, id }, "enterprise inquiry mail-status update failed");
  } catch (err) {
    logger.error({ error: err instanceof Error ? err.message : String(err), id }, "enterprise inquiry mail-status update failed");
  }
}

/** Newest-first list for the owner-only admin page. Never throws — [] on failure. */
export async function listEnterpriseInquiries(db: SupabaseClient): Promise<EnterpriseInquiryRow[]> {
  try {
    const { data, error } = await db
      .from("enterprise_inquiries")
      .select("id, name, email, company, accounts, message, mail_status, mail_error, created_at")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error || !data) {
      logger.error({ error: error?.message }, "enterprise inquiry list failed");
      return [];
    }
    return data as EnterpriseInquiryRow[];
  } catch (err) {
    logger.error({ error: err instanceof Error ? err.message : String(err) }, "enterprise inquiry list failed");
    return [];
  }
}

const MAILCHANNELS_SEND_URL = "https://api.mailchannels.net/tx/v1/send";

/** Sender the mail goes out as — must be an opendm.in address (SPF + lockdown). */
const MAIL_FROM_EMAIL = "noreply@opendm.in";
const MAIL_FROM_NAME = "OpenDM Enterprise";

function mailBody(inquiry: EnterpriseInquiryInput): string {
  return [
    "New Enterprise inquiry from opendm.in",
    "",
    `Name: ${inquiry.name}`,
    `Email: ${inquiry.email}`,
    `Company: ${inquiry.company ?? "—"}`,
    `Instagram accounts: ${inquiry.accounts}`,
    `Message: ${inquiry.message ?? "—"}`,
    "",
    `Reply to ${inquiry.email} to follow up.`,
  ].join("\n");
}

/**
 * Send the inquiry to the owner via MailChannels (free plan, API key
 * in the MAILCHANNELS_API_KEY worker secret, sent as `X-Api-Key`).
 * Without the key the send is refused outright — a keyless call is
 * the old 401 path, so it is never attempted. Never throws — a
 * failure is a value, so the caller can record it on the row and
 * still tell the visitor the inquiry was saved.
 */
export async function sendEnterpriseInquiryMail(
  inquiry: EnterpriseInquiryInput,
): Promise<{ ok: boolean; status: number; error?: string }> {
  const apiKey = process.env.MAILCHANNELS_API_KEY;
  if (!apiKey) {
    logger.error(
      { error: 'MailChannels API key not configured' },
      'enterprise inquiry mail failed',
    );
    return { ok: false, status: 0, error: 'MailChannels API key not configured' };
  }
  const dkimKey = process.env.MAILCHANNELS_DKIM_PRIVATE_KEY;
  const payload: Record<string, unknown> = {
    personalizations: [{ to: [{ email: ENTERPRISE_SUPPORT_EMAIL }] }],
    from: { email: MAIL_FROM_EMAIL, name: MAIL_FROM_NAME },
    reply_to: { email: inquiry.email, name: inquiry.name },
    subject: `Enterprise inquiry — ${inquiry.name} (${inquiry.accounts} accounts)`,
    content: [{ type: "text/plain", value: mailBody(inquiry) }],
  };
  if (dkimKey) {
    payload.dkim_domain = "opendm.in";
    payload.dkim_selector = "mailchannels";
    payload.dkim_private_key = dkimKey;
  }
  try {
    const res = await fetch(MAILCHANNELS_SEND_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Api-Key": apiKey },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      const error = `MailChannels ${res.status}${text ? `: ${text.slice(0, 200)}` : ""}`;
      logger.error({ status: res.status }, "enterprise inquiry mail failed");
      return { ok: false, status: res.status, error };
    }
    return { ok: true, status: res.status };
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    logger.error({ error }, "enterprise inquiry mail failed");
    return { ok: false, status: 0, error };
  }
}
