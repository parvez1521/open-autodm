/**
 * /admin/affiliates — owner-only payout administration (2026-12-03).
 *
 * Lists every pending affiliate earning, grouped by affiliate,
 * with the affiliate's payout details (UPI / bank) and a
 * mark-paid form (reference = the UPI/bank transaction reference
 * the owner used). Payouts are manual — nothing here moves money.
 *
 * Gate: isOwnerFree (src/lib/owner.ts) — the same identity as the
 * forever-free comp and the Cross Posting admin gate. Anyone else
 * gets notFound(), like /admin: the panel's existence is not
 * revealed. The service client is built only after the gate passes.
 */

import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { createServerClient } from "@/lib/supabase";
import { createServiceClient } from "@/lib/supabase/service";
import { isOwnerFree } from "@/lib/owner";
import { listPendingEarnings, type PendingEarning } from "@/lib/affiliates/store";
import { formatPriceMinor } from "@/lib/billing/geo";
import { MarkPaidForm } from "./MarkPaidForm";

export const dynamic = "force-dynamic";

function dateOnly(iso: string | null | undefined): string {
  return iso ? iso.slice(0, 10) : "—";
}

export default async function AdminAffiliatesPage() {
  let user: { id: string; email?: string | null } | null = null;
  try {
    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);
    const {
      data: { user: sessionUser },
    } = await supabase.auth.getUser();
    user = sessionUser;
  } catch {
    user = null;
  }
  if (!user || !isOwnerFree({ id: user.id, email: user.email ?? undefined })) notFound();

  let pending: PendingEarning[];
  try {
    pending = await listPendingEarnings(createServiceClient());
  } catch {
    pending = [];
  }

  const groups = new Map<string, PendingEarning[]>();
  for (const earning of pending) {
    const list = groups.get(earning.affiliate_id) ?? [];
    list.push(earning);
    groups.set(earning.affiliate_id, list);
  }
  const totalPendingMinor = pending.reduce((s, e) => s + Number(e.commission_minor ?? 0), 0);

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Affiliate payouts</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Pending earnings from referred payments. Payouts are manual — pay the affiliate by UPI or
        bank, then mark the batch paid with the transaction reference.
      </p>
      <p className="mt-3 text-sm text-muted-foreground">
        {pending.length} pending earning{pending.length === 1 ? "" : "s"} ·{" "}
        {formatPriceMinor(totalPendingMinor, "INR")} total (INR only — USD earnings are listed per group)
      </p>

      {pending.length === 0 ? (
        <div className="mt-8 rounded-xl border border-border bg-card p-5">
          <p className="text-sm text-foreground">No pending payouts.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Earnings appear here when a referred user pays and the webhook records the 30% commission.
          </p>
        </div>
      ) : (
        <div className="mt-8 space-y-6">
          {[...groups.entries()].map(([affiliateId, earnings]) => {
            const first = earnings[0]!;
            const currency = earnings[0]!.currency;
            const groupTotal = earnings.reduce((s, e) => s + Number(e.commission_minor ?? 0), 0);
            const payoutLines = [
              first.payoutUpi ? `UPI ${first.payoutUpi}` : null,
              first.payoutBankName
                ? `${first.payoutBankName} · ${first.payoutAccountHolder ?? "—"} · ${first.payoutAccountNumber ?? "—"} · ${first.payoutIfsc ?? "—"}`
                : null,
            ].filter(Boolean);
            return (
              <section key={affiliateId} className="rounded-xl border border-border bg-card p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="font-mono text-lg font-bold tracking-[0.15em]">{first.affiliateCode}</h2>
                  <p className="text-sm font-semibold">
                    {formatPriceMinor(groupTotal, currency)} · {earnings.length} earning
                    {earnings.length === 1 ? "" : "s"}
                  </p>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {payoutLines.length > 0 ? payoutLines.join(" — ") : "No payout details saved yet."}
                </p>
                <table className="mt-4 w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                      <th className="py-2 pr-3 font-medium">Date</th>
                      <th className="py-2 pr-3 font-medium">Plan</th>
                      <th className="py-2 pr-3 font-medium">Order amount</th>
                      <th className="py-2 pr-3 font-medium">Commission</th>
                      <th className="py-2 font-medium">Provider</th>
                    </tr>
                  </thead>
                  <tbody>
                    {earnings.map((e) => (
                      <tr key={e.id} className="border-b border-border/60 last:border-0">
                        <td className="py-2 pr-3">{dateOnly(e.created_at)}</td>
                        <td className="py-2 pr-3">{e.plan_id}</td>
                        <td className="py-2 pr-3">{formatPriceMinor(e.amount_minor, e.currency)}</td>
                        <td className="py-2 pr-3 font-medium">{formatPriceMinor(e.commission_minor, e.currency)}</td>
                        <td className="py-2">{e.provider}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <MarkPaidForm
                  affiliateId={affiliateId}
                  earningIds={earnings.map((e) => e.id)}
                  totalLabel={formatPriceMinor(groupTotal, currency)}
                />
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
