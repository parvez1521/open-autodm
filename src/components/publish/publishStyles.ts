/**
 * Shared style tokens for the Publish module (cross-posting module).
 *
 * Same values as the local tokens in PublishClient.tsx — the module
 * reuses them instead of inventing new ones. Full dark only, Plus
 * Jakarta Sans inherited from the console shell.
 */
import { cn } from '@/lib/utils';

export const inputClass =
  'w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40';

export const primaryButtonClass =
  'inline-flex h-9 items-center rounded-lg bg-foreground px-4 text-sm font-semibold text-background transition-opacity hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-50';

export const secondaryButtonClass =
  'inline-flex h-8 items-center rounded-lg border border-border bg-background px-3 text-[13px] font-medium text-foreground transition-colors hover:bg-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-50';

export function statusPillClass(status: string): string {
  return cn(
    'rounded-full px-2 py-0.5 text-[11px] font-semibold',
    (status === 'published' || status === 'active') && 'bg-emerald-500/15 text-emerald-600',
    (status === 'failed' || status === 'inactive') && 'bg-red-500/15 text-red-600',
    (status === 'pending' || status === 'processing' || status === 'publishing' || status === 'scheduled' || status === 'queued') &&
      'bg-amber-500/15 text-amber-600',
    (status === 'partial' || status === 'draft' || status === 'ready') && 'bg-amber-500/15 text-amber-600'
  );
}

export function formatBytes(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1_048_576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1_048_576).toFixed(1)} MB`;
}

const UUID_PREFIX_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?:[-_](.+))?$/i;

/** Turn raw storage UUID filenames (e.g. `1e9a...c4.mp4`) into readable labels. */
export function formatMediaDisplayName(item: {
  name: string;
  kind?: string;
  sizeBytes?: number | null;
  usedBy?: { title?: string | null } | null;
}): string {
  const dotIdx = item.name.lastIndexOf('.');
  const ext = dotIdx > 0 ? item.name.slice(dotIdx).toLowerCase() : '';
  const base = dotIdx > 0 ? item.name.slice(0, dotIdx) : item.name;
  const match = UUID_PREFIX_RE.exec(base);
  if (match) {
    if (match[1]) return `${match[1]}${ext}`;
    if (item.usedBy?.title) return `${item.usedBy.title}${ext}`;
    const kindLabel = item.kind === 'image' ? 'Image' : 'Video';
    const size = item.sizeBytes ? ` · ${formatBytes(item.sizeBytes)}` : '';
    return `${kindLabel} (${base.slice(0, 6)}…)${ext}${size}`;
  }
  return item.name;
}
