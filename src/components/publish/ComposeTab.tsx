'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useWorkspace } from '@/components/workspace/WorkspaceProvider';
import {
  sendWorkspaceRequest,
  workspaceRequestScopeFromSelection,
} from '@/lib/tenancy/clientRequest';
import { createBrowserClient } from '@/lib/supabase/clients';
import {
  useFacebookPageOptions,
  useInstagramAccountOptions,
  usePinterestBoards,
  usePublishAccounts,
  usePublishMedia,
  useRedditFlair,
  type PublishMediaItem,
} from '@/hooks/usePublish';
import {
  CROSS_POST_BUCKET,
  CROSS_POST_IMAGE_BUCKET,
  DEFAULT_YOUTUBE_CATEGORY_ID,
  MAX_BLUESKY_TEXT_GRAPHEMES,
  MAX_DISCORD_TEXT_CHARS,
  MAX_FACEBOOK_DESCRIPTION_CHARS,
  MAX_FACEBOOK_TITLE_CHARS,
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
  MAX_WORDPRESS_TITLE_CHARS,
  MAX_YOUTUBE_DESCRIPTION_CHARS,
  MAX_YOUTUBE_TITLE_CHARS,
  YOUTUBE_CATEGORIES,
  buildInstagramCaption,
  crossPostStoragePath,
  graphemeLength,
  isScheduleBeyondMediaRetention,
  normalizeHashtags,
  validateBlueskyFields,
  validateDiscordFields,
  validateImageFile,
  validateMastodonFields,
  validatePinterestFields,
  validateRedditFields,
  validateTelegramFields,
  validateThreadsFields,
  validateTikTokFields,
  validateVideoFile,
  validateWordPressFields,
  mediaLimitHint,
  validateMediaForPlatforms,
  type MediaMeta,
} from '@/lib/publish/fields';
import { platformDef } from '@/lib/publish/platforms';
import { cn } from '@/lib/utils';
import { PlatformPreview } from '@/components/publish/PlatformPreview';
import { previewTextFor } from '@/lib/publish/preview';
import { inputClass, primaryButtonClass, secondaryButtonClass } from './publishStyles';
import { PlatformSelector } from './PlatformSelector';

type PostKind = 'video' | 'image' | 'text';
type Overrides = Record<string, Record<string, unknown>>;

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

function readImageMetadata(file: File): Promise<{ width: number | null; height: number | null }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    const done = (value: { width: number | null; height: number | null }) => {
      URL.revokeObjectURL(url);
      resolve(value);
    };
    const timer = setTimeout(() => done({ width: null, height: null }), 10_000);
    img.onload = () => {
      clearTimeout(timer);
      done({ width: img.naturalWidth || null, height: img.naturalHeight || null });
    };
    img.onerror = () => {
      clearTimeout(timer);
      done({ width: null, height: null });
    };
    img.src = url;
  });
}

function textLimitFor(platform: string, hasMedia: boolean): number | null {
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

function countChars(platform: string, text: string): number {
  return platform === 'bluesky' ? graphemeLength(text) : text.length;
}

export function ComposeTab() {
  const queryClient = useQueryClient();
  const { workspaceRuntimeEnabled, selectedWorkspaceId } = useWorkspace();
  const requestScope = workspaceRequestScopeFromSelection({
    workspaceRuntimeEnabled,
    selectedWorkspaceId,
  });
  const pagesQuery = useFacebookPageOptions();
  const instagramQuery = useInstagramAccountOptions();
  const accountsQuery = usePublishAccounts();
  const mediaQuery = usePublishMedia();

  const [postKind, setPostKind] = useState<PostKind>('video');
  const [title, setTitle] = useState('');
  const [globalCaption, setGlobalCaption] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [libraryPick, setLibraryPick] = useState<PublishMediaItem | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [accountByPlatform, setAccountByPlatform] = useState<Record<string, string>>({});
  const [overrides, setOverrides] = useState<Overrides>({});
  const [scheduleValue, setScheduleValue] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // P1-9: draft autosave — the server-side 'draft' row this composer
  // is editing (null until the first save), its status, and the
  // restore guard so the mount fetch runs exactly once.
  const [draftId, setDraftId] = useState<string | null>(null);
  const [autosaveNote, setAutosaveNote] = useState<string | null>(null);
  const restoreTriedRef = useRef(false);
  const lastSavedRef = useRef<{ title: string; caption: string } | null>(null);
  const draftStoragePathRef = useRef<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  // P1-11: metadata of the picked file (dimensions/duration) for
  // per-platform media validation. Library picks only know size.
  const [mediaMeta, setMediaMeta] = useState<MediaMeta>({
    sizeBytes: null,
    durationSec: null,
    width: null,
    height: null,
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const pages = pagesQuery.data ?? [];
  const instagramAccounts = instagramQuery.data ?? [];
  const socialAccounts = accountsQuery.data ?? [];
  const mediaItems = mediaQuery.data ?? [];

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const hasMedia = postKind !== 'text';
  const mediaThumb = previewUrl ?? libraryPick?.publicUrl ?? null;

  const eff = useCallback(
    (platform: string, key: string, fallback: string): string => {
      const v = overrides[platform]?.[key];
      return typeof v === 'string' ? v : fallback;
    },
    [overrides]
  );
  const effBool = useCallback(
    (platform: string, key: string, fallback: boolean): boolean => {
      const v = overrides[platform]?.[key];
      return typeof v === 'boolean' ? v : fallback;
    },
    [overrides]
  );
  const setOverride = useCallback((platform: string, key: string, value: unknown) => {
    setOverrides((prev) => ({ ...prev, [platform]: { ...(prev[platform] ?? {}), [key]: value } }));
  }, []);

  const accountOptions = useCallback(
    (platform: string): { id: string; label: string }[] => {
      if (platform === 'facebook') return pages.map((p) => ({ id: p.id, label: p.name }));
      if (platform === 'instagram')
        return instagramAccounts.map((a) => ({
          id: a.id,
          label: a.username ? `@${a.username}` : (a.name ?? 'Instagram account'),
        }));
      return socialAccounts
        .filter((a) => a.platform === platform && a.is_active)
        .map((a) => ({ id: a.id, label: a.display_name ?? a.platform_user_id }));
    },
    [pages, instagramAccounts, socialAccounts]
  );

  /** P1-10: the selected account's label + avatar for the preview card. */
  const previewAccountFor = useCallback(
    (platform: string): { label: string | null; avatarUrl: string | null } => {
      const id = accountByPlatform[platform];
      if (!id) return { label: null, avatarUrl: null };
      if (platform === 'facebook') {
        const page = pages.find((pg) => pg.id === id);
        return { label: page?.name ?? null, avatarUrl: page?.profile_picture_url ?? null };
      }
      if (platform === 'instagram') {
        const acc = instagramAccounts.find((a) => a.id === id);
        return {
          label: acc?.username ? `@${acc.username}` : (acc?.name ?? null),
          avatarUrl: acc?.profile_picture_url ?? null,
        };
      }
      const acc = socialAccounts.find((a) => a.id === id);
      return { label: acc?.display_name ?? acc?.platform_user_id ?? null, avatarUrl: acc?.avatar_url ?? null };
    },
    [accountByPlatform, pages, instagramAccounts, socialAccounts]
  );

  const onTogglePlatform = useCallback((platformId: string) => {
    setSelected((prev) =>
      prev.includes(platformId) ? prev.filter((p) => p !== platformId) : [...prev, platformId]
    );
  }, []);

  const onPickFile = useCallback(
    (picked: File | null) => {
      setFormError(null);
      setLibraryPick(null);
      if (!picked) {
        setFile(null);
        setFileError(null);
        setMediaMeta({ sizeBytes: null, durationSec: null, width: null, height: null });
        return;
      }
      const error =
        postKind === 'image'
          ? validateImageFile({ size: picked.size, type: picked.type, name: picked.name })
          : validateVideoFile({ size: picked.size, type: picked.type, name: picked.name });
      if (error) {
        setFile(null);
        setFileError(error);
        return;
      }
      setFile(picked);
      setFileError(null);
      setMediaMeta({ sizeBytes: picked.size, durationSec: null, width: null, height: null });
      if (postKind === 'video') {
        void readVideoMetadata(picked).then((meta) =>
          setMediaMeta({ sizeBytes: picked.size, ...meta })
        );
      } else {
        void readImageMetadata(picked).then((meta) =>
          setMediaMeta({ sizeBytes: picked.size, durationSec: null, ...meta })
        );
      }
    },
    [postKind]
  );

  const onPickLibrary = useCallback((item: PublishMediaItem | null) => {
    setFile(null);
    setFileError(null);
    setLibraryPick(item);
    setMediaMeta({
      sizeBytes: item?.sizeBytes ?? null,
      durationSec: null,
      width: null,
      height: null,
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  /** Per-platform fields for the POST body, from overrides + global caption. */
  const buildTargetFields = useCallback(
    (platform: string): Record<string, unknown> => {
      const text = eff(platform, 'text', globalCaption);
      const pTitle = eff(platform, 'title', title.trim());
      const tags = normalizeHashtags(eff(platform, 'hashtags', ''));
      switch (platform) {
        case 'facebook':
          return { title: pTitle, description: text, hashtags: tags };
        case 'instagram':
          return { caption: text, hashtags: tags };
        case 'youtube':
          return {
            title: pTitle,
            description: text,
            tags,
            categoryId: eff(platform, 'categoryId', DEFAULT_YOUTUBE_CATEGORY_ID),
            privacy: eff(platform, 'privacy', 'public'),
          };
        case 'linkedin':
          return {
            title: pTitle,
            commentary: text,
            hashtags: tags,
            visibility: eff(platform, 'visibility', 'PUBLIC'),
          };
        case 'telegram': {
          const fields: Record<string, unknown> = { text };
          const chatId = eff(platform, 'chatId', '');
          if (chatId.trim()) fields.chatId = chatId.trim();
          return fields;
        }
        case 'bluesky':
          return { text };
        case 'mastodon':
          return {
            text,
            visibility: eff(platform, 'visibility', 'public'),
            spoilerText: eff(platform, 'spoilerText', ''),
          };
        case 'discord':
          return { text };
        case 'wordpress': {
          const categories = eff(platform, 'categories', '')
            .split(/[\s,]+/)
            .map((c) => Number(c))
            .filter((n) => Number.isFinite(n) && n > 0);
          return {
            title: pTitle,
            content: eff(platform, 'content', globalCaption),
            status: eff(platform, 'status', 'publish'),
            categories,
            tags: eff(platform, 'tags', '')
              .split(/[\s,]+/)
              .map((t) => t.trim())
              .filter(Boolean),
          };
        }
        case 'tiktok':
          return {
            title: pTitle,
            privacyLevel: eff(platform, 'privacyLevel', 'PUBLIC_TO_EVERYONE'),
            disableDuet: effBool(platform, 'disableDuet', false),
            disableStitch: effBool(platform, 'disableStitch', false),
            disableComment: effBool(platform, 'disableComment', false),
          };
        case 'threads':
          return { text };
        case 'pinterest':
          return {
            title: pTitle,
            description: text,
            boardId: eff(platform, 'boardId', ''),
            link: eff(platform, 'link', ''),
            altText: eff(platform, 'altText', ''),
          };
        case 'reddit':
          return {
            title: pTitle,
            subreddit: eff(platform, 'subreddit', ''),
            kind: eff(platform, 'kind', 'self'),
            text,
            url: eff(platform, 'url', ''),
            flairId: eff(platform, 'flairId', ''),
            flairText: eff(platform, 'flairText', ''),
            nsfw: effBool(platform, 'nsfw', false),
            spoiler: effBool(platform, 'spoiler', false),
          };
        default:
          return { text };
      }
    },
    [eff, effBool, globalCaption, title]
  );

  /** P1-9: saves the composer as a server-side 'draft' row (POST on
   * first save, PATCH after). Returns the draft id or null. */
  const saveDraftNow = useCallback(async (): Promise<string | null> => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return null;
    if (lastSavedRef.current?.title === trimmedTitle && lastSavedRef.current?.caption === globalCaption) {
      return draftId;
    }
    setAutosaveNote('Saving draft…');
    try {
      if (draftId) {
        await sendWorkspaceRequest(requestScope, `/publish/${draftId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: trimmedTitle, globalCaption }),
        });
      } else {
        const res = await sendWorkspaceRequest<{ draft: { id: string } }>(requestScope, '/publish', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            saveDraft: true,
            title: trimmedTitle,
            postKind,
            globalCaption,
            ...(libraryPick ? { storagePath: libraryPick.path, fileSizeBytes: libraryPick.sizeBytes } : {}),
          }),
        });
        setDraftId(res.draft.id);
        lastSavedRef.current = { title: trimmedTitle, caption: globalCaption };
        setAutosaveNote(`Draft saved ${new Date().toLocaleTimeString()}`);
        return res.draft.id;
      }
      lastSavedRef.current = { title: trimmedTitle, caption: globalCaption };
      setAutosaveNote(`Draft saved ${new Date().toLocaleTimeString()}`);
      return draftId;
    } catch (err) {
      setAutosaveNote(err instanceof Error ? `Draft not saved: ${err.message}` : 'Draft not saved.');
      return null;
    }
  }, [title, globalCaption, postKind, libraryPick, draftId, requestScope]);

  /** P1-9: discards the autosaved draft row (if any) and clears the composer. */
  const onDiscardDraft = useCallback(async () => {
    setFormError(null);
    setSuccess(null);
    if (draftId) {
      try {
        await sendWorkspaceRequest(requestScope, `/publish/${draftId}`, { method: 'DELETE' });
      } catch {
        // Discard is best-effort server-side; the composer still clears.
      }
    }
    setDraftId(null);
    lastSavedRef.current = null;
    setAutosaveNote(null);
    setTitle('');
    setGlobalCaption('');
    setFile(null);
    setLibraryPick(null);
    setSelected([]);
    setAccountByPlatform({});
    setOverrides({});
    setScheduleValue('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, [draftId, requestScope]);

  // P1-9: restore the newest 'draft' row on mount, into a fresh composer.
  useEffect(() => {
    if (restoreTriedRef.current) return;
    restoreTriedRef.current = true;
    (async () => {
      try {
        const res = await sendWorkspaceRequest<{ drafts: { draft: Record<string, unknown> }[] }>(
          requestScope,
          '/publish?status=draft&limit=1'
        );
        const row = res.drafts[0]?.draft;
        if (!row || typeof row['id'] !== 'string') return;
        setDraftId(row['id']);
        if (typeof row['title'] === 'string') setTitle(row['title']);
        if (typeof row['global_caption'] === 'string') setGlobalCaption(row['global_caption']);
        if (row['post_kind'] === 'video' || row['post_kind'] === 'image' || row['post_kind'] === 'text') {
          setPostKind(row['post_kind']);
        }
        draftStoragePathRef.current = typeof row['storage_path'] === 'string' ? row['storage_path'] : null;
        lastSavedRef.current = {
          title: typeof row['title'] === 'string' ? row['title'] : '',
          caption: typeof row['global_caption'] === 'string' ? row['global_caption'] : '',
        };
        setAutosaveNote('Restored your saved draft.');
      } catch {
        // No saved draft (or it could not load) — start fresh.
      }
    })();
  }, [requestScope]);

  // P1-9: restore the draft's media from the library once it loads.
  useEffect(() => {
    if (!draftId || libraryPick || file) return;
    const match = mediaItems.find((m) => m.path === draftStoragePathRef.current);
    if (match) setLibraryPick(match);
  }, [draftId, libraryPick, file, mediaItems]);

  // P1-9: autosave 2 s after the user stops typing (title/caption).
  useEffect(() => {
    if (!title.trim()) return;
    const timer = setTimeout(() => {
      void saveDraftNow();
    }, 2000);
    return () => clearTimeout(timer);
  }, [title, globalCaption, saveDraftNow]);

  // P1-11: per-platform media validation for the picked file, re-run
  // whenever the selection or the file metadata changes.
  const mediaErrors = useMemo(
    () => validateMediaForPlatforms(selected, postKind, mediaMeta),
    [selected, postKind, mediaMeta]
  );
  const mediaHint = useMemo(() => mediaLimitHint(selected, postKind), [selected, postKind]);

  /** Client-side validation mirroring the API validators. Returns the
   * first error message, or null when the form is valid. */
  const validateForm = useCallback((): { errors: Record<string, string>; general: string | null } => {
    const errors: Record<string, string> = {};
    for (const [platform, problems] of Object.entries(mediaErrors)) {
      errors[platform] = problems.join(' ');
    }
    if (!title.trim()) return { errors, general: 'Title is required.' };
    if (selected.length === 0) return { errors, general: 'Pick at least one platform.' };
    if (postKind !== 'text' && !file && !libraryPick) {
      return { errors, general: postKind === 'image' ? 'Choose an image to post.' : 'Choose a video to post.' };
    }
    for (const platform of selected) {
      const accountId = accountByPlatform[platform];
      if (!accountId) {
        errors[platform] = `Choose a connected ${platformDef(platform)?.name ?? platform} account below, or connect one in the Accounts tab.`;
        continue;
      }
      const fields = buildTargetFields(platform);
      const text = typeof fields.text === 'string' ? fields.text : '';
      const pTitle = typeof fields.title === 'string' ? fields.title : title.trim();
      switch (platform) {
        case 'telegram': {
          const e = validateTelegramFields({ text, hasMedia });
          if (e.text) errors[platform] = e.text;
          break;
        }
        case 'bluesky': {
          const e = validateBlueskyFields({ text });
          if (e.text) errors[platform] = e.text;
          break;
        }
        case 'mastodon': {
          const e = validateMastodonFields({
            text,
            visibility: String(fields.visibility ?? 'public'),
            spoilerText: String(fields.spoilerText ?? ''),
          });
          if (e.text) errors[platform] = e.text;
          else if (e.spoilerText) errors[platform] = e.spoilerText;
          break;
        }
        case 'discord': {
          const e = validateDiscordFields({ text });
          if (e.text) errors[platform] = e.text;
          break;
        }
        case 'wordpress': {
          const e = validateWordPressFields({
            title: pTitle,
            content: String(fields.content ?? ''),
            status: String(fields.status ?? 'publish'),
          });
          if (e.title) errors[platform] = e.title;
          else if (e.content) errors[platform] = e.content;
          break;
        }
        case 'tiktok': {
          const e = validateTikTokFields({ title: pTitle, privacyLevel: String(fields.privacyLevel ?? '') });
          if (e.title) errors[platform] = e.title;
          else if (e.privacyLevel) errors[platform] = e.privacyLevel;
          break;
        }
        case 'threads': {
          const e = validateThreadsFields({ text });
          if (e.text) errors[platform] = e.text;
          break;
        }
        case 'pinterest': {
          const e = validatePinterestFields({
            title: pTitle,
            description: text,
            boardId: String(fields.boardId ?? ''),
            link: String(fields.link ?? ''),
          });
          if (e.title) errors[platform] = e.title;
          else if (e.description) errors[platform] = e.description;
          else if (e.boardId) errors[platform] = e.boardId;
          else if (e.link) errors[platform] = e.link;
          break;
        }
        case 'reddit': {
          const e = validateRedditFields({
            title: pTitle,
            subreddit: String(fields.subreddit ?? ''),
            kind: String(fields.kind ?? 'self'),
            text,
            url: String(fields.url ?? ''),
          });
          if (e.title) errors[platform] = e.title;
          else if (e.subreddit) errors[platform] = e.subreddit;
          else if (e.text) errors[platform] = e.text;
          else if (e.url) errors[platform] = e.url;
          break;
        }
        default:
          break;
      }
      if (errors[platform]) continue;
      const limit = textLimitFor(platform, hasMedia);
      if (limit !== null && countChars(platform, text) > limit) {
        errors[platform] = `Text is ${countChars(platform, text)} characters — the limit for ${platformDef(platform)?.name ?? platform} is ${limit}.`;
      }
      if ((platform === 'facebook' || platform === 'youtube' || platform === 'linkedin') && !pTitle) {
        errors[platform] = 'Title is required.';
      }
      if (platform === 'youtube' && pTitle.length > MAX_YOUTUBE_TITLE_CHARS) {
        errors[platform] = `YouTube titles must be ${MAX_YOUTUBE_TITLE_CHARS} characters or fewer.`;
      }
      if (platform === 'instagram') {
        const combined = buildInstagramCaption(text, normalizeHashtags(eff(platform, 'hashtags', '')));
        if (combined.length > MAX_INSTAGRAM_CAPTION_CHARS) {
          errors[platform] = `Caption with hashtags must be ${MAX_INSTAGRAM_CAPTION_CHARS} characters or fewer.`;
        }
      }
    }
    return { errors, general: null };
  }, [title, selected, postKind, file, libraryPick, accountByPlatform, buildTargetFields, hasMedia, eff, mediaErrors]);

  const onSubmit = useCallback(
    async (schedule: boolean) => {
      if (busy) return;
      setFormError(null);
      setSuccess(null);
      let scheduledAtIso: string | null = null;
      if (schedule) {
        if (!scheduleValue) {
          setFormError('Pick a date and time to schedule this post.');
          return;
        }
        const parsed = new Date(scheduleValue);
        if (Number.isNaN(parsed.getTime())) {
          setFormError('Scheduled time is not a valid date.');
          return;
        }
        if (parsed.getTime() <= Date.now()) {
          setFormError('Scheduled time must be in the future.');
          return;
        }
        if (parsed.getTime() - Date.now() > 30 * 24 * 60 * 60 * 1000) {
          setFormError('Scheduled time must be within 30 days.');
          return;
        }
        scheduledAtIso = parsed.toISOString();
      }
      const { errors, general } = validateForm();
      setFieldErrors(errors);
      if (general) {
        setFormError(general);
        return;
      }
      if (Object.keys(errors).length > 0) {
        setFormError('Fix the errors on the platforms below and try again.');
        return;
      }
      setBusy(true);
      const supabase = createBrowserClient();
      let storagePath: string | null = null;
      let uploadedBucket: string | null = null;
      try {
        let fileSizeBytes = 0;
        let meta: { durationSec: number | null; width: number | null; height: number | null } = {
          durationSec: null,
          width: null,
          height: null,
        };
        if (file) {
          const { data: { session } } = await supabase.auth.getSession();
          const userId = session?.user?.id;
          if (!userId) throw new Error('Your session expired. Sign in again and try once more.');
          const draftId = crypto.randomUUID();
          storagePath = crossPostStoragePath(userId, draftId, file.name);
          uploadedBucket = postKind === 'image' ? CROSS_POST_IMAGE_BUCKET : CROSS_POST_BUCKET;
          if (postKind === 'video') meta = await readVideoMetadata(file);
          const { error: uploadError } = await supabase.storage
            .from(uploadedBucket)
            .upload(storagePath, file, { contentType: file.type || (postKind === 'image' ? 'image/jpeg' : 'video/mp4'), upsert: false });
          if (uploadError) throw new Error(`Upload failed: ${uploadError.message}`);
          fileSizeBytes = file.size;
        } else if (libraryPick) {
          storagePath = libraryPick.path;
          if (!libraryPick.sizeBytes) throw new Error('The picked library file has no recorded size — upload it again.');
          fileSizeBytes = libraryPick.sizeBytes;
        }
        const targets = selected.map((platform) => ({
          platform,
          accountId: accountByPlatform[platform] as string,
          fields: buildTargetFields(platform),
        }));
        const body: Record<string, unknown> = {
          title: title.trim(),
          postKind,
          globalCaption,
          targets,
        };
        if (storagePath) {
          body.storagePath = storagePath;
          body.fileSizeBytes = fileSizeBytes;
        }
        if (postKind === 'video') {
          body.durationSec = meta.durationSec;
          body.width = meta.width;
          body.height = meta.height;
        }
        if (scheduledAtIso) body.scheduledAt = scheduledAtIso;
        await sendWorkspaceRequest(requestScope, '/publish', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        setSuccess(
          scheduledAtIso
            ? `Scheduled for ${new Date(scheduledAtIso).toLocaleString()}. Platforms publish one by one from that time (about one a minute), so a multi-platform post takes a few minutes to finish — watch its status in the Posts tab.`
            : 'Post created — publishing now. Platforms publish one by one (about one a minute), so watch its status in the Posts tab.'
        );
        // P1-9: publishing supersedes the autosaved draft — remove it
        // so it does not linger as a stale 'draft' row.
        if (draftId) {
          await sendWorkspaceRequest(requestScope, `/publish/${draftId}`, { method: 'DELETE' }).catch(
            () => undefined
          );
          setDraftId(null);
          lastSavedRef.current = null;
          setAutosaveNote(null);
        }
        setTitle('');
        setGlobalCaption('');
        setFile(null);
        setLibraryPick(null);
        setSelected([]);
        setAccountByPlatform({});
        setOverrides({});
        setScheduleValue('');
        if (fileInputRef.current) fileInputRef.current.value = '';
        await queryClient.invalidateQueries({ queryKey: ['publish-drafts'] });
        await queryClient.invalidateQueries({ queryKey: ['publish-drafts-paged'] });
        await queryClient.invalidateQueries({ queryKey: ['publish-activity'] });
      } catch (err) {
        if (storagePath && uploadedBucket) {
          await supabase.storage.from(uploadedBucket).remove([storagePath]).catch(() => undefined);
        }
        setFormError(err instanceof Error ? err.message : 'Publishing failed. Try again.');
      } finally {
        setBusy(false);
      }
    },
    [busy, scheduleValue, validateForm, file, libraryPick, postKind, selected, accountByPlatform, buildTargetFields, title, globalCaption, requestScope, queryClient, draftId]
  );

  const nowLocal = useMemo(() => {
    const d = new Date(Date.now() - new Date().getTimezoneOffset() * 60000);
    return d.toISOString().slice(0, 16);
  }, []);
  const maxLocal = useMemo(() => {
    const d = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000 - new Date().getTimezoneOffset() * 60000);
    return d.toISOString().slice(0, 16);
  }, []);

  const accountsLoading = pagesQuery.isPending || instagramQuery.isPending || accountsQuery.isPending;

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-card p-6 space-y-5">
        <div>
          <h2 className="text-[15px] font-semibold">Compose</h2>
          <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
            Write once, then tailor each platform below. Text you leave blank on a platform uses the
            global caption.
          </p>
        </div>

        <div>
          <span className="mb-1.5 block text-[13px] font-medium">Post kind</span>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Post kind">
            {(['video', 'image', 'text'] as PostKind[]).map((kind) => (
              <button
                key={kind}
                type="button"
                onClick={() => {
                  setPostKind(kind);
                  setFile(null);
                  setFileError(null);
                  setLibraryPick(null);
                  setMediaMeta({ sizeBytes: null, durationSec: null, width: null, height: null });
                  if (fileInputRef.current) fileInputRef.current.value = '';
                }}
                className={cn(
                  'h-9 rounded-lg border px-4 text-sm font-medium',
                  postKind === kind
                    ? 'border-foreground bg-foreground text-background'
                    : 'border-border bg-background text-foreground'
                )}
              >
                {kind === 'video' ? 'Video' : kind === 'image' ? 'Image' : 'Text'}
              </button>
            ))}
          </div>
        </div>

        {postKind !== 'text' && (
          <div>
            <label htmlFor="compose-media" className="mb-1.5 block text-[13px] font-medium">
              {postKind === 'image' ? 'Image' : 'Video'}
            </label>
            <input
              ref={fileInputRef}
              id="compose-media"
              type="file"
              accept={postKind === 'image' ? 'image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif' : 'video/mp4,video/quicktime,video/webm,video/x-msvideo,.mp4,.mov,.webm,.avi'}
              onChange={(e) => onPickFile(e.target.files?.[0] ?? null)}
              className="block w-full text-sm text-muted-foreground file:mr-3 file:rounded-lg file:border file:border-border file:bg-background file:px-3 file:py-2 file:text-[13px] file:font-medium file:text-foreground"
            />
            <p className="mt-1.5 text-[13px] text-muted-foreground">
              {postKind === 'image'
                ? 'JPG, PNG, WebP or GIF — up to 50 MB.'
                : 'MP4, MOV, WebM or AVI — up to 50 MB. The video is deleted automatically 7 days after publishing.'}
              {mediaHint && ` ${mediaHint}`}
            </p>
            {Object.entries(mediaErrors).map(([platform, problems]) => (
              <p key={platform} className="mt-1.5 text-[13px] leading-relaxed text-red-600">
                {platformDef(platform)?.name ?? platform}: {problems.join(' ')}
              </p>
            ))}
            {file && (
              <p className="mt-1.5 text-[13px] text-foreground">
                {file.name} · {(file.size / 1_048_576).toFixed(1)} MB
              </p>
            )}
            {fileError && <p className="mt-1.5 text-[13px] text-red-600">{fileError}</p>}
            <div className="mt-3">
              <label htmlFor="compose-library-pick" className="mb-1.5 block text-[13px] font-medium">
                Or pick from your media library
              </label>
              <select
                id="compose-library-pick"
                value={libraryPick?.path ?? ''}
                onChange={(e) => {
                  const item = mediaItems.find((m) => m.path === e.target.value) ?? null;
                  onPickLibrary(item);
                }}
                className={inputClass}
              >
                <option value="">Upload a new file instead</option>
                {mediaItems
                  .filter((m) => m.kind === postKind)
                  .map((m) => (
                    <option key={m.path} value={m.path}>
                      {m.name}
                      {m.usedBy ? ` (used by ${m.usedBy.title})` : ''}
                    </option>
                  ))}
              </select>
              {mediaQuery.isPending && <p className="mt-1.5 text-[13px] text-muted-foreground">Loading library…</p>}
            </div>
          </div>
        )}

        <div>
          <label htmlFor="compose-title" className="mb-1.5 block text-[13px] font-medium">Title</label>
          <input
            id="compose-title"
            type="text"
            value={title}
            maxLength={MAX_FACEBOOK_TITLE_CHARS}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Post title (used by Facebook, YouTube, TikTok, Pinterest, Reddit and WordPress)"
            className={inputClass}
          />
          <p className="mt-1 text-[12px] text-muted-foreground">{title.length}/{MAX_FACEBOOK_TITLE_CHARS} (YouTube and TikTok titles are capped at 100 — the form flags it below if yours is longer)</p>
        </div>

        <div>
          <label htmlFor="compose-caption" className="mb-1.5 block text-[13px] font-medium">Global caption</label>
          <textarea
            id="compose-caption"
            value={globalCaption}
            onChange={(e) => setGlobalCaption(e.target.value)}
            placeholder="Write once — every selected platform starts from this text unless you override it below."
            rows={4}
            className={cn(inputClass, 'resize-y')}
          />
          <p className="mt-1 text-[12px] text-muted-foreground">
            {globalCaption.length} characters. Each platform still enforces its own limit — check the per-platform counts below.
          </p>
        </div>

        <div>
          <span className="mb-1.5 block text-[13px] font-medium">Platforms</span>
          {accountsLoading ? (
            <p className="text-sm text-muted-foreground">Loading your connected accounts…</p>
          ) : (
            <PlatformSelector postKind={postKind} selected={selected} onToggle={onTogglePlatform} />
          )}
        </div>

        {selected.map((platform) => (
          <PlatformEditor
            key={platform}
            platform={platform}
            hasMedia={hasMedia}
            globalCaption={globalCaption}
            title={title}
            options={accountOptions(platform)}
            accountId={accountByPlatform[platform] ?? ''}
            onAccountChange={(id) => setAccountByPlatform((prev) => ({ ...prev, [platform]: id }))}
            eff={eff}
            effBool={effBool}
            setOverride={setOverride}
            error={fieldErrors[platform] ?? null}
          />
        ))}

        {selected.length > 0 && (
          <div>
            <h3 className="text-[14px] font-semibold">Preview</h3>
            <p className="mt-1 text-[13px] text-muted-foreground">
              How each post will look on that platform — full text with hashtags, cut only at the
              platform&apos;s own limit, media at the platform&apos;s aspect.
            </p>
            <div className="mt-3 space-y-3">
              {selected.map((platform) => {
                const def = platformDef(platform);
                const fields = buildTargetFields(platform);
                const preview = previewTextFor(platform, fields, title.trim(), postKind !== 'text');
                const account = previewAccountFor(platform);
                return (
                  <PlatformPreview
                    key={platform}
                    platform={platform}
                    platformName={def?.name ?? platform}
                    accountLabel={account.label}
                    accountAvatarUrl={account.avatarUrl}
                    postKind={postKind}
                    mediaUrl={mediaThumb}
                    preview={preview}
                  />
                );
              })}
            </div>
          </div>
        )}

        <div>
          <label htmlFor="compose-schedule" className="mb-1.5 block text-[13px] font-medium">Schedule (optional)</label>
          <input
            id="compose-schedule"
            type="datetime-local"
            value={scheduleValue}
            min={nowLocal}
            max={maxLocal}
            onChange={(e) => setScheduleValue(e.target.value)}
            className={inputClass}
          />
          <p className="mt-1.5 text-[13px] text-muted-foreground">
            Leave empty to publish now. Scheduled posts must be in the future and no more than 30 days ahead.
          </p>
          {hasMedia &&
            scheduleValue !== '' &&
            !Number.isNaN(new Date(scheduleValue).getTime()) &&
            isScheduleBeyondMediaRetention(new Date(scheduleValue)) && (
              <p className="mt-1.5 text-[13px] leading-relaxed text-amber-600">
                This {postKind} is scheduled more than 7 days ahead, but uploaded media is deleted after 7 days — it
                will fail at publish time unless you upload the file again closer to the date.
              </p>
            )}
        </div>

        {formError && <p className="text-[13px] text-red-600">{formError}</p>}
        {success && <p className="text-[13px] text-emerald-600">{success}</p>}

        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => onSubmit(false)} disabled={busy} className={primaryButtonClass}>
            {busy ? 'Working…' : 'Publish now'}
          </button>
          <button type="button" onClick={() => onSubmit(true)} disabled={busy} className={secondaryButtonClass}>
            {busy ? 'Working…' : 'Schedule post'}
          </button>
          <button type="button" onClick={() => void saveDraftNow()} disabled={busy || !title.trim()} className={secondaryButtonClass}>
            Save draft
          </button>
          <button type="button" onClick={() => void onDiscardDraft()} disabled={busy} className={secondaryButtonClass}>
            Discard
          </button>
          <p className="text-[12px] text-muted-foreground">Pick at least one platform and a connected account for each.</p>
        </div>
        {autosaveNote && <p className="text-[12px] text-muted-foreground">{autosaveNote}</p>}
      </div>
    </div>
  );
}

function PlatformEditor({
  platform,
  hasMedia,
  globalCaption,
  title,
  options,
  accountId,
  onAccountChange,
  eff,
  effBool,
  setOverride,
  error,
}: {
  platform: string;
  hasMedia: boolean;
  globalCaption: string;
  title: string;
  options: { id: string; label: string }[];
  accountId: string;
  onAccountChange: (id: string) => void;
  eff: (platform: string, key: string, fallback: string) => string;
  effBool: (platform: string, key: string, fallback: boolean) => boolean;
  setOverride: (platform: string, key: string, value: unknown) => void;
  error: string | null;
}) {
  const def = platformDef(platform);
  const name = def?.name ?? platform;
  // P1-3: board + flair pickers — fetched only when their platform is open.
  const boardsQuery = usePinterestBoards(platform === 'pinterest');
  const subreddit = eff(platform, 'subreddit', '');
  const flairQuery = useRedditFlair(subreddit, platform === 'reddit');
  const text = eff(platform, 'text', globalCaption);
  const limit = textLimitFor(platform, hasMedia);
  const count = countChars(platform, text);
  const overLimit = limit !== null && count > limit;

  const textField = (label: string, rows = 4) => (
    <div>
      <label className="mb-1.5 block text-[13px] font-medium">{label}</label>
      <textarea
        value={text}
        onChange={(e) => setOverride(platform, 'text', e.target.value)}
        placeholder={`Uses the global caption until you type here. ${limit !== null ? `Limit: ${limit} characters.` : ''}`}
        rows={rows}
        className={cn(inputClass, 'resize-y')}
      />
      {limit !== null && (
        <p className={cn('mt-1 text-[12px]', overLimit ? 'text-red-600' : 'text-muted-foreground')}>
          {count}/{limit}
        </p>
      )}
    </div>
  );

  const titleField = (label = 'Title') => (
    <div>
      <label className="mb-1.5 block text-[13px] font-medium">{label}</label>
      <input
        type="text"
        value={eff(platform, 'title', title.trim())}
        onChange={(e) => setOverride(platform, 'title', e.target.value)}
        placeholder="Uses the post title until you type here."
        className={inputClass}
      />
    </div>
  );

  return (
    <div className="space-y-4 border-t border-border pt-5">
      <h3 className="text-[14px] font-semibold">{name}</h3>
      {def?.gateNote && <p className="text-[13px] leading-relaxed text-amber-600">{def.gateNote}</p>}
      <div>
        <label className="mb-1.5 block text-[13px] font-medium">{name} account</label>
        <select value={accountId} onChange={(e) => onAccountChange(e.target.value)} className={inputClass}>
          <option value="">Choose an account…</option>
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
        {options.length === 0 && (
          <p className="mt-1.5 text-[13px] text-muted-foreground">
            No connected {name} account yet — connect one in the Accounts tab first.
          </p>
        )}
      </div>

      {platform === 'facebook' && (
        <>
          {titleField()}
          {textField('Description')}
          <HashtagField platform={platform} eff={eff} setOverride={setOverride} />
        </>
      )}
      {platform === 'instagram' && (
        <>
          {textField('Caption')}
          <HashtagField platform={platform} eff={eff} setOverride={setOverride} />
          <p className="text-[13px] leading-relaxed text-muted-foreground">
            Song, collaborator and location cannot be set by the Instagram API — add them in the Instagram app after the Reel is published.
          </p>
        </>
      )}
      {platform === 'youtube' && (
        <>
          {titleField()}
          {textField('Description')}
          <HashtagField platform={platform} eff={eff} setOverride={setOverride} label="Tags" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[13px] font-medium">Category</label>
              <select
                value={eff(platform, 'categoryId', DEFAULT_YOUTUBE_CATEGORY_ID)}
                onChange={(e) => setOverride(platform, 'categoryId', e.target.value)}
                className={inputClass}
              >
                {YOUTUBE_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-medium">Visibility</label>
              <select
                value={eff(platform, 'privacy', 'public')}
                onChange={(e) => setOverride(platform, 'privacy', e.target.value)}
                className={inputClass}
              >
                <option value="public">Public</option>
                <option value="unlisted">Unlisted</option>
                <option value="private">Private</option>
              </select>
            </div>
          </div>
          <p className="text-[13px] leading-relaxed text-muted-foreground">
            Vertical videos up to 60 seconds post as Shorts. Limit: 2 YouTube uploads a day per user, because the 100/day app quota is shared.
          </p>
        </>
      )}
      {platform === 'linkedin' && (
        <>
          {titleField()}
          {textField('Post text')}
          <HashtagField platform={platform} eff={eff} setOverride={setOverride} />
          <div>
            <label className="mb-1.5 block text-[13px] font-medium">Who can see it</label>
            <select
              value={eff(platform, 'visibility', 'PUBLIC')}
              onChange={(e) => setOverride(platform, 'visibility', e.target.value)}
              className={inputClass}
            >
              <option value="PUBLIC">Anyone (public)</option>
              <option value="CONNECTIONS">Connections only</option>
            </select>
          </div>
          <p className="text-[13px] leading-relaxed text-muted-foreground">
            Posts to your personal profile only. LinkedIn access lasts 60 days — when it expires, reconnect and retry.
          </p>
        </>
      )}
      {platform === 'telegram' && (
        <>
          {textField('Message text')}
          <div>
            <label className="mb-1.5 block text-[13px] font-medium">Chat override (optional)</label>
            <input
              type="text"
              value={eff(platform, 'chatId', '')}
              onChange={(e) => setOverride(platform, 'chatId', e.target.value)}
              placeholder="Channel @name or numeric chat id — otherwise the chat set when the bot was connected is used."
              className={inputClass}
            />
          </div>
        </>
      )}
      {platform === 'bluesky' && textField('Post text', 3)}
      {platform === 'mastodon' && (
        <>
          {textField('Post text', 3)}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[13px] font-medium">Visibility</label>
              <select
                value={eff(platform, 'visibility', 'public')}
                onChange={(e) => setOverride(platform, 'visibility', e.target.value)}
                className={inputClass}
              >
                <option value="public">Public</option>
                <option value="unlisted">Unlisted</option>
                <option value="private">Private</option>
                <option value="direct">Direct</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-medium">Content warning (optional)</label>
              <input
                type="text"
                value={eff(platform, 'spoilerText', '')}
                maxLength={100}
                onChange={(e) => setOverride(platform, 'spoilerText', e.target.value)}
                placeholder="Spoiler text"
                className={inputClass}
              />
            </div>
          </div>
        </>
      )}
      {platform === 'discord' && textField('Message text')}
      {platform === 'wordpress' && (
        <>
          {titleField('Post title')}
          <div>
            <label className="mb-1.5 block text-[13px] font-medium">Content</label>
            <textarea
              value={eff(platform, 'content', globalCaption)}
              onChange={(e) => setOverride(platform, 'content', e.target.value)}
              placeholder="Post content — uses the global caption until you type here."
              rows={5}
              className={cn(inputClass, 'resize-y')}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[13px] font-medium">Status</label>
              <select
                value={eff(platform, 'status', 'publish')}
                onChange={(e) => setOverride(platform, 'status', e.target.value)}
                className={inputClass}
              >
                <option value="publish">Publish</option>
                <option value="draft">Draft</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-medium">Categories (optional)</label>
              <input
                type="text"
                value={eff(platform, 'categories', '')}
                onChange={(e) => setOverride(platform, 'categories', e.target.value)}
                placeholder="Category IDs, e.g. 3, 7"
                className={inputClass}
              />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-[13px] font-medium">Tags (optional)</label>
            <input
              type="text"
              value={eff(platform, 'tags', '')}
              onChange={(e) => setOverride(platform, 'tags', e.target.value)}
              placeholder="travel, food, tech"
              className={inputClass}
            />
          </div>
        </>
      )}
      {platform === 'tiktok' && (
        <>
          {titleField('Caption')}
          <div>
            <label className="mb-1.5 block text-[13px] font-medium">Who can view this video</label>
            <select
              value={eff(platform, 'privacyLevel', 'PUBLIC_TO_EVERYONE')}
              onChange={(e) => setOverride(platform, 'privacyLevel', e.target.value)}
              className={inputClass}
            >
              <option value="PUBLIC_TO_EVERYONE">Everyone</option>
              <option value="MUTUAL_FOLLOW_FRIENDS">Friends</option>
              <option value="FOLLOWER_OF_CREATOR">Followers</option>
              <option value="SELF_ONLY">Only me</option>
            </select>
          </div>
          <div className="space-y-2">
            {(['disableDuet', 'disableStitch', 'disableComment'] as const).map((key) => (
              <label key={key} className="flex items-center gap-2 text-[13px]">
                <input
                  type="checkbox"
                  checked={effBool(platform, key, false)}
                  onChange={(e) => setOverride(platform, key, e.target.checked)}
                  className="h-4 w-4 accent-orange-500"
                />
                {key === 'disableDuet' ? 'Disable duet' : key === 'disableStitch' ? 'Disable stitch' : 'Disable comments'}
              </label>
            ))}
          </div>
        </>
      )}
      {platform === 'threads' && textField('Post text', 3)}
      {platform === 'pinterest' && (
        <>
          {titleField('Pin title')}
          {textField('Description')}
          <div>
            <label htmlFor="pinterest-board" className="mb-1.5 block text-[13px] font-medium">Board</label>
            {boardsQuery.data && boardsQuery.data.length > 0 ? (
              <select
                id="pinterest-board"
                value={eff(platform, 'boardId', '')}
                onChange={(e) => setOverride(platform, 'boardId', e.target.value)}
                className={inputClass}
              >
                <option value="">Choose a board…</option>
                {boardsQuery.data.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            ) : (
              <>
                <input
                  type="text"
                  value={eff(platform, 'boardId', '')}
                  onChange={(e) => setOverride(platform, 'boardId', e.target.value)}
                  placeholder="Pinterest board ID (required)"
                  className={inputClass}
                />
                <p className="mt-1 text-[12px] text-muted-foreground">
                  {boardsQuery.isPending
                    ? 'Loading your boards…'
                    : 'Could not load your boards — the board ID is the number at the end of the board URL on pinterest.com.'}
                </p>
              </>
            )}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[13px] font-medium">Link (optional)</label>
              <input
                type="text"
                value={eff(platform, 'link', '')}
                onChange={(e) => setOverride(platform, 'link', e.target.value)}
                placeholder="https://…"
                className={inputClass}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-medium">Alt text (optional)</label>
              <input
                type="text"
                value={eff(platform, 'altText', '')}
                onChange={(e) => setOverride(platform, 'altText', e.target.value)}
                placeholder="Describe the image"
                className={inputClass}
              />
            </div>
          </div>
        </>
      )}
      {platform === 'reddit' && (
        <>
          {titleField('Post title')}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[13px] font-medium">Subreddit</label>
              <input
                type="text"
                value={eff(platform, 'subreddit', '')}
                onChange={(e) => setOverride(platform, 'subreddit', e.target.value)}
                placeholder="e.g. technology (without r/)"
                className={inputClass}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-medium">Post type</label>
              <select
                value={eff(platform, 'kind', 'self')}
                onChange={(e) => setOverride(platform, 'kind', e.target.value)}
                className={inputClass}
              >
                <option value="self">Text post</option>
                <option value="link">Link post</option>
                <option value="image">Image post</option>
                <option value="video">Video post</option>
              </select>
            </div>
          </div>
          {eff(platform, 'kind', 'self') === 'self' ? (
            textField('Post text')
          ) : (
            <div>
              <label className="mb-1.5 block text-[13px] font-medium">URL</label>
              <input
                type="text"
                value={eff(platform, 'url', '')}
                onChange={(e) => setOverride(platform, 'url', e.target.value)}
                placeholder="https://… (for link, image and video posts)"
                className={inputClass}
              />
            </div>
          )}
          <div>
            <label htmlFor="reddit-flair" className="mb-1.5 block text-[13px] font-medium">Flair (optional)</label>
            {flairQuery.data && flairQuery.data.length > 0 ? (
              <>
                <select
                  id="reddit-flair"
                  value={eff(platform, 'flairId', '')}
                  onChange={(e) => {
                    const template = flairQuery.data?.find((t) => t.id === e.target.value);
                    setOverride(platform, 'flairId', e.target.value);
                    setOverride(platform, 'flairText', template ? template.text : '');
                  }}
                  className={inputClass}
                >
                  <option value="">No flair</option>
                  {flairQuery.data.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.text}
                    </option>
                  ))}
                </select>
                {flairQuery.data.find((t) => t.id === eff(platform, 'flairId', ''))?.textEditable && (
                  <input
                    type="text"
                    value={eff(platform, 'flairText', '')}
                    onChange={(e) => setOverride(platform, 'flairText', e.target.value)}
                    placeholder="Flair text for the post"
                    className={cn(inputClass, 'mt-2')}
                  />
                )}
              </>
            ) : (
              <>
                <input
                  type="text"
                  value={eff(platform, 'flairText', '')}
                  onChange={(e) => setOverride(platform, 'flairText', e.target.value)}
                  placeholder="Flair text for the post"
                  className={inputClass}
                />
                <p className="mt-1 text-[12px] text-muted-foreground">
                  {flairQuery.isPending
                    ? 'Loading flair templates…'
                    : subreddit.trim() !== ''
                      ? 'This subreddit has no flair templates — free text is sent instead.'
                      : 'Enter a subreddit above to load its flair templates.'}
                </p>
              </>
            )}
          </div>
          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-2 text-[13px]">
              <input
                type="checkbox"
                checked={effBool(platform, 'nsfw', false)}
                onChange={(e) => setOverride(platform, 'nsfw', e.target.checked)}
                className="h-4 w-4 accent-orange-500"
              />
              NSFW
            </label>
            <label className="flex items-center gap-2 text-[13px]">
              <input
                type="checkbox"
                checked={effBool(platform, 'spoiler', false)}
                onChange={(e) => setOverride(platform, 'spoiler', e.target.checked)}
                className="h-4 w-4 accent-orange-500"
              />
              Spoiler
            </label>
          </div>
        </>
      )}

      {error && <p className="text-[13px] text-red-600">{error}</p>}
    </div>
  );
}

function HashtagField({
  platform,
  eff,
  setOverride,
  label = 'Hashtags',
}: {
  platform: string;
  eff: (platform: string, key: string, fallback: string) => string;
  setOverride: (platform: string, key: string, value: unknown) => void;
  label?: string;
}) {
  const value = eff(platform, 'hashtags', '');
  return (
    <div>
      <label className="mb-1.5 block text-[13px] font-medium">{label}</label>
      <input
        type="text"
        value={value}
        onChange={(e) => setOverride(platform, 'hashtags', e.target.value)}
        placeholder="travel, food, tech (commas or spaces — the # is added for you)"
        className={inputClass}
      />
      {normalizeHashtags(value).length > 0 && (
        <p className="mt-1.5 text-[13px] text-muted-foreground">
          Will post as: {normalizeHashtags(value).map((t) => `#${t}`).join(' ')}
        </p>
      )}
    </div>
  );
}
