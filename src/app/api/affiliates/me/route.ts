/**
 * GET /api/affiliates/me — the signed-in user's affiliate record
 * (or null when they have not joined) plus their stats.
 *
 * Tables not yet applied (migration pending) → the affiliate is
 * reported as null with zeroed stats, never a 500: the dashboard
 * shows the join state and the owner applies the migration next.
 */

import { getAuthenticatedUser, unauthorized } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/service";
import { getAffiliateByUserId, getAffiliateStats } from "@/lib/affiliates/store";
import { referralLink } from "@/lib/affiliates";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  const user = await getAuthenticatedUser(request);
  if (!user) return unauthorized();
  const db = createServiceClient();
  try {
    const affiliate = await getAffiliateByUserId(db, user.id);
    if (!affiliate) {
      return Response.json({ affiliate: null, stats: null });
    }
    const stats = await getAffiliateStats(db, affiliate.id);
    const origin = new URL(request.url).origin;
    return Response.json({
      affiliate: {
        code: affiliate.code,
        status: affiliate.status,
        link: referralLink(affiliate.code, origin),
        payoutUpi: affiliate.payout_upi,
        payoutBankName: affiliate.payout_bank_name,
        payoutAccountHolder: affiliate.payout_account_holder,
        payoutAccountNumber: affiliate.payout_account_number,
        payoutIfsc: affiliate.payout_ifsc,
      },
      stats,
    });
  } catch {
    // Migration not applied yet (or the tables are unreachable):
    // report "not joined" rather than failing the dashboard.
    return Response.json({ affiliate: null, stats: null });
  }
}
