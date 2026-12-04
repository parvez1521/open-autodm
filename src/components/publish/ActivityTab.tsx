'use client';

import { useState } from 'react';
import { usePublishActivity } from '@/hooks/usePublish';
import { PLATFORMS, platformDef } from '@/lib/publish/platforms';
import { cn } from '@/lib/utils';
import { inputClass, secondaryButtonClass, statusPillClass } from './publishStyles';
import { PlatformLogo } from './PlatformLogo';

const PAGE_SIZE = 50;

function truncateJson(value: Record<string, unknown> | null): string {
  if (!value) return '';
  const json = JSON.stringify(value, null, 2);
  return json.length > 2000 ? `${json.slice(0, 2000)}… (truncated)` : json;
}

export function ActivityTab() {
  const [statusFilter, setStatusFilter] = useState('');
  const [platformFilter, setPlatformFilter] = useState('');
  const [offset, setOffset] = useState(0);
  const activityQuery = usePublishActivity({
    status: statusFilter,
    platform: platformFilter,
    limit: PAGE_SIZE,
    offset,
  });
  const activity = activityQuery.data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor="activity-status" className="text-[13px] font-medium">
          Status
        </label>
        <select
          id="activity-status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setOffset(0);
          }}
          className={cn(inputClass, 'w-auto')}
        >
          <option value="">All</option>
          <option value="published">Published</option>
          <option value="failed">Failed</option>
          <option value="skipped">Skipped</option>
        </select>
        <label htmlFor="activity-platform" className="text-[13px] font-medium">
          Platform
        </label>
        <select
          id="activity-platform"
          value={platformFilter}
          onChange={(e) => {
            setPlatformFilter(e.target.value);
            setOffset(0);
          }}
          className={cn(inputClass, 'w-auto')}
        >
          <option value="">All platforms</option>
          {PLATFORMS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      {activityQuery.isPending ? (
        <p className="text-sm text-muted-foreground">Loading activity…</p>
      ) : activityQuery.isError ? (
        <div className="rounded-xl border border-border bg-card p-6">
          <p className="text-[13px] text-red-600">Could not load activity.</p>
          <button type="button" onClick={() => activityQuery.refetch()} className={cn(secondaryButtonClass, 'mt-3')}>
            Retry
          </button>
        </div>
      ) : activity.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No publishing attempts yet. Attempts appear here after a post is published or fails.
        </p>
      ) : (
        activity.map((item) => {
          const outcome = item.outcome ?? item.status ?? 'unknown';
          return (
            <div key={item.id} className="rounded-xl border border-border bg-card p-5 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                {item.platform && <PlatformLogo platform={item.platform} size={20} />}
                <span className="text-sm font-medium">{platformDef(item.platform ?? '')?.name ?? item.platform ?? 'Unknown platform'}</span>
                <span className={statusPillClass(outcome)}>{outcome}</span>
                <span className="text-[12px] text-muted-foreground">{new Date(item.created_at).toLocaleString()}</span>
              </div>
              <p className="text-[13px] text-foreground">{item.draftTitle ?? 'Untitled post'}</p>
              {item.http_status !== null && (
                <p className="text-[12px] text-muted-foreground">Platform HTTP status: {item.http_status}</p>
              )}
              {item.error_message && <p className="text-[13px] text-red-600">{item.error_message}</p>}
              {item.platform_post_url && (
                <a
                  href={item.platform_post_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-[13px] font-medium text-primary underline-offset-2 hover:underline"
                >
                  View published post
                </a>
              )}
              {item.api_response && (
                <details className="text-[12px]">
                  <summary className="cursor-pointer font-medium text-muted-foreground">Platform response</summary>
                  <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-all rounded-lg bg-background p-3 text-[12px] text-muted-foreground">
                    {truncateJson(item.api_response)}
                  </pre>
                </details>
              )}
            </div>
          );
        })
      )}

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setOffset((o) => Math.max(0, o - PAGE_SIZE))}
          disabled={offset === 0 || activityQuery.isPending}
          className={secondaryButtonClass}
        >
          Previous
        </button>
        <button
          type="button"
          onClick={() => setOffset((o) => o + PAGE_SIZE)}
          disabled={activity.length < PAGE_SIZE || activityQuery.isPending}
          className={secondaryButtonClass}
        >
          Next
        </button>
        <span className="text-[12px] text-muted-foreground">
          Showing {activity.length === 0 ? 0 : offset + 1}–{offset + activity.length}
        </span>
      </div>
    </div>
  );
}
