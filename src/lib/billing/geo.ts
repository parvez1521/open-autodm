/**
 * Geo display currency — owner instruction, 2026-11-08 ~19:38 IST,
 * extended 2026-11-29 to per-country display (owner: "USD se
 * convert karke dikhao").
 *
 * Prices are NEVER shown in two currencies at once: a visitor sees
 * only their own country's currency — India → INR, US → USD,
 * Eurozone → EUR, UK → GBP, Australia → AUD, Canada → CAD,
 * UAE → AED, Singapore → SGD, everywhere else → USD. The
 * catalogue keeps all eight currencies' figures (the six
 * non-INR/USD ones converted from USD at fixed rates — see
 * lib/billing/catalogue.ts USD_CONVERSION_RATES); this module
 * decides which ONE a surface renders.
 *
 * DISPLAY currency vs CHARGE currency — deliberately different:
 *   - DISPLAY (this file's displayCurrencyForCountry / the
 *     `geo-currency` cookie / useDisplayCurrency): per-country,
 *     what pricing surfaces show.
 *   - CHARGE (chargeCurrencyForCountry / serverCurrencyForRequest):
 *     INR for India, USD for everywhere else — the ONLY currencies
 *     checkout ever bills in, because the payment providers cannot
 *     bill in EUR/GBP/AUD/CAD/AED/SGD. A German visitor SEES €8
 *     for Growth but CHECKS OUT in $9. The checkout/trial routes
 *     enforce this (400 CURRENCY_MISMATCH); the geo cookie must
 *     NEVER be read as a charge currency.
 *
 * Resolution chain for DISPLAY (first hit wins):
 *   1. The `geo-currency` cookie, set by src/middleware.ts from the
 *      Vercel edge country header (x-vercel-ip-country; cf-ipcountry
 *      as the Cloudflare fallback) — server-known, no extra calls.
 *   2. The browser timezone (Asia/Kolkata → INR, Europe/London →
 *      GBP, Eurozone cities → EUR, …) as a client-side fallback for
 *      requests the edge header missed.
 *   3. INR as the default — the SSR/first-paint render is always
 *      INR and the client corrects it on mount when the chain says
 *      otherwise (see useDisplayCurrency.ts).
 *
 * Pure functions + constants only: this file is imported by the
 * edge middleware, so it must stay dependency-free (the catalogue
 * import is type-only and erased at compile time).
 */

import type { ChargeCurrencyCode, CurrencyCode } from "./catalogue";

/** Cookie the middleware sets and client surfaces read. */
export const GEO_CURRENCY_COOKIE = "geo-currency";

/** Eurozone country codes (ISO 3166-1 alpha-2) — all use EUR. */
export const EUROZONE_COUNTRIES: ReadonlySet<string> = new Set([
  "DE", "FR", "IT", "ES", "NL", "BE", "AT", "IE", "PT", "FI",
  "GR", "LU", "SI", "SK", "EE", "LV", "LT", "HR", "MT", "CY",
]);

/**
 * DISPLAY currency for a country code (ISO 3166-1 alpha-2, case
 * insensitive). IN → INR; US → USD; Eurozone → EUR; GB → GBP;
 * AU → AUD; CA → CAD; AE → AED; SG → SGD; every other country
 * (or an unknown/missing one) → USD. This is DISPLAY ONLY — never
 * feed its result to checkout; use chargeCurrencyForCountry for
 * anything money actually moves in.
 */
export function displayCurrencyForCountry(
  country: string | null | undefined,
): CurrencyCode {
  const code = country?.trim().toUpperCase();
  if (!code) return "USD";
  if (code === "IN") return "INR";
  if (code === "GB") return "GBP";
  if (code === "AU") return "AUD";
  if (code === "CA") return "CAD";
  if (code === "AE") return "AED";
  if (code === "SG") return "SGD";
  if (EUROZONE_COUNTRIES.has(code)) return "EUR";
  return "USD";
}

/**
 * DISPLAY currency for a country — the name the middleware and
 * older call sites use. Kept as an alias of displayCurrencyForCountry.
 */
export function currencyForCountry(
  country: string | null | undefined,
): CurrencyCode {
  return displayCurrencyForCountry(country);
}

/**
 * CHARGE currency for a country code: INR for India, USD for
 * everywhere else. This is the only currency checkout/trial may
 * bill in — the payment providers support no other currency.
 */
export function chargeCurrencyForCountry(
  country: string | null | undefined,
): ChargeCurrencyCode {
  return country?.trim().toUpperCase() === "IN" ? "INR" : "USD";
}

/**
 * CHARGE currency for a DISPLAY currency: INR stays INR (India is
 * the only country that displays INR); every other display
 * currency — USD, EUR, GBP, AUD, CAD, AED, SGD — charges in USD.
 * Used by the BillingPanel so checkout opens in the charge
 * currency even while the surface shows a local display currency.
 */
export function chargeCurrencyForDisplay(display: CurrencyCode): ChargeCurrencyCode {
  return display === "INR" ? "INR" : "USD";
}

/** All display currencies (the eight the catalogue carries). */
const DISPLAY_CURRENCIES: ReadonlySet<string> = new Set([
  "INR", "USD", "EUR", "GBP", "AUD", "CAD", "AED", "SGD",
]);

export function isCurrencyCode(value: string | null | undefined): value is CurrencyCode {
  return value !== null && value !== undefined && DISPLAY_CURRENCIES.has(value);
}

export function isChargeCurrencyCode(
  value: string | null | undefined,
): value is ChargeCurrencyCode {
  return value === "INR" || value === "USD";
}

// Timezone → display currency. Only unambiguous mappings are
// listed; anything else falls through to USD.
const TIMEZONE_CURRENCIES: Readonly<Record<string, CurrencyCode>> = {
  // India
  "Asia/Kolkata": "INR",
  "Asia/Calcutta": "INR",
  // United Kingdom
  "Europe/London": "GBP",
  // Eurozone
  "Europe/Berlin": "EUR",
  "Europe/Paris": "EUR",
  "Europe/Rome": "EUR",
  "Europe/Madrid": "EUR",
  "Europe/Amsterdam": "EUR",
  "Europe/Brussels": "EUR",
  "Europe/Vienna": "EUR",
  "Europe/Dublin": "EUR",
  "Europe/Lisbon": "EUR",
  "Europe/Helsinki": "EUR",
  "Europe/Athens": "EUR",
  "Europe/Luxembourg": "EUR",
  "Europe/Ljubljana": "EUR",
  "Europe/Bratislava": "EUR",
  "Europe/Tallinn": "EUR",
  "Europe/Riga": "EUR",
  "Europe/Vilnius": "EUR",
  "Europe/Zagreb": "EUR",
  "Europe/Valletta": "EUR",
  "Europe/Nicosia": "EUR",
  // Australia
  "Australia/Sydney": "AUD",
  "Australia/Melbourne": "AUD",
  "Australia/Brisbane": "AUD",
  "Australia/Perth": "AUD",
  "Australia/Adelaide": "AUD",
  "Australia/Darwin": "AUD",
  "Australia/Hobart": "AUD",
  "Australia/Canberra": "AUD",
  // Canada
  "America/Toronto": "CAD",
  "America/Vancouver": "CAD",
  "America/Montreal": "CAD",
  "America/Edmonton": "CAD",
  "America/Winnipeg": "CAD",
  "America/Halifax": "CAD",
  "America/St_Johns": "CAD",
  "America/Regina": "CAD",
  // UAE
  "Asia/Dubai": "AED",
  // Singapore
  "Asia/Singapore": "SGD",
};

/** Timezone fallback: mapped zones → their currency, anything else → USD. */
export function currencyForTimezone(timeZone: string | null | undefined): CurrencyCode {
  if (!timeZone) return "USD";
  return TIMEZONE_CURRENCIES[timeZone] ?? "USD";
}

/**
 * The caller's CHARGE currency as the SERVER can prove it for this
 * request — the edge country header ONLY (x-vercel-ip-country,
 * with cf-ipcountry as the Cloudflare fallback). Returns null when
 * the request carries NO country header at all (local development,
 * non-edge runtimes): callers must treat null as "cannot verify"
 * rather than as a country, because chargeCurrencyForCountry(null)
 * would silently mean USD.
 *
 * Deliberately NOT a cookie fallback: the `geo-currency` cookie
 * now holds a DISPLAY currency (EUR/GBP/…) which is NOT a charge
 * currency — reading it here would let a German visitor's cookie
 * resolve checkout to EUR, which no provider can bill. The
 * checkout/trial routes compare the body's currency against this
 * resolution and refuse a mismatch (400 CURRENCY_MISMATCH); with
 * no signal the body's currency stands (checkout/trial default
 * INR when omitted).
 *
 * Checkout/trial currency fix (2026-11-09, audit Bug 5): the routes
 * used to trust the body's currency outright, so a non-India buyer
 * could POST currency:"INR" and pay ₹299 instead of $5. They now
 * compare the body against this server-side resolution and refuse
 * a mismatch whenever a signal exists.
 */
export function serverCurrencyForRequest(request: Request): ChargeCurrencyCode | null {
  const country =
    request.headers.get("x-vercel-ip-country") ?? request.headers.get("cf-ipcountry");
  if (!country) return null;
  return chargeCurrencyForCountry(country);
}

/** Symbol/prefix + grouping locale per display currency. */
const CURRENCY_FORMAT: Readonly<
  Record<CurrencyCode, { prefix: string; locale: string }>
> = {
  INR: { prefix: "₹", locale: "en-IN" },
  USD: { prefix: "$", locale: "en-US" },
  EUR: { prefix: "€", locale: "en-IE" },
  GBP: { prefix: "£", locale: "en-GB" },
  AUD: { prefix: "A$", locale: "en-AU" },
  CAD: { prefix: "C$", locale: "en-CA" },
  AED: { prefix: "AED ", locale: "en-AE" },
  SGD: { prefix: "S$", locale: "en-SG" },
};

/**
 * Render an integer minor-unit amount in ONE currency — the shared
 * formatter for every pricing surface (₹299 / $9 / €8 style, no
 * decimals for the catalogue's whole-unit figures). Also used for
 * real charge amounts in the admin panel, which are always INR/USD.
 */
export function formatPriceMinor(minor: number, currency: CurrencyCode): string {
  const { prefix, locale } = CURRENCY_FORMAT[currency];
  const major = minor / 100;
  return `${prefix}${major.toLocaleString(locale)}`;
}
