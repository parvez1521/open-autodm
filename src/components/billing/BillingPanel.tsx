"use client";

/**
 * Billing panel — the customer-facing subscription UI (2026-11-08).
 *
 * Rendered by src/app/(main)/billing/page.tsx when BILLING_ENABLED is
 * on (the page keeps its inert state while the flag is off). All state
 * comes from GET /api/billing/status (the billing read model); actions
 * go to POST /api/billing/trial (15-day no-card trial, Starter only) and
 * POST /api/billing/checkout (provider order → provider checkout).
 *
 * Provider (owner decision 2026-11-08 ~20:34 IST): Cashfree is the
 * primary gateway, Razorpay the fallback — the status payload names
 * the active one (`paymentProvider`) and the checkout response names
 * the one it used; this panel branches on that, never on its own
 * guess. Cashfree checkout runs on the payment_session_id via the
 * Cashfree JS SDK. Cashfree also REQUIRES a customer phone:
 * profiles/sessions carry no phone, so when Cashfree is active the
 * panel collects a 10-digit mobile number inline before checkout
 * (and the checkout route refuses without one).
 *
 * Activation is NEVER claimed client-side: after the provider
 * checkout completes, this panel only says the payment was submitted
 * and polls the status endpoint — the plan changes when the signed
 * webhook has confirmed the payment server-side, and the panel shows
 * exactly what the server then reports.
 *
 * Workspace selection (round-2 QA fix, 2026-11-09): this panel
 * follows the console's SHARED active-workspace selection — the
 * WorkspaceProvider's persisted choice (localStorage key
 * WORKSPACE_SELECTION_STORAGE_KEY, the provider's own persistence
 * mechanism). The stored id is loaded first and sent as the
 * x-workspace-id SELECTOR (re-validated server-side on every
 * request); the in-panel picker, when used, writes the same key so
 * the console adopts the choice. Only when there is no usable
 * stored selection does the panel fall back to server resolution:
 * a single workspace resolves server-side, and when the server
 * asks for an explicit selection (400 workspace-context-required)
 * the panel lists the caller's workspaces (GET /api/workspaces)
 * and lets them pick. A stored id the caller no longer belongs to
 * (403 not-a-member) is forgotten and resolution restarts
 * server-side. While a newly selected workspace's status loads,
 * the panel shows its loading state — never the previous
 * workspace's plan as if it were current.
 *
 * Display rules (owner instruction, 2026-11-08 ~19:38 IST, extended
 * 2026-11-29 to per-country display): prices render MONTHLY only —
 * the monthly/annual toggle is gone — in the visitor's ONE geo
 * currency (lib/billing/geo: India → INR, Eurozone → EUR, UK →
 * GBP, …). DISPLAY ONLY: checkout is opened in the CHARGE
 * currency (INR for India, USD everywhere else — see
 * chargeCurrencyForDisplay), never in the display currency. Free
 * shows Creator Studio (limited); paid plans show it in full. The
 * one exception is the owner's forever-free account (owner decision
 * 2026-11-15): it shows every limit as Unlimited and Creator Studio
 * in full, with no payment needed.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import dynamic from "next/dynamic";
import { staggerChild, staggerParent } from "@/lib/motion/presets";
import {
  PLANS,
  TRIAL_DAYS,
  isSelfServePaidPlan,
  type Plan,
} from "@/lib/billing/catalogue";
import { chargeCurrencyForDisplay, formatPriceMinor } from "@/lib/billing/geo";
import { useDisplayCurrency } from "@/lib/billing/useDisplayCurrency";
import { OfferBanner } from "@/components/billing/OfferBanner";
import { discountedMonthlyMinor, type ActiveOffer } from "@/lib/billing/offers";
import { WORKSPACE_SELECTION_STORAGE_KEY } from "@/components/workspace/WorkspaceProvider";
import { ForbiddenState } from "@/components/ui/ForbiddenState";

// Lazily loaded like the billing page loads this panel itself —
// the inquiry form is only needed when Enterprise is tapped.
const EnterpriseInquiryModal = dynamic(() =>
  import("@/components/enterprise/EnterpriseInquiryModal").then((m) => m.EnterpriseInquiryModal),
);
const RAZORPAY_SCRIPT = "https://checkout.razorpay.com/v1/checkout.js";
const CASHFREE_SCRIPT = "https://sdk.cashfree.com/js/v3/cashfree.js";

interface StatusPayload {
  ok: boolean;
  workspaceId: string;
  role: string;
  canManageBilling: boolean;
  billingEnabled: boolean;
  paymentsLiveMode: boolean;
  /** Active gateway for checkout: 'cashfree' (primary) | 'razorpay' | null. */
  paymentProvider?: string | null;
  /** Offer window active right now (server-evaluated, null outside
      a window) — the panel prices from this, never from a client
      guess. */
  offer?: ActiveOffer | null;
  /** Renewal gate (server-side, same rule the checkout route
      enforces): a workspace that has already paid renews at full
      price even inside a window. */
  hasPaidBefore?: boolean;
  entitlementsEnforced: boolean;
  subscription: {
    planId: string;
    status: string;
    /** Bug 1 (2026-11-09): stored row still active but its paid period ended — server reports effective status 'expired'. */
    periodLapsed?: boolean;
    billingPeriod: string | null;
    currency: string;
    currentPeriodEnd: string | null;
    trialEndsAt: string | null;
  } | null;
  trial: { active: boolean; lapsed: boolean; endsAt: string | null; daysRemaining: number };
  entitlement: {
    planId: string;
    planName: string;
    resolution: string;
    // Owner comp (owner decision 2026-11-15): true only for the
    // owner's forever-free account; its capped limits arrive as null
    // (unlimited) from /api/billing/status.
    ownerFree: boolean;
    limits: { instagramAccounts: number | null; activeAutomations: number | null; dmsPerMonth: number | null; teamSeats: number | null };
  };
  recentOrders: { id: string; planId: string; status: string; amountMinor: number; currency: string; createdAt: string }[];
}

interface WorkspaceOption {
  id: string;
  name: string | null;
  role: string;
}

interface RazorpayInstance {
  open: () => void;
  on: (event: string, cb: (resp: { error?: { description?: string } }) => void) => void;
}

interface CashfreeInstance {
  checkout: (options: {
    paymentSessionId: string;
    redirectTarget: string;
  }) => Promise<{ error?: { message?: string }; paymentDetails?: unknown } | undefined>;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
    Cashfree?: (options: { mode: string }) => CashfreeInstance;
  }
}

let razorpayScriptPromise: Promise<boolean> | null = null;
function loadRazorpay(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  if (!razorpayScriptPromise) {
    razorpayScriptPromise = new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = RAZORPAY_SCRIPT;
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  }
  return razorpayScriptPromise;
}

let cashfreeScriptPromise: Promise<boolean> | null = null;
function loadCashfree(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Cashfree) return Promise.resolve(true);
  if (!cashfreeScriptPromise) {
    cashfreeScriptPromise = new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = CASHFREE_SCRIPT;
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  }
  return cashfreeScriptPromise;
}

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export default function BillingPanel() {
  const [status, setStatus] = useState<StatusPayload | null>(null);
  const [workspaces, setWorkspaces] = useState<WorkspaceOption[] | null>(null);
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  // Monthly only (owner instruction, 2026-11-08 ~19:38 IST): no
  // period state, no toggle — trials and checkout are monthly.
  const currency = useDisplayCurrency();
  // Cashfree requires a customer phone for checkout; profiles carry
  // none, so the panel collects it inline (validated 10-digit) when
  // Cashfree is the active provider — or if the checkout route asks.
  const [phone, setPhone] = useState("");
  const [needsPhone, setNeedsPhone] = useState(false);
  // Checkout UX fixes (2026-11-09): the phone validation message
  // renders AT the phone field (it used to be a page-level alert
  // far from the field, so a blocked Switch click read as "nothing
  // happens"), and a Cashfree window that never settles gets a
  // dismissible escape hatch instead of an eternal "Working…".
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [cashfreeOpen, setCashfreeOpen] = useState(false);
  const phoneInputRef = useRef<HTMLInputElement | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyPlan, setBusyPlan] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Enterprise inquiry modal (owner order, 2026-12-04): the
  // Enterprise card's Contact us opens the same form as pricing —
  // the old mailto: link did nothing on devices without a mail client.
  const [enterpriseOpen, setEnterpriseOpen] = useState(false);
  const pollTimers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const fetchStatus = useCallback(async (wsId: string | null): Promise<StatusPayload | "needs-workspace" | "stale-workspace" | null> => {
    try {
      const res = await fetch("/api/billing/status", {
        headers: wsId ? { "x-workspace-id": wsId } : {},
      });
      const data = (await res.json().catch(() => null)) as (StatusPayload & { code?: string }) | null;
      if (res.status === 400 && data?.code === "workspace-context-required") return "needs-workspace";
      // An explicit selector the caller no longer belongs to (a
      // stored selection whose membership was revoked): not a
      // billing failure — the caller of load() forgets the stored
      // id and restarts with server-side resolution.
      if (wsId && res.status === 403 && data?.code === "not-a-member") return "stale-workspace";
      // A 403 not-a-member with NO selector means the account has
      // no workspace at all (first-workspace provisioning failed
      // or is unavailable) — never surface the raw server message
      // ("The user does not belong to any workspace.") as the whole
      // page; the retry in the error branch re-runs the load, which
      // re-attempts the server-side provisioning.
      if (!wsId && res.status === 403 && data?.code === "not-a-member") {
        setError("Your workspace couldn't be set up just now. Please try again.");
        return null;
      }
      if (!res.ok || !data?.ok) {
        setError(data && "message" in data ? String((data as { message?: string }).message ?? "Could not load billing.") : "Could not load billing.");
        return null;
      }
      // Persona-QA fix 2 (2026-11-09): a payload that names a
      // DIFFERENT workspace than the one requested is never
      // rendered — presenting workspace A's plan/orders while the
      // panel believes (and would check out) workspace B is exactly
      // the cross-workspace confusion the QA run reported. Treat it
      // as a load failure instead of displaying foreign data.
      if (wsId && data.workspaceId && data.workspaceId !== wsId) {
        setError("Could not load billing for the selected workspace. Reload to try again.");
        return null;
      }
      return data;
    } catch {
      setError("Could not load billing. Check your connection and reload.");
      return null;
    }
  }, []);

  const load = useCallback(async (wsId: string | null) => {
    setLoading(true);
    // Stale-plan guard (round-2 QA fix, 2026-11-09): when the load
    // targets a DIFFERENT workspace than the status on screen, drop
    // the old payload first — the render then takes the loading
    // branch instead of presenting the previous workspace's plan as
    // current while the switch is in flight (a wrong-workspace
    // upgrade was one click away in that window). Same-workspace
    // reloads (polling, post-checkout) keep the payload.
    setStatus((prev) => (prev && wsId && prev.workspaceId !== wsId ? null : prev));
    let result = await fetchStatus(wsId);
    if (result === "stale-workspace") {
      try {
        window.localStorage.removeItem(WORKSPACE_SELECTION_STORAGE_KEY);
      } catch {
        /* storage unavailable — the in-memory fallback below still applies */
      }
      result = await fetchStatus(null);
    }
    if (result === "needs-workspace") {
      try {
        const res = await fetch("/api/workspaces");
        const data = (await res.json().catch(() => null)) as { workspaces?: WorkspaceOption[] } | null;
        const list = data?.workspaces ?? [];
        setWorkspaces(list);
        if (list.length > 0) {
          setWorkspaceId(list[0]!.id);
          const withFirst = await fetchStatus(list[0]!.id);
          if (withFirst && typeof withFirst === "object") setStatus(withFirst);
        } else {
          setError("No workspace was found for this account.");
        }
      } catch {
        setError("Could not list your workspaces.");
      }
    } else if (result && typeof result === "object") {
      setStatus(result);
      setWorkspaceId(result.workspaceId);
    }
    setLoading(false);
  }, [fetchStatus]);

  useEffect(() => {
    // First load follows the shared selection (see the header
    // comment): the console's persisted workspace, when one exists.
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(WORKSPACE_SELECTION_STORAGE_KEY);
    } catch {
      stored = null;
    }
    void load(stored);
    const timers = pollTimers.current;
    return () => timers.forEach(clearTimeout);
  }, [load]);

  const pickWorkspace = (id: string) => {
    setWorkspaceId(id);
    setNotice(null);
    // The in-panel pick updates the SHARED selection, so the
    // console (WorkspaceProvider) adopts it on its next load
    // instead of the two surfaces diverging.
    try {
      window.localStorage.setItem(WORKSPACE_SELECTION_STORAGE_KEY, id);
    } catch {
      /* storage unavailable — the panel-local selection still applies */
    }
    void load(id);
  };

  const pollStatusSoon = useCallback(() => {
    for (const delay of [2500, 6000, 11000]) {
      pollTimers.current.push(setTimeout(() => { void load(workspaceId); }, delay));
    }
  }, [load, workspaceId]);

  async function startTrial(plan: Plan) {
    if (!status?.canManageBilling) return;
    setBusyPlan(plan.id);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch("/api/billing/trial", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId: plan.id, period: "monthly", workspaceId: workspaceId ?? undefined }),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; message?: string } | null;
      if (!res.ok || !data?.ok) {
        setError(data?.message ?? "Could not start the trial.");
      } else {
        setNotice(`Your ${TRIAL_DAYS}-day free trial of ${plan.name} is running. No card was taken — if you do nothing, the workspace returns to Free when the trial ends.`);
        await load(workspaceId);
      }
    } catch {
      setError("Could not start the trial. Check your connection and try again.");
    }
    setBusyPlan(null);
  }

  async function subscribe(plan: Plan) {
    if (!status?.canManageBilling) return;
    const cashfreeFlow = status.paymentProvider === "cashfree" || needsPhone;
    const customerPhone = phone.replace(/[\s-]/g, "");
    if (cashfreeFlow && !/^\d{10}$/.test(customerPhone)) {
      setNeedsPhone(true);
      setPhoneError("Enter a valid 10-digit mobile number — the payment window needs it to open.");
      phoneInputRef.current?.focus();
      phoneInputRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
      return;
    }
    setBusyPlan(plan.id);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: plan.id,
          // CHARGE currency, not the display currency: the panel
          // shows a German visitor €8 but checkout bills $9 (the
          // providers cannot bill EUR/GBP/… — see lib/billing/geo).
          // The server re-verifies this against its own geo
          // resolution (400 CURRENCY_MISMATCH on a mismatch).
          currency: chargeCurrencyForDisplay(currency),
          period: "monthly",
          workspaceId: workspaceId ?? undefined,
          ...(cashfreeFlow ? { customerPhone } : {}),
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean; code?: string; message?: string; keyId?: string;
        provider?: string; paymentSessionId?: string; mode?: string;
        order?: { id: string; amount: number; currency: string };
      } | null;
      if (!res.ok || !data?.ok || !data.order) {
        if (data?.code === "INVALID_CUSTOMER_PHONE") {
          setNeedsPhone(true);
          setPhoneError("Enter a valid 10-digit mobile number — the payment window needs it to open.");
        }
        setError(
          data?.code === "PAYMENTS_NOT_CONFIGURED" || data?.code === "BILLING_DISABLED"
            ? "Payments are being switched on for this deployment — nothing was charged. You can start the free trial meanwhile."
            : data?.message ?? "Checkout could not be started. Nothing was charged.",
        );
        setBusyPlan(null);
        return;
      }
      if (data.provider === "cashfree") {
        if (!data.paymentSessionId) {
          setError("The payment window could not be started. Nothing was charged; please try again.");
          setBusyPlan(null);
          return;
        }
        const loaded = await loadCashfree();
        if (!loaded || !window.Cashfree) {
          setError("The payment window could not be loaded. Nothing was charged; please try again.");
          setBusyPlan(null);
          return;
        }
        const cashfree = window.Cashfree({ mode: data.mode ?? "sandbox" });
        // The SDK promise settles when the modal closes — but a
        // provider-side rejection can leave the modal (and this
        // await) hanging with the button stuck on "Working…". The
        // cashfreeOpen bar below gives the user a way out: dismissing
        // it clears the busy state; a payment that did complete
        // still activates via the webhook + status polling.
        setCashfreeOpen(true);
        let result: Awaited<ReturnType<typeof cashfree.checkout>>;
        try {
          result = await cashfree.checkout({
            paymentSessionId: data.paymentSessionId,
            redirectTarget: "_modal",
          });
        } finally {
          setCashfreeOpen(false);
        }
        if (result?.error) {
          setError(result.error.message ?? "The payment did not go through. Nothing was charged.");
        } else {
          // The SDK returning without an error is NOT activation —
          // the signed webhook confirms server-side; poll for it.
          setNotice("Payment submitted. Your plan activates as soon as the payment is confirmed — usually a few seconds. This panel refreshes itself.");
          pollStatusSoon();
        }
        setBusyPlan(null);
        return;
      }
      if (!data.keyId) {
        setError("Checkout could not be started. Nothing was charged.");
        setBusyPlan(null);
        return;
      }
      const loaded = await loadRazorpay();
      if (!loaded || !window.Razorpay) {
        setError("The payment window could not be loaded. Nothing was charged; please try again.");
        setBusyPlan(null);
        return;
      }
      const checkout = new window.Razorpay({
        key: data.keyId,
        order_id: data.order.id,
        amount: data.order.amount,
        currency: data.order.currency,
        name: "Open AutoDM",
        description: `${plan.name} plan — monthly`,
        handler: () => {
          setNotice("Payment submitted. Your plan activates as soon as the payment is confirmed — usually a few seconds. This panel refreshes itself.");
          pollStatusSoon();
        },
      });
      checkout.on("payment.failed", (resp) => {
        setError(resp.error?.description ?? "The payment did not go through. Nothing was charged.");
      });
      checkout.open();
    } catch {
      setError("Checkout could not be started. Nothing was charged.");
    }
    setBusyPlan(null);
  }

  // Direct-checkout hooks — these MUST live above the early returns
  // below (React #310 fix, 2026-12-05): the useRef/useEffect used to
  // sit below the loading/status returns, so the first render
  // (loading, no status) skipped them and every later render called
  // two MORE hooks than the previous one — "Rendered more hooks than
  // during the previous render" — crashing /billing for every
  // signed-in user since the 2026-12-04 pricing build added the
  // effect. The effect's own (loading || !status) guard already
  // no-ops until the status has loaded. Its plan-state reads are
  // null-safe copies made here (status is null on the first render);
  // the render's pinned derivations stay below the returns.
  const directCheckoutFired = useRef(false);
  const checkoutPaidActive = status?.subscription?.status === "active";
  const checkoutTrialing = status?.trial.active ?? false;
  useEffect(() => {
    if (directCheckoutFired.current || loading || !status) return;
    let params: URLSearchParams;
    try {
      params = new URLSearchParams(window.location.search);
    } catch {
      return;
    }
    if (params.get("direct") !== "checkout") return;
    const plan = PLANS.find((p) => p.id === params.get("plan"));
    if (!plan || !isSelfServePaidPlan(plan)) return;
    if (!status.canManageBilling) return;
    if (status.entitlement.planId === plan.id && (checkoutPaidActive || checkoutTrialing)) return;
    directCheckoutFired.current = true;
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete("direct");
      url.searchParams.delete("plan");
      window.history.replaceState(null, "", url.toString());
    } catch {
      /* URL cleanup is best-effort — the fired flag already guards re-entry */
    }
    void subscribe(plan);
    // subscribe is intentionally not a dep: the fired flag makes this one-shot.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, status, checkoutPaidActive, checkoutTrialing]);

  if (loading && !status) {
    return (
      <div className="border border-border p-6" data-testid="billing-loading">
        <p className="text-sm text-muted-foreground">Loading billing…</p>
      </div>
    );
  }
  if (!status) {
    return (
      <div className="border border-border p-6" data-testid="billing-error">
        <h1 className="font-heading text-xl font-semibold">Billing</h1>
        <p className="mt-2 text-sm text-muted-foreground">{error ?? "Billing could not be loaded."}</p>
        <button
          type="button"
          onClick={() => {
            setError(null);
            void load(workspaceId);
          }}
          className="mt-4 inline-flex h-9 items-center justify-center rounded-lg bg-foreground px-4 text-sm font-semibold text-background"
        >
          Try again
        </button>
      </div>
    );
  }

  const sub = status.subscription;
  const currentPlanId = status.entitlement.planId;
  const paidActive = sub?.status === "active";
  const trialing = status.trial.active;
  // Persona-QA fix 7b (2026-11-09): the "Start free trial" CTA was
  // offered to anyone not mid-payment — including customers whose
  // workspace already runs or ran a paid plan (active, trialing, or
  // lapsed after paying/trialling), who can only hit the server's
  // once-per-user refusal. Offer the trial only to genuinely free,
  // never-subscribed workspaces: no paid subscription row (a stored
  // 'free' row is not a subscription) and no lapsed trial on record.
  // The server still enforces the per-user rule; this is display.
  const hasPaidSubscriptionHistory = !!sub && sub.planId !== "free";
  const trialOffered = !paidActive && !trialing && !hasPaidSubscriptionHistory && !status.trial.lapsed;

  // Direct-checkout deep link (owner order, 2026-12-04): the pricing
  // page's paid CTAs land here as /billing?plan=<id>&direct=checkout
  // so Growth / Pro go straight to paid checkout with no trial step.
  // The useRef/useEffect live ABOVE the early returns (React #310
  // fix, 2026-12-05) — see the note there. subscribe() is the
  // existing paid path: with no phone on file it stops at the inline
  // phone field instead of opening the payment window, and a failed
  // start surfaces its error — nothing here invents a checkout flow.
  // The param is stripped from the URL first, so a reload cannot
  // re-fire checkout.

  return (
    <div className="space-y-6" data-testid="billing-panel">
      <EnterpriseInquiryModal isOpen={enterpriseOpen} onClose={() => setEnterpriseOpen(false)} />
      <div>
        <h1 className="font-heading text-2xl font-semibold">Billing</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Plan, trial and payment for this workspace — changes apply to the whole workspace.
        </p>
      </div>

      {workspaces && workspaces.length > 1 && (
        <div className="flex items-center gap-3">
          <label htmlFor="billing-workspace" className="text-sm font-medium">Workspace</label>
          <select
            id="billing-workspace"
            value={workspaceId ?? ""}
            onChange={(e) => pickWorkspace(e.target.value)}
            className="h-9 rounded-lg border border-border bg-background px-3 text-sm"
          >
            {workspaces.map((w) => (
              <option key={w.id} value={w.id}>{w.name ?? w.id}</option>
            ))}
          </select>
        </div>
      )}

      <div className="border border-border p-6" data-testid="billing-current">
        <p className="micro-label">Current plan</p>
        <p className="mt-2 font-heading text-2xl font-semibold">{status.entitlement.planName}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {paidActive && `Active subscription${sub?.billingPeriod ? ` — ${sub.billingPeriod} billing` : ""}. Current period ends ${formatDate(sub?.currentPeriodEnd ?? null)}.`}
          {trialing && `Free trial — ${status.trial.daysRemaining} day(s) left, ends ${formatDate(status.trial.endsAt)}. No card on file; nothing will be charged when it ends.`}
          {!paidActive && !trialing && (sub?.periodLapsed
            ? `Your ${PLANS.find((p) => p.id === sub.planId)?.name ?? "paid"} subscription ended on ${formatDate(sub?.currentPeriodEnd ?? null)}, so the workspace is on Free limits. Subscribe below to renew — access upgrades itself as soon as a payment is confirmed.`
            : status.trial.lapsed
              ? "Your free trial has ended, so the workspace is on Free limits. Subscribe below to restore the paid plan — nothing was charged."
              : status.entitlement.ownerFree
                ? "Owner access — every limit is lifted for this account, no payment needed."
                : "This workspace is on Free limits. Start a free trial or subscribe below — access upgrades itself as soon as a trial starts or a payment is confirmed.")}
        </p>
        <p className="mt-3 text-[13px] text-muted-foreground">
          Included now: {status.entitlement.limits.instagramAccounts === null ? "Unlimited Instagram accounts" : `${status.entitlement.limits.instagramAccounts} Instagram account(s)`} ·{" "}
          {status.entitlement.limits.activeAutomations === null ? "Unlimited automations" : `${status.entitlement.limits.activeAutomations} active automations`} ·{" "}
          {status.entitlement.limits.dmsPerMonth === null ? "Unlimited" : status.entitlement.limits.dmsPerMonth.toLocaleString("en-IN")} DMs / month ·{" "}
          {status.entitlement.limits.teamSeats === null ? "Unlimited team seats" : `${status.entitlement.limits.teamSeats} team seat(s)`} ·{" "}
          {status.entitlement.planId === "free" && !status.entitlement.ownerFree ? "Creator Studio (limited)" : "Creator Studio included"}
        </p>
        {!status.entitlementsEnforced && (
          <p className="mt-2 text-[12px] text-muted-foreground">
            Entitlement limits are shown for transparency; enforcement is being rolled out.
          </p>
        )}
      </div>

      {!status.canManageBilling && (
        <ForbiddenState
          compact
          title="Billing is managed by the workspace owner"
          description={`You are a ${status.role} in this workspace — only the workspace owner can start a trial or check out. Ask the owner to make the change, or contact support if you think your role is wrong.`}
        />
      )}
      {notice && (
        <div className="border border-border p-4" role="status">
          <p className="text-sm">{notice}</p>
        </div>
      )}
      {error && (
        <div className="border border-border p-4 flex items-start justify-between gap-3" role="alert">
          <p className="text-sm">{error}</p>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Dismiss"
            className="shrink-0 text-sm text-muted-foreground underline underline-offset-2"
          >
            Dismiss
          </button>
        </div>
      )}
      {cashfreeOpen && (
        // Persona-QA fix 3 (2026-11-09): this bar used to render in
        // normal flow, where the Cashfree SDK's modal layer paints
        // over the whole page — the one escape hatch from a stuck
        // payment window was itself unclickable underneath the
        // modal, and only a reload cleared it. It now floats fixed
        // at the viewport bottom with the maximum z-index so it
        // stays visible and clickable above the payment layer.
        <div
          className="fixed inset-x-4 bottom-4 z-[2147483647] flex items-start justify-between gap-3 border border-border bg-card p-4 shadow-lg sm:left-auto sm:w-[28rem]"
          role="status"
          data-testid="billing-cashfree-open"
        >
          <p className="text-sm">
            The payment window is open. If it is stuck, blank, or you already closed it, dismiss this —
            a payment that did complete still activates your plan automatically.
          </p>
          <button
            type="button"
            onClick={() => { setCashfreeOpen(false); setBusyPlan(null); }}
            className="shrink-0 text-sm font-medium text-foreground underline underline-offset-2"
          >
            Dismiss
          </button>
        </div>
      )}

      {(status.paymentProvider === "cashfree" || needsPhone) && status.canManageBilling && (
        <div className="border border-border p-4" data-testid="billing-phone">
          <label htmlFor="billing-phone-input" className="text-sm font-medium">
            Mobile number for payment
          </label>
          <input
            id="billing-phone-input"
            data-testid="billing-phone-input"
            ref={phoneInputRef}
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            placeholder="10-digit mobile number"
            value={phone}
            aria-invalid={phoneError ? true : undefined}
            onChange={(e) => {
              setPhone(e.target.value);
              if (/^\d{10}$/.test(e.target.value.replace(/[\s-]/g, ""))) setPhoneError(null);
            }}
            className="mt-2 block h-9 w-full max-w-xs rounded-lg border border-border bg-background px-3 text-sm"
          />
          {phoneError ? (
            <p className="mt-1 text-[12px] font-medium text-destructive" role="alert" data-testid="billing-phone-error">
              {phoneError}
            </p>
          ) : (
            <p className="mt-1 text-[12px] text-muted-foreground">
              The payment window needs a mobile number to open. It is sent only with your checkout — it is not saved to your profile.
            </p>
          )}
        </div>
      )}

      {/* Offer banner (Christmas / New Year 2026): only when the
          offer applies to THIS workspace — a workspace that has
          already paid renews at full price, so it must not see a
          discount it cannot get. */}
      {status.offer && !status.hasPaidBefore && (
        <OfferBanner offer={status.offer} />
      )}

      <motion.div className="space-y-5" variants={staggerParent} initial="hidden" animate="show">
        {PLANS.map((plan) => {
          // Offer (Christmas / New Year 2026): the discounted first
          // month, from the server-evaluated offer in the status
          // payload — a renewing workspace (hasPaidBefore) pays the
          // full catalogue price. The charged amount itself is
          // computed server-side in the checkout route; this is
          // display only, in the visitor's display currency.
          const originalMinor = plan.prices[currency].monthlyMinor;
          const discountedMinor =
            status.offer && !status.hasPaidBefore && isSelfServePaidPlan(plan)
              ? discountedMonthlyMinor(originalMinor, status.offer.discountPct, currency)
              : null;
          const figure = discountedMinor ?? originalMinor;
          const isCurrent = plan.id === currentPlanId && (paidActive || trialing || plan.id === "free");
          // Owner comp: the owner's forever-free account runs on effective
          // (unlimited) limits, not the Free catalogue's. The current-plan
          // card above already renders status.entitlement.limits; the plan
          // card below must agree with it when it IS the current plan,
          // or the page contradicts itself ("Unlimited Instagram accounts"
          // above, "1 Instagram account(s)" below). Other plans and
          // non-owner workspaces keep the catalogue limits.
          const shownLimits = status.entitlement.ownerFree && isCurrent ? status.entitlement.limits : plan.limits;
          return (
            <motion.div layout variants={staggerChild} key={plan.id} className="border border-border p-6" data-testid={`billing-plan-${plan.id}`}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="font-heading text-base font-semibold">{plan.name}</h2>
                  <p className="mt-2 font-heading text-2xl font-semibold">
                    {plan.customPricing ? "Custom pricing" : (
                      <>
                        {formatPriceMinor(figure, currency)}
                        {discountedMinor !== null && (
                          <span className="ml-2 text-base font-normal text-muted-foreground line-through">
                            {formatPriceMinor(originalMinor, currency)}
                          </span>
                        )}
                        <span className="text-sm font-normal text-muted-foreground"> / mo</span>
                      </>
                    )}
                  </p>
                  {discountedMinor !== null && status.offer && (
                    <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
                      {status.offer.label} — first month only, then {formatPriceMinor(originalMinor, currency)} / mo.
                      Ends {status.offer.endsLabel}.
                    </p>
                  )}
                  <p className="mt-1 text-[13px] text-muted-foreground">
                    {/* Persona-QA fix 8 (2026-11-09): the Enterprise
                        card printed the catalogue's numeric ceilings
                        ("25 Instagram account(s)") while /pricing's
                        comparison table says "Custom" for the same
                        plan. Custom-priced plans now show "Custom"
                        for account/volume limits here too — the
                        catalogue numbers themselves are unchanged. */}
                    {plan.customPricing ? (
                      <>Custom accounts, seats and volumes · </>
                    ) : (
                      <>
                        {shownLimits.instagramAccounts === null ? "Unlimited" : shownLimits.instagramAccounts} Instagram account(s) ·{" "}
                        {shownLimits.dmsPerMonth === null ? "Unlimited" : shownLimits.dmsPerMonth.toLocaleString("en-IN")} auto DMs / month ·{" "}
                      </>
                    )}
                    {plan.id === "free" ? "Creator Studio (limited)" : "Creator Studio included"}
                    {isSelfServePaidPlan(plan) ? ` · ${TRIAL_DAYS}-day free trial, no card needed` : ""}
                  </p>
                </div>
                <div className="flex flex-col items-stretch gap-2 shrink-0">
                  {plan.customPricing ? (
                    <button
                      type="button"
                      onClick={() => setEnterpriseOpen(true)}
                      className="inline-flex h-9 items-center justify-center whitespace-nowrap rounded-lg bg-foreground px-4 text-sm font-semibold text-background"
                    >
                      Contact us
                    </button>
                  ) : isCurrent ? (
                    <span className="inline-flex h-9 items-center justify-center whitespace-nowrap rounded-lg border border-border px-4 text-sm font-medium text-muted-foreground">
                      Current plan
                    </span>
                  ) : plan.id === "free" ? (
                    <span className="inline-flex h-9 items-center justify-center whitespace-nowrap rounded-lg border border-border px-4 text-sm font-medium text-muted-foreground">
                      Free — no checkout
                    </span>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={!status.canManageBilling || busyPlan !== null}
                        onClick={() => void subscribe(plan)}
                        className="inline-flex h-9 items-center justify-center rounded-lg bg-foreground px-4 text-sm font-semibold text-background disabled:opacity-50"
                      >
                        {busyPlan === plan.id ? "Working…" : paidActive || trialing ? `Switch to ${plan.name}` : `Subscribe — ${formatPriceMinor(figure, currency)} / mo`}
                      </button>
                      {trialOffered && plan.id === "starter" && (
                        <button
                          type="button"
                          disabled={!status.canManageBilling || busyPlan !== null}
                          onClick={() => void startTrial(plan)}
                          className="inline-flex h-9 items-center justify-center rounded-lg border border-border px-4 text-sm font-medium text-foreground disabled:opacity-50"
                        >
                          Start {TRIAL_DAYS}-day free trial
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          );
        })}
      </motion.div>

      {status.recentOrders.length > 0 && (
        <div>
          <p className="micro-label">Recent orders</p>
          <ul className="mt-2 space-y-1 text-[13px] text-muted-foreground">
            {status.recentOrders.map((o) => (
              <li key={o.id}>
                {formatDate(o.createdAt)} — {PLANS.find((p) => p.id === o.planId)?.name ?? o.planId} —{" "}
                {formatPriceMinor(o.amountMinor, o.currency === "USD" ? "USD" : "INR")} — {o.status}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
