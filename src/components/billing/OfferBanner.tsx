import { offerBannerCopy, type ActiveOffer } from "@/lib/billing/offers";

/**
 * Offer banner (Christmas / New Year 2026) — shared by /pricing,
 * the homepage pricing section and /billing so the wording is
 * identical in all three places. Renders nothing when no offer is
 * active.
 *
 * Copy (owner spec, 2026-12-05): the discount, the end date, and
 * the plain renewal truth — first month only, then the regular
 * price from month 2. The words come from offerBannerCopy in
 * lib/billing/offers.ts (the pricing page renders the same copy
 * inline — it cannot statically import JSX, see its header).
 */
export function OfferBanner({ offer }: { offer: ActiveOffer | null | undefined }) {
  if (!offer) return null;
  const copy = offerBannerCopy(offer);
  return (
    <div
      className="rounded-xl border border-primary/30 bg-primary/5 p-4"
      data-testid="offer-banner"
    >
      <p className="font-heading text-[15px] font-semibold">{copy.heading}</p>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{copy.body}</p>
    </div>
  );
}
