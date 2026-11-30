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

/** Supabase bucket for cross-post images (cross-posting module). */
export const CROSS_POST_IMAGE_BUCKET = 'cross-post-images';

/** Supabase free-plan per-file cap: 50 MB exactly. */
export const MAX_VIDEO_BYTES = 52_428_800;

/** Image cap for the media library / image posts (same 50 MB bucket cap). */
export const MAX_IMAGE_BYTES = 52_428_800;

export const ALLOWED_IMAGE_TYPES: readonly string[] = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
];

export const ALLOWED_IMAGE_EXTENSIONS: readonly string[] = ['jpg', 'jpeg', 'png', 'webp', 'gif'];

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

// ── Cross-posting module: new platforms ────────────────────────────────────
// Pure validators, same pattern as the P0–P3 validators above. Limits come
// from the platform research (research-postiz-platforms.md §2).

export const MAX_TELEGRAM_TEXT_CHARS = 4096;
export const MAX_TELEGRAM_CAPTION_CHARS = 1024;
export const MAX_BLUESKY_TEXT_GRAPHEMES = 300;
export const MAX_MASTODON_TEXT_CHARS = 500;
export const MAX_MASTODON_SPOILER_CHARS = 100;
export const MAX_DISCORD_TEXT_CHARS = 2000;
export const MAX_WORDPRESS_TITLE_CHARS = 200;
export const MAX_TIKTOK_TITLE_CHARS = 2200;
export const MAX_THREADS_TEXT_CHARS = 500;
export const MAX_PINTEREST_TITLE_CHARS = 100;
export const MAX_PINTEREST_DESCRIPTION_CHARS = 500;
export const MAX_REDDIT_TITLE_CHARS = 300;
export const MAX_X_TEXT_CHARS = 280;
export const MAX_GOOGLE_BUSINESS_TEXT_CHARS = 1500;

export const MASTODON_VISIBILITY_VALUES = ['public', 'unlisted', 'private', 'direct'] as const;
export const WORDPRESS_STATUS_VALUES = ['publish', 'draft'] as const;
export const TIKTOK_PRIVACY_VALUES = [
  'PUBLIC_TO_EVERYONE',
  'MUTUAL_FOLLOW_FRIENDS',
  'FOLLOWER_OF_CREATOR',
  'SELF_ONLY',
] as const;
export const REDDIT_KIND_VALUES = ['self', 'link', 'image', 'video'] as const;

/** Grapheme count (Bluesky counts 300 graphemes, not code units). */
export function graphemeLength(text: string): number {
  return [...text].length;
}

export interface TelegramFieldErrors {
  text?: string;
}

/** Telegram message text (≤ 4,096) or media caption (≤ 1,024). */
export function validateTelegramFields(input: { text: string; hasMedia: boolean }): TelegramFieldErrors {
  const errors: TelegramFieldErrors = {};
  const limit = input.hasMedia ? MAX_TELEGRAM_CAPTION_CHARS : MAX_TELEGRAM_TEXT_CHARS;
  if (!input.text.trim()) errors.text = 'Message text is required.';
  else if (input.text.length > limit) {
    errors.text = input.hasMedia
      ? `Caption must be ${MAX_TELEGRAM_CAPTION_CHARS} characters or fewer.`
      : `Message must be ${MAX_TELEGRAM_TEXT_CHARS} characters or fewer.`;
  }
  return errors;
}

export interface BlueskyFieldErrors {
  text?: string;
}

/** Bluesky post text (≤ 300 graphemes). */
export function validateBlueskyFields(input: { text: string }): BlueskyFieldErrors {
  const errors: BlueskyFieldErrors = {};
  if (!input.text.trim()) errors.text = 'Post text is required.';
  else if (graphemeLength(input.text) > MAX_BLUESKY_TEXT_GRAPHEMES) {
    errors.text = `Post must be ${MAX_BLUESKY_TEXT_GRAPHEMES} characters or fewer.`;
  }
  return errors;
}

export interface MastodonFieldErrors {
  text?: string;
  visibility?: string;
  spoilerText?: string;
}

/** Mastodon status (≤ 500 chars on most instances). */
export function validateMastodonFields(input: {
  text: string;
  visibility: string;
  spoilerText: string;
}): MastodonFieldErrors {
  const errors: MastodonFieldErrors = {};
  if (!input.text.trim()) errors.text = 'Post text is required.';
  else if (input.text.length > MAX_MASTODON_TEXT_CHARS) {
    errors.text = `Post must be ${MAX_MASTODON_TEXT_CHARS} characters or fewer.`;
  }
  if (!(MASTODON_VISIBILITY_VALUES as readonly string[]).includes(input.visibility)) {
    errors.visibility = 'Choose Public, Unlisted, Private or Direct.';
  }
  if (input.spoilerText.length > MAX_MASTODON_SPOILER_CHARS) {
    errors.spoilerText = `Content warning must be ${MAX_MASTODON_SPOILER_CHARS} characters or fewer.`;
  }
  return errors;
}

export interface DiscordFieldErrors {
  text?: string;
}

/** Discord message (≤ 2,000 chars). */
export function validateDiscordFields(input: { text: string }): DiscordFieldErrors {
  const errors: DiscordFieldErrors = {};
  if (!input.text.trim() && !input.text) errors.text = 'Message text is required.';
  if (input.text.length > MAX_DISCORD_TEXT_CHARS) {
    errors.text = `Message must be ${MAX_DISCORD_TEXT_CHARS} characters or fewer.`;
  }
  return errors;
}

export interface WordPressFieldErrors {
  title?: string;
  content?: string;
  status?: string;
}

/** WordPress post (title required, content required). */
export function validateWordPressFields(input: {
  title: string;
  content: string;
  status: string;
}): WordPressFieldErrors {
  const errors: WordPressFieldErrors = {};
  if (!input.title.trim()) errors.title = 'Title is required.';
  else if (input.title.trim().length > MAX_WORDPRESS_TITLE_CHARS) {
    errors.title = `Title must be ${MAX_WORDPRESS_TITLE_CHARS} characters or fewer.`;
  }
  if (!input.content.trim()) errors.content = 'Content is required.';
  if (!(WORDPRESS_STATUS_VALUES as readonly string[]).includes(input.status)) {
    errors.status = 'Choose Publish or Draft.';
  }
  return errors;
}

export interface TikTokFieldErrors {
  title?: string;
  privacyLevel?: string;
}

/** TikTok caption (≤ 2,200 chars) + privacy level. */
export function validateTikTokFields(input: { title: string; privacyLevel: string }): TikTokFieldErrors {
  const errors: TikTokFieldErrors = {};
  if (!input.title.trim()) errors.title = 'Caption is required.';
  else if (input.title.length > MAX_TIKTOK_TITLE_CHARS) {
    errors.title = `Caption must be ${MAX_TIKTOK_TITLE_CHARS} characters or fewer.`;
  }
  if (!(TIKTOK_PRIVACY_VALUES as readonly string[]).includes(input.privacyLevel)) {
    errors.privacyLevel = 'Choose who can view this video.';
  }
  return errors;
}

export interface ThreadsFieldErrors {
  text?: string;
}

/** Threads post text (≤ 500 chars; the API counts 500 bytes). */
export function validateThreadsFields(input: { text: string }): ThreadsFieldErrors {
  const errors: ThreadsFieldErrors = {};
  if (!input.text.trim()) errors.text = 'Post text is required.';
  else if (input.text.length > MAX_THREADS_TEXT_CHARS) {
    errors.text = `Post must be ${MAX_THREADS_TEXT_CHARS} characters or fewer.`;
  }
  return errors;
}

export interface PinterestFieldErrors {
  title?: string;
  description?: string;
  boardId?: string;
  link?: string;
}

/** Pinterest pin (title ≤ 100, description ≤ 500, board required). */
export function validatePinterestFields(input: {
  title: string;
  description: string;
  boardId: string;
  link: string;
}): PinterestFieldErrors {
  const errors: PinterestFieldErrors = {};
  if (!input.title.trim()) errors.title = 'Title is required.';
  else if (input.title.trim().length > MAX_PINTEREST_TITLE_CHARS) {
    errors.title = `Title must be ${MAX_PINTEREST_TITLE_CHARS} characters or fewer.`;
  }
  if (input.description.length > MAX_PINTEREST_DESCRIPTION_CHARS) {
    errors.description = `Description must be ${MAX_PINTEREST_DESCRIPTION_CHARS} characters or fewer.`;
  }
  if (!input.boardId.trim()) errors.boardId = 'Choose a board.';
  if (input.link.trim()) {
    try {
      const url = new URL(input.link.trim());
      if (url.protocol !== 'http:' && url.protocol !== 'https:') errors.link = 'Link must start with http:// or https://.';
    } catch {
      errors.link = 'Link must be a valid URL.';
    }
  }
  return errors;
}

export interface RedditFieldErrors {
  title?: string;
  subreddit?: string;
  kind?: string;
  text?: string;
  url?: string;
}

/** Reddit post (title ≤ 300, subreddit required, kind-specific body). */
export function validateRedditFields(input: {
  title: string;
  subreddit: string;
  kind: string;
  text: string;
  url: string;
}): RedditFieldErrors {
  const errors: RedditFieldErrors = {};
  if (!input.title.trim()) errors.title = 'Title is required.';
  else if (input.title.trim().length > MAX_REDDIT_TITLE_CHARS) {
    errors.title = `Title must be ${MAX_REDDIT_TITLE_CHARS} characters or fewer.`;
  }
  const subreddit = input.subreddit.trim().replace(/^r\//i, '');
  if (!subreddit) errors.subreddit = 'Subreddit is required.';
  else if (!/^[A-Za-z0-9_]+$/.test(subreddit)) errors.subreddit = 'Subreddit can only contain letters, numbers and underscores.';
  if (!(REDDIT_KIND_VALUES as readonly string[]).includes(input.kind)) {
    errors.kind = 'Choose Text, Link, Image or Video.';
  } else if (input.kind === 'self' && !input.text.trim()) {
    errors.text = 'Text is required for a text post.';
  } else if (input.kind !== 'self' && !input.url.trim()) {
    errors.url = 'A URL is required for this post type.';
  }
  return errors;
}

export interface XFieldErrors {
  text?: string;
}

/** X post text (≤ 280 chars). Validation only — publishing is
 * unavailable (paid-only API), so the create route rejects X targets. */
export function validateXFields(input: { text: string }): XFieldErrors {
  const errors: XFieldErrors = {};
  if (!input.text.trim()) errors.text = 'Post text is required.';
  else if (input.text.length > MAX_X_TEXT_CHARS) {
    errors.text = `Post must be ${MAX_X_TEXT_CHARS} characters or fewer.`;
  }
  return errors;
}

export interface GoogleBusinessFieldErrors {
  text?: string;
}

/** Google Business Profile post text (≤ 1,500 chars). Validation only —
 * the publisher is not built in this phase. */
export function validateGoogleBusinessFields(input: { text: string }): GoogleBusinessFieldErrors {
  const errors: GoogleBusinessFieldErrors = {};
  if (!input.text.trim()) errors.text = 'Post text is required.';
  else if (input.text.length > MAX_GOOGLE_BUSINESS_TEXT_CHARS) {
    errors.text = `Post must be ${MAX_GOOGLE_BUSINESS_TEXT_CHARS} characters or fewer.`;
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
export function crossPostPublicUrl(storagePath: string, bucket: string = CROSS_POST_BUCKET): string {
  const base = (process.env['NEXT_PUBLIC_SUPABASE_URL'] ?? '').replace(/\/$/, '');
  if (!base) throw new Error('NEXT_PUBLIC_SUPABASE_URL is not configured');
  return `${base}/storage/v1/object/public/${bucket}/${storagePath}`;
}

/** Public URL of a stored image (cross-posting module). */
export function crossPostImagePublicUrl(storagePath: string): string {
  return crossPostPublicUrl(storagePath, CROSS_POST_IMAGE_BUCKET);
}

/** Human-readable file-size error for an image (or null when fine). */
export function validateImageFile(file: { size: number; type: string; name: string }): string | null {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const typeOk = ALLOWED_IMAGE_TYPES.includes(file.type);
  const extOk = ALLOWED_IMAGE_EXTENSIONS.includes(ext);
  if (!typeOk && !extOk) {
    return 'Image must be JPG, PNG, WebP or GIF.';
  }
  if (file.size <= 0) return 'Image file is empty.';
  if (file.size > MAX_IMAGE_BYTES) {
    return `Image is ${(file.size / 1_048_576).toFixed(1)} MB — the free plan allows up to 50 MB per file.`;
  }
  return null;
}

/** Uploaded media is deleted 7 days after the draft is created
 * (delete_after). A media post scheduled beyond that window can never
 * publish — its file is gone by then. (P1-4 warning, 2026-12-01.) */
export const MEDIA_RETENTION_DAYS = 7;
export const MEDIA_RETENTION_MS = MEDIA_RETENTION_DAYS * 24 * 60 * 60 * 1000;

/** Per-platform media limits (P1-11, 2026-12-01). Only limits the
 * platforms document publicly are encoded; a null means "no
 * platform limit beyond the 50 MB bucket cap". Durations are seconds,
 * sizes bytes. Bluesky's 1 MB image cap and Discord's 25 MB file cap
 * are the ones that bite most often — the upload would otherwise
 * succeed here and fail at publish time. */
export interface PlatformMediaLimits {
  videoMinDurationSec?: number;
  videoMaxDurationSec?: number;
  /** Reels-style vertical video required (Instagram, TikTok). */
  videoVerticalOnly?: boolean;
  videoMaxBytes?: number;
  imageMaxBytes?: number;
  imageMinWidth?: number;
}

export const PLATFORM_MEDIA_LIMITS: Record<string, PlatformMediaLimits> = {
  instagram: { videoMinDurationSec: 3, videoMaxDurationSec: 900, videoVerticalOnly: true },
  tiktok: { videoMinDurationSec: 3, videoMaxDurationSec: 600, videoVerticalOnly: true },
  pinterest: { videoMinDurationSec: 4, videoMaxDurationSec: 900, imageMinWidth: 600 },
  threads: { videoMaxDurationSec: 300 },
  bluesky: { videoMaxDurationSec: 60, imageMaxBytes: 1_000_000 },
  linkedin: { videoMinDurationSec: 3, videoMaxDurationSec: 600 },
  reddit: { videoMaxDurationSec: 900 },
  discord: { videoMaxBytes: 26_214_400, imageMaxBytes: 26_214_400 },
  mastodon: { videoMaxBytes: 41_943_040, imageMaxBytes: 10_485_760 },
};

export interface MediaMeta {
  sizeBytes: number | null;
  durationSec: number | null;
  width: number | null;
  height: number | null;
}

function formatDuration(sec: number): string {
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  const rest = sec % 60;
  return rest === 0 ? `${m} min` : `${m} min ${rest}s`;
}

/**
 * Validates one picked file against one platform's media limits.
 * Returns the problems (empty when fine). Unknown metadata (null
 * duration/dimensions, e.g. a library pick) is skipped, never failed:
 * the server still checks what it can at publish time.
 */
export function validateMediaForPlatform(
  platform: string,
  kind: 'video' | 'image' | 'text',
  meta: MediaMeta
): string[] {
  if (kind === 'text') return [];
  const limits = PLATFORM_MEDIA_LIMITS[platform];
  if (!limits) return [];
  const errors: string[] = [];
  if (kind === 'video') {
    if (limits.videoMaxBytes !== undefined && meta.sizeBytes !== null && meta.sizeBytes > limits.videoMaxBytes) {
      errors.push(`Video is ${(meta.sizeBytes / 1_048_576).toFixed(1)} MB — ${platform} accepts up to ${(limits.videoMaxBytes / 1_048_576).toFixed(0)} MB.`);
    }
    if (meta.durationSec !== null) {
      if (limits.videoMinDurationSec !== undefined && meta.durationSec < limits.videoMinDurationSec) {
        errors.push(`Video is ${formatDuration(Math.round(meta.durationSec))} — ${platform} needs at least ${formatDuration(limits.videoMinDurationSec)}.`);
      }
      if (limits.videoMaxDurationSec !== undefined && meta.durationSec > limits.videoMaxDurationSec) {
        errors.push(`Video is ${formatDuration(Math.round(meta.durationSec))} — ${platform} accepts up to ${formatDuration(limits.videoMaxDurationSec)}.`);
      }
    }
    if (
      limits.videoVerticalOnly &&
      meta.width !== null &&
      meta.height !== null &&
      meta.height <= meta.width
    ) {
      errors.push(`Video is landscape — ${platform} Reels need vertical video (9:16).`);
    }
  } else {
    if (limits.imageMaxBytes !== undefined && meta.sizeBytes !== null && meta.sizeBytes > limits.imageMaxBytes) {
      errors.push(`Image is ${(meta.sizeBytes / 1_048_576).toFixed(1)} MB — ${platform} accepts up to ${(limits.imageMaxBytes / 1_048_576).toFixed(1)} MB.`);
    }
    if (limits.imageMinWidth !== undefined && meta.width !== null && meta.width < limits.imageMinWidth) {
      errors.push(`Image is ${meta.width}px wide — ${platform} needs at least ${limits.imageMinWidth}px.`);
    }
  }
  return errors;
}

/** Validates the picked media against every selected platform. */
export function validateMediaForPlatforms(
  platforms: string[],
  kind: 'video' | 'image' | 'text',
  meta: MediaMeta
): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const platform of platforms) {
    const errors = validateMediaForPlatform(platform, kind, meta);
    if (errors.length > 0) out[platform] = errors;
  }
  return out;
}

/**
 * One-line hint for the file picker, naming the strictest limits of
 * the selected platforms (empty when nothing selected is limited).
 */
export function mediaLimitHint(platforms: string[], kind: 'video' | 'image' | 'text'): string {
  if (kind === 'text' || platforms.length === 0) return '';
  const parts: string[] = [];
  for (const platform of platforms) {
    const limits = PLATFORM_MEDIA_LIMITS[platform];
    if (!limits) continue;
    if (kind === 'video') {
      const bits: string[] = [];
      if (limits.videoMinDurationSec !== undefined || limits.videoMaxDurationSec !== undefined) {
        bits.push(
          `${limits.videoMinDurationSec !== undefined ? formatDuration(limits.videoMinDurationSec) : '0'}–${limits.videoMaxDurationSec !== undefined ? formatDuration(limits.videoMaxDurationSec) : 'no max'}`
        );
      }
      if (limits.videoVerticalOnly) bits.push('vertical');
      if (limits.videoMaxBytes !== undefined) bits.push(`up to ${(limits.videoMaxBytes / 1_048_576).toFixed(0)} MB`);
      if (bits.length > 0) parts.push(`${platform}: ${bits.join(', ')}`);
    } else if (limits.imageMaxBytes !== undefined || limits.imageMinWidth !== undefined) {
      const bits: string[] = [];
      if (limits.imageMaxBytes !== undefined) bits.push(`up to ${(limits.imageMaxBytes / 1_048_576).toFixed(1)} MB`);
      if (limits.imageMinWidth !== undefined) bits.push(`at least ${limits.imageMinWidth}px wide`);
      parts.push(`${platform}: ${bits.join(', ')}`);
    }
  }
  return parts.length > 0 ? `Platform limits — ${parts.join('; ')}.` : '';
}

/** True when a scheduled time falls after the media retention window. */
export function isScheduleBeyondMediaRetention(scheduledAt: Date, now: Date = new Date()): boolean {
  return scheduledAt.getTime() - now.getTime() > MEDIA_RETENTION_MS;
}

/** The video URL is only usable while the file still exists (the
 * 7-day cleanup deletes it). Drafts past delete_after with terminal
 * targets are not re-publishable — the create API enforces this by
 * never reusing a draft. */
export function isDraftVideoExpired(deleteAfter: string | null | undefined): boolean {
  if (!deleteAfter) return false;
  return new Date(deleteAfter).getTime() <= Date.now();
}
