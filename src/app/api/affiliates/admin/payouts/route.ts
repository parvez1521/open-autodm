/**
 * /api/affiliates/admin/payouts — owner-only payout administration.
 *
 * GET: every pending earning, grouped by affiliate in the client.
 * POST { affiliateId, earningIds, reference }: mark that batch
 * paid and record the payout. Payouts are manual — the reference
 * is the UPI/bank transaction reference the owner used.
 *
 * Owner gate: isOwnerFree (env OWNER_USER_ID/OWNER_EMAIL or the
 * hardcoded owner email) — the same identity as the forever-free
 * comp and the Cross Posting admin gate. Fail-closed: anyone else
 * gets 403.
 */

import { getAuthenticatedUser, unauthorized } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/service";
import { isOwnerFree } from "@/lib/owner";
import { listPendingEarnings, markPayoutPaid } from "@/lib/affiliates/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function requireOwner(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) return { user: null, response: unauthorized() };
  if (!isOwnerFree(user)) {
    return {
      user: null,
      response: Response.json(
        { ok: false, code: "FORBIDDEN", message: "Only the owner can manage payouts." },
        { status: 403 },
      ),
    };
  }
  return { user, response: null as Response | null };
}

export async function GET(request: Request): Promise<Response> {
  const { response } = await requireOwner(request);
  if (response) return response;
  try {
    const pending = await listPendingEarnings(createServiceClient());
    return Response.json({ ok: true, pending });
  } catch {
    return Response.json(
      { ok: false, code: "AFFILIATE_UNAVAILABLE", message: "Payouts are not available yet." },
      { status: 503 },
    );
  }
}

export async function POST(request: Request): Promise<Response> {
  const { user, response } = await requireOwner(request);
  if (response || !user) return response ?? unauthorized();
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ ok: false, code: "BAD_JSON", message: "Invalid request body." }, { status: 400 });
  }
  const affiliateId = typeof body["affiliateId"] === "string" ? body["affiliateId"] : "";
  const earningIds = Array.isArray(body["earningIds"])
    ? (body["earningIds"] as unknown[]).filter((v): v is string => typeof v === "string")
    : [];
  const reference = typeof body["reference"] === "string" ? body["reference"] : "";
  if (affiliateId === "" || earningIds.length === 0 || reference.trim() === "") {
    return Response.json(
      { ok: false, code: "BAD_REQUEST", message: "Affiliate, earnings and a payout reference are required." },
      { status: 400 },
    );
  }
  try {
    const result = await markPayoutPaid(createServiceClient(), {
      affiliateId,
      earningIds,
      reference,
      paidBy: user.email ?? user.id,
    });
    return Response.json({ ok: true, ...result });
  } catch (err) {
    return Response.json(
      { ok: false, code: "PAYOUT_FAILED", message: err instanceof Error ? err.message : "Could not mark the payout paid." },
      { status: 400 },
    );
  }
}
