'use client';

import { useQuery } from '@tanstack/react-query';
import { useWorkspace } from '@/components/workspace/WorkspaceProvider';
import {
  sendWorkspaceRequest,
  workspaceRequestScopeFromSelection,
} from '@/lib/tenancy/clientRequest';
import type { PublishDraftWithTargets } from '@/app/api/publish/route';

export interface FacebookPageOption {
  id: string;
  facebook_page_id: string;
  name: string;
  username: string | null;
  profile_picture_url: string | null;
  is_active: boolean;
  is_paused: boolean;
}

/** Connected Facebook Pages (GET /api/facebook/accounts). The token is
 * never returned — this hook only needs id + name for the picker. */
export function useFacebookPageOptions() {
  const { workspaceRuntimeEnabled, selectedWorkspaceId } = useWorkspace();
  const requestScope = workspaceRequestScopeFromSelection({
    workspaceRuntimeEnabled,
    selectedWorkspaceId,
  });
  return useQuery({
    queryKey:
      requestScope.kind === 'workspace'
        ? ['publish-facebook-pages', requestScope.workspaceId]
        : ['publish-facebook-pages'],
    queryFn: () =>
      sendWorkspaceRequest<{ pages: FacebookPageOption[] }>(requestScope, '/facebook/accounts').then(
        (r) => r.pages.filter((p) => p.is_active)
      ),
    enabled: requestScope.kind !== 'unavailable',
    staleTime: 60 * 1000,
  });
}

/** Connected Instagram accounts (GET /api/instagram/accounts). The token is
 * never returned — this hook only needs id + name for the picker. */
export interface InstagramAccountOption {
  id: string;
  instagram_user_id: string;
  username: string | null;
  name: string | null;
  profile_picture_url: string | null;
  is_active: boolean;
  is_paused: boolean;
}

export function useInstagramAccountOptions() {
  const { workspaceRuntimeEnabled, selectedWorkspaceId } = useWorkspace();
  const requestScope = workspaceRequestScopeFromSelection({
    workspaceRuntimeEnabled,
    selectedWorkspaceId,
  });
  return useQuery({
    queryKey:
      requestScope.kind === 'workspace'
        ? ['publish-instagram-accounts', requestScope.workspaceId]
        : ['publish-instagram-accounts'],
    queryFn: () =>
      sendWorkspaceRequest<{ accounts: InstagramAccountOption[] }>(requestScope, '/instagram/accounts').then(
        (r) => r.accounts.filter((a) => a.is_active)
      ),
    enabled: requestScope.kind !== 'unavailable',
    staleTime: 60 * 1000,
  });
}

/** Connected YouTube / LinkedIn accounts (GET /api/social-accounts).
 * The token is never returned — this hook only needs id + name for
 * the picker. */
export interface SocialAccountOption {
  id: string;
  platform: 'youtube' | 'linkedin';
  platform_user_id: string;
  display_name: string | null;
  avatar_url: string | null;
  is_active: boolean;
}

export function useSocialAccountOptions(platform: 'youtube' | 'linkedin') {
  const { workspaceRuntimeEnabled, selectedWorkspaceId } = useWorkspace();
  const requestScope = workspaceRequestScopeFromSelection({
    workspaceRuntimeEnabled,
    selectedWorkspaceId,
  });
  return useQuery({
    queryKey:
      requestScope.kind === 'workspace'
        ? [`publish-${platform}-accounts`, requestScope.workspaceId]
        : [`publish-${platform}-accounts`],
    queryFn: () =>
      sendWorkspaceRequest<{ accounts: SocialAccountOption[] }>(
        requestScope,
        `/social-accounts?platform=${platform}`
      ).then((r) => r.accounts.filter((a) => a.is_active)),
    enabled: requestScope.kind !== 'unavailable',
    staleTime: 60 * 1000,
  });
}

export function useYouTubeAccountOptions() {
  return useSocialAccountOptions('youtube');
}

export function useLinkedInAccountOptions() {
  return useSocialAccountOptions('linkedin');
}

/** The caller's cross-post drafts with per-platform targets. Polls
 * every 10s while any target is still queued/publishing, so the
 * status flips to Published without a manual refresh; idle otherwise. */
export function usePublishDrafts() {
  const { workspaceRuntimeEnabled, selectedWorkspaceId } = useWorkspace();
  const requestScope = workspaceRequestScopeFromSelection({
    workspaceRuntimeEnabled,
    selectedWorkspaceId,
  });
  return useQuery({
    queryKey:
      requestScope.kind === 'workspace'
        ? ['publish-drafts', requestScope.workspaceId]
        : ['publish-drafts'],
    queryFn: () =>
      sendWorkspaceRequest<{ drafts: PublishDraftWithTargets[] }>(requestScope, '/publish').then(
        (r) => r.drafts
      ),
    enabled: requestScope.kind !== 'unavailable',
    staleTime: 10 * 1000,
    refetchInterval: (query) => {
      const drafts = query.state.data ?? [];
      const active = drafts.some((d) =>
        d.targets.some((t) => t.status === 'pending' || t.status === 'processing')
      );
      return active ? 10 * 1000 : false;
    },
  });
}

// ── Cross-posting module: accounts / media / activity / paged drafts ──

/** One connected social account as GET /api/publish/accounts returns
 * it (tokens are never returned to the browser). */
export interface PublishAccount {
  id: string;
  platform: string;
  platform_user_id: string;
  display_name: string | null;
  avatar_url: string | null;
  is_active: boolean;
  last_error: string | null;
  connected_at: string;
  metadata: Record<string, unknown>;
}

/** Connected accounts for cross-posting (all social_accounts rows). */
export function usePublishAccounts() {
  const { workspaceRuntimeEnabled, selectedWorkspaceId } = useWorkspace();
  const requestScope = workspaceRequestScopeFromSelection({
    workspaceRuntimeEnabled,
    selectedWorkspaceId,
  });
  return useQuery({
    queryKey:
      requestScope.kind === 'workspace'
        ? ['publish-accounts', requestScope.workspaceId]
        : ['publish-accounts'],
    queryFn: () =>
      sendWorkspaceRequest<{ accounts: PublishAccount[] }>(requestScope, '/publish/accounts').then(
        (r) => r.accounts
      ),
    enabled: requestScope.kind !== 'unavailable',
    staleTime: 30 * 1000,
  });
}

/** One media library item as GET /api/publish/media returns it. */
export interface PublishMediaItem {
  bucket: string;
  kind: 'video' | 'image';
  path: string;
  name: string;
  sizeBytes: number | null;
  mimeType: string | null;
  createdAt: string | null;
  publicUrl: string | null;
  usedBy: { draftId: string; title: string; status: string } | null;
}

/** Media library (both buckets, newest first). */
export function usePublishMedia() {
  const { workspaceRuntimeEnabled, selectedWorkspaceId } = useWorkspace();
  const requestScope = workspaceRequestScopeFromSelection({
    workspaceRuntimeEnabled,
    selectedWorkspaceId,
  });
  return useQuery({
    queryKey:
      requestScope.kind === 'workspace'
        ? ['publish-media', requestScope.workspaceId]
        : ['publish-media'],
    queryFn: () =>
      sendWorkspaceRequest<{ media: PublishMediaItem[] }>(requestScope, '/publish/media').then(
        (r) => r.media
      ),
    enabled: requestScope.kind !== 'unavailable',
    staleTime: 30 * 1000,
  });
}

/** One publishing attempt as GET /api/publish/activity returns it. */
export interface PublishActivityItem {
  id: string;
  target_id: string;
  draft_id: string;
  attempt_no: number;
  outcome?: string;
  status?: string;
  http_status: number | null;
  api_response: Record<string, unknown> | null;
  error_message: string | null;
  platform_post_url: string | null;
  created_at: string;
  platform: string | null;
  draftId: string | null;
  draftTitle: string | null;
}

/** Publishing activity (attempts), filterable by status/platform. */
export function usePublishActivity(input: { status: string; platform: string; limit: number; offset: number }) {
  const { workspaceRuntimeEnabled, selectedWorkspaceId } = useWorkspace();
  const requestScope = workspaceRequestScopeFromSelection({
    workspaceRuntimeEnabled,
    selectedWorkspaceId,
  });
  const params = new URLSearchParams();
  if (input.status) params.set('status', input.status);
  if (input.platform) params.set('platform', input.platform);
  params.set('limit', String(input.limit));
  params.set('offset', String(input.offset));
  return useQuery({
    queryKey:
      requestScope.kind === 'workspace'
        ? ['publish-activity', requestScope.workspaceId, input.status, input.platform, input.limit, input.offset]
        : ['publish-activity', input.status, input.platform, input.limit, input.offset],
    queryFn: () =>
      sendWorkspaceRequest<{ activity: PublishActivityItem[] }>(
        requestScope,
        `/publish/activity?${params.toString()}`
      ).then((r) => r.activity),
    enabled: requestScope.kind !== 'unavailable',
    staleTime: 10 * 1000,
  });
}

/** Paged drafts (GET /api/publish?status=&limit=&offset=) for the
 * Posts and Calendar tabs. */
export function usePublishDraftsPaged(input: { status: string; limit: number; offset: number }) {
  const { workspaceRuntimeEnabled, selectedWorkspaceId } = useWorkspace();
  const requestScope = workspaceRequestScopeFromSelection({
    workspaceRuntimeEnabled,
    selectedWorkspaceId,
  });
  const params = new URLSearchParams();
  if (input.status) params.set('status', input.status);
  params.set('limit', String(input.limit));
  params.set('offset', String(input.offset));
  return useQuery({
    queryKey:
      requestScope.kind === 'workspace'
        ? ['publish-drafts-paged', requestScope.workspaceId, input.status, input.limit, input.offset]
        : ['publish-drafts-paged', input.status, input.limit, input.offset],
    queryFn: () =>
      sendWorkspaceRequest<{ drafts: PublishDraftWithTargets[] }>(
        requestScope,
        `/publish?${params.toString()}`
      ).then((r) => r.drafts),
    enabled: requestScope.kind !== 'unavailable',
    staleTime: 10 * 1000,
  });
}

// ── Cross-posting module: Pinterest boards + Reddit flair pickers (P1-3) ──

/** One Pinterest board as GET /api/pinterest/boards returns it. */
export interface PinterestBoardOption {
  id: string;
  name: string;
}

/** One Reddit link-flair template as GET /api/reddit/flair returns it. */
export interface RedditFlairOption {
  id: string;
  text: string;
  textEditable: boolean;
}

import type { WorkspaceRequestScope } from '@/lib/tenancy/clientRequest';

/** Fetches the caller's Pinterest boards (composer board picker). */
export async function fetchPinterestBoards(
  requestScope: WorkspaceRequestScope
): Promise<PinterestBoardOption[]> {
  return sendWorkspaceRequest<{ boards: PinterestBoardOption[] }>(requestScope, '/pinterest/boards').then(
    (r) => r.boards
  );
}

/** Fetches a subreddit's link-flair templates (composer flair picker). */
export async function fetchRedditFlair(
  requestScope: WorkspaceRequestScope,
  subreddit: string
): Promise<RedditFlairOption[]> {
  return sendWorkspaceRequest<{ templates: RedditFlairOption[] }>(
    requestScope,
    `/reddit/flair?subreddit=${encodeURIComponent(subreddit)}`
  ).then((r) => r.templates);
}

/** Pinterest boards for the composer picker (disabled until Pinterest is selected). */
export function usePinterestBoards(enabled: boolean) {
  const { workspaceRuntimeEnabled, selectedWorkspaceId } = useWorkspace();
  const requestScope = workspaceRequestScopeFromSelection({
    workspaceRuntimeEnabled,
    selectedWorkspaceId,
  });
  return useQuery({
    queryKey:
      requestScope.kind === 'workspace'
        ? ['publish-pinterest-boards', requestScope.workspaceId]
        : ['publish-pinterest-boards'],
    queryFn: () => fetchPinterestBoards(requestScope),
    enabled: enabled && requestScope.kind !== 'unavailable',
    staleTime: 60 * 1000,
  });
}

/** Reddit flair templates for the composer picker (needs a subreddit). */
export function useRedditFlair(subreddit: string, enabled: boolean) {
  const { workspaceRuntimeEnabled, selectedWorkspaceId } = useWorkspace();
  const requestScope = workspaceRequestScopeFromSelection({
    workspaceRuntimeEnabled,
    selectedWorkspaceId,
  });
  return useQuery({
    queryKey:
      requestScope.kind === 'workspace'
        ? ['publish-reddit-flair', requestScope.workspaceId, subreddit]
        : ['publish-reddit-flair', subreddit],
    queryFn: () => fetchRedditFlair(requestScope, subreddit),
    enabled: enabled && subreddit.trim() !== '' && requestScope.kind !== 'unavailable',
    staleTime: 60 * 1000,
  });
}
