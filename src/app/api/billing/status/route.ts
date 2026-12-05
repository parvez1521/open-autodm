/**
 * GET /api/billing/status — the billing read model for one workspace.
 *
 * Authenticated; the workspace is resolved through
 * src/lib/billing/access.ts (selector or single-membership default).
 * ANY member may read (plan state is workspace-visible); the response
 * carries `canManageBilling` so the UI can enable owner-only actions
 * for the owner and explain them to everyone else.
 *
 * The response joins three existing sources, changing none of them:
 *   - the subscriptions row (lib/billing/persistence.ts),
 *   - the catalogue, via the entitlement service — the resolved plan's
 *     LIMITS (Instagram accounts 1/3/5, automations, DMs, …) flow from
 *     catalogue.ts through resolveEntitlement, so a catalogue change
 *     is reflected here with no code change,
 *   - the billing flags, reported honestly (including
 *     ENTITLEMENTS_ENFORCED, which is ON by default since 2026-11-30
 *     (P0 review C1): decisions are computed, displayed AND enforced).
 *
 * Trial lapse is applied here: a `trialing` row past its trial_ends_at
 * is lazily persisted as `expired` and reported as lapsed, resolving
 * to Free limitations — no cron needed for correctness of reads.
 *
 * Period lapse is applied here too (Bug 1 fix, 2026-11-09): an
 * `active` row past its current_period_end — possible since payments
 * are one-time orders with no autopay — is reported with the
 * EFFECTIVE status `expired` (payload field `periodLapsed`) and
 * resolves to Free. Unlike trial lapse it is deliberately NOT
 * persisted: the stored row remains the payment record exactly as
 * the webhook flow left it, and a renewal payment (which writes a
 * fresh period end through that same flow) makes the very same row
 * resolve as paid again with no reader-side repair.
 *
 * Deliberately NOT flag-503-gated: the billing page needs this read to
 * render its honest "not enabled yet" state for a signed-in user, so
 * the flags are data in the payload, not a gate. Mutations live in the
 * checkout/trial routes, which ARE flag-gated.
 */

import { createLogger } from "@/lib/logger";
import { getAuthenticatedUser, unauthorized } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/service";
import { readBillingFlags, readSaasFlags } from "@/lib/billing/flags";
import { resolveActiveBillingProvider } from "@/lib/billing/activeProvider";
import { PLANS } from "@/lib/billing/catalogue";
import { resolveEntitlement } from "@/lib/entitlements/service";
import { isOwnerFree } from "@/lib/owner";
import {
  billingWorkspaceSelector,
  resolveBillingWorkspace,
  workspaceFailureResponse,
} from "@/lib/billing/access";
import {
  countWorkspaceActiveAutomations,
  countWorkspaceDmsThisMonth,
  countWorkspaceFacebookPages,
  countWorkspaceInstagramAccounts,
} from "@/lib/entitlements/guard";
import { createFirstWorkspaceForUser } from "@/app/api/workspaces/workspaceShared";
import {
  getWorkspaceSubscription,
  listBillingOrders,
  upsertWorkspaceSubscription,
  type WorkspaceSubscriptionRow,
} from "@/lib/billing/persistence";
import { hasCapability } from "@/lib/tenancy/routeContext";
import { applyTrialLapse, isTrialLapsed, trialDaysRemaining } from "@/lib/billing/trial";
import { applyPeriodLapse, isPeriodLapsed } from "@/lib/billing/lifecycle";
import { getActiveOffer, hasPaidBeforeSubscription } from "@/lib/billing/offers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const logger = createLogger("api:billing:status");

export async function GET(request: Request): Promise<Response> {
  const user = await getAuthenticatedUser(request);
  if (!user) return unauthorized();
  const db = createServiceClient();
  // Auto-provision (2026-12-02): a fresh customer has no workspace
  // at all — without this the status read 403s not-a-member and the
  // Billing page renders that raw error. The callback runs the
  // create_workspace RPC through the caller's own user-JWT client;
  // any failure falls closed to the original not-a-member result.
  const resolved = await resolveBillingWorkspace(
    db,
    user.id,
    billingWorkspaceSelector(request),
    { createFirstWorkspace: () => createFirstWorkspaceForUser(request, user.id) },
  );
  if (!resolved.ok) return workspaceFailureResponse(resolved);
  const ctx = resolved.ctx;

  try {
    const now = new Date();
    let row: WorkspaceSubscriptionRow | null = await getWorkspaceSubscription(db, ctx.workspaceId);

    // Lazy trial lapse: persist the expiry the moment a read observes
    // it, so the stored state and every later read agree.
    let lapsed = false;
    if (row && isTrialLapsed({ planId: row.planId, status: row.status, trialEndsAt: row.trialEndsAt }, now)) {
      row = await upsertWorkspaceSubscription(db, ctx.workspaceId, { status: "expired" });
      lapsed = true;
    }
    const viewOf = (r: WorkspaceSubscriptionRow) => ({
      planId: r.planId,
      status: r.status,
      trialEndsAt: r.trialEndsAt,
      currentPeriodEnd: r.currentPeriodEnd,
    });
    const trialEffective = applyTrialLapse(row ? viewOf(row) : null, now);
    // Period lapse (Bug 1): resolution-time only — the row is NOT
    // rewritten (see header). The composed view gives the REPORTED
    // status; resolveEntitlement receives the pre-period-lapse view
    // (with its period end) so the SERVICE applies the period check
    // and reports resolution 'free-default-period-ended' — one source
    // of lapse truth.
    const periodLapsed = isPeriodLapsed(trialEffective, now);
    const effective = applyPeriodLapse(trialEffective, now);

    // Owner comp (owner decision 2026-11-15): the owner's account
    // is forever free — the service reports resolution 'owner-free'
    // and the response below reports every capped limit as
    // unlimited (null) for it.
    const ownerFree = isOwnerFree(user);
    const entitlement = resolveEntitlement(
      trialEffective
        ? {
            workspaceId: ctx.workspaceId,
            planId: trialEffective.planId,
            // The table's 'free' default is not a lifecycle state; the
            // entitlement service reads null as "no granting state".
            status: trialEffective.status === 'free' ? null : trialEffective.status,
            currentPeriodEnd: trialEffective.currentPeriodEnd,
          }
        : null,
      now,
      { ownerFree },
    );
    // Display fix (owner, 2026-12-03): the owner's account is forever
    // free — resolveEntitlement reports resolution 'owner-free' with
    // the Free plan, and the response below keeps every limit
    // unlimited for it. But when the owner actually holds a paid
    // active subscription (a real ₹299 purchase), the billing page,
    // Settings and dashboard must show that plan as current —
    // otherwise the purchase reads "Free" everywhere. Only the
    // DISPLAYED plan comes from the subscription row; the
    // entitlement service itself is untouched (guards still see
    // owner-free, limits stay unlimited). A lapsed/ended
    // subscription reverts the display to Free.
    const paidActiveSub =
      effective?.status === "active" && effective.planId !== "free" && !periodLapsed ? effective : null;
    const displayPlan =
      ownerFree && paidActiveSub ? PLANS.find((p) => p.id === paidActiveSub.planId) : null;
    const displayPlanId = displayPlan?.id ?? entitlement.plan.id;
    const displayPlanName = displayPlan?.name ?? entitlement.plan.name;
    // Persona-QA fix 2 (2026-11-09): recent orders are THIS
    // workspace's orders, full stop. listBillingOrders already
    // filters on billing_orders.workspace_id in SQL; the extra
    // in-route filter pins the invariant at the read model itself,
    // so no future persistence change can ever surface another
    // workspace's orders in this workspace's billing response.
    const orders = (await listBillingOrders(db, ctx.workspaceId, 5)).filter(
      (o) => o.workspaceId === ctx.workspaceId,
    );
    const billing = readBillingFlags(process.env);
    const saas = readSaasFlags(process.env);
    const trialing = effective?.status === "trialing";

    // Usage counters for the Settings "Your plan" section (owner,
    // 2026-12-02): the same count-only queries the DM-cap gate uses
    // (guard.ts) — dm_jobs sent this calendar month, active
    // automations, connected accounts. Display-only: a read failure
    // must never fail the whole status read, so it resolves to null
    // and the UI hides the counters instead of erroring.
    let usage: {
      dmsSentThisMonth: number;
      activeAutomations: number;
      connectedInstagramAccounts: number;
      connectedFacebookPages: number;
    } | null = null;
    try {
      const [dmsSentThisMonth, activeAutomations, connectedInstagramAccounts, connectedFacebookPages] =
        await Promise.all([
          countWorkspaceDmsThisMonth(db, ctx.workspaceId),
          countWorkspaceActiveAutomations(db, ctx.workspaceId),
          countWorkspaceInstagramAccounts(db, ctx.workspaceId),
          countWorkspaceFacebookPages(db, ctx.workspaceId),
        ]);
      usage = { dmsSentThisMonth, activeAutomations, connectedInstagramAccounts, connectedFacebookPages };
    } catch (err) {
      logger.warn(
        { error: err instanceof Error ? err.message : String(err) },
        "billing status usage counters failed (display-only)",
      );
    }

    return Response.json({
      ok: true,
      workspaceId: ctx.workspaceId,
      role: ctx.role,
      canManageBilling: hasCapability(ctx, "manageBilling"),
      billingEnabled: billing.billingEnabled,
      paymentsLiveMode: billing.paymentsLiveMode,
      // Which gateway checkout will use (owner decision 2026-11-08:
      // Cashfree when configured, else Razorpay, else null). The
      // BillingPanel needs this BEFORE checkout: Cashfree requires a
      // customer phone, so the panel collects it only on that flow.
      paymentProvider: resolveActiveBillingProvider(process.env)?.providerId ?? null,
      // Offer (Christmas / New Year 2026): the window active right
      // now, computed server-side — the BillingPanel prices from
      // this, never from a client guess. hasPaidBefore is the
      // renewal gate the checkout route enforces with the same
      // rule: a workspace that has already paid renews at full
      // price even inside a window (a lapsed trial still counts
      // as never-paid — see hasPaidBeforeSubscription).
      offer: getActiveOffer(now),
      hasPaidBefore: hasPaidBeforeSubscription(row),
      entitlementsEnforced: saas.entitlementsEnforced,
      subscription: row
        ? {
            planId: row.planId,
            status: effective?.status ?? row.status,
            // Bug 1 (2026-11-09): true when the stored row still says
            // active/trialing but its paid period has ended — the UI
            // shows the plan as lapsed (Free limits + renew CTA).
            periodLapsed,
            provider: row.provider,
            billingPeriod: row.billingPeriod,
            amountMinor: row.amountMinor,
            currency: row.currency,
            currentPeriodStart: row.currentPeriodStart,
            currentPeriodEnd: row.currentPeriodEnd,
            trialEndsAt: row.trialEndsAt,
          }
        : null,
      trial: {
        active: trialing,
        lapsed,
        endsAt: row?.trialEndsAt ?? null,
        daysRemaining: trialing ? trialDaysRemaining(row?.trialEndsAt ?? null, now) : 0,
      },
      // Usage counters (see above) — null when the display-only
      // read failed; the UI hides the counters in that case.
      usage,
      entitlement: {
        planId: displayPlanId,
        planName: displayPlanName,
        resolution: entitlement.resolution,
        // Owner comp: the owner's reported limits are unlimited
        // (null) on every capped dimension; everyone else sees the
        // resolved plan's catalogue limits unchanged.
        ownerFree,
        limits: ownerFree
          ? {
              ...entitlement.plan.limits,
              workspaces: null,
              instagramAccounts: null,
              teamSeats: null,
              aiDraftingGenerationsPerMonth: null,
              scriptWriterGenerationsPerMonth: null,
              followUpsPerMonth: null,
              // Free plan is capped at 1,000 DMs/month (owner decision,
              // 2026-12-02) but the owner's forever-free account stays
              // unlimited — without this the owner's own dashboard
              // would report the Free cap for his account.
              dmsPerMonth: null,
            }
          : entitlement.plan.limits,
        dataRetentionDays: entitlement.dataRetentionDays,
        supportLevel: entitlement.supportLevel,
      },
      plans: PLANS.map((p) => ({
        id: p.id,
        name: p.name,
        customPricing: p.customPricing ?? false,
        instagramAccounts: p.limits.instagramAccounts,
        prices: p.prices,
      })),
      recentOrders: orders.map((o) => ({
        id: o.id,
        providerOrderId: o.providerOrderId,
        planId: o.planId,
        billingPeriod: o.billingPeriod,
        amountMinor: o.amountMinor,
        currency: o.currency,
        status: o.status,
        createdAt: o.createdAt,
      })),
    });
  } catch (err) {
    logger.error(
      { error: err instanceof Error ? err.message : String(err) },
      "billing status failed",
    );
    return Response.json(
      { ok: false, code: "INTERNAL_ERROR", message: "Could not load billing status." },
      { status: 500 },
    );
  }
}
