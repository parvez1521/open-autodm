'use client';

import { useCallback, useRef, useState } from 'react';
import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import { useWorkspace } from '@/components/workspace/WorkspaceProvider';
import {
  sendWorkspaceRequest,
  workspaceRequestScopeFromSelection,
} from '@/lib/tenancy/clientRequest';
import { createBrowserClient } from '@/lib/supabase/clients';
import { useFacebookPageOptions, useInstagramAccountOptions, useLinkedInAccountOptions, usePublishDrafts, useYouTubeAccountOptions } from '@/hooks/usePublish';
import {
  CROSS_POST_BUCKET,
  DEFAULT_YOUTUBE_CATEGORY_ID,
  INSTAGRAM_MANUAL_STEPS_NOTE,
  INSTAGRAM_PUBLISH_GATE_NOTE,
  MAX_FACEBOOK_DESCRIPTION_CHARS,
  MAX_FACEBOOK_TITLE_CHARS,
  MAX_INSTAGRAM_CAPTION_CHARS,
  MAX_LINKEDIN_COMMENTARY_CHARS,
  MAX_YOUTUBE_DESCRIPTION_CHARS,
  MAX_YOUTUBE_TITLE_CHARS,
  YOUTUBE_CATEGORIES,
  YOUTUBE_DAILY_UPLOADS_PER_USER,
  buildInstagramCaption,
  crossPostStoragePath,
  normalizeHashtags,
  validateVideoFile,
} from '@/lib/publish/fields';
import type { CrossPostTargetRow } from '@/lib/types';
import { cn } from '@/lib/utils';

const inputClass =
  'w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40';
const primaryButtonClass =
  'inline-flex h-9 items-center rounded-lg bg-foreground px-4 text-sm font-semibold text-background transition-opacity hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-50';
const secondaryButtonClass =
  'inline-flex h-8 items-center rounded-lg border border-border bg-background px-3 text-[13px] font-medium text-foreground transition-colors hover:bg-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-50';

function formatBytes(bytes: number): string {
  return `${(bytes / 1_048_576).toFixed(1)} MB`;
}

function formatDuration(sec: number | null): string {
  if (sec === null || !Number.isFinite(sec)) return '—';
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function readVideoMetadata(file: File): Promise<{ durationSec: number | null; width: number | null; height: number | null }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    const done = (value: { durationSec: number | null; width: number | null; height: number | null }) => {
      URL.revokeObjectURL(url);
      resolve(value);
    };
    const timer = setTimeout(() => done({ durationSec: null, width: null, height: null }), 10_000);
    video.onloadedmetadata = () => {
      clearTimeout(timer);
      done({
        durationSec: Number.isFinite(video.duration) ? video.duration : null,
        width: video.videoWidth || null,
        height: video.videoHeight || null,
      });
    };
    video.onerror = () => {
      clearTimeout(timer);
      done({ durationSec: null, width: null, height: null });
    };
    video.src = url;
  });
}

const STATUS_LABEL: Record<CrossPostTargetRow['status'], string> = {
  pending: 'Queued',
  processing: 'Publishing…',
  published: 'Published',
  failed: 'Failed',
};

const PLATFORM_LABEL: Record<CrossPostTargetRow['platform'], string> = {
  facebook: 'Facebook',
  instagram: 'Instagram',
  youtube: 'YouTube',
  linkedin: 'LinkedIn',
  tiktok: 'TikTok',
  x: 'X',
  threads: 'Threads',
  pinterest: 'Pinterest',
  reddit: 'Reddit',
  telegram: 'Telegram',
  bluesky: 'Bluesky',
  mastodon: 'Mastodon',
  discord: 'Discord',
  wordpress: 'WordPress',
  google_business: 'Google Business Profile',
};

function TargetStatus({ target, onRetry, retrying }: { target: CrossPostTargetRow; onRetry: () => void; retrying: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3 first:border-t-0 first:pt-0">
      <span className="text-sm font-medium">{PLATFORM_LABEL[target.platform]}</span>
      <span
        className={cn(
          'rounded-full px-2 py-0.5 text-[11px] font-semibold',
          target.status === 'published' && 'bg-emerald-500/15 text-emerald-600',
          target.status === 'failed' && 'bg-red-500/15 text-red-600',
          (target.status === 'pending' || target.status === 'processing') && 'bg-amber-500/15 text-amber-600'
        )}
      >
        {STATUS_LABEL[target.status]}
      </span>
      {target.status === 'published' && target.platform_post_url && (
        <a
          href={target.platform_post_url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[13px] font-medium text-primary underline-offset-2 hover:underline"
        >
          View post
        </a>
      )}
      {target.status === 'failed' && (
        <>
          <span className="text-[13px] text-muted-foreground">{target.error_message ?? 'Publishing failed.'}</span>
          <button type="button" onClick={onRetry} disabled={retrying} className={secondaryButtonClass}>
            {retrying ? 'Retrying…' : 'Retry'}
          </button>
        </>
      )}
    </div>
  );
}

export function PublishClient() {
  const queryClient = useQueryClient();
  const { workspaceRuntimeEnabled, selectedWorkspaceId } = useWorkspace();
  const requestScope = workspaceRequestScopeFromSelection({
    workspaceRuntimeEnabled,
    selectedWorkspaceId,
  });
  const pagesQuery = useFacebookPageOptions();
  const instagramQuery = useInstagramAccountOptions();
  const youtubeQuery = useYouTubeAccountOptions();
  const linkedinQuery = useLinkedInAccountOptions();
  const draftsQuery = usePublishDrafts();

  const [pageId, setPageId] = useState('');
  const [instagramAccountId, setInstagramAccountId] = useState('');
  const [youtubeAccountId, setYoutubeAccountId] = useState('');
  const [linkedinAccountId, setLinkedinAccountId] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [hashtags, setHashtags] = useState('');
  const [instagramCaption, setInstagramCaption] = useState('');
  const [instagramHashtags, setInstagramHashtags] = useState('');
  const [youtubeDescription, setYoutubeDescription] = useState('');
  const [youtubeTags, setYoutubeTags] = useState('');
  const [youtubeCategoryId, setYoutubeCategoryId] = useState(DEFAULT_YOUTUBE_CATEGORY_ID);
  const [youtubePrivacy, setYoutubePrivacy] = useState<'public' | 'unlisted' | 'private'>('public');
  const [youtubeConnectError, setYoutubeConnectError] = useState<string | null>(null);
  const [linkedinCommentary, setLinkedinCommentary] = useState('');
  const [linkedinHashtags, setLinkedinHashtags] = useState('');
  const [linkedinVisibility, setLinkedinVisibility] = useState<'PUBLIC' | 'CONNECTIONS'>('PUBLIC');
  const [linkedinConnectError, setLinkedinConnectError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [retryingDraftId, setRetryingDraftId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const pages = pagesQuery.data ?? [];
  const selectedPage = pages.find((p) => p.id === pageId) ?? null;
  const pausedSelectedPage = selectedPage?.is_paused ?? false;
  const instagramAccounts = instagramQuery.data ?? [];
  const selectedInstagramAccount = instagramAccounts.find((a) => a.id === instagramAccountId) ?? null;
  const pausedSelectedInstagramAccount = selectedInstagramAccount?.is_paused ?? false;
  const youtubeAccounts = youtubeQuery.data ?? [];
  const linkedinAccounts = linkedinQuery.data ?? [];

  const onConnectYouTube = useCallback(async () => {
    setYoutubeConnectError(null);
    try {
      const res = await sendWorkspaceRequest<{ url?: string; message?: string }>(requestScope, '/youtube/connect');
      if (!res.url) throw new Error(res.message ?? 'YouTube connect failed.');
      window.location.href = res.url;
    } catch (err) {
      setYoutubeConnectError(err instanceof Error ? err.message : 'YouTube connect failed.');
    }
  }, [requestScope]);

  const onConnectLinkedIn = useCallback(async () => {
    setLinkedinConnectError(null);
    try {
      const res = await sendWorkspaceRequest<{ url?: string; message?: string }>(requestScope, '/linkedin/connect');
      if (!res.url) throw new Error(res.message ?? 'LinkedIn connect failed.');
      window.location.href = res.url;
    } catch (err) {
      setLinkedinConnectError(err instanceof Error ? err.message : 'LinkedIn connect failed.');
    }
  }, [requestScope]);

  const onPickFile = useCallback((picked: File | null) => {
    setFormError(null);
    if (!picked) {
      setFile(null);
      setFileError(null);
      return;
    }
    const error = validateVideoFile({ size: picked.size, type: picked.type, name: picked.name });
    if (error) {
      setFile(null);
      setFileError(error);
      return;
    }
    setFile(picked);
    setFileError(null);
  }, []);

  const onPublish = useCallback(async () => {
    if (busy || !file || (pageId === '' && instagramAccountId === '' && youtubeAccountId === '' && linkedinAccountId === '')) return;
    setFormError(null);
    setBusy(true);
    const supabase = createBrowserClient();
    let storagePath: string | null = null;
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const userId = session?.user?.id;
      if (!userId) throw new Error('Your session expired. Sign in again and try once more.');
      const draftId = crypto.randomUUID();
      storagePath = crossPostStoragePath(userId, draftId, file.name);
      const meta = await readVideoMetadata(file);
      const { error: uploadError } = await supabase.storage
        .from(CROSS_POST_BUCKET)
        .upload(storagePath, file, { contentType: file.type || 'video/mp4', upsert: false });
      if (uploadError) {
        throw new Error(`Video upload failed: ${uploadError.message}`);
      }
      const tags = normalizeHashtags(hashtags);
      const igTags = normalizeHashtags(instagramHashtags);
      const ytTags = normalizeHashtags(youtubeTags);
      const liTags = normalizeHashtags(linkedinHashtags);
      const body: Record<string, unknown> = {
        title: title.trim(),
        storagePath,
        fileSizeBytes: file.size,
        durationSec: meta.durationSec,
        width: meta.width,
        height: meta.height,
      };
      if (pageId !== '' && instagramAccountId === '' && youtubeAccountId === '' && linkedinAccountId === '') {
        // Legacy P0 shape — Facebook only, unchanged behaviour.
        body.description = description;
        body.hashtags = tags;
        body.facebookPageId = pageId;
      } else {
        // Multi-target shape (P1+): one entry per selected platform.
        const targets: { platform: string; accountId: string; fields: Record<string, unknown> }[] = [];
        if (pageId !== '') {
          targets.push({
            platform: 'facebook',
            accountId: pageId,
            fields: { title: title.trim(), description, hashtags: tags },
          });
        }
        if (instagramAccountId !== '') {
          targets.push({
            platform: 'instagram',
            accountId: instagramAccountId,
            fields: { caption: instagramCaption, hashtags: igTags },
          });
        }
        if (youtubeAccountId !== '') {
          targets.push({
            platform: 'youtube',
            accountId: youtubeAccountId,
            fields: {
              title: title.trim(),
              description: youtubeDescription,
              tags: ytTags,
              categoryId: youtubeCategoryId,
              privacy: youtubePrivacy,
            },
          });
        }
        if (linkedinAccountId !== '') {
          targets.push({
            platform: 'linkedin',
            accountId: linkedinAccountId,
            fields: {
              title: title.trim(),
              commentary: linkedinCommentary,
              hashtags: liTags,
              visibility: linkedinVisibility,
            },
          });
        }
        body.targets = targets;
      }
      await sendWorkspaceRequest(requestScope, '/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      // Success: clear the form and refresh the list (the new draft
      // polls itself to Published via usePublishDrafts).
      setFile(null);
      setTitle('');
      setDescription('');
      setHashtags('');
      setInstagramCaption('');
      setInstagramHashtags('');
      setYoutubeDescription('');
      setYoutubeTags('');
      setYoutubeCategoryId(DEFAULT_YOUTUBE_CATEGORY_ID);
      setYoutubePrivacy('public');
      setLinkedinCommentary('');
      setLinkedinHashtags('');
      setLinkedinVisibility('PUBLIC');
      if (fileInputRef.current) fileInputRef.current.value = '';
      await queryClient.invalidateQueries({ queryKey: ['publish-drafts'] });
    } catch (err) {
      // The upload already landed but the post could not be created —
      // remove the orphan file so it does not sit in the 1 GB free tier.
      if (storagePath) {
        await supabase.storage.from(CROSS_POST_BUCKET).remove([storagePath]).catch(() => undefined);
      }
      setFormError(err instanceof Error ? err.message : 'Publishing failed. Try again.');
    } finally {
      setBusy(false);
    }
  }, [busy, file, pageId, instagramAccountId, youtubeAccountId, linkedinAccountId, title, description, hashtags, instagramCaption, instagramHashtags, youtubeDescription, youtubeTags, youtubeCategoryId, youtubePrivacy, linkedinCommentary, linkedinHashtags, linkedinVisibility, requestScope, queryClient]);

  const onRetry = useCallback(async (draftId: string) => {
    setRetryingDraftId(draftId);
    try {
      await sendWorkspaceRequest(requestScope, `/publish/${draftId}/retry`, { method: 'POST' });
      await queryClient.invalidateQueries({ queryKey: ['publish-drafts'] });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Retry failed. Try again.');
    } finally {
      setRetryingDraftId(null);
    }
  }, [requestScope, queryClient]);

  const canPublish =
    !busy && file !== null && (pageId !== '' || instagramAccountId !== '' || youtubeAccountId !== '' || linkedinAccountId !== '') && title.trim() !== '' &&
    !pausedSelectedPage && !pausedSelectedInstagramAccount;
  const selectedPlatforms = [
    ...(pageId !== '' ? ['Facebook'] : []),
    ...(instagramAccountId !== '' ? ['Instagram'] : []),
    ...(youtubeAccountId !== '' ? ['YouTube'] : []),
    ...(linkedinAccountId !== '' ? ['LinkedIn'] : []),
  ];
  const publishLabel =
    selectedPlatforms.length === 0
      ? 'Publish'
      : selectedPlatforms.length === 1
        ? `Publish to ${selectedPlatforms[0]}`
        : `Publish to ${selectedPlatforms.join(' + ')}`;
  const drafts = draftsQuery.data ?? [];
  const hasAnyAccount = pages.length > 0 || instagramAccounts.length > 0 || youtubeAccounts.length > 0 || linkedinAccounts.length > 0;

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 pb-16">
      <div>
        <h1 className="text-xl font-heading font-semibold tracking-tight text-foreground">Cross Posting</h1>
        <p className="text-[13px] text-muted-foreground mt-1">
          Upload one video and post it to your connected platforms — each platform gets its own title, description and hashtags.
        </p>
      </div>

      {pagesQuery.isPending || instagramQuery.isPending || youtubeQuery.isPending || linkedinQuery.isPending ? (
        <p className="text-sm text-muted-foreground">Loading your connected accounts…</p>
      ) : !hasAnyAccount ? (
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="text-[15px] font-semibold">No account connected yet</h2>
          <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
            Publishing needs a connected account. Connect a Facebook Page, an Instagram account, a YouTube channel or a LinkedIn profile in Settings — publishing uses the same logins as your automations.
          </p>
          <Link href="/settings" className={cn(primaryButtonClass, 'mt-4')}>
            Connect an account in Settings
          </Link>
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card p-6 space-y-5">
          <div>
            <label htmlFor="publish-video" className="mb-1.5 block text-[13px] font-medium">Video</label>
            <input
              ref={fileInputRef}
              id="publish-video"
              type="file"
              accept="video/mp4,video/quicktime,video/webm,video/x-msvideo,.mp4,.mov,.webm,.avi"
              onChange={(e) => onPickFile(e.target.files?.[0] ?? null)}
              className="block w-full text-sm text-muted-foreground file:mr-3 file:rounded-lg file:border file:border-border file:bg-background file:px-3 file:py-2 file:text-[13px] file:font-medium file:text-foreground"
            />
            <p className="mt-1.5 text-[13px] text-muted-foreground">
              MP4, MOV, WebM or AVI — up to 50 MB (free-plan storage limit). The video is deleted automatically 7 days after publishing.
            </p>
            {file && (
              <p className="mt-1.5 text-[13px] text-foreground">
                {file.name} · {formatBytes(file.size)}
              </p>
            )}
            {fileError && <p className="mt-1.5 text-[13px] text-red-600">{fileError}</p>}
          </div>

          <div>
            <label htmlFor="publish-title" className="mb-1.5 block text-[13px] font-medium">Title</label>
            <input
              id="publish-title"
              type="text"
              value={title}
              maxLength={MAX_FACEBOOK_TITLE_CHARS}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Post title (shown on Facebook; used as the post name)"
              className={inputClass}
            />
            <p className="mt-1 text-[12px] text-muted-foreground">{title.length}/{MAX_FACEBOOK_TITLE_CHARS}</p>
          </div>

          {/* ── Facebook ─────────────────────────────────────────── */}
          <div className="space-y-5 border-t border-border pt-5">
            <h2 className="text-[14px] font-semibold">Facebook</h2>
            {pages.length === 0 ? (
              <p className="text-[13px] text-muted-foreground">
                No Facebook Page connected — connect one in Settings to post to Facebook.
              </p>
            ) : (
              <>
                <div>
                  <label htmlFor="publish-page" className="mb-1.5 block text-[13px] font-medium">Facebook Page</label>
                  <select
                    id="publish-page"
                    value={pageId}
                    onChange={(e) => setPageId(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">Don&apos;t post to Facebook</option>
                    {pages.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}{p.is_paused ? ' (paused)' : ''}
                      </option>
                    ))}
                  </select>
                  {pausedSelectedPage && (
                    <p className="mt-1.5 text-[13px] text-amber-600">
                      This Page is paused by the safety circuit breaker. Publishing will wait until the pause lifts.
                    </p>
                  )}
                </div>
                {pageId !== '' && (
                  <>
                    <div>
                      <label htmlFor="publish-description" className="mb-1.5 block text-[13px] font-medium">Description</label>
                      <textarea
                        id="publish-description"
                        value={description}
                        maxLength={MAX_FACEBOOK_DESCRIPTION_CHARS}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="What is this video about?"
                        rows={4}
                        className={cn(inputClass, 'resize-y')}
                      />
                    </div>
                    <div>
                      <label htmlFor="publish-hashtags" className="mb-1.5 block text-[13px] font-medium">Hashtags</label>
                      <input
                        id="publish-hashtags"
                        type="text"
                        value={hashtags}
                        onChange={(e) => setHashtags(e.target.value)}
                        placeholder="travel, food, tech (commas or spaces — the # is added for you)"
                        className={inputClass}
                      />
                      {normalizeHashtags(hashtags).length > 0 && (
                        <p className="mt-1.5 text-[13px] text-muted-foreground">
                          Will post as: {normalizeHashtags(hashtags).map((t) => `#${t}`).join(' ')}
                        </p>
                      )}
                    </div>
                  </>
                )}
              </>
            )}
          </div>

          {/* ── Instagram ────────────────────────────────────────── */}
          <div className="space-y-5 border-t border-border pt-5">
            <h2 className="text-[14px] font-semibold">Instagram</h2>
            <p className="text-[13px] leading-relaxed text-amber-600">{INSTAGRAM_PUBLISH_GATE_NOTE}</p>
            {instagramAccounts.length === 0 ? (
              <p className="text-[13px] text-muted-foreground">
                No Instagram account connected — connect one in Settings to post Reels.
              </p>
            ) : (
              <>
                <div>
                  <label htmlFor="publish-instagram" className="mb-1.5 block text-[13px] font-medium">Instagram account</label>
                  <select
                    id="publish-instagram"
                    value={instagramAccountId}
                    onChange={(e) => setInstagramAccountId(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">Don&apos;t post to Instagram</option>
                    {instagramAccounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.username ? `@${a.username}` : (a.name ?? 'Instagram account')}{a.is_paused ? ' (paused)' : ''}
                      </option>
                    ))}
                  </select>
                  {pausedSelectedInstagramAccount && (
                    <p className="mt-1.5 text-[13px] text-amber-600">
                      This account is paused by the safety circuit breaker. Publishing will wait until the pause lifts.
                    </p>
                  )}
                </div>
                {instagramAccountId !== '' && (
                  <>
                    <div>
                      <label htmlFor="publish-instagram-caption" className="mb-1.5 block text-[13px] font-medium">Caption</label>
                      <textarea
                        id="publish-instagram-caption"
                        value={instagramCaption}
                        maxLength={MAX_INSTAGRAM_CAPTION_CHARS}
                        onChange={(e) => setInstagramCaption(e.target.value)}
                        placeholder="Caption for the Reel"
                        rows={4}
                        className={cn(inputClass, 'resize-y')}
                      />
                      <p className="mt-1 text-[12px] text-muted-foreground">
                        {buildInstagramCaption(instagramCaption, normalizeHashtags(instagramHashtags)).length}/{MAX_INSTAGRAM_CAPTION_CHARS} with hashtags
                      </p>
                    </div>
                    <div>
                      <label htmlFor="publish-instagram-hashtags" className="mb-1.5 block text-[13px] font-medium">Hashtags</label>
                      <input
                        id="publish-instagram-hashtags"
                        type="text"
                        value={instagramHashtags}
                        onChange={(e) => setInstagramHashtags(e.target.value)}
                        placeholder="travel, food, tech (commas or spaces — the # is added for you)"
                        className={inputClass}
                      />
                      {normalizeHashtags(instagramHashtags).length > 0 && (
                        <p className="mt-1.5 text-[13px] text-muted-foreground">
                          Will post as: {normalizeHashtags(instagramHashtags).map((t) => `#${t}`).join(' ')}
                        </p>
                      )}
                    </div>
                    <p className="text-[13px] leading-relaxed text-muted-foreground">{INSTAGRAM_MANUAL_STEPS_NOTE}</p>
                  </>
                )}
              </>
            )}
          </div>

          {/* ── YouTube ──────────────────────────────────────────── */}
          <div className="space-y-5 border-t border-border pt-5">
            <h2 className="text-[14px] font-semibold">YouTube</h2>
            {youtubeAccounts.length === 0 ? (
              <>
                <p className="text-[13px] text-muted-foreground">
                  No YouTube channel connected — connect one to post videos and Shorts.
                </p>
                <button type="button" onClick={onConnectYouTube} className={secondaryButtonClass}>
                  Connect YouTube channel
                </button>
                {youtubeConnectError && <p className="text-[13px] text-red-600">{youtubeConnectError}</p>}
              </>
            ) : (
              <>
                <div>
                  <label htmlFor="publish-youtube" className="mb-1.5 block text-[13px] font-medium\">YouTube channel</label>
                  <select
                    id="publish-youtube"
                    value={youtubeAccountId}
                    onChange={(e) => setYoutubeAccountId(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">Don&apos;t post to YouTube</option>
                    {youtubeAccounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.display_name ?? 'YouTube channel'}
                      </option>
                    ))}
                  </select>
                </div>
                {youtubeAccountId !== '' && (
                  <>
                    <div>
                      <label htmlFor="publish-youtube-description" className="mb-1.5 block text-[13px] font-medium\">Description</label>
                      <textarea
                        id="publish-youtube-description"
                        value={youtubeDescription}
                        maxLength={MAX_YOUTUBE_DESCRIPTION_CHARS}
                        onChange={(e) => setYoutubeDescription(e.target.value)}
                        placeholder="What is this video about?"
                        rows={4}
                        className={cn(inputClass, 'resize-y')}
                      />
                      <p className="mt-1 text-[12px] text-muted-foreground">
                        {youtubeDescription.length}/{MAX_YOUTUBE_DESCRIPTION_CHARS} — the title above is used for YouTube too (max {MAX_YOUTUBE_TITLE_CHARS} chars).
                      </p>
                    </div>
                    <div>
                      <label htmlFor="publish-youtube-tags" className="mb-1.5 block text-[13px] font-medium\">Tags</label>
                      <input
                        id="publish-youtube-tags"
                        type="text"
                        value={youtubeTags}
                        onChange={(e) => setYoutubeTags(e.target.value)}
                        placeholder="travel, food, tech (commas or spaces)"
                        className={inputClass}
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <div>
                        <label htmlFor="publish-youtube-category" className="mb-1.5 block text-[13px] font-medium\">Category</label>
                        <select
                          id="publish-youtube-category"
                          value={youtubeCategoryId}
                          onChange={(e) => setYoutubeCategoryId(e.target.value)}
                          className={inputClass}
                        >
                          {YOUTUBE_CATEGORIES.map((c) => (
                            <option key={c.id} value={c.id}>{c.label}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="publish-youtube-privacy" className="mb-1.5 block text-[13px] font-medium\">Visibility</label>
                        <select
                          id="publish-youtube-privacy"
                          value={youtubePrivacy}
                          onChange={(e) => setYoutubePrivacy(e.target.value as 'public' | 'unlisted' | 'private')}
                          className={inputClass}
                        >
                          <option value="public">Public</option>
                          <option value="unlisted">Unlisted</option>
                          <option value="private">Private</option>
                        </select>
                      </div>
                    </div>
                    <p className="text-[13px] leading-relaxed text-muted-foreground\">
                      Vertical videos up to 60 seconds post as Shorts (YouTube detects this from the video — #Shorts is added to the description for you). Limit: {YOUTUBE_DAILY_UPLOADS_PER_USER} YouTube uploads a day per user, because the 100/day app quota is shared.
                    </p>
                  </>
                )}
              </>
            )}
          </div>

          {/* ── LinkedIn ─────────────────────────────────────────── */}
          <div className="space-y-5 border-t border-border pt-5">
            <h2 className="text-[14px] font-semibold">LinkedIn</h2>
            {linkedinAccounts.length === 0 ? (
              <>
                <p className="text-[13px] text-muted-foreground">
                  No LinkedIn account connected — connect your personal profile to post videos there. Company Pages are not supported.
                </p>
                <button type="button" onClick={onConnectLinkedIn} className={secondaryButtonClass}>
                  Connect LinkedIn profile
                </button>
                {linkedinConnectError && <p className="text-[13px] text-red-600">{linkedinConnectError}</p>}
              </>
            ) : (
              <>
                <div>
                  <label htmlFor="publish-linkedin" className="mb-1.5 block text-[13px] font-medium">LinkedIn profile</label>
                  <select
                    id="publish-linkedin"
                    value={linkedinAccountId}
                    onChange={(e) => setLinkedinAccountId(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">Don&apos;t post to LinkedIn</option>
                    {linkedinAccounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.display_name ?? 'LinkedIn profile'}
                      </option>
                    ))}
                  </select>
                </div>
                {linkedinAccountId !== '' && (
                  <>
                    <div>
                      <label htmlFor="publish-linkedin-commentary" className="mb-1.5 block text-[13px] font-medium">Post text</label>
                      <textarea
                        id="publish-linkedin-commentary"
                        value={linkedinCommentary}
                        maxLength={MAX_LINKEDIN_COMMENTARY_CHARS}
                        onChange={(e) => setLinkedinCommentary(e.target.value)}
                        placeholder="What is this video about?"
                        rows={4}
                        className={cn(inputClass, 'resize-y')}
                      />
                      <p className="mt-1 text-[12px] text-muted-foreground">
                        {linkedinCommentary.length}/{MAX_LINKEDIN_COMMENTARY_CHARS} — the title above is used for the video too.
                      </p>
                    </div>
                    <div>
                      <label htmlFor="publish-linkedin-hashtags" className="mb-1.5 block text-[13px] font-medium">Hashtags</label>
                      <input
                        id="publish-linkedin-hashtags"
                        type="text"
                        value={linkedinHashtags}
                        onChange={(e) => setLinkedinHashtags(e.target.value)}
                        placeholder="travel, food, tech (commas or spaces — the # is added for you)"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="publish-linkedin-visibility" className="mb-1.5 block text-[13px] font-medium">Who can see it</label>
                      <select
                        id="publish-linkedin-visibility"
                        value={linkedinVisibility}
                        onChange={(e) => setLinkedinVisibility(e.target.value as 'PUBLIC' | 'CONNECTIONS')}
                        className={inputClass}
                      >
                        <option value="PUBLIC">Anyone (public)</option>
                        <option value="CONNECTIONS">Connections only</option>
                      </select>
                    </div>
                    <p className="text-[13px] leading-relaxed text-muted-foreground">
                      Posts to your personal profile only. LinkedIn access lasts 60 days — when it expires, reconnect here and retry.
                    </p>
                  </>
                )}
              </>
            )}
          </div>

          {formError && <p className="text-[13px] text-red-600\">{formError}</p>}

          <div className="flex items-center gap-3">
            <button type="button" onClick={onPublish} disabled={!canPublish} className={primaryButtonClass}>
              {busy ? 'Publishing…' : publishLabel}
            </button>
            <p className="text-[12px] text-muted-foreground\">
              Pick at least one platform.
            </p>
          </div>
        </div>
      )}

      <div className="space-y-4">
        <h2 className="text-[15px] font-semibold">Your posts</h2>
        {draftsQuery.isPending ? (
          <p className="text-sm text-muted-foreground">Loading posts…</p>
        ) : drafts.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing published yet. Your first post will show up here with its status.</p>
        ) : (
          drafts.map(({ draft, targets }) => (
            <div key={draft.id} className="rounded-xl border border-border bg-card p-5 space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-[15px] font-semibold">{draft.title}</h3>
                <span className="text-[12px] text-muted-foreground">
                  {new Date(draft.created_at).toLocaleString()} · {formatBytes(draft.file_size_bytes)}
                  {draft.duration_sec ? ` · ${formatDuration(draft.duration_sec)}` : ''}
                </span>
              </div>
              {targets.map((target) => (
                <TargetStatus
                  key={target.id}
                  target={target}
                  retrying={retryingDraftId === draft.id}
                  onRetry={() => onRetry(draft.id)}
                />
              ))}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
