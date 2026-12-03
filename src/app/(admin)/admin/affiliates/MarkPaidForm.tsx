"use client";

/**
 * Mark-paid form for one affiliate's pending batch (client island
 * inside the server-rendered /admin/affiliates page). Posts to
 * /api/affiliates/admin/payouts with the transaction reference the
 * owner used for the manual UPI/bank payout.
 */

import { useState } from "react";
import { useRouter } from "next/navigation";

export function MarkPaidForm({
  affiliateId,
  earningIds,
  totalLabel,
}: {
  affiliateId: string;
  earningIds: string[];
  totalLabel: string;
}) {
  const router = useRouter();
  const [reference, setReference] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function markPaid(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/affiliates/admin/payouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ affiliateId, earningIds, reference }),
      });
      const data = (await res.json()) as { ok: boolean; message?: string };
      if (!res.ok || !data.ok) throw new Error(data.message ?? "Could not mark the payout paid.");
      setMessage(`Marked paid — ${totalLabel}.`);
      router.refresh();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not mark the payout paid.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={(e) => void markPaid(e)} className="mt-4 flex flex-col gap-2 border-t border-border pt-4 sm:flex-row sm:items-center">
      <input
        type="text"
        required
        value={reference}
        onChange={(e) => setReference(e.target.value)}
        placeholder="Payout reference (UPI / bank transaction ref)"
        aria-label="Payout reference"
        className="h-10 min-w-0 flex-1 rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none focus:border-foreground/30"
      />
      <button
        type="submit"
        disabled={saving}
        className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-foreground px-4 text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        {saving ? "Saving…" : `Mark ${totalLabel} paid`}
      </button>
      {message && <p className="text-sm text-foreground sm:w-full">{message}</p>}
    </form>
  );
}
