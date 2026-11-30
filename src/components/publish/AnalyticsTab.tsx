'use client';

import { useMemo } from 'react';
import { usePublishActivity, usePublishDraftsPaged } from '@/hooks/usePublish';
import { PLATFORMS, platformDef } from '@/lib/publish/platforms';
import { cn } from '@/lib/utils';
import { secondaryButtonClass } from './publishStyles';

function dayKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function AnalyticsTab() {
  const draftsQuery = usePublishDraftsPaged({ status: '', limit: 100, offset: 0 });
  const activityQuery = usePublishActivity({ status: '', platform: '', limit: 100, offset: 0 });
  const drafts = draftsQuery.data ?? [];
  const activity = activityQuery.data ?? [];

  const stats = useMemo(() => {
    const perPlatform = new Map<string, { published: number; failed: number; pending: number }>();
    const ensure = (id: string) => {
      const row = perPlatform.get(id) ?? { published: 0, failed: 0, pending: 0 };
      perPlatform.set(id, row);
      return row;
    };
    let scheduled = 0;
    let publishedDrafts = 0;
    let failedDrafts = 0;
    let partialDrafts = 0;
    for (const { draft, targets } of drafts) {
      if (draft.status === 'scheduled') scheduled += 1;
      if (draft.status === 'published') publishedDrafts += 1;
      if (draft.status === 'failed') failedDrafts += 1;
      if (draft.status === 'partial') partialDrafts += 1;
      for (const target of targets) {
        const row = ensure(target.platform);
        if (target.status === 'published') row.published += 1;
        else if (target.status === 'failed') row.failed += 1;
        else row.pending += 1;
      }
    }
    let publishedAttempts = 0;
    let failedAttempts = 0;
    for (const item of activity) {
      const outcome = item.outcome ?? item.status;
      if (outcome === 'published') publishedAttempts += 1;
      else if (outcome === 'failed') failedAttempts += 1;
    }
    // Published per day for the last 14 days, from target published_at.
    const perDay = new Map<string, number>();
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      perDay.set(dayKey(d), 0);
    }
    for (const { targets } of drafts) {
      for (const target of targets) {
        if (target.status === 'published' && target.published_at) {
          const key = dayKey(new Date(target.published_at));
          if (perDay.has(key)) perDay.set(key, (perDay.get(key) ?? 0) + 1);
        }
      }
    }
    const totalPublished = publishedAttempts > 0 ? publishedAttempts : [...perPlatform.values()].reduce((n, r) => n + r.published, 0);
    const totalFailed = failedAttempts > 0 ? failedAttempts : [...perPlatform.values()].reduce((n, r) => n + r.failed, 0);
    const successRate =
      totalPublished + totalFailed > 0
        ? Math.round((totalPublished / (totalPublished + totalFailed)) * 100)
        : null;
    return {
      totalDrafts: drafts.length,
      scheduled,
      publishedDrafts,
      failedDrafts,
      partialDrafts,
      perPlatform,
      totalPublished,
      totalFailed,
      successRate,
      perDay,
    };
  }, [drafts, activity]);

  const loading = draftsQuery.isPending || activityQuery.isPending;
  const errored = draftsQuery.isError || activityQuery.isError;
  const maxDay = Math.max(0, ...stats.perDay.values());

  return (
    <div className="space-y-6">
      <p className="text-[13px] leading-relaxed text-muted-foreground">
        Counts only — computed from your posts and publishing attempts. No views, likes or comments are stored by
        OpenDM, so engagement stats are not available here.
      </p>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading stats…</p>
      ) : errored ? (
        <div className="rounded-xl border border-border bg-card p-6">
          <p className="text-[13px] text-red-600">Could not load stats.</p>
          <button
            type="button"
            onClick={() => {
              void draftsQuery.refetch();
              void activityQuery.refetch();
            }}
            className={cn(secondaryButtonClass, 'mt-3')}
          >
            Retry
          </button>
        </div>
      ) : (
        <>
          <div className="rounded-xl border border-border bg-card p-5">
            <h2 className="text-[15px] font-semibold">Totals</h2>
            <dl className="mt-3 space-y-2 text-[13px]">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Posts created</dt>
                <dd className="font-medium">{stats.totalDrafts}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Scheduled (waiting)</dt>
                <dd className="font-medium">{stats.scheduled}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Posts fully published</dt>
                <dd className="font-medium">{stats.publishedDrafts}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Posts partially published</dt>
                <dd className="font-medium">{stats.partialDrafts}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Posts fully failed</dt>
                <dd className="font-medium">{stats.failedDrafts}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Published targets</dt>
                <dd className="font-medium">{stats.totalPublished}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Failed targets</dt>
                <dd className="font-medium">{stats.totalFailed}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Success rate</dt>
                <dd className="font-medium">
                  {stats.successRate === null ? 'No published or failed posts yet' : `${stats.successRate}%`}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <h2 className="text-[15px] font-semibold">By platform</h2>
            {[...stats.perPlatform.entries()].length === 0 ? (
              <p className="mt-2 text-[13px] text-muted-foreground">No targets yet — publish a post to see per-platform counts.</p>
            ) : (
              <dl className="mt-3 space-y-3">
                {PLATFORMS.filter((p) => stats.perPlatform.has(p.id)).map((p) => {
                  const row = stats.perPlatform.get(p.id) ?? { published: 0, failed: 0, pending: 0 };
                  return (
                    <div key={p.id}>
                      <div className="flex justify-between gap-4 text-[13px]">
                        <dt className="font-medium">{p.name}</dt>
                        <dd className="text-muted-foreground">
                          {row.published} published · {row.failed} failed · {row.pending} pending
                        </dd>
                      </div>
                      <div className="mt-1 h-2 overflow-hidden rounded-full bg-background">
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{
                            width:
                              row.published + row.failed + row.pending > 0
                                ? `${Math.round((row.published / (row.published + row.failed + row.pending)) * 100)}%`
                                : '0%',
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </dl>
            )}
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <h2 className="text-[15px] font-semibold">Published per day — last 14 days</h2>
            <dl className="mt-3 space-y-2">
              {[...stats.perDay.entries()].map(([day, count]) => (
                <div key={day} className="flex items-center gap-3 text-[13px]">
                  <dt className="w-24 shrink-0 text-muted-foreground">
                    {new Date(`${day}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                  </dt>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-background">
                    <div
                      className="h-full rounded-full bg-foreground"
                      style={{ width: maxDay > 0 ? `${Math.round((count / maxDay) * 100)}%` : '0%' }}
                    />
                  </div>
                  <dd className="w-6 text-right font-medium">{count}</dd>
                </div>
              ))}
            </dl>
          </div>
        </>
      )}
    </div>
  );
}
