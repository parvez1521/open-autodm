'use client';

import { motion } from 'motion/react';
import { PLATFORMS, type PlatformAvailability, type PlatformDef } from '@/lib/publish/platforms';
import { cn } from '@/lib/utils';
import { PlatformLogo, platformBrandColor } from './PlatformLogo';
import { Stagger, StaggerItem } from '@/components/motion/primitives';
import { EASE_OUT, PRESS_TAP, SPRING_PRESS } from '@/lib/motion/presets';

export const AVAILABILITY_LABEL: Record<PlatformAvailability, string> = {
  operational: 'Operational',
  gated: 'Coming Soon',
  unavailable: 'Not available',
};

/** Shared empty set for the default connectedPlatforms prop — a
 * stable identity so the selector does not re-render needlessly. */
const EMPTY_CONNECTED: ReadonlySet<string> = new Set();

/** Availability badge. The label comes from the
 * platform registry (src/lib/publish/platforms.ts) — never hard-coded
 * in the UI — except for a platform with a connected account, whose
 * badge reads "Connected" instead: the registry label says what the
 * platform needs, the Connected badge says this account is ready.
 * `onFill` renders the badge in white on a selected
 * tile's brand fill, where the tinted badge would not read. */
export function AvailabilityBadge({
  availability,
  connected = false,
  onFill = false,
}: {
  availability: PlatformAvailability;
  /** A connected account exists for this platform. */
  connected?: boolean;
  onFill?: boolean;
}) {
  const label = connected ? 'Connected' : AVAILABILITY_LABEL[availability];
  const isGreen = connected || availability === 'operational';
  return (
    <span
      className={cn(
        'rounded-full px-2 py-0.5 text-[11px] font-semibold',
        onFill
          ? 'bg-white/25 text-white'
          : isGreen
            ? 'bg-emerald-500/15 text-emerald-600'
            : availability === 'gated'
              ? 'bg-amber-500/15 text-amber-600'
              : 'bg-red-500/15 text-red-600'
      )}
    >
      {label}
    </span>
  );
}

function platformDisabled(def: PlatformDef, postKind: 'video' | 'image' | 'text'): string | null {
  if (def.availability === 'unavailable') return 'Not available.';
  if (!def.mediaKinds.includes(postKind)) return `Does not support ${postKind} posts.`;
  return null;
}

/**
 * Platform selector for the composer — one horizontal logo row
 * (redesign 2026-12-05, owner order).
 *
 * All 5 registry platforms sit in a single row of clickable logo
 * tiles (real brand marks from PlatformLogo, no generic icon).
 * Clicking a tile toggles that platform; the selected tile fills
 * with the platform's brand colour (fill, never outline-only, never
 * a glow) and its name + badge turn white, so the selection is
 * unmistakable. Gated platforms keep their "Coming Soon" badge and
 * stay toggleable exactly as before — without a connected account
 * the form still blocks publishing to them, and the badge says so.
 * A platform WITH a connected account shows "Connected" instead of
 * the registry label (via the connectedPlatforms prop) — the badge
 * is the only thing that changes; toggleability and the downstream
 * publish gate are untouched.
 * Add-account (owner, 2026-12-05): a connected tile also gets a
 * small "+ Add account" link UNDER the tile (outside the label, so
 * it never toggles the platform) that starts the same connect flow
 * the Accounts tab's "Add another" button starts — the parent owns
 * the flow via onAddAccount. Unconnected platforms get no button:
 * a gated one keeps "Coming Soon" and nothing else.
 * A platform that cannot take this post kind is disabled with its
 * reason as a tooltip, plus one summary line under the row. Pure
 * presentational component: selection lives in the parent, so it
 * renders identically in tests without any data fetching.
 */
export function PlatformSelector({
  postKind,
  selected,
  onToggle,
  connectedPlatforms = EMPTY_CONNECTED,
  onAddAccount,
  addAccountBusy = null,
}: {
  postKind: 'video' | 'image' | 'text';
  selected: string[];
  onToggle: (platformId: string) => void;
  /** Platforms with at least one connected account — their badge
   * reads "Connected" instead of the registry availability label. */
  connectedPlatforms?: ReadonlySet<string>;
  /** Add another account for a connected platform — the parent's
   * connect flow (OAuth for YouTube/TikTok/Threads, Settings for
   * Facebook/Instagram). Absent: no add button is rendered. */
  onAddAccount?: (platformId: string) => void;
  /** Platform whose add-account connect is in flight ("Connecting…"). */
  addAccountBusy?: string | null;
}) {
  // Motion (2026-12-05 redesign): tiles stagger in on mount (shared
  // Stagger/StaggerItem — static render under prefers-reduced-motion).
  // Press uses the shared PRESS spring; the brand fill fades in on
  // select. No hover animation: selection is the fill itself.
  const disabledForKind = PLATFORMS.filter(
    (def) => def.availability !== 'unavailable' && !def.mediaKinds.includes(postKind)
  );
  return (
    <div>
      <Stagger className="flex flex-wrap gap-2 sm:gap-3">
        {PLATFORMS.map((def) => {
          const disabledReason = platformDisabled(def, postKind);
          const isSelected = selected.includes(def.id);
          const brand = platformBrandColor(def.id);
          const blackFill = brand === '#000000';
          return (
            <StaggerItem key={def.id} className="min-w-[104px] flex-1">
              <motion.label
                className={cn(
                  'relative flex flex-col items-center gap-1.5 overflow-hidden rounded-xl border px-2 py-3 text-center',
                  isSelected
                    ? blackFill
                      ? 'border-white/20'
                      : 'border-transparent'
                    : 'border-border bg-background',
                  disabledReason ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'
                )}
                whileTap={disabledReason ? undefined : PRESS_TAP}
                transition={SPRING_PRESS}
                title={disabledReason ?? undefined}
              >
                <input
                  type="checkbox"
                  checked={isSelected}
                  disabled={disabledReason !== null}
                  onChange={() => onToggle(def.id)}
                  className="sr-only"
                  aria-label={`Post to ${def.name}`}
                />
                {brand && (
                  <motion.span
                    aria-hidden
                    initial={false}
                    animate={{ opacity: isSelected ? 1 : 0 }}
                    transition={{ duration: 0.2, ease: EASE_OUT }}
                    className="absolute inset-0"
                    style={{ backgroundColor: brand }}
                  />
                )}
                <span className="relative">
                  <PlatformLogo platform={def.id} size={40} />
                </span>
                <span
                  className={cn(
                    'relative text-[13px] font-medium',
                    isSelected ? 'text-white' : 'text-foreground'
                  )}
                >
                  {def.name}
                </span>
                <span className="relative">
                  <AvailabilityBadge
                    availability={def.availability}
                    connected={connectedPlatforms.has(def.id)}
                    onFill={isSelected}
                  />
                </span>
              </motion.label>
              {onAddAccount && connectedPlatforms.has(def.id) && (
                <div className="mt-2 flex justify-center">
                  <motion.button
                    type="button"
                    onClick={() => onAddAccount(def.id)}
                    disabled={addAccountBusy === def.id}
                    whileTap={addAccountBusy === def.id ? undefined : PRESS_TAP}
                    transition={SPRING_PRESS}
                    className="inline-flex h-8 cursor-pointer items-center rounded-full border border-border bg-background px-3.5 text-[12px] font-medium text-muted-foreground transition-colors hover:border-foreground/40 hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {addAccountBusy === def.id ? 'Connecting…' : '+ Add account'}
                  </motion.button>
                </div>
              )}
            </StaggerItem>
          );
        })}
      </Stagger>
      {disabledForKind.length > 0 && (
        <p className="mt-2 text-[12px] text-muted-foreground">
          {disabledForKind.map((def) => def.name).join(', ')} don&apos;t support {postKind} posts.
        </p>
      )}
    </div>
  );
}
