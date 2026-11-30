'use client';

import { PLATFORMS, type PlatformAvailability, type PlatformDef } from '@/lib/publish/platforms';
import { cn } from '@/lib/utils';

export const AVAILABILITY_LABEL: Record<PlatformAvailability, string> = {
  operational: 'Operational',
  gated: 'Needs approval',
  unavailable: 'Not available',
};

/** Availability badge. The label and the reason come from the
 * platform registry (src/lib/publish/platforms.ts) — never hard-coded
 * in the UI. */
export function AvailabilityBadge({ availability }: { availability: PlatformAvailability }) {
  return (
    <span
      className={cn(
        'rounded-full px-2 py-0.5 text-[11px] font-semibold',
        availability === 'operational' && 'bg-emerald-500/15 text-emerald-600',
        availability === 'gated' && 'bg-amber-500/15 text-amber-600',
        availability === 'unavailable' && 'bg-red-500/15 text-red-600'
      )}
    >
      {AVAILABILITY_LABEL[availability]}
    </span>
  );
}

function platformDisabled(def: PlatformDef, postKind: 'video' | 'image' | 'text'): string | null {
  if (def.availability === 'unavailable') return def.reason ?? 'Not available.';
  if (!def.mediaKinds.includes(postKind)) return `Does not support ${postKind} posts.`;
  return null;
}

/**
 * Platform selector for the composer. Renders all 15 registry
 * platforms with their availability badge and reason. Unavailable
 * platforms (and platforms that cannot take this post kind) are
 * disabled with the reason shown — never shown as connectable or
 * working. Pure presentational component: selection lives in the
 * parent, so it renders identically in tests without any data
 * fetching.
 */
export function PlatformSelector({
  postKind,
  selected,
  onToggle,
}: {
  postKind: 'video' | 'image' | 'text';
  selected: string[];
  onToggle: (platformId: string) => void;
}) {
  return (
    <div className="space-y-2">
      {PLATFORMS.map((def) => {
        const disabledReason = platformDisabled(def, postKind);
        const isSelected = selected.includes(def.id);
        return (
          <label
            key={def.id}
            className={cn(
              'flex items-start gap-3 rounded-lg border border-border bg-background px-3 py-2.5',
              disabledReason ? 'opacity-70' : 'cursor-pointer'
            )}
          >
            <input
              type="checkbox"
              checked={isSelected}
              disabled={disabledReason !== null}
              onChange={() => onToggle(def.id)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-orange-500"
              aria-label={`Post to ${def.name}`}
            />
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium">{def.name}</span>
                <AvailabilityBadge availability={def.availability} />
              </span>
              {def.availability !== 'operational' && def.reason && (
                <span className="mt-0.5 block text-[12px] leading-relaxed text-muted-foreground">
                  {def.reason}
                </span>
              )}
              {disabledReason && def.availability !== 'unavailable' && (
                <span className="mt-0.5 block text-[12px] leading-relaxed text-muted-foreground">
                  {disabledReason}
                </span>
              )}
              {def.availability === 'operational' && (
                <span className="mt-0.5 block text-[12px] text-muted-foreground">
                  Accepts: {def.mediaKinds.join(', ')}
                </span>
              )}
            </span>
          </label>
        );
      })}
    </div>
  );
}
