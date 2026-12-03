/**
 * POST /api/affiliates/join — one-click join for a signed-in user.
 * Creates the affiliate row and generates their unique 6-digit
 * code. Idempotent: joining twice returns the existing record.
 */

import { getAuthenticatedUser, unauthorized } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/service";
import { createAffiliate } from "@/lib/affiliates/store";
import { referralLink } from "@/lib/affiliates";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  const user = await getAuthenticatedUser(request);
  if (!user) return unauthorized();
  try {
    const affiliate = await createAffiliate(createServiceClient(), user.id);
    const origin = new URL(request.url).origin;
    return Response.json({
      ok: true,
      affiliate: {
        code: affiliate.code,
        status: affiliate.status,
        link: referralLink(affiliate.code, origin),
      },
    });
  } catch (err) {
    return Response.json(
      {
        ok: false,
        code: "AFFILIATE_UNAVAILABLE",
        message:
          err instanceof Error && err.message.includes("unique")
            ? "Could not generate a referral code. Try again."
            : "The affiliate program is not available yet. Try again later.",
      },
      { status: 503 },
    );
  }
}
