'use client';

import { useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useWorkspace } from '@/components/workspace/WorkspaceProvider';
import {
  sendWorkspaceRequest,
  workspaceRequestScopeFromSelection,
} from '@/lib/tenancy/clientRequest';
import { usePublishDraftsPaged } from '@/hooks/usePublish';
import type { PublishDraftWithTargets } from '@/app/api/publish/route';
import type { CrossPostTargetRow } from '@/lib/types';
import { platformDef } from '@/lib/publish/platforms';
import { isMissedSchedule } from '@/lib/publish/missedSchedule';
import { cn } from '@/lib/utils';
import { formatBytes, inputClass, secondaryButtonClass, statusPillClass } from './publishStyles';
import { PlatformLogo } from './PlatformLogo';
import { CancelDraftButton, DraftEditor } from './DraftEditor';

const STATUS_LABEL: Record<string, string> = {
  draft: 'Draft',
  ready: 'Ready',
  publishing: 'Publishing…',
  published: 'Published',
  partial: 'Partial',
  failed: 'Failed',
  scheduled: 'Scheduled',
};

const TARGET_STATUS_LABEL: Record<CrossPostTargetRow['status'], string> = {
  pending: 'Queued',
  processing: 'Publishing…',
  published: 'Published',
  failed: 'Failed',
};

const PAGE_SIZE = 20;

export function PostsTab() {
  const queryClient = useQueryClient();
  const { workspaceRuntimeEnabled, selectedWorkspaceId } = useWorkspace();
  const requestScope = workspaceRequestScopeFromSelection({
    workspaceRuntimeEnabled,
    selectedWorkspaceId,
  });
  const [statusFilter, setStatusFilter] = useState('');
  const [offset, setOffset] = useState(0);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyDraftId, setBusyDraftId] = useState<string | null>(null);
  const [editingDraftId, setEditingDraftId] = useState<string | null>(null);
  const draftsQuery = usePublishDraftsPaged({ status: statusFilter, limit: PAGE_SIZE, offset });
  const drafts = draftsQuery.data ?? [];

  const refresh = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ['publish-drafts-paged'] });
    await queryClient.invalidateQueries({ queryKey: ['publish-drafts'] });
  }, [queryClient]);

  const onRetry = useCallback(
    async (draftId: string) => {
      setBusyDraftId(draftId);
      setActionError(null);
      try {
        await sendWorkspaceRequest(requestScope, `/publish/${draftId}/retry`, { method: 'POST' });
        await refresh();
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Retry failed. Try again.');
      } finally {
        setBusyDraftId(null);
      }
    },
    [requestScope, refresh]
  );

  const onPublishNow = useCallback(
    async (draftId: string) => {
      setBusyDraftId(draftId);
      setActionError(null);
      try {
        await sendWorkspaceRequest(requestScope, `/publish/${draftId}/publish-now`, { method: 'POST' });
        await refresh();
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Publish now failed. Try again.');
      } finally {
        setBusyDraftId(null);
      }
    },
    [requestScope, refresh]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor="posts-status" className="text-[13px] font-medium">
          Status
        </label>
        <select
          id="posts-status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setOffset(0);
          }}
          className={cn(inputClass, 'w-auto')}
        >
          <option value="">All</option>
          <option value="scheduled">Scheduled</option>
          <option value="publishing">Publishing</option>
          <option value="published">Published</option>
          <option value="partial">Partial</option>
          <option value="failed">Failed</option>
          <option value="draft">Draft</option>
        </select>
      </div>

      {actionError && <p className="text-[13px] text-red-600">{actionError}</p>}

      {draftsQuery.isPending ? (
        <p className="text-sm text-muted-foreground">Loading posts…</p>
      ) : draftsQuery.isError ? (
        <div className="rounded-xl border border-border bg-card p-6">
          <p className="text-[13px] text-red-600">Could not load posts.</p>
          <button type="button" onClick={() => draftsQuery.refetch()} className={cn(secondaryButtonClass, 'mt-3')}>
            Retry
          </button>
        </div>
      ) : drafts.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No posts yet{statusFilter ? ` with status ${STATUS_LABEL[statusFilter] ?? statusFilter}` : ''}. Compose your first post in the Compose tab.
        </p>
      ) : (
        drafts.map(({ draft, targets }: PublishDraftWithTargets) => (
          <div key={draft.id} className="rounded-xl border border-border bg-card p-5 space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-[15px] font-semibold">{draft.title}</h3>
              <span className="text-[12px] text-muted-foreground">
                {new Date(draft.created_at).toLocaleString()} · {draft.post_kind}
                {draft.file_size_bytes > 0 ? ` · ${formatBytes(draft.file_size_bytes)}` : ''}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={statusPillClass(draft.status)}>{STATUS_LABEL[draft.status] ?? draft.status}</span>
              {isMissedSchedule(draft.scheduled_at, draft.status, targets.map((t) => t.status)) && (
                <span className="rounded-full bg-red-100 px-2 py-0.5 text-[12px] font-medium text-red-700 dark:bg-red-950 dark:text-red-300">
                  Missed schedule — still waiting to publish
                </span>
              )}
              {draft.scheduled_at && (
                <span className="text-[13px] text-muted-foreground">
                  Scheduled for {new Date(draft.scheduled_at).toLocaleString()}
                </span>
              )}
              {draft.status === 'scheduled' && (
                <button
                  type="button"
                  onClick={() => onPublishNow(draft.id)}
                  disabled={busyDraftId === draft.id}
                  className={secondaryButtonClass}
                >
                  {busyDraftId === draft.id ? 'Publishing…' : 'Publish now'}
                </button>
              )}
              {(draft.status === 'scheduled' || draft.status === 'draft') && (
                <>
                  <button
                    type="button"
                    onClick={() => setEditingDraftId(editingDraftId === draft.id ? null : draft.id)}
                    className={secondaryButtonClass}
                  >
                    {editingDraftId === draft.id ? 'Close editor' : 'Edit / Reschedule'}
                  </button>
                  <CancelDraftButton draftId={draft.id} disabled={busyDraftId === draft.id} onCancelled={refresh} />
                </>
              )}
            </div>
            {editingDraftId === draft.id && (
              <DraftEditor draft={draft} onClose={() => setEditingDraftId(null)} onSaved={refresh} />
            )}
            {targets.map((target) => (
              <div
                key={target.id}
                className="flex flex-wrap items-center gap-2 border-t border-border pt-3 first:border-t-0 first:pt-0"
              >
                <PlatformLogo platform={target.platform} size={20} />
                <span className="text-sm font-medium">{platformDef(target.platform)?.name ?? target.platform}</span>
                <span className={statusPillClass(target.status)}>{TARGET_STATUS_LABEL[target.status]}</span>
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
                    <button
                      type="button"
                      onClick={() => onRetry(draft.id)}
                      disabled={busyDraftId === draft.id}
                      className={secondaryButtonClass}
                    >
                      {busyDraftId === draft.id ? 'Retrying…' : 'Retry'}
                    </button>
                  </>
                )}
              </div>
            ))}
          </div>
        ))
      )}

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setOffset((o) => Math.max(0, o - PAGE_SIZE))}
          disabled={offset === 0 || draftsQuery.isPending}
          className={secondaryButtonClass}
        >
          Previous
        </button>
        <button
          type="button"
          onClick={() => setOffset((o) => o + PAGE_SIZE)}
          disabled={drafts.length < PAGE_SIZE || draftsQuery.isPending}
          className={secondaryButtonClass}
        >
          Next
        </button>
        <span className="text-[12px] text-muted-foreground">
          Showing {drafts.length === 0 ? 0 : offset + 1}–{offset + drafts.length}
        </span>
      </div>
    </div>
  );
}
