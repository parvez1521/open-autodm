/**
 * Shared domain types - DB rows, job payloads, Meta webhook shapes.
 */

// ── Automations ─────────────────────────────────────────────────────────────

export type AutomationType = 'comment_dm' | 'dm_reply' | 'story_reply' | 'reel_dm' | 'story_mention' | 'fb_comment_dm' | 'fb_dm_reply';

/** Which Meta surface an automation runs on. 'instagram' is the legacy default. */
export type AutomationChannel = 'instagram' | 'facebook';
export type DMResponseType = 'text' | 'card' | 'ask_follow' | 'lead_form';

/** Language for AI-generated drafts/replies on an automation. 'hinglish' is Hindi written in Roman script. */
export type AiReplyLanguage = 'en' | 'hinglish';

export interface CardButton {
  id: string;
  title: string;
  link: string;
}

export interface DMResponse {
  id: string;
  type: DMResponseType;
  content: string;
  buttonTitle?: string;
  buttonLink?: string;
  /** Link buttons carried by flow-graph conversions (RP DMResponse parity). */
  buttons?: CardButton[];
  cardImage?: string;
  cardTitle?: string;
  cardSubtitle?: string;
  cardButtons?: CardButton[];
  /** Lead-form responses: which contact fields the ask collects. */
  leadFields?: ('email' | 'phone')[];
}

// ── Canonical Flow Graph (RP …000009, ported Phase 5) ─────────────────────
// NOTE: node data may carry additional fields written by the release-prep
// visual builder (e.g. AI drafting options from rows 9–11, deliberately NOT
// restored). Those fields are preserved opaquely in the stored JSON; the
// candidate engine never reads them.

export type FlowNodeType =
  | 'trigger'
  | 'send_dm'
  | 'delay'
  | 'condition'
  | 'action'
  | 'follow_up'
  | 'end';

export interface FlowNodePosition {
  x: number;
  y: number;
}

export interface FlowNodeData {
  label?: string;
  triggerType?: 'comment_dm' | 'dm_reply' | 'story_reply' | 'reel_dm' | 'story_mention';
  postId?: string | null;
  postThumbnailUrl?: string | null;
  postCaption?: string | null;
  keywords?: string[] | null;
  keywordsAnyMode?: boolean;
  reelId?: string | null;
  reelMatchAny?: boolean;
  messageText?: string;
  messageVariations?: string[];
  buttonTitle?: string;
  buttonLink?: string;
  buttons?: CardButton[];
  delayMinutes?: number;
  conditionType?: 'is_following' | 'has_interacted' | 'keyword_match';
  conditionValue?: string;
  actionType?: 'public_reply' | 'tag_contact' | 'log_analytics';
  actionPayload?: Record<string, unknown>;
  followUpText?: string;
  publicReplyEnabled?: boolean;
  publicReplyOptions?: string[];
}

export interface FlowNode {
  id: string;
  type: FlowNodeType;
  position: FlowNodePosition;
  data: FlowNodeData;
}

export interface FlowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: 'default' | 'yes' | 'no' | string;
  targetHandle?: 'default' | string;
  label?: string;
}

export interface FlowGraph {
  version: 1;
  nodes: FlowNode[];
  edges: FlowEdge[];
}

export interface AutomationRow {
  id: string;
  user_id: string;
  /** Exactly one of instagram_account_id / facebook_page_id is set (XOR, migration …000001 2026-11-19). */
  instagram_account_id: string | null;
  facebook_page_id?: string | null;
  channel?: AutomationChannel;
  name: string;
  type: AutomationType;
  is_active: boolean;
  post_id: string | null;
  post_thumbnail_url: string | null;
  post_caption: string | null;
  keywords: string[] | null;
  comment_reply_options: string[];
  /** Public reply gate (Phase 5 restoration of release-prep …000005, non-AI columns only). */
  public_reply_enabled?: boolean;
  public_reply_options?: string[];
  /** Extended trigger parameters, e.g. { excluded_keywords: string[] } (RP …000009). */
  trigger_config?: { excluded_keywords?: string[]; [key: string]: unknown } | null;
  /** Canonical visual flow graph (RP …000009); when present with nodes, the
   * flow engine executes it instead of the linear pipeline (Phase 5). */
  flow_graph?: FlowGraph | null;
  dm_opening_message_enabled: boolean;
  dm_opening_message: string;
  dm_opening_message_variations: string[];
  dm_opening_message_button_title: string | null;
  dm_opening_message_button_link: string | null;
  ask_to_follow_enabled: boolean;
  ask_to_follow_message: string;
  ask_to_follow_visit_profile_button: string;
  ask_to_follow_confirm_button: string;
  dm_responses: DMResponse[];
  /** Scheduled follow-ups (RP …000007; follow_up_ai_instructions deliberately not ported). */
  follow_up_enabled?: boolean;
  follow_up_delay_minutes?: number;
  follow_up_message?: string;
  /** Traffic Guard pause flags (RP …000006). */
  is_traffic_guard_paused?: boolean;
  traffic_guard_paused_at?: string | null;
  traffic_guard_incident_id?: string | null;
  /** Preserve-on-disconnect (2026-11-15): true when the automation was auto-paused by an Instagram disconnect. */
  paused_by_disconnect?: boolean;
  /** Language for AI-generated drafts/replies (2026-11-17): 'en' or 'hinglish'. UI labels stay English either way. */
  ai_reply_language?: AiReplyLanguage;
  total_dms_sent: number;
  created_at: string;
  updated_at: string;
}

export interface InstagramAccountRow {
  id: string;
  user_id: string;
  instagram_user_id: string;
  username: string | null;
  name: string | null;
  profile_picture_url: string | null;
  access_token_encrypted: string;
  token_expires_at: string | null;
  is_active: boolean;
  paused_until: string | null;
  pause_reason: string | null;
  /** Traffic Guard (RP …000006 + pause-incident separation hardening). */
  traffic_guard_status?: 'normal' | 'high_traffic' | 'recovered';
  traffic_guard_paused?: boolean;
  traffic_guard_incident_id?: string | null;
  traffic_guard_paused_incident_id?: string | null;
  traffic_guard_settings?: TrafficGuardSettings;
  created_at: string;
  updated_at: string;
}

export interface TrafficGuardSettings {
  high_traffic_threshold: number;
  recovery_threshold: number;
  recovery_duration_seconds: number;
  window_seconds: number;
}

/** A connected Facebook Page (migration …000001 2026-11-19). Mirrors
 *  InstagramAccountRow: the Page access token is AES-256-GCM encrypted
 *  and never logged. Page tokens obtained via a long-lived user token do
 *  not expire, so token_expires_at is usually null. */
export interface FacebookPageRow {
  id: string;
  user_id: string;
  connected_by_user_id: string | null;
  workspace_id: string | null;
  facebook_page_id: string;
  name: string;
  username: string | null;
  profile_picture_url: string | null;
  access_token_encrypted: string;
  token_expires_at: string | null;
  is_active: boolean;
  disconnected_at?: string | null;
  paused_until: string | null;
  pause_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface TrafficIncidentRow {
  id: string;
  instagram_account_id: string;
  user_id: string;
  status: 'high_traffic' | 'recovered' | 'dismissed';
  peak_comments_per_minute: number;
  threshold_high: number;
  threshold_recovery: number;
  recovery_duration_seconds: number;
  opened_at: string;
  last_spike_at: string;
  recovered_at: string | null;
  paused_at: string | null;
  paused_automation_ids: string[];
  resumed_at: string | null;
  dismissed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TrafficNotificationRow {
  id: string;
  user_id: string;
  instagram_account_id: string;
  incident_id: string;
  type: 'high_traffic' | 'recovered';
  title: string;
  message: string;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

export interface TrafficGuardStatusResponse {
  account_id: string;
  traffic_status: 'normal' | 'high_traffic' | 'recovered';
  is_paused: boolean;
  paused_incident_id: string | null;
  current_60s_count: number;
  settings: TrafficGuardSettings;
  active_automations_count: number;
  paused_by_guard_count: number;
  held_jobs_count: number;
  incident: {
    id: string;
    status: 'high_traffic' | 'recovered' | 'dismissed';
    peak_rate: number;
    opened_at: string;
    last_spike_at: string;
    recovered_at: string | null;
    paused_at: string | null;
    paused_automation_ids: string[];
    resumed_at: string | null;
  } | null;
  notifications?: TrafficNotificationRow[];
}

// ── Job queue ───────────────────────────────────────────────────────────────

export interface AutoDmJobPayload {
  automationId: string;
  /**
   * The account ROW id for the job's channel: the instagram_accounts row
   * id for Instagram jobs, the facebook_pages row id for Facebook jobs.
   * (The field name is legacy Instagram wording; the channel decides
   * which table it points at. It is NEVER a Meta IGSID / Page ID —
   * that is igAccountIgsid below.)
   */
  instagramAccountId: string;
  /** 'facebook' for Facebook Page jobs; omitted (Instagram) for all existing jobs. */
  channel?: AutomationChannel;
  /**
   * Phase D1 / Programme 16 — workspace context carried by the job.
   * Optional and additive: legacy payloads (and jobs for accounts with
   * NO workspace binding) omit it entirely and behave exactly as before.
   * When present it is an ASSERTION, not evidence: processJob re-resolves
   * the account's actual binding server-side and fails closed on mismatch.
   */
  workspaceId?: string;
  igAccountIgsid: string; // Meta id of the sender account: IGSID for Instagram, Page ID for channel='facebook'
  triggerType: 'comment' | 'dm' | 'story_reply' | 'dm_reply_followup' | 'reel_dm' | 'story_mention';
  triggerUserId: string; // IGSID of the commenter / DM sender
  triggerUsername?: string | null; // for {username} personalization (comments carry it; DMs don't)
  triggerEventId: string; // comment ID or message mid
  triggerTimestamp: number; // unix epoch ms
  postId: string | null;
  commentText: string | null;
  messageText: string | null;
  /** Facebook comment jobs (2026-11-19): the "{storyId}_{commentId}"
   *  composite comment id from the Page feed webhook. The engine
   *  uses it for the one-private-reply-per-comment claim; Instagram
   *  jobs carry the same id in triggerEventId instead. */
  commentId?: string;
  // 2-step flow (opening DM → quick-reply tap → follow-up)
  isFollowUp?: boolean;
  sessionId?: string;
  sessionStep?: number;
  // Scheduled follow-up (delayed check-in message, RP row 17)
  isScheduledFollowUp?: boolean;
  followUpText?: string;
  // Flow graph execution (RP row 19): resume point for delayed flow steps
  flowNodeId?: string | null;
  // Shared-Reel trigger context (RP row 19)
  sharedReelId?: string | null;
  sharedReelUrl?: string | null;
  sharedReelTitle?: string | null;
}

export interface AutomationFollowUpRow {
  id: string;
  automation_id: string;
  instagram_account_id: string;
  session_id: string | null;
  recipient_id: string;
  recipient_username: string | null;
  qualified_event_id: string;
  qualified_timestamp: string;
  scheduled_for: string;
  status: 'waiting_response' | 'scheduled' | 'sending' | 'sent' | 'skipped' | 'expired' | 'held' | 'failed';
  message_snapshot: string;
  error_reason: string | null;
  sent_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface JobQueueRow {
  id: string;
  job_type: 'auto_dm' | 'follow_up' | 'cross_post';
  /** …000032 column stamped at enqueue from the verified binding (P18). */
  workspace_id?: string | null;
  payload: AutoDmJobPayload | CrossPostJobPayload;
  dedupe_key: string;
  status: 'pending' | 'processing' | 'done' | 'failed' | 'held';
  run_after: string;
  attempts: number;
  max_attempts: number;
  last_error: string | null;
  locked_at: string | null;
  created_at: string;
  updated_at: string;
}

// ── Cross-platform posting (Publish, P0 2026-11-30) ───────────────────────

/**
 * Platforms the Publish section can target. P0 creates only 'facebook'
 * rows; P1 adds 'instagram'. The rest are listed now so later phases
 * add publishers without touching the shared types (the DB CHECK in
 * migration 20261130000001 already lists the same set).
 *
 * Cross-posting module (2026-11-30): the full set. 'tiktok' and 'x' were
 * already listed (no publisher); 'threads', 'pinterest', 'reddit',
 * 'telegram', 'bluesky', 'mastodon', 'discord', 'wordpress' and
 * 'google_business' are added by the module. 'x' stays unavailable
 * (paid-only API) and 'google_business' has no publisher yet — see
 * src/lib/publish/platforms.ts for the per-platform verdict.
 */
export type CrossPostPlatform = 'facebook' | 'instagram' | 'youtube' | 'linkedin' | 'tiktok' | 'x' | 'threads' | 'pinterest' | 'reddit' | 'telegram' | 'bluesky' | 'mastodon' | 'discord' | 'wordpress' | 'google_business';

export type CrossPostDraftStatus = 'draft' | 'ready' | 'scheduled' | 'publishing' | 'published' | 'partial' | 'failed';
export type CrossPostTargetStatus = 'pending' | 'processing' | 'published' | 'failed';

/** Facebook target fields (P0). Later platforms add their own shapes. */
export interface CrossPostFacebookFields {
  /** Video title (shown on the Facebook video). */
  title: string;
  /** Description text, without hashtags. */
  description: string;
  /** Hashtags without the '#' (appended to the description at publish). */
  hashtags: string[];
}

/** Instagram Reel target fields (P1). */
export interface CrossPostInstagramFields {
  /** Caption text, without hashtags. */
  caption: string;
  /** Hashtags without the '#' (appended to the caption at publish). */
  hashtags: string[];
  /**
   * Internal: the media container id created by the processor.
   * Stored here (not in platform_post_id, which holds the published
   * media id) so a retry reuses the same container instead of
   * creating a second one. Never set by the client.
   */
  _containerId?: string;
}

/** YouTube target fields (P2). */
export interface CrossPostYouTubeFields {
  /** Video title (max 100 chars). */
  title: string;
  /** Description (max 5,000 chars). */
  description: string;
  /** Tags without '#' (total max 500 chars). */
  tags: string[];
  /** YouTube category id (e.g. '28' Science & Technology). */
  categoryId: string;
  /** public | unlisted | private. */
  privacy: 'public' | 'unlisted' | 'private';
}

/** LinkedIn target fields (P3). Personal profile only. */
export interface CrossPostLinkedInFields {
  /** Video title (shown with the media, max 100 chars). */
  title: string;
  /** Post text, without hashtags. */
  commentary: string;
  /** Hashtags without the '#' (appended to the commentary at publish). */
  hashtags: string[];
  /** PUBLIC | CONNECTIONS. */
  visibility: 'PUBLIC' | 'CONNECTIONS';
}

/** Telegram target fields (cross-posting module). Text post, or a media
 * caption when the draft carries media. The chat id lives on the
 * social_accounts row (platform_user_id); the bot token is the row's
 * encrypted access token. */
export interface CrossPostTelegramFields {
  /** Message text (≤ 4,096 chars), or media caption (≤ 1,024 chars). */
  text: string;
  /** Optional per-post chat override (channel @name or numeric chat
   * id). Defaults to the account's chatId from social_accounts
   * metadata, set at connect time. */
  chatId?: string;
}

/** Bluesky target fields (cross-posting module). Text + up to 4 images.
 * Video is NOT supported in v1 (it needs the separate video.bsky.app
 * processing service). */
export interface CrossPostBlueskyFields {
  /** Post text (≤ 300 graphemes). */
  text: string;
}

/** Mastodon target fields (cross-posting module). */
export interface CrossPostMastodonFields {
  /** Status text (≤ 500 chars on most instances). */
  text: string;
  /** Post visibility. */
  visibility?: 'public' | 'unlisted' | 'private' | 'direct';
  /** Content warning / spoiler text. */
  spoilerText?: string;
}

/** Discord target fields (cross-posting module). Posts to one channel
 * via an incoming webhook. */
export interface CrossPostDiscordFields {
  /** Message text (≤ 2,000 chars). */
  text: string;
}

/** WordPress target fields (cross-posting module). */
export interface CrossPostWordPressFields {
  /** Post title. */
  title: string;
  /** Post content (plain text; wrapped in paragraphs at publish). */
  content: string;
  /** publish | draft. */
  status?: 'publish' | 'draft';
  /** Category ids. */
  categories?: number[];
  /** Tag names. */
  tags?: string[];
}

/** TikTok target fields (cross-posting module, gated). Direct Post. */
export interface CrossPostTikTokFields {
  /** Video caption (≤ 2,200 chars). */
  title: string;
  /** Who can view the video. */
  privacyLevel?: 'PUBLIC_TO_EVERYONE' | 'MUTUAL_FOLLOW_FRIENDS' | 'FOLLOWER_OF_CREATOR' | 'SELF_ONLY';
  /** Disable duet / stitch / comments. */
  disableDuet?: boolean;
  disableStitch?: boolean;
  disableComment?: boolean;
  /**
   * Internal: the publish id returned by the init call. Stored here so
   * a retry polls the same publish instead of starting a second one.
   * Never set by the client.
   */
  _publishId?: string;
}

/** Threads target fields (cross-posting module, gated). */
export interface CrossPostThreadsFields {
  /** Post text (≤ 500 chars). */
  text: string;
  /**
   * Internal: the container id created by the processor. Stored here
   * so a retry reuses the container (same pattern as Instagram
   * _containerId). Never set by the client.
   */
  _containerId?: string;
}

/** Pinterest target fields (cross-posting module, gated). */
export interface CrossPostPinterestFields {
  /** Pin title (≤ 100 chars). */
  title: string;
  /** Pin description (≤ 500 chars). */
  description: string;
  /** Board id to pin to. */
  boardId: string;
  /** Destination URL. */
  link?: string;
  /** Alt text for the media. */
  altText?: string;
}

/** Reddit target fields (cross-posting module, gated). */
export interface CrossPostRedditFields {
  /** Post title (≤ 300 chars). */
  title: string;
  /** Subreddit name without the leading r/. */
  subreddit: string;
  /** self = text post, link = URL post, image/video = media post. */
  kind: 'self' | 'link' | 'image' | 'video';
  /** Body for a self post. */
  text?: string;
  /** URL for a link/image/video post. */
  url?: string;
  /** Flair id for the subreddit. */
  flairId?: string;
  /** Flair text for the subreddit. */
  flairText?: string;
  /** Mark the post NSFW. */
  nsfw?: boolean;
  /** Mark the post as a spoiler. */
  spoiler?: boolean;
}

/** A connected YouTube / LinkedIn account (social_accounts table,
 * migration 20261130000002). Tokens are AES-256-GCM encrypted and
 * never logged. YouTube refresh tokens do not expire unless revoked;
 * LinkedIn member tokens expire after 60 days and must be
 * reconnected (LinkedIn issues no refresh token for member tokens).
 *
 * Cross-posting module (2026-11-30): the table also holds the new
 * platforms. `metadata` carries provider-specific config that does
 * not fit the shared columns (Telegram bot username, Discord channel
 * name, Bluesky handle/service URL, Mastodon instance URL, WordPress
 * username). It never holds a secret. */
export interface SocialAccountRow {
  id: string;
  user_id: string;
  workspace_id: string | null;
  platform: 'youtube' | 'linkedin' | 'tiktok' | 'x' | 'threads' | 'pinterest' | 'reddit' | 'telegram' | 'bluesky' | 'mastodon' | 'discord' | 'wordpress' | 'google_business';
  platform_user_id: string;
  display_name: string | null;
  avatar_url: string | null;
  access_token_encrypted: string;
  refresh_token_encrypted: string | null;
  token_expires_at: string | null;
  scopes: string | null;
  metadata: Record<string, unknown>;
  is_active: boolean;
  last_error: string | null;
  connected_at: string;
  created_at: string;
  updated_at: string;
}

/** Payload of a job_queue row with job_type 'cross_post'. The processor
 * loads everything else (draft, target, Page) from the DB by targetId,
 * so the payload carries no secrets and no user-supplied text. */
export interface CrossPostJobPayload {
  kind: 'cross_post';
  targetId: string;
  draftId: string;
  /** Same P18 rule as AutoDmJobPayload: an assertion re-derived by the
   * processor from the Page binding before any send. */
  workspaceId?: string;
  /** Never set — present only so engine.runJob can read
   * `payload.channel` on the AutoDmJobPayload | CrossPostJobPayload
   * union without a cast. */
  channel?: never;
}

export interface CrossPostDraftRow {
  id: string;
  user_id: string;
  workspace_id: string | null;
  title: string;
  /** Null for text posts (no file). Video/image drafts always set it. */
  storage_path: string | null;
  video_url: string | null;
  file_size_bytes: number;
  duration_sec: number | null;
  width: number | null;
  height: number | null;
  status: CrossPostDraftStatus;
  /** 'video' for the P0–P3 video flow; 'image' / 'text' for the
   * cross-posting module (image and text posts). */
  post_kind: 'video' | 'image' | 'text';
  /** Shared caption for the module composer; per-platform fields in
   * the target rows override it. Null for P0–P3 video drafts. */
  global_caption: string | null;
  /** When the draft is scheduled to publish (status 'scheduled').
   * Jobs are enqueued with run_after = scheduled_at. */
  scheduled_at: string | null;
  delete_after: string;
  created_at: string;
  updated_at: string;
}

export interface CrossPostTargetRow {
  id: string;
  draft_id: string;
  platform: CrossPostPlatform;
  /** Polymorphic: facebook_pages row id for platform='facebook';
   * social_accounts row id for later platforms. No FK by design. */
  social_account_id: string;
  status: CrossPostTargetStatus;
  fields: CrossPostFacebookFields | CrossPostInstagramFields | CrossPostYouTubeFields | CrossPostLinkedInFields | CrossPostTelegramFields | CrossPostBlueskyFields | CrossPostMastodonFields | CrossPostDiscordFields | CrossPostWordPressFields | CrossPostTikTokFields | CrossPostThreadsFields | CrossPostPinterestFields | CrossPostRedditFields | Record<string, unknown>;
  platform_post_id: string | null;
  platform_post_url: string | null;
  error_message: string | null;
  attempts: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

/** One publishing attempt on a target (cross-posting module,
 * table cross_post_attempts). Written on every terminal outcome
 * (published / failed) so the Activity view can show real history
 * instead of only the latest error. Transient throws that the engine
 * retries do not write a row — the attempt is recorded when the
 * outcome is known. */
export interface CrossPostAttemptRow {
  id: string;
  target_id: string;
  draft_id: string;
  user_id: string;
  /** The target's attempt number at the time of the outcome. */
  attempt_no: number;
  outcome: 'published' | 'failed';
  /** HTTP status of the platform call, when one was made. */
  http_status: number | null;
  /** Small, safe slice of the platform response (ids and status only —
   * never tokens or full bodies). */
  api_response: Record<string, unknown> | null;
  error_message: string | null;
  platform_post_url: string | null;
  created_at: string;
}

/** One media file in the library (cross-posting module, table
 * cross_post_media). The file itself lives in Supabase Storage
 * (cross-post-videos for video, cross-post-images for images); this
 * row is the catalogue entry the composer picks from. */
export interface CrossPostMediaRow {
  id: string;
  user_id: string;
  workspace_id: string | null;
  storage_path: string;
  media_kind: 'video' | 'image';
  mime_type: string;
  file_size_bytes: number;
  width: number | null;
  height: number | null;
  duration_sec: number | null;
  created_at: string;
}

// ── Meta webhook payloads ───────────────────────────────────────────────────

export interface MetaWebhookBody {
  object: 'instagram' | 'page';
  entry: MetaWebhookEntry[];
}

export interface MetaWebhookEntry {
  id: string; // IGSID of the business account, or Page ID when object is 'page'
  time: number; // unix seconds
  changes?: MetaWebhookChange[];
  messaging?: MetaWebhookMessaging[];
}

export interface MetaWebhookChange {
  field: 'comments' | 'mentions' | 'story_insights' | 'feed' | string;
  value: MetaCommentChangeValue | MetaFeedChangeValue;
}

/** Facebook Page `feed` webhook value (Graph API v23.0). IDs are
 *  composite: post_id is "{pageId}_{storyId}", comment_id is
 *  "{storyId}_{commentId}". parent_id is ALWAYS present: for a top-level
 *  comment it points at the post; only a reply to another comment
 *  carries that comment's id — so top-level filtering must compare
 *  parent_id against post_id, never assume its absence. */
export interface MetaFeedChangeValue {
  item: 'comment' | 'post' | 'status' | 'photo' | 'video' | 'share' | string;
  verb: 'add' | 'edited' | 'remove' | 'hide' | 'unhide' | string;
  comment_id?: string;
  post_id?: string;
  parent_id?: string;
  message?: string;
  from?: { id: string; name?: string };
  created_time?: number;
  link?: string;
}

export interface MetaCommentChangeValue {
  from: { id: string; username?: string };
  media: { id: string };
  id: string; // comment ID
  text: string;
  timestamp?: number; // unix seconds - Meta may omit on IG comment webhooks
  parent_id?: string;
}

/**
 * Narrow a webhook change value to the Instagram comment shape.
 * The change value is a union (MetaCommentChangeValue |
 * MetaFeedChangeValue) and `change.field === 'comments'` does not
 * narrow it — Page feed values carry `comment_id`/`message` instead
 * of `id`/`text`, so callers that read `.id`/`.text` must guard first.
 */
export function isMetaCommentChangeValue(
  value: MetaCommentChangeValue | MetaFeedChangeValue | null | undefined,
): value is MetaCommentChangeValue {
  return !!value && typeof (value as MetaCommentChangeValue).text === 'string' && 'id' in value;
}

export interface MetaWebhookMessaging {
  sender: { id: string };
  recipient: { id: string };
  timestamp: number; // unix ms
  message?: {
    mid: string;
    text?: string;
    is_echo?: boolean;
    attachments?: Array<{
      type: string;
      payload?: { id?: string; media_id?: string; reel_video_id?: string; url?: string; title?: string };
    }>;
    quick_reply?: { payload: string };
    /** Present when the message is a reply to one of the account's stories. */
    reply_to?: { story?: { id?: string; url?: string }; mid?: string };
  };
  read?: { watermark: number };
  delivery?: { watermark: number; seq?: number };
  postback?: { payload: string; title: string };
}

// ── Instagram OAuth responses ───────────────────────────────────────────────

export interface IgShortLivedTokenResponse {
  access_token: string;
  user_id: string;
  permissions?: string[];
}

export interface IgLongLivedTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number; // seconds (~60 days)
}

export interface IgUserProfile {
  user_id: string;
  username: string;
  name?: string;
  profile_picture_url?: string;
}

// ── Facebook Login OAuth responses (Graph API v23.0) ────────────────────────
export interface FbShortLivedTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number; // seconds (~1-2h)
}

export interface FbLongLivedTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number; // seconds (~60 days)
}

export interface FbPageAccount {
  id: string; // Meta Page ID
  name: string;
  access_token: string; // Page access token (non-expiring when the user token is long-lived)
  category?: string;
  username?: string;
  picture?: { data?: { url?: string } };
}
