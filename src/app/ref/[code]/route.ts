/**
 * GET /ref/{code} — affiliate referral link.
 *
 * A creator's personal link (e.g. opendm.in/ref/482913). Records
 * the click, sets a 30-day attribution cookie, and redirects to the
 * homepage. This is NOT /r/[code] — that route is automation DM
 * link tracking and is left alone.
 *
 * Fail-open by design: an unknown or invalid code, or a database
 * that is down or missing the affiliates tables, still redirects
 * to / — a referral link must never become a dead end.
 */

import { NextResponse, type NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import {
  AFFILIATE_COOKIE,
  AFFILIATE_COOKIE_MAX_AGE_SECONDS,
  AFFILIATE_COOKIE_SOURCE,
  isValidReferralCode,
} from "@/lib/affiliates";
import { recordClick } from "@/lib/affiliates/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ code: string }> },
): Promise<NextResponse> {
  const { code } = await params;
  const home = new URL("/", request.url);
  const response = NextResponse.redirect(home, { status: 302 });
  if (!isValidReferralCode(code)) return response;
  // The click is best-effort: recordClick never throws, and a
  // missing table just means no click is stored.
  await recordClick(createServiceClient(), code);
  response.cookies.set(AFFILIATE_COOKIE, code, {
    maxAge: AFFILIATE_COOKIE_MAX_AGE_SECONDS,
    path: "/",
    sameSite: "lax",
  });
  response.cookies.set(AFFILIATE_COOKIE_SOURCE, "link", {
    maxAge: AFFILIATE_COOKIE_MAX_AGE_SECONDS,
    path: "/",
    sameSite: "lax",
  });
  return response;
}
