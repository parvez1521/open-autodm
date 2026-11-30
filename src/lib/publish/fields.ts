/**
 * Cross-post Publish field validation + helpers (P0 2026-11-30).
 *
 * Pure functions only — no Supabase, no fetch — so the rules are
 * pinned by unit tests without mocks. The limits encode the free
 * tier: Supabase Storage allows 50 MB per file on the free plan, so
 * a bigger video can never be stored, and the browser refuses it
 * before uploading anything.
 */

export const CROSS_POST_BUCKET = 'cross-post-videos';

/** Supabase free-plan per-file cap: 50 MB exactly. */
export const MAX_VIDEO_BYTES = 52_428_800;

export const ALLOWED_VIDEO_TYPES: readonly string[] = [
  'video/mp4',
  'video/quicktime',
  'video/webm',
  'video/x-msvideo',
];

export const ALLOWED_VIDEO_EXTENSIONS: readonly string[] = ['mp4', 'mov', 'webm', 'avi'];

export const MAX_FACEBOOK_TITLE_CHARS = 255;
export const MAX_FACEBOOK_DESCRIPTION_CHARS = 63206;
export const MAX_HASHTAGS = 30;

/** Instagram caption limit (Meta: 2,200 characters, hashtags included). */
export const MAX_INSTAGRAM_CAPTION_CHARS = 2200;
/** Instagram hashtag limit per caption (Meta: 30). */
export const MAX_INSTAGRAM_HASHTAGS = 30;

/** Human-readable file-size error (or null when the file is fine). */
export function validateVideoFile(file: { size: number; type: string; name: string }): string | null {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const typeOk = ALLOWED_VIDEO_TYPES.includes(file.type);
  const extOk = ALLOWED_VIDEO_EXTENSIONS.includes(ext);
  if (!typeOk && !extOk) {
    return 'Video must be MP4, MOV, WebM or AVI.';
  }
  if (file.size <= 0) return 'Video file is empty.';
  if (file.size > MAX_VIDEO_BYTES) {
    return `Video is ${(file.size / 1_048_576).toFixed(1)} MB — the free plan allows up to 50 MB per video. Export a smaller file (1080p, lower bitrate) and try again.`;
  }
  return null;
}

/**
 * Normalizes a free-text hashtag input ("travel, #food  Tech") into
 * clean tags: '#' stripped, whitespace/commas split, non-word chars
 * removed, empties dropped, case-insensitive dedupe (first spelling
 * wins), capped at MAX_HASHTAGS.
 */
export function normalizeHashtags(input: string | null | undefined): string[] {
  if (!input) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of input.split(/[\s,]+/)) {
    const tag = raw.replace(/^#+/, '').replace(/[^A-Za-z0-9_]/g, '');
    if (!tag) continue;
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(tag);
    if (out.length >= MAX_HASHTAGS) break;
  }
  return out;
}

/** Description + hashtags as Facebook receives them. */
export function buildFacebookDescription(description: string, hashtags: string[]): string {
  const base = description.trim();
  if (hashtags.length === 0) return base;
  const tagLine = hashtags.map((t) => `#${t}`).join(' ');
  return base ? `${base}\n\n${tagLine}` : tagLine;
}

export interface FacebookFieldErrors {
  title?: string;
  description?: string;
}

/** Returns field errors (empty object = valid). */
export function validateFacebookFields(input: {
  title: string;
  description: string;
  hashtags: string[];
}): FacebookFieldErrors {
  const errors: FacebookFieldErrors = {};
  if (!input.title.trim()) errors.title = 'Title is required.';
  else if (input.title.trim().length > MAX_FACEBOOK_TITLE_CHARS) {
    errors.title = `Title must be ${MAX_FACEBOOK_TITLE_CHARS} characters or fewer.`;
  }
  if (input.description.length > MAX_FACEBOOK_DESCRIPTION_CHARS) {
    errors.description = `Description must be ${MAX_FACEBOOK_DESCRIPTION_CHARS} characters or fewer.`;
  }
  return errors;
}

export interface InstagramFieldErrors {
  caption?: string;
  hashtags?: string;
}

/** Caption + hashtags as Instagram receives them (tags on a blank line). */
export function buildInstagramCaption(caption: string, hashtags: string[]): string {
  const base = caption.trim();
  if (hashtags.length === 0) return base;
  const tagLine = hashtags.map((t) => `#${t}`).join(' ');
  return base ? `${base}\n\n${tagLine}` : tagLine;
}

/** Short UI note shown on the Instagram section until Meta approves
 * content_publish (App Review pending since 2026-11-30). */
export const INSTAGRAM_PUBLISH_GATE_NOTE =
  'Instagram publishing needs the instagram_business_content_publish permission — it is waiting on Meta App Review. Once approved, reconnect this Instagram account in Settings and publishing will work.';

/** UI hint: the three Instagram fields the API cannot set (plan §4b). */
export const INSTAGRAM_MANUAL_STEPS_NOTE =
  'Song, collaborator and location cannot be set by the Instagram API — add them in the Instagram app after the Reel is published.';

/** Returns field errors (empty object = valid). The caption may be
 * empty when hashtags carry the post, but the combined caption must
 * fit Meta's 2,200-character limit. */
export function validateInstagramFields(input: {
  caption: string;
  hashtags: string[];
}): InstagramFieldErrors {
  const errors: InstagramFieldErrors = {};
  const combined = buildInstagramCaption(input.caption, input.hashtags);
  if (combined.length > MAX_INSTAGRAM_CAPTION_CHARS) {
    errors.caption = `Caption with hashtags must be ${MAX_INSTAGRAM_CAPTION_CHARS} characters or fewer.`;
  }
  if (input.hashtags.length > MAX_INSTAGRAM_HASHTAGS) {
    errors.hashtags = `At most ${MAX_INSTAGRAM_HASHTAGS} hashtags.`;
  }
  return errors;
}

// ── YouTube (P2) ────────────────────────────────────────────────────────────

export const MAX_YOUTUBE_TITLE_CHARS = 100;
export const MAX_YOUTUBE_DESCRIPTION_CHARS = 5000;
/** YouTube tags: 500 characters total across all tags. */
export const MAX_YOUTUBE_TAGS_CHARS = 500;

/** YouTube's 100 uploads/day quota is shared app-wide, so each user
 * gets a small daily cap (plan suggestion: 2/day) to stop one user
 * eating the whole bucket. */
export const YOUTUBE_DAILY_UPLOADS_PER_USER = 2;

/** Common YouTube categories (US ids). Default: 28 Science & Technology. */
export const YOUTUBE_CATEGORIES: readonly { id: string; label: string }[] = [
  { id: '1', label: 'Film & Animation' },
  { id: '2', label: 'Autos & Vehicles' },
  { id: '10', label: 'Music' },
  { id: '15', label: 'Pets & Animals' },
  { id: '17', label: 'Sports' },
  { id: '19', label: 'Travel & Events' },
  { id: '20', label: 'Gaming' },
  { id: '22', label: 'People & Blogs' },
  { id: '23', label: 'Comedy' },
  { id: '24', label: 'Entertainment' },
  { id: '25', label: 'News & Politics' },
  { id: '26', label: 'Howto & Style' },
  { id: '27', label: 'Education' },
  { id: '28', label: 'Science & Technology' },
];

export const DEFAULT_YOUTUBE_CATEGORY_ID = '28';

export const YOUTUBE_PRIVACY_VALUES = ['public', 'unlisted', 'private'] as const;
export type YouTubePrivacy = (typeof YOUTUBE_PRIVACY_VALUES)[number];

/**
 * A Short is a vertical video of 60 seconds or less (YouTube's own
 * rule — the #Shorts tag is optional but helps discovery, so it is
 * appended to the description, never the title).
 */
export function isShortsVideo(input: {
  width: number | null;
  height: number | null;
  durationSec: number | null;
}): boolean {
  if (input.width === null || input.height === null) return false;
  if (input.height <= input.width) return false;
  if (input.durationSec === null) return false;
  return input.durationSec <= 60;
}

/** Description with #Shorts appended for Shorts (when not already there). */
export function buildYouTubeDescription(description: string, isShorts: boolean): string {
  const base = description.trim();
  if (!isShorts || /#shorts/i.test(base)) return base;
  return base ? `${base}\n\n#Shorts` : '#Shorts';
}

/** MIME type for a stored video, derived from its file extension. */
export function mimeTypeForVideoPath(storagePath: string): string {
  const ext = storagePath.split('.').pop()?.toLowerCase() ?? '';
  switch (ext) {
    case 'mov':
      return 'video/quicktime';
    case 'webm':
      return 'video/webm';
    case 'avi':
      return 'video/x-msvideo';
    default:
      return 'video/mp4';
  }
}

export interface YouTubeFieldErrors {
  title?: string;
  description?: string;
  tags?: string;
  categoryId?: string;
  privacy?: string;
}

/** Returns field errors (empty object = valid). */
export function validateYouTubeFields(input: {
  title: string;
  description: string;
  tags: string[];
  categoryId: string;
  privacy: string;
}): YouTubeFieldErrors {
  const errors: YouTubeFieldErrors = {};
  if (!input.title.trim()) errors.title = 'Title is required.';
  else if (input.title.trim().length > MAX_YOUTUBE_TITLE_CHARS) {
    errors.title = `Title must be ${MAX_YOUTUBE_TITLE_CHARS} characters or fewer.`;
  }
  if (input.description.length > MAX_YOUTUBE_DESCRIPTION_CHARS) {
    errors.description = `Description must be ${MAX_YOUTUBE_DESCRIPTION_CHARS} characters or fewer.`;
  }
  const tagsTotal = input.tags.join(',').length;
  if (tagsTotal > MAX_YOUTUBE_TAGS_CHARS) {
    errors.tags = `Tags must total ${MAX_YOUTUBE_TAGS_CHARS} characters or fewer.`;
  }
  if (!YOUTUBE_CATEGORIES.some((c) => c.id === input.categoryId)) {
    errors.categoryId = 'Choose a category.';
  }
  if (!(YOUTUBE_PRIVACY_VALUES as readonly string[]).includes(input.privacy)) {
    errors.privacy = 'Choose public, unlisted or private.';
  }
  return errors;
}

// ── LinkedIn (P3) ───────────────────────────────────────────────────────────

export const MAX_LINKEDIN_COMMENTARY_CHARS = 3000;
export const MAX_LINKEDIN_TITLE_CHARS = 100;
export const MAX_LINKEDIN_HASHTAGS = 30;

export const LINKEDIN_VISIBILITY_VALUES = ['PUBLIC', 'CONNECTIONS'] as const;
export type LinkedInVisibility = (typeof LINKEDIN_VISIBILITY_VALUES)[number];

/** Commentary with hashtags appended (blank line between, like Instagram). */
export function buildLinkedInCommentary(commentary: string, hashtags: string[]): string {
  const base = commentary.trim();
  const tags = hashtags.map((t) => `#${t.replace(/^#/, '')}`).join(' ');
  if (!tags) return base;
  return base ? `${base}\n\n${tags}` : tags;
}

export interface LinkedInFieldErrors {
  title?: string;
  commentary?: string;
  hashtags?: string;
  visibility?: string;
}

/** Returns field errors (empty object = valid). */
export function validateLinkedInFields(input: {
  title: string;
  commentary: string;
  hashtags: string[];
  visibility: string;
}): LinkedInFieldErrors {
  const errors: LinkedInFieldErrors = {};
  if (!input.title.trim()) errors.title = 'Title is required.';
  else if (input.title.trim().length > MAX_LINKEDIN_TITLE_CHARS) {
    errors.title = `Title must be ${MAX_LINKEDIN_TITLE_CHARS} characters or fewer.`;
  }
  const combined = buildLinkedInCommentary(input.commentary, input.hashtags);
  if (combined.length > MAX_LINKEDIN_COMMENTARY_CHARS) {
    errors.commentary = `Post text with hashtags must be ${MAX_LINKEDIN_COMMENTARY_CHARS} characters or fewer.`;
  }
  if (input.hashtags.length > MAX_LINKEDIN_HASHTAGS) {
    errors.hashtags = `At most ${MAX_LINKEDIN_HASHTAGS} hashtags.`;
  }
  if (!(LINKEDIN_VISIBILITY_VALUES as readonly string[]).includes(input.visibility)) {
    errors.visibility = 'Choose Public or Connections.';
  }
  return errors;
}

/** Storage path for a draft's video: {userId}/{draftId}/{safe-name}.
 * The first segment is the owner's id — the bucket's RLS policy only
 * lets an authenticated user write inside their own folder, and the
 * create API rejects any path that does not start with the caller's id. */
export function crossPostStoragePath(userId: string, draftId: string, filename: string): string {
  const base = filename.split('/').pop() ?? 'video.mp4';
  const safe = base.replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 100) || 'video.mp4';
  return `${userId}/${draftId}/${safe}`;
}

/** Public URL of a stored video (Meta fetches it from here). */
export function crossPostPublicUrl(storagePath: string): string {
  const base = (process.env['NEXT_PUBLIC_SUPABASE_URL'] ?? '').replace(/\/$/, '');
  if (!base) throw new Error('NEXT_PUBLIC_SUPABASE_URL is not configured');
  return `${base}/storage/v1/object/public/${CROSS_POST_BUCKET}/${storagePath}`;
}

/** The video URL is only usable while the file still exists (the
 * 7-day cleanup deletes it). Drafts past delete_after with terminal
 * targets are not re-publishable — the create API enforces this by
 * never reusing a draft. */
export function isDraftVideoExpired(deleteAfter: string | null | undefined): boolean {
  if (!deleteAfter) return false;
  return new Date(deleteAfter).getTime() <= Date.now();
}
