/**
 * Per-country display currency — owner decision, 2026-11-29
 * ("USD se convert karke dikhao").
 *
 * Visitors see prices in their own country's currency, converted
 * from USD at the fixed rates in USD_CONVERSION_RATES. The charge
 * currency is deliberately SEPARATE and unchanged: checkout/trial
 * still bill INR (India) or USD (everywhere else) — the payment
 * providers cannot bill EUR/GBP/AUD/CAD/AED/SGD. These tests pin
 * both sides of that separation:
 *  - display map: country → display currency (geo.ts)
 *  - conversion: catalogue figures match the rate-table math
 *  - formatting: one symbol per currency, whole units only
 *  - charge: serverCurrencyForRequest returns ONLY INR/USD, from
 *    the country header alone — a EUR display cookie must never
 *    resolve checkout to EUR.
 */

import { describe, it, expect } from 'vitest';
import {
  displayCurrencyForCountry,
  currencyForCountry,
  chargeCurrencyForCountry,
  chargeCurrencyForDisplay,
  currencyForTimezone,
  isCurrencyCode,
  isChargeCurrencyCode,
  serverCurrencyForRequest,
  formatPriceMinor,
  EUROZONE_COUNTRIES,
} from '@/lib/billing/geo';
import { getPlan, USD_CONVERSION_RATES } from '@/lib/billing/catalogue';

function reqWith(headers: Record<string, string> = {}): Request {
  return new Request('https://opendm.in/api/billing/checkout', { headers });
}

describe('display currency map (country → display currency)', () => {
  it('maps India → INR and the US → USD', () => {
    expect(displayCurrencyForCountry('IN')).toBe('INR');
    expect(displayCurrencyForCountry('in')).toBe('INR');
    expect(displayCurrencyForCountry('US')).toBe('USD');
  });

  it('maps every Eurozone country → EUR', () => {
    expect(EUROZONE_COUNTRIES.size).toBe(20);
    for (const code of EUROZONE_COUNTRIES) {
      expect(displayCurrencyForCountry(code)).toBe('EUR');
    }
    expect(displayCurrencyForCountry('DE')).toBe('EUR');
    expect(displayCurrencyForCountry('FR')).toBe('EUR');
    expect(displayCurrencyForCountry('IT')).toBe('EUR');
    expect(displayCurrencyForCountry('ES')).toBe('EUR');
  });

  it('maps GB → GBP, AU → AUD, CA → CAD, AE → AED, SG → SGD', () => {
    expect(displayCurrencyForCountry('GB')).toBe('GBP');
    expect(displayCurrencyForCountry('AU')).toBe('AUD');
    expect(displayCurrencyForCountry('CA')).toBe('CAD');
    expect(displayCurrencyForCountry('AE')).toBe('AED');
    expect(displayCurrencyForCountry('SG')).toBe('SGD');
  });

  it('falls back to USD for any other or unknown country', () => {
    expect(displayCurrencyForCountry('JP')).toBe('USD');
    expect(displayCurrencyForCountry('BR')).toBe('USD');
    expect(displayCurrencyForCountry('ZA')).toBe('USD');
    expect(displayCurrencyForCountry('XX')).toBe('USD');
    expect(displayCurrencyForCountry('')).toBe('USD');
    expect(displayCurrencyForCountry(null)).toBe('USD');
    expect(displayCurrencyForCountry(undefined)).toBe('USD');
  });

  it('keeps currencyForCountry as the display alias', () => {
    expect(currencyForCountry('IN')).toBe('INR');
    expect(currencyForCountry('DE')).toBe('EUR');
    expect(currencyForCountry('GB')).toBe('GBP');
    expect(currencyForCountry('JP')).toBe('USD');
  });
});

describe('timezone fallback (client-side, when the edge header missed)', () => {
  it('maps Indian timezones → INR', () => {
    expect(currencyForTimezone('Asia/Kolkata')).toBe('INR');
    expect(currencyForTimezone('Asia/Calcutta')).toBe('INR');
  });

  it('maps UK / Eurozone / AU / CA / AE / SG zones → their currencies', () => {
    expect(currencyForTimezone('Europe/London')).toBe('GBP');
    expect(currencyForTimezone('Europe/Berlin')).toBe('EUR');
    expect(currencyForTimezone('Europe/Paris')).toBe('EUR');
    expect(currencyForTimezone('Australia/Sydney')).toBe('AUD');
    expect(currencyForTimezone('America/Toronto')).toBe('CAD');
    expect(currencyForTimezone('Asia/Dubai')).toBe('AED');
    expect(currencyForTimezone('Asia/Singapore')).toBe('SGD');
  });

  it('falls back to USD for unmapped or missing timezones', () => {
    expect(currencyForTimezone('America/New_York')).toBe('USD');
    expect(currencyForTimezone('Asia/Tokyo')).toBe('USD');
    expect(currencyForTimezone('Mars/Olympus')).toBe('USD');
    expect(currencyForTimezone(null)).toBe('USD');
    expect(currencyForTimezone(undefined)).toBe('USD');
  });
});

describe('display price conversion (catalogue figures match the rate table)', () => {
  it('pins the fixed USD conversion rates', () => {
    expect(USD_CONVERSION_RATES).toEqual({
      EUR: 0.92,
      GBP: 0.79,
      AUD: 1.52,
      CAD: 1.38,
      AED: 3.67,
      SGD: 1.34,
    });
  });

  it('converts Starter/Growth/Pro monthly figures from USD, rounded to whole units', () => {
    const starter = getPlan('starter');
    const growth = getPlan('creator-pro');
    const pro = getPlan('agency');
    // EUR 0.92 · GBP 0.79 · AUD 1.52 · CAD 1.38 · AED 3.67 · SGD 1.34
    expect([starter, growth, pro].map((p) => p.prices.EUR.monthlyMinor)).toEqual([500, 800, 1400]);
    expect([starter, growth, pro].map((p) => p.prices.GBP.monthlyMinor)).toEqual([400, 700, 1200]);
    expect([starter, growth, pro].map((p) => p.prices.AUD.monthlyMinor)).toEqual([800, 1400, 2300]);
    expect([starter, growth, pro].map((p) => p.prices.CAD.monthlyMinor)).toEqual([700, 1200, 2100]);
    expect([starter, growth, pro].map((p) => p.prices.AED.monthlyMinor)).toEqual([1800, 3300, 5500]);
    expect([starter, growth, pro].map((p) => p.prices.SGD.monthlyMinor)).toEqual([700, 1200, 2000]);
  });

  it('keeps INR and USD figures exactly as owner-approved (untouched)', () => {
    const starter = getPlan('starter');
    expect(starter.prices.INR.monthlyMinor).toBe(29900);
    expect(starter.prices.USD.monthlyMinor).toBe(500);
    const pro = getPlan('agency');
    expect(pro.prices.INR.monthlyMinor).toBe(79900);
    expect(pro.prices.USD.monthlyMinor).toBe(1500);
  });
});

describe('formatPriceMinor symbols (one per currency, whole units)', () => {
  it('renders each currency with its own symbol', () => {
    expect(formatPriceMinor(29900, 'INR')).toBe('₹299');
    expect(formatPriceMinor(500, 'USD')).toBe('$5');
    expect(formatPriceMinor(500, 'EUR')).toBe('€5');
    expect(formatPriceMinor(400, 'GBP')).toBe('£4');
    expect(formatPriceMinor(800, 'AUD')).toBe('A$8');
    expect(formatPriceMinor(700, 'CAD')).toBe('C$7');
    expect(formatPriceMinor(1800, 'AED')).toBe('AED 18');
    expect(formatPriceMinor(700, 'SGD')).toBe('S$7');
  });

  it('renders zero in every currency', () => {
    expect(formatPriceMinor(0, 'INR')).toBe('₹0');
    expect(formatPriceMinor(0, 'USD')).toBe('$0');
    expect(formatPriceMinor(0, 'EUR')).toBe('€0');
    expect(formatPriceMinor(0, 'GBP')).toBe('£0');
    expect(formatPriceMinor(0, 'AUD')).toBe('A$0');
    expect(formatPriceMinor(0, 'CAD')).toBe('C$0');
    expect(formatPriceMinor(0, 'AED')).toBe('AED 0');
    expect(formatPriceMinor(0, 'SGD')).toBe('S$0');
  });
});

describe('charge currency stays INR/USD only (display ≠ charge)', () => {
  it('chargeCurrencyForCountry: IN → INR, everywhere else → USD', () => {
    expect(chargeCurrencyForCountry('IN')).toBe('INR');
    expect(chargeCurrencyForCountry('US')).toBe('USD');
    expect(chargeCurrencyForCountry('DE')).toBe('USD');
    expect(chargeCurrencyForCountry('GB')).toBe('USD');
    expect(chargeCurrencyForCountry('AU')).toBe('USD');
    expect(chargeCurrencyForCountry(null)).toBe('USD');
  });

  it('chargeCurrencyForDisplay: INR stays INR, every other display currency charges USD', () => {
    expect(chargeCurrencyForDisplay('INR')).toBe('INR');
    expect(chargeCurrencyForDisplay('USD')).toBe('USD');
    expect(chargeCurrencyForDisplay('EUR')).toBe('USD');
    expect(chargeCurrencyForDisplay('GBP')).toBe('USD');
    expect(chargeCurrencyForDisplay('AUD')).toBe('USD');
    expect(chargeCurrencyForDisplay('CAD')).toBe('USD');
    expect(chargeCurrencyForDisplay('AED')).toBe('USD');
    expect(chargeCurrencyForDisplay('SGD')).toBe('USD');
  });

  it('serverCurrencyForRequest returns only INR/USD, from the country header', () => {
    expect(serverCurrencyForRequest(reqWith({ 'x-vercel-ip-country': 'IN' }))).toBe('INR');
    expect(serverCurrencyForRequest(reqWith({ 'x-vercel-ip-country': 'US' }))).toBe('USD');
    expect(serverCurrencyForRequest(reqWith({ 'x-vercel-ip-country': 'DE' }))).toBe('USD');
    expect(serverCurrencyForRequest(reqWith({ 'x-vercel-ip-country': 'GB' }))).toBe('USD');
    expect(serverCurrencyForRequest(reqWith({ 'cf-ipcountry': 'AE' }))).toBe('USD');
    expect(serverCurrencyForRequest(reqWith({ 'cf-ipcountry': 'IN' }))).toBe('INR');
  });

  it('serverCurrencyForRequest returns null with no country signal', () => {
    expect(serverCurrencyForRequest(reqWith())).toBeNull();
  });

  it('a EUR display cookie NEVER resolves checkout to EUR (cookie is display-only)', () => {
    // No country header at all: null, not EUR — the cookie is ignored.
    const noHeader = reqWith({ cookie: 'geo-currency=EUR' });
    expect(serverCurrencyForRequest(noHeader)).toBeNull();
    // German header + EUR cookie: charge is USD, not EUR.
    const german = reqWith({
      'x-vercel-ip-country': 'DE',
      cookie: 'geo-currency=EUR',
    });
    expect(serverCurrencyForRequest(german)).toBe('USD');
  });

  it('isCurrencyCode accepts all eight display codes; isChargeCurrencyCode only INR/USD', () => {
    for (const code of ['INR', 'USD', 'EUR', 'GBP', 'AUD', 'CAD', 'AED', 'SGD']) {
      expect(isCurrencyCode(code)).toBe(true);
    }
    expect(isCurrencyCode('JPY')).toBe(false);
    expect(isCurrencyCode(null)).toBe(false);
    expect(isChargeCurrencyCode('INR')).toBe(true);
    expect(isChargeCurrencyCode('USD')).toBe(true);
    expect(isChargeCurrencyCode('EUR')).toBe(false);
    expect(isChargeCurrencyCode('GBP')).toBe(false);
  });
});
