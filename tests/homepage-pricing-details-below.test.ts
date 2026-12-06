/**
 * Homepage pricing redesign (owner directive, 2026-12-06 ~14:51 IST,
 * with a screenshot of the homepage pricing cards).
 *
 * The owner: "iske neeche ke details homepage me pointers ke saath
 * daal abhi waala kaafi zyaada merge or mess lag rha h" — the five
 * plan cards each carried 5–6 feature lines inside the card, the
 * lines wrapped ("Cross platform posting — Coming Soon" broke across
 * two lines) and ran together: dense, merged, messy.
 *
 * The fix: the cards carry name → price → ONE descriptor line →
 * CTA only (Growth keeps the "Best value" banner, Enterprise keeps
 * "Contact us"); the full feature lines moved into a pointer list
 * BELOW the cards, grouped per plan. Copy is exactly the old
 * in-card wording — same facts, same order, nothing new, nothing
 * dropped — and the lines are derived from the catalogue limits,
 * not hardcoded. Prices, plan names, billing logic, checkout and
 * the /pricing page are untouched (homepage section only).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';

function readSrc(rel: string): string {
  return readFileSync(path.resolve(process.cwd(), 'src', rel), 'utf8');
}

/** The card map block: from the PLANS.map to the details section. */
function cardBlock(page: string): string {
  const start = page.indexOf('{PLANS.map((plan, i) => {');
  const end = page.indexOf('Plan details (owner directive, 2026-12-06)');
  expect(start).toBeGreaterThan(-1);
  expect(end).toBeGreaterThan(start);
  return page.slice(start, end);
}

/** The details section: from its label to the safety line. */
function detailsBlock(page: string): string {
  const start = page.indexOf('What is included');
  const end = page.indexOf('Safety and compliance features are included');
  expect(start).toBeGreaterThan(-1);
  expect(end).toBeGreaterThan(start);
  return page.slice(start, end);
}

describe('homepage pricing — slim cards, details below as pointers', () => {
  const page = readSrc('components/home/LandingPage.tsx');
  const catalogue = readSrc('lib/billing/catalogue.ts');

  it('the cards carry no feature list anymore', () => {
    const cards = cardBlock(page);
    expect(cards).not.toContain('Text-to-speech included');
    expect(cards).not.toContain('Cross platform posting');
    expect(cards).not.toContain('DMs / month');
    expect(cards).not.toContain('Creator Studio (limited)');
    expect(cards).not.toContain('Creator Studio included');
    expect(cards).not.toContain('Instagram account');
    expect(cards).not.toContain('Unlimited automations');
    // The Enterprise sentence moved out of its card too.
    expect(cards).not.toContain('More accounts, custom limits');
  });

  it('each card keeps name, price, one descriptor line and its CTA', () => {
    const cards = cardBlock(page);
    // Descriptor: the plan's first catalogue capability note —
    // existing copy, one short line per plan.
    expect(cards).toContain('plan.capabilityNotes[0]');
    // Prices still render from the catalogue, never hardcoded.
    expect(cards).toContain('formatPriceMinor(originalMinor, currency)');
    expect(cards).toContain('/ mo');
    // Growth keeps its highlight; Enterprise keeps Contact us.
    expect(cards).toContain('Best value');
    expect(cards).toContain('plan.id === "creator-pro"');
    expect(cards).toContain('border-primary');
    expect(cards).toContain('For Business / Agency');
    expect(cards).toContain('Custom');
    expect(cards).toContain('Contact us');
    // The offer discount line (price, not a feature) stays in-card.
    expect(cards).toContain('first month only, then');
  });

  it('the descriptor lines are the catalogue first capability notes', () => {
    expect(catalogue).toContain(
      "'Comment-to-DM, story-reply and keyword-DM automations'",
    );
    expect(catalogue).toContain("'Everything in Free, with higher allowances'");
    expect(catalogue).toContain(
      "'Everything in Starter, for creators running several accounts'",
    );
    expect(catalogue).toContain(
      "'Everything in Growth, with room for five accounts'",
    );
  });

  it('the details section sits below the cards, grouped per plan', () => {
    const cardsEnd = page.indexOf('Plan details (owner directive, 2026-12-06)');
    const details = detailsBlock(page);
    expect(page).toContain('What is included');
    expect(page).toContain('homePlanDetailPoints(plan).map');
    // All five plans render their own pointer group.
    expect(details).toContain('PLANS.map((plan) =>');
    expect(details).toContain('{plan.name}');
    // Pointer lists: real list markup with a brand dot, not a
    // paragraph dump.
    expect(details).toContain('<ul');
    expect(details).toContain('<li');
    expect(details).toContain('bg-primary');
    // Order on the page: cards → details → safety line.
    expect(cardsEnd).toBeLessThan(page.indexOf('What is included'));
    expect(page.indexOf('What is included')).toBeLessThan(
      page.indexOf('Safety and compliance features are included'),
    );
  });

  it('the details carry every old in-card line, worded exactly as before', () => {
    expect(page).toContain('homePlanDetailPoints');
    // Derived from the catalogue limits, not hardcoded figures.
    expect(page).toContain('plan.limits.instagramAccounts');
    expect(page).toContain('plan.limits.activeAutomations');
    expect(page).toContain('plan.limits.dmsPerMonth');
    expect(page).toContain('Unlimited automations');
    expect(page).toContain('DMs / month');
    expect(page).toContain('Creator Studio (limited)');
    expect(page).toContain('Creator Studio included');
    expect(page).toContain('Text-to-speech included');
    expect(page).toContain('Cross platform posting — Coming Soon');
    // Enterprise keeps its exact sentence as its single pointer.
    expect(page).toContain(
      'More accounts, custom limits and priority support — Creator Studio and text-to-speech included, Cross platform posting coming soon.',
    );
  });

  it('the details section adds no prices and no hover animation', () => {
    const details = detailsBlock(page);
    expect(details).not.toMatch(/₹|\$|\/ mo/);
    expect(details).not.toContain('hover:');
    expect(details).not.toContain('motion.');
  });

  it('the safety line stays, below the details', () => {
    // The sentence wraps across two source lines, so pin both halves.
    expect(page).toContain(
      'Safety and compliance features are included on every plan, Free',
    );
    expect(page).toContain('included, and are never metered.');
    expect(page.indexOf('What is included')).toBeLessThan(
      page.indexOf('Safety and compliance features are included'),
    );
  });
});
