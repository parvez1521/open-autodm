/**
 * POST /api/enterprise-inquiry — Enterprise "Contact us" form.
 *
 * Public by design (it sits on the pricing page and homepage), so
 * the defences mirror the waitlist route:
 *  - strict validation (see lib/enterpriseInquiries.ts),
 *  - a per-IP in-memory rate limit (per instance; counters reset on
 *    restart — the same documented trade-off as the Studio limiter),
 *  - writes go through the service-role client ONLY: the
 *    enterprise_inquiries table has RLS enabled, no policies, and no
 *    grants to anon/authenticated (migration 20261204000001), so this
 *    route is the single write path.
 *
 * Flow: validate → save row (mail_status 'pending') → send the mail
 * via MailChannels → record the outcome on the row. A failed mail
 * still returns ok:true with mailSent:false — the inquiry IS saved,
 * and the owner-only admin page surfaces the failure. A failed SAVE
 * is the only 500: the inquiry cannot be recorded anywhere.
 */

import { createLogger } from "@/lib/logger";
import { createServiceClient } from "@/lib/supabase/service";
import {
  markEnterpriseInquiryMail,
  saveEnterpriseInquiry,
  sendEnterpriseInquiryMail,
  validateEnterpriseInquiry,
} from "@/lib/enterpriseInquiries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const logger = createLogger("api:enterprise-inquiry");

const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 5;
const hits = new Map<string, number[]>();

function isRateLimited(ip: string, now: number): boolean {
  const kept = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  kept.push(now);
  hits.set(ip, kept);
  return kept.length > MAX_PER_WINDOW;
}

export async function POST(request: Request): Promise<Response> {
  const ip =
    (request.headers.get("x-forwarded-for") ?? "").split(",")[0]?.trim() || "unknown";
  if (isRateLimited(ip, Date.now())) {
    return Response.json(
      { error: "rate_limited", message: "Too many tries just now. Wait a minute and try again." },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "invalid_body", message: "Request body must be JSON." },
      { status: 400 },
    );
  }

  const validated = validateEnterpriseInquiry(body);
  if (!validated.ok) {
    return Response.json(
      { error: "invalid_input", message: "Check the form and try again.", errors: validated.errors },
      { status: 400 },
    );
  }

  const db = createServiceClient();
  try {
    const row = await saveEnterpriseInquiry(db, validated.value);
    if (!row) {
      return Response.json(
        { error: "save_failed", message: "Your inquiry could not be saved. Please try again, or email us directly." },
        { status: 500 },
      );
    }

    const sent = await sendEnterpriseInquiryMail(validated.value);
    await markEnterpriseInquiryMail(db, row.id, sent.ok ? "sent" : "failed", sent.ok ? null : (sent.error ?? "unknown error"));
    if (!sent.ok) {
      logger.error({ inquiryId: row.id, error: sent.error }, "enterprise inquiry mail failed — row saved");
    }
    return Response.json({ ok: true, mailSent: sent.ok });
  } catch {
    // Fail closed: a misconfigured service client or a database
    // outage must surface as a 500 the form can report, never an
    // unhandled throw — and never a silent success.
    return Response.json(
      { error: "save_failed", message: "Your inquiry could not be saved. Please try again, or email us directly." },
      { status: 500 },
    );
  }
}
