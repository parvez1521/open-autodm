'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useWorkspace } from '@/components/workspace/WorkspaceProvider';
import {
  sendWorkspaceRequest,
  workspaceRequestScopeFromSelection,
} from '@/lib/tenancy/clientRequest';
import { usePublishAccounts } from '@/hooks/usePublish';
import { PLATFORMS, platformDef } from '@/lib/publish/platforms';
import { cn } from '@/lib/utils';
import { inputClass, secondaryButtonClass, statusPillClass } from './publishStyles';
import { AvailabilityBadge } from './PlatformSelector';
import { ApiError } from '@/lib/api/client';

/** Platforms that connect by pasting credentials (POST /api/publish/accounts). */
const TOKEN_PLATFORMS = ['telegram', 'bluesky', 'mastodon', 'discord', 'wordpress'] as const;
/** Platforms that connect through their own OAuth connect route. */
const OAUTH_PLATFORMS = ['tiktok', 'threads', 'pinterest', 'reddit', 'youtube', 'linkedin'] as const;

type TokenFormState = Record<string, string>;

const TOKEN_FORM_FIELDS: Record<(typeof TOKEN_PLATFORMS)[number], { key: string; label: string; placeholder: string; secret?: boolean }[]> = {
  telegram: [
    { key: 'botToken', label: 'Bot token', placeholder: 'Token from @BotFather', secret: true },
    { key: 'chatId', label: 'Channel or chat', placeholder: '@channelname or numeric chat id' },
  ],
  bluesky: [
    { key: 'identifier', label: 'Handle', placeholder: 'you.bsky.social' },
    { key: 'appPassword', label: 'App password', placeholder: 'Create one in Bluesky Settings → App Passwords', secret: true },
  ],
  mastodon: [
    { key: 'instanceUrl', label: 'Instance URL', placeholder: 'https://mastodon.social' },
    { key: 'accessToken', label: 'Access token', placeholder: 'Token from your instance → Development', secret: true },
  ],
  discord: [
    { key: 'webhookUrl', label: 'Webhook URL', placeholder: 'https://discord.com/api/webhooks/…', secret: true },
  ],
  wordpress: [
    { key: 'siteUrl', label: 'Site URL', placeholder: 'https://example.com' },
    { key: 'username', label: 'Username', placeholder: 'WordPress username' },
    { key: 'appPassword', label: 'Application password', placeholder: 'Users → Profile → Application Passwords', secret: true },
  ],
};

export function AccountsTab() {
  const queryClient = useQueryClient();
  const { workspaceRuntimeEnabled, selectedWorkspaceId } = useWorkspace();
  const requestScope = workspaceRequestScopeFromSelection({
    workspaceRuntimeEnabled,
    selectedWorkspaceId,
  });
  const accountsQuery = usePublishAccounts();
  const accounts = accountsQuery.data ?? [];

  const [openForm, setOpenForm] = useState<string | null>(null);
  const [formValues, setFormValues] = useState<TokenFormState>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [oauthError, setOauthError] = useState<string | null>(null);
  const [busyPlatform, setBusyPlatform] = useState<string | null>(null);
  const [disconnectingId, setDisconnectingId] = useState<string | null>(null);
  // P1-8: disconnect warning — the drafts a disconnect would strand.
  const [disconnectWarning, setDisconnectWarning] = useState<{
    accountId: string;
    accountName: string;
    affected: { draftId: string; title: string; status: string; scheduledAt: string | null }[];
  } | null>(null);

  /** OAuth callbacks redirect back here with ?<platform>_connected=true
   * or ?<platform>_error=… — surface that plainly. */
  const callbackNotice = useMemo(() => {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    for (const platform of OAUTH_PLATFORMS) {
      if (params.get(`${platform}_connected`) === 'true') {
        return `${platformDef(platform)?.name ?? platform} connected.`;
      }
      const err = params.get(`${platform}_error`);
      if (err) return `${platformDef(platform)?.name ?? platform} connect failed: ${err}`;
    }
    return null;
  }, []);

  useEffect(() => {
    if (callbackNotice) {
      void queryClient.invalidateQueries({ queryKey: ['publish-accounts'] });
    }
  }, [callbackNotice, queryClient]);

  const onConnectToken = useCallback(
    async (platform: string) => {
      setFormError(null);
      setFormSuccess(null);
      setBusyPlatform(platform);
      try {
        const credentials: Record<string, string> = {};
        for (const field of TOKEN_FORM_FIELDS[platform as (typeof TOKEN_PLATFORMS)[number]] ?? []) {
          credentials[field.key] = (formValues[`${platform}:${field.key}`] ?? '').trim();
        }
        const res = await sendWorkspaceRequest<{ account?: { display_name?: string | null }; error?: string }>(
          requestScope,
          '/publish/accounts',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ platform, credentials }),
          }
        );
        setFormSuccess(`${platformDef(platform)?.name ?? platform} connected${res.account?.display_name ? ` as ${res.account.display_name}` : ''}.`);
        setOpenForm(null);
        setFormValues({});
        await queryClient.invalidateQueries({ queryKey: ['publish-accounts'] });
      } catch (err) {
        setFormError(err instanceof Error ? err.message : 'Connect failed. Try again.');
      } finally {
        setBusyPlatform(null);
      }
    },
    [formValues, requestScope, queryClient]
  );

  const onConnectOAuth = useCallback(
    async (platform: string) => {
      setOauthError(null);
      setBusyPlatform(platform);
      try {
        const res = await sendWorkspaceRequest<{ url?: string; message?: string }>(requestScope, `/${platform}/connect`);
        if (!res.url) throw new Error(res.message ?? `${platformDef(platform)?.name ?? platform} is not configured yet.`);
        window.location.href = res.url;
      } catch (err) {
        setOauthError(err instanceof Error ? err.message : 'Connect failed. Try again.');
      } finally {
        setBusyPlatform(null);
      }
    },
    [requestScope]
  );

  const onDisconnect = useCallback(
    async (id: string, query = '') => {
      setDisconnectingId(id);
      setFormError(null);
      setFormSuccess(null);
      try {
        const res = await sendWorkspaceRequest<{ affectedDrafts?: unknown[]; cancelledDrafts?: string[] }>(
          requestScope,
          `/publish/accounts/${id}${query}`,
          { method: 'DELETE' }
        );
        setDisconnectWarning(null);
        const cancelled = res.cancelledDrafts?.length ?? 0;
        setFormSuccess(
          cancelled > 0
            ? `Account disconnected. ${cancelled} scheduled post${cancelled === 1 ? '' : 's'} cancelled.`
            : 'Account disconnected.'
        );
        await queryClient.invalidateQueries({ queryKey: ['publish-accounts'] });
        await queryClient.invalidateQueries({ queryKey: ['publish-drafts-paged'] });
        await queryClient.invalidateQueries({ queryKey: ['publish-drafts'] });
      } catch (err) {
        // P1-8: 409 has_scheduled_posts carries the affected drafts —
        // show the warning instead of a bare error.
        if (err instanceof ApiError && err.status === 409) {
          const body = err.body as unknown as {
            error?: string;
            affectedDrafts?: { draftId: string; title: string; status: string; scheduledAt: string | null }[];
          };
          if (body.error === 'has_scheduled_posts' && body.affectedDrafts) {
            const account = accounts.find((a) => a.id === id);
            setDisconnectWarning({
              accountId: id,
              accountName: account?.display_name ?? account?.platform_user_id ?? 'This account',
              affected: body.affectedDrafts,
            });
            return;
          }
        }
        setFormError(err instanceof Error ? err.message : 'Disconnect failed. Try again.');
      } finally {
        setDisconnectingId(null);
      }
    },
    [requestScope, queryClient, accounts]
  );

  const onReconnect = useCallback(
    (platform: string) => {
      // Reconnect re-activates the soft-disconnected row (same OAuth
      // flow, or the token form) instead of creating a duplicate.
      if ((OAUTH_PLATFORMS as readonly string[]).includes(platform)) {
        void onConnectOAuth(platform);
      } else {
        setOpenForm(platform);
        setFormError(null);
        setFormSuccess(null);
      }
    },
    [onConnectOAuth]
  );

  return (
    <div className="space-y-6">
      {callbackNotice && <p className="text-[13px] text-emerald-600">{callbackNotice}</p>}
      {formSuccess && <p className="text-[13px] text-emerald-600">{formSuccess}</p>}
      {formError && <p className="text-[13px] text-red-600">{formError}</p>}
      {oauthError && <p className="text-[13px] text-red-600">{oauthError}</p>}
      {disconnectWarning && (
        <div className="space-y-3 rounded-xl border border-amber-600/50 bg-card p-4">
          <p className="text-[13px] leading-relaxed text-amber-600">
            Disconnecting {disconnectWarning.accountName} will strand {disconnectWarning.affected.length} scheduled
            post{disconnectWarning.affected.length === 1 ? '' : 's'} — their queued jobs would fail when their time
            comes:
          </p>
          <ul className="list-disc space-y-1 pl-5 text-[13px]">
            {disconnectWarning.affected.map((d) => (
              <li key={d.draftId}>
                {d.title} · {d.status}
                {d.scheduledAt ? ` · scheduled ${new Date(d.scheduledAt).toLocaleString()}` : ''}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onDisconnect(disconnectWarning.accountId, '?confirm=true&cancelScheduled=true')}
              disabled={disconnectingId === disconnectWarning.accountId}
              className={secondaryButtonClass}
            >
              {disconnectingId === disconnectWarning.accountId
                ? 'Working…'
                : `Disconnect and cancel ${disconnectWarning.affected.length} scheduled post${disconnectWarning.affected.length === 1 ? '' : 's'}`}
            </button>
            <button
              type="button"
              onClick={() => onDisconnect(disconnectWarning.accountId, '?confirm=true')}
              disabled={disconnectingId === disconnectWarning.accountId}
              className={secondaryButtonClass}
            >
              Disconnect anyway
            </button>
            <button type="button" onClick={() => setDisconnectWarning(null)} className={secondaryButtonClass}>
              Keep account
            </button>
          </div>
        </div>
      )}

      <div className="space-y-4">
        <h2 className="text-[15px] font-semibold">Connected accounts</h2>
        {accountsQuery.isPending ? (
          <p className="text-sm text-muted-foreground">Loading accounts…</p>
        ) : accountsQuery.isError ? (
          <div className="rounded-xl border border-border bg-card p-6">
            <p className="text-[13px] text-red-600">Could not load accounts.</p>
            <button type="button" onClick={() => accountsQuery.refetch()} className={cn(secondaryButtonClass, 'mt-3')}>
              Retry
            </button>
          </div>
        ) : accounts.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No social accounts connected yet. Connect one below — Facebook Pages and Instagram accounts connect through Settings instead.
          </p>
        ) : (
          accounts.map((account) => (
            <div key={account.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-4">
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                  <span>{platformDef(account.platform)?.name ?? account.platform}</span>
                  <span className={statusPillClass(account.is_active ? 'active' : 'inactive')}>
                    {account.is_active ? 'Connected' : 'Disconnected'}
                  </span>
                </p>
                <p className="mt-1 break-all text-[13px] text-muted-foreground">
                  {account.display_name ?? account.platform_user_id}
                  {account.connected_at ? ` · connected ${new Date(account.connected_at).toLocaleDateString()}` : ''}
                </p>
                {account.last_error && (
                  <p className="mt-1 text-[13px] text-red-600">Last error: {account.last_error}</p>
                )}
              </div>
              {account.is_active ? (
                <button
                  type="button"
                  onClick={() => onDisconnect(account.id)}
                  disabled={disconnectingId === account.id}
                  className={secondaryButtonClass}
                >
                  {disconnectingId === account.id ? 'Disconnecting…' : 'Disconnect'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onReconnect(account.platform)}
                  disabled={busyPlatform === account.platform}
                  className={secondaryButtonClass}
                >
                  {busyPlatform === account.platform ? 'Connecting…' : 'Reconnect'}
                </button>
              )}
            </div>
          ))
        )}
      </div>

      <div className="space-y-4">
        <h2 className="text-[15px] font-semibold">Connect a platform</h2>
        {PLATFORMS.map((def) => {
          if (def.id === 'facebook' || def.id === 'instagram') {
            return (
              <div key={def.id} className="rounded-xl border border-border bg-card p-4 space-y-2">
                <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                  {def.name} <AvailabilityBadge availability={def.availability} />
                </p>
                <p className="text-[13px] leading-relaxed text-muted-foreground">
                  {def.name} connects through the dashboard, not here.
                </p>
                <Link href="/settings" className={secondaryButtonClass}>
                  Connect in Settings
                </Link>
              </div>
            );
          }
          if (def.availability === 'unavailable') {
            return (
              <div key={def.id} className="rounded-xl border border-border bg-card p-4 space-y-2">
                <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                  {def.name} <AvailabilityBadge availability={def.availability} />
                </p>
                <p className="text-[13px] leading-relaxed text-muted-foreground">{def.reason}</p>
              </div>
            );
          }
          // Gated platforms are Coming Soon: the registry reason is
          // shown and no Connect button is offered — the OAuth route
          // would only 409 with *_not_configured until the gate lifts.
          if (def.availability === 'gated') {
            return (
              <div key={def.id} className="rounded-xl border border-border bg-card p-4 space-y-2">
                <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                  {def.name} <AvailabilityBadge availability={def.availability} />
                </p>
                <p className="text-[13px] leading-relaxed text-muted-foreground">{def.reason}</p>
              </div>
            );
          }
          if ((TOKEN_PLATFORMS as readonly string[]).includes(def.id)) {
            const isOpen = openForm === def.id;
            return (
              <div key={def.id} className="rounded-xl border border-border bg-card p-4 space-y-3">
                <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                  {def.name} <AvailabilityBadge availability={def.availability} />
                </p>
                {isOpen ? (
                  <div className="space-y-3">
                    {(TOKEN_FORM_FIELDS[def.id as (typeof TOKEN_PLATFORMS)[number]] ?? []).map((field) => (
                      <div key={field.key}>
                        <label className="mb-1.5 block text-[13px] font-medium">{field.label}</label>
                        <input
                          type={field.secret ? 'password' : 'text'}
                          autoComplete="off"
                          value={formValues[`${def.id}:${field.key}`] ?? ''}
                          onChange={(e) =>
                            setFormValues((prev) => ({ ...prev, [`${def.id}:${field.key}`]: e.target.value }))
                          }
                          placeholder={field.placeholder}
                          className={inputClass}
                        />
                      </div>
                    ))}
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => onConnectToken(def.id)}
                        disabled={busyPlatform === def.id}
                        className={secondaryButtonClass}
                      >
                        {busyPlatform === def.id ? 'Verifying…' : `Connect ${def.name}`}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenForm(null);
                          setFormError(null);
                        }}
                        className={secondaryButtonClass}
                      >
                        Cancel
                      </button>
                    </div>
                    <p className="text-[12px] text-muted-foreground">
                      The credentials are verified live against {def.name} before anything is stored, and stored encrypted.
                    </p>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setOpenForm(def.id);
                      setFormError(null);
                      setFormSuccess(null);
                    }}
                    className={secondaryButtonClass}
                  >
                    Connect {def.name}
                  </button>
                )}
              </div>
            );
          }
          // OAuth platforms. Gated platforms never reach this branch
          // (handled above) — only an operational OAuth platform
          // offers a Connect button here.
          return (
            <div key={def.id} className="rounded-xl border border-border bg-card p-4 space-y-2">
              <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                {def.name} <AvailabilityBadge availability={def.availability} />
              </p>
              {def.reason && <p className="text-[13px] leading-relaxed text-muted-foreground">{def.reason}</p>}
              <button
                type="button"
                onClick={() => onConnectOAuth(def.id)}
                disabled={busyPlatform === def.id}
                className={secondaryButtonClass}
              >
                {busyPlatform === def.id ? 'Connecting…' : `Connect ${def.name}`}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
