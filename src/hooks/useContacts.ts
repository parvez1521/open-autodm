'use client';

import { useQuery } from '@tanstack/react-query';
import { useWorkspace } from '@/components/workspace/WorkspaceProvider';
import {
  sendWorkspaceRequest,
  workspaceRequestScopeFromSelection,
} from '@/lib/tenancy/clientRequest';

export interface ContactFromDB {
  id: string;
  /** IG rows carry this, FB rows carry facebook_page_id (the other is null). */
  instagram_account_id: string | null;
  facebook_page_id: string | null;
  /** Which channel tab this row belongs to ('instagram' | 'facebook'). */
  channel: 'instagram' | 'facebook';
  audience_ig_user_id: string;
  username: string | null;
  follows_business: boolean | null;
  first_interaction_at: string;
  last_interaction_at: string;
  last_trigger_type: 'comment' | 'dm' | 'story_reply' | 'story_mention' | 'button' | null;
  total_triggers: number;
  /** Latest dm_jobs.sent_at for this contact (null when no DM was ever sent). */
  last_dm_sent_at: string | null;
  automations: { id: string; name: string } | null;
}

/**
 * Channel tabs (owner request, 2026-11-28): the Contacts page shows
 * Instagram and Facebook contacts separately. `channel` defaults to
 * 'instagram' so existing callers (dashboard) keep their exact
 * behaviour; the channel rides the queryKey so switching tabs can
 * never serve the other channel's cached list.
 */
export function useContacts(accountId?: string | null, channel: 'instagram' | 'facebook' = 'instagram') {
  // The request scope does double duty here, with the same
  // discipline as the sibling list hooks (useAutomations,
  // useInstagramAccounts):
  //
  //  - Transport: GET /api/contacts is a workspace-aware route (in
  //    workspace mode routeContext requires the selector and fails
  //    closed with 'workspace-context-required'), so the read rides
  //    sendWorkspaceRequest — flag OFF reproduces the exact legacy
  //    unscoped call; flag ON + selection attaches the selector and
  //    the cache key names the workspace, so switching workspaces
  //    can never render the previous workspace's cached list.
  //  - Readiness gate (flakiness fix, 2026-11-08, investigation
  //    fix-plan item 3): while the WorkspaceProvider scope is
  //    'unavailable' the query does not fire, so React Query's one
  //    retry is not burned on a scope that is still resolving.
  //
  // Both call sites (dashboard, ContactsList) already render inside
  // WorkspaceProvider.
  const { workspaceRuntimeEnabled, selectedWorkspaceId } = useWorkspace();
  const requestScope = workspaceRequestScopeFromSelection({
    workspaceRuntimeEnabled,
    selectedWorkspaceId,
  });
  return useQuery({
    queryKey:
      requestScope.kind === 'workspace'
        ? ['contacts', channel, accountId ?? 'all', requestScope.workspaceId]
        : ['contacts', channel, accountId ?? 'all'],
    queryFn: () =>
      sendWorkspaceRequest<{ contacts: ContactFromDB[] }>(
        requestScope,
        `/contacts?channel=${channel}${accountId ? `&accountId=${encodeURIComponent(accountId)}` : ''}`
      ).then((r) => r.contacts),
    enabled: requestScope.kind !== 'unavailable',
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000, // contacts grow as automations fire - keep fresh
  });
}
