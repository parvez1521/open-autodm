/**
 * Per-platform preview data (P1-10 fix 2026-12-01). The composer used
 * to show one identical card per platform with text cut at 200 chars
 * and no hashtags. These pure helpers compose the text each platform
 * actually receives (hashtags appended where the publisher appends
 * them), truncate at that platform's real limit, and pick the media
 * aspect the platform displays.
 */

import {
  MAX_BLUESKY_TEXT_GRAPHEMES,
  MAX_DISCORD_TEXT_CHARS,
  MAX_FACEBOOK_DESCRIPTION_CHARS,
  MAX_INSTAGRAM_CAPTION_CHARS,
  MAX_LINKEDIN_COMMENTARY_CHARS,
  MAX_MASTODON_TEXT_CHARS,
  MAX_PINTEREST_DESCRIPTION_CHARS,
  MAX_PINTEREST_TITLE_CHARS,
  MAX_REDDIT_TITLE_CHARS,
  MAX_TELEGRAM_CAPTION_CHARS,
  MAX_TELEGRAM_TEXT_CHARS,
  MAX_THREADS_TEXT_CHARS,
  MAX_TIKTOK_TITLE_CHARS,
  MAX_YOUTUBE_DESCRIPTION_CHARS,
  MAX_YOUTUBE_TITLE_CHARS,
  buildFacebookDescription,
  buildInstagramCaption,
  buildLinkedInCommentary,
  graphemeLength,
} from '@/lib/publish/fields';

export interface PlatformPreviewData {
  /** Headline (title / pin title / video title), if the platform has one. */
  title: string;
  /** Full body text as the platform will receive it, hashtags included. */
  text: string;
  /** Tags shown on their own line (YouTube / WordPress), if any. */
  tags: string[];
  /** Whether the text was cut at the platform's limit. */
  truncated: boolean;
  /** Character count shown against the platform limit. */
  count: number;
  limit: number | null;
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function asTags(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((t): t is string => typeof t === 'string') : [];
}

/** The platform's real text limit (mirrors the composer validators). */
export function previewTextLimit(platform: string, hasMedia: boolean): number | null {
  switch (platform) {
    case 'telegram':
      return hasMedia ? MAX_TELEGRAM_CAPTION_CHARS : MAX_TELEGRAM_TEXT_CHARS;
    case 'bluesky':
      return MAX_BLUESKY_TEXT_GRAPHEMES;
    case 'mastodon':
      return MAX_MASTODON_TEXT_CHARS;
    case 'discord':
      return MAX_DISCORD_TEXT_CHARS;
    case 'threads':
      return MAX_THREADS_TEXT_CHARS;
    case 'facebook':
      return MAX_FACEBOOK_DESCRIPTION_CHARS;
    case 'instagram':
      return MAX_INSTAGRAM_CAPTION_CHARS;
    case 'youtube':
      return MAX_YOUTUBE_DESCRIPTION_CHARS;
    case 'linkedin':
      return MAX_LINKEDIN_COMMENTARY_CHARS;
    case 'tiktok':
      return MAX_TIKTOK_TITLE_CHARS;
    case 'pinterest':
      return MAX_PINTEREST_DESCRIPTION_CHARS;
    case 'reddit':
      return MAX_REDDIT_TITLE_CHARS;
    default:
      return null;
  }
}

/** The title limit, for platforms whose headline is capped separately. */
export function previewTitleLimit(platform: string): number | null {
  switch (platform) {
    case 'youtube':
      return MAX_YOUTUBE_TITLE_CHARS;
    case 'tiktok':
      return MAX_TIKTOK_TITLE_CHARS;
    case 'pinterest':
      return MAX_PINTEREST_TITLE_CHARS;
    case 'reddit':
      return MAX_REDDIT_TITLE_CHARS;
    default:
      return null;
  }
}

function truncateAt(text: string, limit: number | null, platform: string): { text: string; truncated: boolean } {
  if (limit === null) return { text, truncated: false };
  const length = platform === 'bluesky' ? graphemeLength(text) : [...text].length;
  if (length <= limit) return { text, truncated: false };
  const cut = platform === 'bluesky' ? [...text].slice(0, limit).join('') : [...text].slice(0, limit).join('');
  return { text: `${cut}…`, truncated: true };
}

/**
 * Composes the preview text for one platform from its target fields
 * (the same shape buildTargetFields produces), including hashtags.
 */
export function previewTextFor(
  platform: string,
  fields: Record<string, unknown>,
  fallbackTitle: string,
  hasMedia: boolean
): PlatformPreviewData {
  let title = asString(fields['title']) || fallbackTitle;
  let text = '';
  let tags: string[] = [];
  switch (platform) {
    case 'facebook':
      text = buildFacebookDescription(asString(fields['description']), asTags(fields['hashtags']));
      break;
    case 'instagram':
      text = buildInstagramCaption(asString(fields['caption']), asTags(fields['hashtags']));
      break;
    case 'youtube':
      text = asString(fields['description']);
      tags = asTags(fields['tags']);
      break;
    case 'linkedin':
      text = buildLinkedInCommentary(asString(fields['commentary']), asTags(fields['hashtags']));
      break;
    case 'wordpress':
      text = asString(fields['content']);
      tags = asTags(fields['tags']);
      break;
    case 'tiktok':
      text = '';
      break;
    case 'pinterest':
      text = asString(fields['description']);
      break;
    case 'reddit':
      text = asString(fields['kind']) === 'self' ? asString(fields['text']) : asString(fields['url']);
      break;
    default:
      text = asString(fields['text']) || asString(fields['caption']) || asString(fields['content']);
      break;
  }
  const titleLimit = previewTitleLimit(platform);
  const titleCut = titleLimit !== null && [...title].length > titleLimit
    ? { text: `${[...title].slice(0, titleLimit).join('')}…`, truncated: true }
    : { text: title, truncated: false };
  const textLimit = previewTextLimit(platform, hasMedia);
  const textCut = truncateAt(text, textLimit, platform);
  const count = platform === 'bluesky' ? graphemeLength(text) : [...text].length;
  return {
    title: titleCut.text,
    text: textCut.text,
    tags,
    truncated: titleCut.truncated || textCut.truncated,
    count,
    limit: textLimit,
  };
}

/** Tailwind aspect class for the platform's media slot. */
export function previewAspectFor(platform: string, postKind: 'video' | 'image' | 'text'): string {
  if (postKind === 'text') return '';
  switch (platform) {
    case 'instagram':
    case 'tiktok':
      return 'aspect-[9/16]';
    case 'pinterest':
      return postKind === 'image' ? 'aspect-[2/3]' : 'aspect-[9/16]';
    case 'threads':
      return 'aspect-square';
    case 'facebook':
      return postKind === 'image' ? 'aspect-square' : 'aspect-video';
    default:
      return 'aspect-video';
  }
}

/** Short label for the card's platform chrome (what kind of post this is). */
export function previewKindLabel(platform: string, postKind: 'video' | 'image' | 'text'): string {
  if (platform === 'instagram' && postKind === 'video') return 'Reel';
  if (platform === 'youtube' && postKind === 'video') return 'Video';
  if (platform === 'tiktok') return 'Video';
  if (platform === 'pinterest') return 'Pin';
  if (platform === 'reddit') return 'Post';
  if (platform === 'wordpress') return 'Post';
  if (postKind === 'image') return 'Image post';
  if (postKind === 'text') return 'Text post';
  return 'Video post';
}
