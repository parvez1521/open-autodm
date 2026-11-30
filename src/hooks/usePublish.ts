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
