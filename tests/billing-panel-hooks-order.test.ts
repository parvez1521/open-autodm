/**
 * Billing panel hook order — regression pin for the 2026-12-05
 * /billing crash (React error #310, "Rendered more hooks than
 * during the previous render").
 *
 * Root cause: the direct-checkout useRef/useEffect sat BELOW the
 * loading/status early returns, so the first render (loading, no
 * status) skipped them and every later render called two MORE hooks
 * than the previous one — crashing /billing for every signed-in
 * user, on every plan, reload-proof, since the 2026-12-04 pricing
 * build added the effect. The fix moved both hooks above the early
 * returns (their own guards already no-op until the status loads).
 *
 * Source-order pins (the repo's established pattern for UI fixes):
 * both hooks — and every other hook in the file — must appear
 * before the first early return, so the hook count is identical on
 * every render.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';

function readSrc(rel: string): string {
  return readFileSync(path.join(process.cwd(), 'src', rel), 'utf8');
}

const billingPanel = readSrc('components/billing/BillingPanel.tsx');

describe('billing panel hook order — React #310 regression (2026-12-05)', () => {
  it('the direct-checkout useRef and useEffect sit above the first early return', () => {
    const firstReturn = billingPanel.indexOf('if (loading && !status)');
    expect(firstReturn).toBeGreaterThan(0);
    expect(billingPanel.indexOf('const directCheckoutFired = useRef(false);')).toBeGreaterThan(0);
    expect(billingPanel.indexOf('const directCheckoutFired = useRef(false);')).toBeLessThan(firstReturn);
    expect(billingPanel.indexOf('}, [loading, status, checkoutPaidActive, checkoutTrialing]);')).toBeGreaterThan(0);
    expect(billingPanel.indexOf('}, [loading, status, checkoutPaidActive, checkoutTrialing]);')).toBeLessThan(firstReturn);
  });

  it('no hook call appears after the first early return', () => {
    const afterReturns = billingPanel.slice(billingPanel.indexOf('if (loading && !status)'));
    for (const call of ['useRef(false)', 'useEffect(() => {', 'useState(', 'useCallback(', 'useMemo(']) {
      expect(afterReturns).not.toContain(call);
    }
  });
});
