/** Phase 12 feature flags — default OFF. Any billing route must check these and be inert (404/503) unless BILLING_ENABLED is on. Live payments additionally require PAYMENTS_LIVE_MODE. This module only reads injected env-like values so tests never touch real env. */
export interface BillingFlags { billingEnabled: boolean; paymentsLiveMode: boolean; }
export function readBillingFlags(env: Record<string, string | undefined> = {}): BillingFlags {
  return { billingEnabled: env.BILLING_ENABLED === 'true', paymentsLiveMode: env.PAYMENTS_LIVE_MODE === 'true' };
}
export const DEFAULT_BILLING_FLAGS: BillingFlags = { billingEnabled: false, paymentsLiveMode: false };
export function assertBillingRouteEnabled(flags: BillingFlags): { ok: true } | { ok: false; status: 503; reason: 'billing-disabled' } {
  return flags.billingEnabled ? { ok: true } : { ok: false, status: 503, reason: 'billing-disabled' };
}

/**
 * Phase 13 — SaaS feature flags.
 *  - PUBLIC_SIGNUP_ENABLED: owner decision 2026-11-30 (P0 readiness):
 *    public signup is OPEN for the hosted service — the flag now
 *    defaults ON. Setting PUBLIC_SIGNUP_ENABLED=false explicitly
 *    closes signup again (e.g. a maintenance window). The (saas)
 *    signup prototype renders the real SignupForm while open.
 *  - ENTITLEMENTS_ENFORCED: default OFF, same pattern as before:
 *    when off the entitlement service still COMPUTES every decision
 *    but reports it in log-only mode and never blocks.
 */
export interface SaasFlags {
  publicSignupEnabled: boolean;
  entitlementsEnforced: boolean;
}
export function readSaasFlags(env: Record<string, string | undefined> = {}): SaasFlags {
  return {
    // Owner decision 2026-11-30: signup is OPEN by default for the
    // hosted service. Only an explicit 'false' closes it.
    publicSignupEnabled: env.PUBLIC_SIGNUP_ENABLED !== 'false',
    entitlementsEnforced: env.ENTITLEMENTS_ENFORCED === 'true',
  };
}
export const DEFAULT_SAAS_FLAGS: SaasFlags = { publicSignupEnabled: true, entitlementsEnforced: false };
