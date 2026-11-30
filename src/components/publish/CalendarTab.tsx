'use client';

import { useCallback, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { usePublishDraftsPaged } from '@/hooks/usePublish';
import type { PublishDraftWithTargets } from '@/app/api/publish/route';
import { platformDef } from '@/lib/publish/platforms';
import { cn } from '@/lib/utils';
import { secondaryButtonClass, statusPillClass } from './publishStyles';
import { CancelDraftButton, DraftEditor } from './DraftEditor';
import { isMissedSchedule } from '@/lib/publish/missedSchedule';

function dayKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function draftDayKey(draft: PublishDraftWithTargets['draft']): string {
  const when = draft.scheduled_at ?? draft.created_at;
  return dayKey(new Date(when));
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function CalendarTab() {
  const queryClient = useQueryClient();
  const [editingDraftId, setEditingDraftId] = useState<string | null>(null);
  const refresh = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ['publish-drafts-paged'] });
    await queryClient.invalidateQueries({ queryKey: ['publish-drafts'] });
  }, [queryClient]);
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [selectedDay, setSelectedDay] = useState<string>(dayKey(now));
  // P1-12: the calendar used to cap at 100 drafts with no way to see
  // the rest. Load more grows the window by 100 at a time.
  const [draftLimit, setDraftLimit] = useState(100);
  const draftsQuery = usePublishDraftsPaged({ status: '', limit: draftLimit, offset: 0 });
  const drafts = draftsQuery.data ?? [];

  const byDay = useMemo(() => {
    const map = new Map<string, PublishDraftWithTargets[]>();
    for (const entry of drafts) {
      const key = draftDayKey(entry.draft);
      const list = map.get(key) ?? [];
      list.push(entry);
      map.set(key, list);
    }
    return map;
  }, [drafts]);

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstWeekday = new Date(year, month, 1).getDay();
  const cells: (number | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  const monthName = new Date(year, month, 1).toLocaleString(undefined, { month: 'long', year: 'numeric' });
  const selectedDrafts = byDay.get(selectedDay) ?? [];

  const shiftMonth = (delta: number) => {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[15px] font-semibold">{monthName}</h2>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => shiftMonth(-1)} className={secondaryButtonClass}>
            Previous month
          </button>
          <button
            type="button"
            onClick={() => {
              setYear(now.getFullYear());
              setMonth(now.getMonth());
              setSelectedDay(dayKey(now));
            }}
            className={secondaryButtonClass}
          >
            Today
          </button>
          <button type="button" onClick={() => shiftMonth(1)} className={secondaryButtonClass}>
            Next month
          </button>
        </div>
      </div>
      <p className="text-[13px] text-muted-foreground">
        Posts are grouped by their scheduled time, or by when they were created when not scheduled. Click a day to see its posts.
      </p>

      {draftsQuery.isPending ? (
        <p className="text-sm text-muted-foreground">Loading posts…</p>
      ) : draftsQuery.isError ? (
        <div className="rounded-xl border border-border bg-card p-6">
          <p className="text-[13px] text-red-600">Could not load posts.</p>
          <button type="button" onClick={() => draftsQuery.refetch()} className={cn(secondaryButtonClass, 'mt-3')}>
            Retry
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-7 gap-1 text-center text-[12px] font-medium text-muted-foreground">
            {WEEKDAYS.map((d) => (
              <span key={d} className="py-1">
                {d}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((day, i) => {
              if (day === null) return <span key={`blank-${i}`} />;
              const key = dayKey(new Date(year, month, day));
              const count = byDay.get(key)?.length ?? 0;
              const isSelected = key === selectedDay;
              const isToday = key === dayKey(now);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedDay(key)}
                  className={cn(
                    'flex min-h-12 flex-col items-center justify-center rounded-lg border px-1 py-2 text-sm',
                    isSelected ? 'border-foreground bg-foreground text-background' : 'border-border bg-card text-foreground',
                    isToday && !isSelected && 'border-primary'
                  )}
                >
                  <span className="font-medium">{day}</span>
                  {count > 0 && (
                    <span className={cn('text-[11px]', isSelected ? 'text-background' : 'text-muted-foreground')}>
                      {count} post{count === 1 ? '' : 's'}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="rounded-xl border border-border bg-card p-5 space-y-3">
            <h3 className="text-[14px] font-semibold">
              {new Date(`${selectedDay}T12:00:00`).toLocaleDateString(undefined, {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </h3>
            {selectedDrafts.length === 0 ? (
              <p className="text-sm text-muted-foreground">No posts on this day.</p>
            ) : (
              selectedDrafts.map(({ draft, targets }) => (
                <div key={draft.id} className="border-t border-border pt-3 first:border-t-0 first:pt-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium">{draft.title}</span>
                    <span className={statusPillClass(draft.status)}>{draft.status}</span>
                    {isMissedSchedule(draft.scheduled_at, draft.status, targets.map((t) => t.status)) && (
                      <span className="rounded-full bg-red-100 px-2 py-0.5 text-[12px] font-medium text-red-700 dark:bg-red-950 dark:text-red-300">
                        Missed schedule
                      </span>
                    )}
                    <span className="text-[12px] text-muted-foreground">
                      {draft.scheduled_at
                        ? `Scheduled ${new Date(draft.scheduled_at).toLocaleTimeString()}`
                        : `Created ${new Date(draft.created_at).toLocaleTimeString()}`}
                    </span>
                  </div>
                  <p className="mt-1 text-[13px] text-muted-foreground">
                    {targets.map((t) => platformDef(t.platform)?.name ?? t.platform).join(', ') || 'No platforms'}
                  </p>
                  {(draft.status === 'scheduled' || draft.status === 'draft') && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingDraftId(editingDraftId === draft.id ? null : draft.id)}
                        className={secondaryButtonClass}
                      >
                        {editingDraftId === draft.id ? 'Close editor' : 'Edit / Reschedule'}
                      </button>
                      <CancelDraftButton draftId={draft.id} onCancelled={refresh} />
                    </div>
                  )}
                  {editingDraftId === draft.id && (
                    <div className="mt-2">
                      <DraftEditor draft={draft} onClose={() => setEditingDraftId(null)} onSaved={refresh} />
                    </div>
                  )}
                </div>
              ))
            )}
            {drafts.length >= draftLimit && (
              <button
                type="button"
                onClick={() => setDraftLimit((prev) => prev + 100)}
                className={cn(secondaryButtonClass, 'mt-3')}
              >
                Load more posts
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
