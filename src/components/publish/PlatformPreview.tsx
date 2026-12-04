import { cn } from '@/lib/utils';
import { previewAspectFor, previewKindLabel, type PlatformPreviewData } from '@/lib/publish/preview';
import { PlatformLogo } from './PlatformLogo';
import { FadeIn } from '@/components/motion/primitives';

export interface PlatformPreviewProps {
  platform: string;
  platformName: string;
  /** Selected account's display label (page name / handle), if any. */
  accountLabel: string | null;
  /** Selected account's avatar URL, if any. */
  accountAvatarUrl: string | null;
  postKind: 'video' | 'image' | 'text';
  mediaUrl: string | null;
  preview: PlatformPreviewData;
}

/**
 * Per-platform preview card (P1-10): platform chrome (avatar + handle
 * + post kind), the full text the platform will receive with hashtags,
 * truncated only at the platform's real limit, and media at the
 * platform's aspect ratio.
 */
export function PlatformPreview({
  platform,
  platformName,
  accountLabel,
  accountAvatarUrl,
  postKind,
  mediaUrl,
  preview,
}: PlatformPreviewProps) {
  const aspect = previewAspectFor(platform, postKind);
  const initial = (accountLabel ?? platformName).trim().charAt(0).toUpperCase() || '?';
  // Motion (2026-12-04 redesign): the card fades in on mount
  // (shared FadeIn — static render under prefers-reduced-motion).
  // It re-renders on every keystroke but does not remount, so the
  // entrance runs once per platform selection.
  return (
    <FadeIn>
    <div className="overflow-hidden rounded-lg border border-border bg-background">
      <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
        {accountAvatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={accountAvatarUrl} alt="" className="h-8 w-8 rounded-full object-cover" />
        ) : (
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-[13px] font-semibold text-foreground">
            {initial}
          </span>
        )}
        <div className="min-w-0">
          <p className="truncate text-[13px] font-semibold">{accountLabel ?? platformName}</p>
          <p className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
            <PlatformLogo platform={platform} size={16} />
            {platformName} · {previewKindLabel(platform, postKind)}
          </p>
        </div>
      </div>
      {mediaUrl && postKind !== 'text' && (
        <div className={cn('w-full overflow-hidden bg-muted', aspect)}>
          {postKind === 'image' ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={mediaUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <video src={mediaUrl} muted className="h-full w-full object-cover" />
          )}
        </div>
      )}
      <div className="space-y-2 px-4 py-3">
        {preview.title && <p className="text-[13px] font-medium">{preview.title}</p>}
        {preview.text ? (
          <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-muted-foreground">{preview.text}</p>
        ) : (
          <p className="text-[13px] text-muted-foreground">No text yet — add a global caption or per-platform text.</p>
        )}
        {preview.tags.length > 0 && (
          <p className="text-[12px] text-muted-foreground">Tags: {preview.tags.join(', ')}</p>
        )}
        <p className="text-[12px] text-muted-foreground">
          {preview.limit !== null
            ? `${preview.count} / ${preview.limit} characters${preview.truncated ? ' — truncated at the platform limit' : ''}`
            : `${preview.count} characters`}
        </p>
      </div>
    </div>
    </FadeIn>
  );
}
