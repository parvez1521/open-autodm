'use client';

import { useState } from 'react';
import { useWorkspace } from '@/components/workspace/WorkspaceProvider';
import {
  sendWorkspaceRequest,
  workspaceRequestScopeFromSelection,
} from '@/lib/tenancy/clientRequest';
import type { PublishDraftWithTargets } from '@/app/api/publish/route';
import { cn } from '@/lib/utils';
import { inputClass, secondaryButtonClass } from './publishStyles';

/** Local datetime-local value (YYYY-MM-DDTHH:mm) for a stored ISO time. */
function toLocalInputValue(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/**
 * Inline editor for a scheduled (or draft) post (P0-7): title,
 * shared caption, and reschedule time. Only rendered for drafts in
 * 'scheduled' or 'draft' status — the route enforces the same rule.
 */
export function DraftEditor({
  draft,
  onClose,
  onSaved,
}: {
  draft: PublishDraftWithTargets['draft'];
  onClose: () => void;
  onSaved: () => void;
}) {
  const { workspaceRuntimeEnabled, selectedWorkspaceId } = useWorkspace();
  const requestScope = workspaceRequestScopeFromSelection({
    workspaceRuntimeEnabled,
    selectedWorkspaceId,
  });
  const [title, setTitle] = useState(draft.title);
  const [caption, setCaption] = useState(draft.global_caption ?? '');
  const [scheduledAt, setScheduledAt] = useState(toLocalInputValue(draft.scheduled_at));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      await sendWorkspaceRequest(requestScope, `/publish/${draft.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          globalCaption: caption,
          scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString() : undefined,
        }),
      });
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save changes.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3 rounded-lg border border-border bg-card p-4">
      <div className="space-y-1">
        <label htmlFor={`edit-title-${draft.id}`} className="text-[13px] font-medium">
          Title
        </label>
        <input
          id={`edit-title-${draft.id}`}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className={inputClass}
        />
      </div>
      <div className="space-y-1">
        <label htmlFor={`edit-caption-${draft.id}`} className="text-[13px] font-medium">
          Caption
        </label>
        <textarea
          id={`edit-caption-${draft.id}`}
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          rows={3}
          className={inputClass}
        />
      </div>
      <div className="space-y-1">
        <label htmlFor={`edit-scheduled-${draft.id}`} className="text-[13px] font-medium">
          Scheduled time
        </label>
        <input
          id={`edit-scheduled-${draft.id}`}
          type="datetime-local"
          value={scheduledAt}
          onChange={(e) => setScheduledAt(e.target.value)}
          className={inputClass}
        />
        <p className="text-[12px] text-muted-foreground">
          Changing the time moves every queued platform job with it.
        </p>
      </div>
      {error && <p className="text-[13px] text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button type="button" onClick={save} disabled={busy || title.trim() === ''} className={secondaryButtonClass}>
          {busy ? 'Saving…' : 'Save changes'}
        </button>
        <button type="button" onClick={onClose} disabled={busy} className={secondaryButtonClass}>
          Close
        </button>
      </div>
    </div>
  );
}

/** Two-step cancel button for a scheduled/draft post (P0-7). */
export function CancelDraftButton({
  draftId,
  disabled,
  onCancelled,
}: {
  draftId: string;
  disabled?: boolean;
  onCancelled: () => void;
}) {
  const { workspaceRuntimeEnabled, selectedWorkspaceId } = useWorkspace();
  const requestScope = workspaceRequestScopeFromSelection({
    workspaceRuntimeEnabled,
    selectedWorkspaceId,
  });
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        disabled={disabled}
        className={cn(secondaryButtonClass, 'text-red-600')}
      >
        Cancel post
      </button>
    );
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <span className="text-[13px]">Cancel this scheduled post?</span>
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          try {
            await sendWorkspaceRequest(requestScope, `/publish/${draftId}`, { method: 'DELETE' });
            onCancelled();
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Cancel failed. Try again.');
          } finally {
            setBusy(false);
          }
        }}
        className={cn(secondaryButtonClass, 'text-red-600')}
      >
        {busy ? 'Cancelling…' : 'Yes, cancel it'}
      </button>
      <button type="button" onClick={() => setConfirming(false)} disabled={busy} className={secondaryButtonClass}>
        Keep it
      </button>
      {error && <span className="text-[13px] text-red-600">{error}</span>}
    </span>
  );
}
