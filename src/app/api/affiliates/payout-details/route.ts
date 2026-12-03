/**
 * POST /api/affiliates/payout-details — the signed-in affiliate
 * saves their own payout details (UPI ID and/or bank details).
 * Manual payouts only: nothing here moves money.
 */

import { getAuthenticatedUser, unauthorized } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/service";
import { validatePayoutDetails } from "@/lib/affiliates";
import { getAffiliateByUserId, updatePayoutDetails } from "@/lib/affiliates/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  const user = await getAuthenticatedUser(request);
  if (!user) return unauthorized();
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ ok: false, code: "BAD_JSON", message: "Invalid request body." }, { status: 400 });
  }
  const input = {
    upi: typeof body["upi"] === "string" ? body["upi"] : null,
    bankName: typeof body["bankName"] === "string" ? body["bankName"] : null,
    accountHolder: typeof body["accountHolder"] === "string" ? body["accountHolder"] : null,
    accountNumber: typeof body["accountNumber"] === "string" ? body["accountNumber"] : null,
    ifsc: typeof body["ifsc"] === "string" ? body["ifsc"] : null,
  };
  const error = validatePayoutDetails(input);
  if (error) {
    return Response.json({ ok: false, code: "INVALID_PAYOUT_DETAILS", message: error }, { status: 400 });
  }
  const db = createServiceClient();
  try {
    const affiliate = await getAffiliateByUserId(db, user.id);
    if (!affiliate) {
      return Response.json(
        { ok: false, code: "NOT_AFFILIATE", message: "Join the affiliate program first." },
        { status: 400 },
      );
    }
    await updatePayoutDetails(db, affiliate.id, input);
    return Response.json({ ok: true });
  } catch {
    return Response.json(
      { ok: false, code: "AFFILIATE_UNAVAILABLE", message: "Could not save payout details. Try again later." },
      { status: 503 },
    );
  }
}
