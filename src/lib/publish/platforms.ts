/**
 * Cross-posting module — platform registry (2026-11-30).
 *
 * The single source of truth for what each platform can actually do.
 * Availability is honest: a platform is 'operational' only when its
 * publish code exists AND the free path to use it is open; 'gated'
 * when the code exists but a platform approval or OAuth app setup is
 * still required; 'unavailable' when there is no free path at all.
 * Nothing here is a mock — a gated or unavailable platform is never
 * shown as working.
 *
 * Sources: ~/workspace/open-autodm-work/research-postiz-platforms.md
 * (§2 per-platform assessment, §4 verdict table).
 */

import type { CrossPostPlatform } from '@/lib/types';

export type PlatformAvailability = 'operational' | 'gated' | 'unavailable';

export interface PlatformDef {
  id: CrossPostPlatform;
  /** Real platform name. */
  name: string;
  availability: PlatformAvailability;
  /** Internal-only: plain-English reason when gated or unavailable; null
   * when operational. Never rendered in the UI — kept for code and API
   * reference only. The UI shows the name + status badge. */
  reason: string | null;
  /** Media kinds the platform accepts from OpenDM. */
  mediaKinds: ('video' | 'image' | 'text')[];
  /** Main text / caption limit in characters. */
  maxTextChars: number;
  /** Hashtag limit, when the platform counts them separately. */
  maxHashtags: number | null;
  /** Where the connected account lives. */
  accountKind: 'facebook_page' | 'instagram_account' | 'social_account';
  /** How the account is connected. */
  connectKind: 'existing' | 'oauth' | 'credentials';
  /** Internal-only UI note for gated platforms. Never rendered in the UI
   * — kept for code reference only. The UI shows the name + status badge. */
  gateNote?: string;
}

export const PLATFORMS: readonly PlatformDef[] = [
  {
    id: 'facebook',
    name: 'Facebook',
    availability: 'operational',
    reason: null,
    mediaKinds: ['video'],
    maxTextChars: 63206,
    maxHashtags: 30,
    accountKind: 'facebook_page',
    connectKind: 'existing',
  },
  {
    id: 'instagram',
    name: 'Instagram',
    availability: 'gated',
    reason:
      'Instagram publishing needs the instagram_business_content_publish permission — it is waiting on Meta App Review.',
    mediaKinds: ['video'],
    maxTextChars: 2200,
    maxHashtags: 30,
    accountKind: 'instagram_account',
    connectKind: 'existing',
    gateNote:
      'Instagram publishing needs the instagram_business_content_publish permission — it is waiting on Meta App Review. Once approved, reconnect this Instagram account in Settings and publishing will work.',
  },
  {
    id: 'youtube',
    name: 'YouTube',
    availability: 'gated',
    reason:
      'YouTube is almost ready — the Google Cloud project, YouTube Data API v3 and OAuth client are already set up. Only the worker variables GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET are still pending.',
    mediaKinds: ['video'],
    maxTextChars: 5000,
    maxHashtags: null,
    accountKind: 'social_account',
    connectKind: 'oauth',
    gateNote:
      'YouTube is almost ready — the Google Cloud project, YouTube Data API v3 and OAuth client are already set up. Only the worker variables GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET are still pending.',
  },
  {
    id: 'linkedin',
    name: 'LinkedIn',
    availability: 'gated',
    reason:
      'LinkedIn needs a LinkedIn app with the "Share on LinkedIn" product — LINKEDIN_CLIENT_ID / LINKEDIN_CLIENT_SECRET are not set yet. Personal profiles only; Company Pages need the reviewed Community Management API.',
    mediaKinds: ['video'],
    maxTextChars: 3000,
    maxHashtags: 30,
    accountKind: 'social_account',
    connectKind: 'oauth',
    gateNote:
      'LinkedIn is not configured yet — the owner needs to create a LinkedIn app and set LINKEDIN_CLIENT_ID / LINKEDIN_CLIENT_SECRET.',
  },
  {
    id: 'tiktok',
    name: 'TikTok',
    availability: 'gated',
    reason:
      'TikTok needs app review for the video.publish scope plus a Content Posting API audit — without the audit, Direct Posts are forced private and limited to 5 creators a day.',
    mediaKinds: ['video'],
    maxTextChars: 2200,
    maxHashtags: null,
    accountKind: 'social_account',
    connectKind: 'oauth',
    gateNote:
      'TikTok publishing needs app review for the video.publish scope and a Content Posting API audit. Without the audit, posts are forced private.',
  },
  {
    id: 'x',
    name: 'X',
    availability: 'unavailable',
    reason:
      'X posting is paid-only — the X API charges $0.015 per post ($0.20 per post with a link) and has no free tier. This project has no paid X access.',
    mediaKinds: ['text', 'image', 'video'],
    maxTextChars: 280,
    maxHashtags: null,
    accountKind: 'social_account',
    connectKind: 'oauth',
  },
  {
    id: 'threads',
    name: 'Threads',
    availability: 'gated',
    reason:
      'Threads needs the threads_content_publish permission — it requires Meta App Review for Advanced Access.',
    mediaKinds: ['video', 'image', 'text'],
    maxTextChars: 500,
    maxHashtags: null,
    accountKind: 'social_account',
    connectKind: 'oauth',
    gateNote:
      'Threads publishing needs the threads_content_publish permission — it requires Meta App Review. Until then only Threads testers added to the app can post.',
  },
  {
    id: 'pinterest',
    name: 'Pinterest',
    availability: 'gated',
    reason:
      'Pinterest starts every app on Trial access, where pins are visible only to their creator — Standard access needs a demo video of the OAuth flow.',
    mediaKinds: ['image', 'video'],
    maxTextChars: 500,
    maxHashtags: null,
    accountKind: 'social_account',
    connectKind: 'oauth',
    gateNote:
      'Pinterest is on Trial access until the app is upgraded to Standard — Trial pins are visible only to their creator.',
  },
  {
    id: 'reddit',
    name: 'Reddit',
    availability: 'gated',
    reason:
      'Reddit commercial use needs a negotiated contract with Reddit — the free tier is non-commercial only. Posting identical content across subreddits is also treated as spam by Reddit policy.',
    mediaKinds: ['video', 'image', 'text'],
    maxTextChars: 40000,
    maxHashtags: null,
    accountKind: 'social_account',
    connectKind: 'oauth',
    gateNote:
      'Reddit commercial use needs a negotiated contract with Reddit — the free tier is non-commercial only.',
  },
  {
    id: 'telegram',
    name: 'Telegram',
    availability: 'operational',
    reason: null,
    mediaKinds: ['video', 'image', 'text'],
    maxTextChars: 4096,
    maxHashtags: null,
    accountKind: 'social_account',
    connectKind: 'credentials',
  },
  {
    id: 'bluesky',
    name: 'Bluesky',
    availability: 'operational',
    reason: null,
    mediaKinds: ['image', 'text'],
    maxTextChars: 300,
    maxHashtags: null,
    accountKind: 'social_account',
    connectKind: 'credentials',
  },
  {
    id: 'mastodon',
    name: 'Mastodon',
    availability: 'operational',
    reason: null,
    mediaKinds: ['video', 'image', 'text'],
    maxTextChars: 500,
    maxHashtags: null,
    accountKind: 'social_account',
    connectKind: 'credentials',
  },
  {
    id: 'discord',
    name: 'Discord',
    availability: 'operational',
    reason: null,
    mediaKinds: ['image', 'text'],
    maxTextChars: 2000,
    maxHashtags: null,
    accountKind: 'social_account',
    connectKind: 'credentials',
  },
  {
    id: 'wordpress',
    name: 'WordPress',
    availability: 'operational',
    reason: null,
    mediaKinds: ['image', 'text'],
    maxTextChars: 100000,
    maxHashtags: null,
    accountKind: 'social_account',
    connectKind: 'credentials',
  },
  {
    id: 'google_business',
    name: 'Google Business Profile',
    availability: 'unavailable',
    reason:
      'Google Business Profile needs per-project Google approval (APIs start at 0 QPM until approved) and a Business Profile verified for 60+ days. The publisher is not built in this phase.',
    mediaKinds: ['image', 'text'],
    maxTextChars: 1500,
    maxHashtags: null,
    accountKind: 'social_account',
    connectKind: 'oauth',
  },
];

export function platformDef(id: string): PlatformDef | null {
  return PLATFORMS.find((p) => p.id === id) ?? null;
}

/** True when the platform has a publisher in this codebase (operational
 * or gated). 'x' and 'google_business' have no publisher. */
export function isPublishablePlatform(id: string): boolean {
  const def = platformDef(id);
  return def !== null && def.availability !== 'unavailable';
}

/** True when the platform accepts this media kind. */
export function platformAcceptsMedia(id: string, kind: 'video' | 'image' | 'text'): boolean {
  const def = platformDef(id);
  return def !== null && def.mediaKinds.includes(kind);
}
