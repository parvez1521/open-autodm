"use client";

/**
 * /affiliates/dashboard — the signed-in affiliate's own page.
 * Code + copyable personal link, clicks / signups / conversions,
 * earned / pending / paid, and the payout-details form (UPI ID or
 * bank details). Payouts are manual — nothing here moves money.
 * Not joined yet → one-click join. Tables not applied yet
 * (migration pending) → the API answers "not joined" and the page
 * shows the join state with a plain note instead of failing.
 */

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuthStore } from "@/lib/store";
import { formatMinor } from "@/lib/affiliates";

interface AffiliateMe {
  code: string;
  status: string;
  link: string;
  payoutUpi: string | null;
  payoutBankName: string | null;
  payoutAccountHolder: string | null;
  payoutAccountNumber: string | null;
  payoutIfsc: string | null;
}

interface AffiliateStats {
  clicks: number;
  signups: number;
  conversions: number;
  earnedMinor: number;
  pendingMinor: number;
  paidMinor: number;
  currency: "INR" | "USD";
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-card px-4 py-3">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-semibold text-foreground">{value}</p>
    </div>
  );
}

export default function AffiliateDashboardPage() {
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [affiliate, setAffiliate] = useState<AffiliateMe | null>(null);
  const [stats, setStats] = useState<AffiliateStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const [copied, setCopied] = useState(false);

  const [upi, setUpi] = useState("");
  const [bankName, setBankName] = useState("");
  const [accountHolder, setAccountHolder] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [ifsc, setIfsc] = useState("");
  const [saving, setSaving] = useState(false);
  const [payoutMessage, setPayoutMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/affiliates/me");
      if (!res.ok) throw new Error("Could not load your affiliate account.");
      const data = (await res.json()) as { affiliate: AffiliateMe | null; stats: AffiliateStats | null };
      setAffiliate(data.affiliate);
      setStats(data.stats);
      if (data.affiliate) {
        setUpi(data.affiliate.payoutUpi ?? "");
        setBankName(data.affiliate.payoutBankName ?? "");
        setAccountHolder(data.affiliate.payoutAccountHolder ?? "");
        setAccountNumber(data.affiliate.payoutAccountNumber ?? "");
        setIfsc(data.affiliate.payoutIfsc ?? "");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your affiliate account.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function join() {
    setJoining(true);
    setError(null);
    try {
      const res = await fetch("/api/affiliates/join", { method: "POST" });
      const data = (await res.json()) as { ok: boolean; message?: string };
      if (!res.ok || !data.ok) throw new Error(data.message ?? "Could not join the program.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not join the program.");
    } finally {
      setJoining(false);
    }
  }

  async function copyLink() {
    if (!affiliate) return;
    try {
      await navigator.clipboard.writeText(affiliate.link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable — the link is selectable in the input.
    }
  }

  async function savePayoutDetails(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setPayoutMessage(null);
    try {
      const res = await fetch("/api/affiliates/payout-details", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ upi, bankName, accountHolder, accountNumber, ifsc }),
      });
      const data = (await res.json()) as { ok: boolean; message?: string };
      if (!res.ok || !data.ok) throw new Error(data.message ?? "Could not save payout details.");
      setPayoutMessage("Payout details saved.");
    } catch (err) {
      setPayoutMessage(err instanceof Error ? err.message : "Could not save payout details.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-tight text-foreground">Affiliates</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Earn 30% of every payment from creators you refer, for as long as they stay subscribed.
      </p>

      {loading ? (
        <p className="mt-8 text-sm text-muted-foreground">Loading your affiliate account…</p>
      ) : error ? (
        <div className="mt-8 rounded-xl border border-border bg-card p-5">
          <p className="text-sm text-foreground">{error}</p>
          <button
            type="button"
            onClick={() => void load()}
            className="mt-3 inline-flex h-9 items-center rounded-lg border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
          >
            Try again
          </button>
        </div>
      ) : !affiliate ? (
        <div className="mt-8 rounded-xl border border-border bg-card p-5">
          <h2 className="text-base font-semibold text-foreground">You have not joined yet</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Join once and you get a 6-digit code and a personal referral link on the spot.
          </p>
          <button
            type="button"
            onClick={() => void join()}
            disabled={joining}
            className="mt-4 inline-flex h-10 items-center rounded-lg bg-foreground px-4 text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {joining ? "Joining…" : "Join the affiliate program"}
          </button>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            <Link href="/affiliates" className="underline underline-offset-4">
              How the program works
            </Link>
            {" — "}30% recurring commission, 30-day cookie, payouts by UPI or bank.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-8 rounded-xl border border-border bg-card p-5">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Your referral code</p>
            <p className="mt-1 font-mono text-3xl font-bold tracking-[0.2em] text-foreground">{affiliate.code}</p>
            <p className="mt-4 text-xs font-medium uppercase tracking-wide text-muted-foreground">Your referral link</p>
            <div className="mt-1 flex flex-col gap-2 sm:flex-row">
              <input
                readOnly
                value={affiliate.link}
                aria-label="Your referral link"
                className="h-10 min-w-0 flex-1 rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none"
              />
              <button
                type="button"
                onClick={() => void copyLink()}
                className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-foreground px-4 text-sm font-semibold text-background transition-opacity hover:opacity-90"
              >
                {copied ? "Copied" : "Copy link"}
              </button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              Share the link, or tell people your code — they type it at signup. A typed code always wins over a link.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Stat label="Clicks" value={String(stats?.clicks ?? 0)} />
            <Stat label="Signups" value={String(stats?.signups ?? 0)} />
            <Stat label="Conversions" value={String(stats?.conversions ?? 0)} />
            <Stat
              label="Total earned"
              value={formatMinor(stats?.earnedMinor ?? 0, stats?.currency ?? "INR")}
            />
            <Stat
              label="Pending payout"
              value={formatMinor(stats?.pendingMinor ?? 0, stats?.currency ?? "INR")}
            />
            <Stat label="Paid out" value={formatMinor(stats?.paidMinor ?? 0, stats?.currency ?? "INR")} />
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            Earnings appear when a referred payment succeeds. Renewals earn again at the same 30%.
          </p>

          <form onSubmit={(e) => void savePayoutDetails(e)} className="mt-8 rounded-xl border border-border bg-card p-5">
            <h2 className="text-base font-semibold text-foreground">Payout details</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Payouts are manual. Add your UPI ID or your bank details — whichever you want to be paid on.
            </p>
            <div className="mt-4 space-y-3">
              <div>
                <label htmlFor="aff-upi" className="micro-label mb-1 block">
                  UPI ID
                </label>
                <input
                  id="aff-upi"
                  type="text"
                  autoComplete="off"
                  value={upi}
                  onChange={(e) => setUpi(e.target.value)}
                  placeholder="name@okhdfcbank"
                  className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none focus:border-foreground/30"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="aff-bank" className="micro-label mb-1 block">
                    Bank name
                  </label>
                  <input
                    id="aff-bank"
                    type="text"
                    autoComplete="off"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    placeholder="HDFC Bank"
                    className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none focus:border-foreground/30"
                  />
                </div>
                <div>
                  <label htmlFor="aff-holder" className="micro-label mb-1 block">
                    Account holder
                  </label>
                  <input
                    id="aff-holder"
                    type="text"
                    autoComplete="off"
                    value={accountHolder}
                    onChange={(e) => setAccountHolder(e.target.value)}
                    placeholder="Your full name"
                    className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none focus:border-foreground/30"
                  />
                </div>
                <div>
                  <label htmlFor="aff-account" className="micro-label mb-1 block">
                    Account number
                  </label>
                  <input
                    id="aff-account"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value.replace(/[^0-9]/g, ""))}
                    placeholder="50100…"
                    className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none focus:border-foreground/30"
                  />
                </div>
                <div>
                  <label htmlFor="aff-ifsc" className="micro-label mb-1 block">
                    IFSC
                  </label>
                  <input
                    id="aff-ifsc"
                    type="text"
                    autoComplete="off"
                    value={ifsc}
                    onChange={(e) => setIfsc(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 11))}
                    placeholder="HDFC0001234"
                    className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none focus:border-foreground/30"
                  />
                </div>
              </div>
            </div>
            {payoutMessage && <p className="mt-3 text-sm text-foreground">{payoutMessage}</p>}
            <button
              type="submit"
              disabled={saving}
              className="mt-4 inline-flex h-10 items-center rounded-lg bg-foreground px-4 text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save payout details"}
            </button>
          </form>
        </>
      )}

      {user && (
        <p className="mt-6 text-xs text-muted-foreground">
          Signed in as {user.email ?? "your account"}.
        </p>
      )}
    </div>
  );
}
