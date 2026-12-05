'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useWorkspace } from '@/components/workspace/WorkspaceProvider';
import {
  sendWorkspaceRequest,
  workspaceRequestScopeFromSelection,
} from '@/lib/tenancy/clientRequest';
import {
  useFacebookPageOptions,
  useInstagramAccountOptions,
  usePublishAccounts,
  usePublishConfiguredPlatforms,
} from '@/hooks/usePublish';
import { PLATFORMS, platformDef } from '@/lib/publish/platforms';
import { motion, AnimatePresence } from 'motion/react';
import { EASE_OUT } from '@/lib/motion/presets';
import { Stagger, StaggerItem } from '@/components/motion/primitives';
import { PlatformLogo } from './PlatformLogo';
import { cn } from '@/lib/utils';
import { secondaryButtonClass, statusPillClass } from './publishStyles';
import { AvailabilityBadge } from './PlatformSelector';
import { ApiError } from '@/lib/api/client';

/** Platforms that connect by pasting credentials (POST /api/publish/accounts). */
/** Platforms that connect through their own OAuth connect route. */
const OAUTH_PLATFORMS = ['tiktok', 'threads', 'youtube'] as const;



export function AccountsTab() {
  const queryClient = useQueryClient();
  const { workspaceRuntimeEnabled, selectedWorkspaceId } = useWorkspace();
  const requestScope = workspaceRequestScopeFromSelection({
    workspaceRuntimeEnabled,
    selectedWorkspaceId,
  });
  const accountsQuery = usePublishAccounts();
  const accounts = accountsQuery.data ?? [];
  // OAuth setup readiness (worker vars present?) — a gated platform
  // only offers its Connect button once its app is set up.
  const configuredQuery = usePublishConfiguredPlatforms();
  const configured = configuredQuery.data ?? {};
  // Facebook Pages + Instagram accounts live in their own tables
  // (not social_accounts) — the same option hooks the Compose
  // picker uses, so the "add another" label can never disagree
  // with the picker.
  const pagesQuery = useFacebookPageOptions();
  const instagramQuery = useInstagramAccountOptions();
  const pages = pagesQuery.data ?? [];
  const instagramAccounts = instagramQuery.data ?? [];

  /** Active connected accounts per platform — the same counts the
   * Compose picker sees. Active only: a soft-disconnected row is
   * not a usable account, so it does not count toward "another". */
  const connectedCount = useCallback(
    (platform: string): number => {
      if (platform === 'facebook') return pages.length;
      if (platform === 'instagram') return instagramAccounts.length;
      return accounts.filter((a) => a.platform === platform && a.is_active).length;
    },
    [accounts, pages, instagramAccounts]
  );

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


  const onConnectOAuth = useCallback(
    async (platform: string) => {
      setOauthError(null);
      setBusyPlatform(platform);
      try {
        const res = await sendWorkspaceRequest<{ url?: string; message?: string }>(requestScope, `/${platform}/connect`);
        if (!res.url) throw new Error(res.message ?? `${platformDef(platform)?.name ?? platform} couldn't be connected yet — please try again later.`);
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
      // flow) instead of creating a duplicate. Every remaining
      // account is OAuth — Facebook/Instagram reconnect in Settings.
      void onConnectOAuth(platform);
    },
    [onConnectOAuth]
  );

  return (
    <div className="space-y-6">
      {callbackNotice && <p className="text-[13px] text-emerald-600">{callbackNotice}</p>}
      {formSuccess && <p className="text-[13px] text-emerald-600">{formSuccess}</p>}
      {formError && <p className="text-[13px] text-red-600">{formError}</p>}
      {oauthError && <p className="text-[13px] text-red-600">{oauthError}</p>}
      {/* Motion (2026-12-04 redesign): the warning fades + rises in
          when a disconnect would strand scheduled posts, and fades
          out when dismissed — AnimatePresence, no state inside. */}
      <AnimatePresence>
      {disconnectWarning && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: EASE_OUT }}
          className="space-y-3 rounded-xl border border-amber-600/50 bg-card p-4"
        >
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
        </motion.div>
      )}
      </AnimatePresence>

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
          // Motion (2026-12-04 redesign): rows fade in on load and
          // fade out on disconnect — AnimatePresence around the list.
          <AnimatePresence>
          {accounts.map((account) => (
            <motion.div
              key={account.id}
              initial={{ opacity: 0.3, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25, ease: EASE_OUT }}
              className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-4"
            >
              <PlatformLogo platform={account.platform} size={28} />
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
            </motion.div>
          ))}
          </AnimatePresence>
        )}
      </div>

      {/* Motion (2026-12-04 redesign): platform cards stagger in on
          mount (shared Stagger/StaggerItem — static render under
          prefers-reduced-motion). */}
      <Stagger className="space-y-4">
        <h2 className="text-[15px] font-semibold">Connect a platform</h2>
        {PLATFORMS.map((def) => {
          if (def.id === 'facebook' || def.id === 'instagram') {
            // Add-another (owner, 2026-12-05): the connect routes
            // return the OAuth URL directly, so this card connects
            // right here — no Settings detour. The callback inserts
            // each newly granted Page / account, so a second connect
            // adds another instead of replacing the first.
            const count = connectedCount(def.id);
            return (
              <StaggerItem key={def.id}>
              <div className="rounded-xl border border-border bg-card p-4 space-y-2">
                <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                  <PlatformLogo platform={def.id} size={24} /> {def.name} <AvailabilityBadge availability={def.availability} connected={count > 0} />
                </p>
                <p className="text-[13px] leading-relaxed text-muted-foreground">
                  {count > 0
                    ? `${count} account${count === 1 ? '' : 's'} connected.`
                    : `Connect your ${def.name} account to cross-post here.`}
                </p>
                <button
                  type="button"
                  onClick={() => onConnectOAuth(def.id)}
                  disabled={busyPlatform === def.id}
                  className={secondaryButtonClass}
                >
                  {busyPlatform === def.id
                    ? 'Connecting…'
                    : count > 0
                      ? `Add another ${def.name} account`
                      : `Connect ${def.name}`}
                </button>
              </div>
              </StaggerItem>
            );
          }
          if (def.availability === 'unavailable') {
            return (
              <StaggerItem key={def.id}>
              <div className="rounded-xl border border-border bg-card p-4 space-y-2">
                <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                  <PlatformLogo platform={def.id} size={24} /> {def.name} <AvailabilityBadge availability={def.availability} />
                </p>
              </div>
              </StaggerItem>
            );
          }
          // Gated platforms are Coming Soon: no Connect button is
          // offered while the platform app is not set up — the OAuth
          // route would only 409 with *_not_configured until the gate
          // lifts. Name + badge only; the registry reason stays
          // internal (see platforms.ts). Once the OAuth client vars
          // ARE set (configured), the Connect button appears: the
          // platform is past "coming soon" and ready to connect. No
          // badge on that card while nothing is connected —
          // "Coming Soon" next to a working Connect button would
          // contradict it. Once an account IS connected the card
          // shows the Connected badge instead (see the configured
          // branch below), matching the Compose tiles.
          if (def.availability === 'gated') {
            const isOAuthPlatform = (OAUTH_PLATFORMS as readonly string[]).includes(def.id);
            if (isOAuthPlatform && configured[def.id] === true) {
              // Add-another (owner, 2026-12-05): the OAuth flow
              // already supports a second account — the callback
              // upserts per channel, and YouTube's prompt=consent
              // lets you pick a different Google account — the
              // button just never said so. Once one is connected
              // it reads "Add another" and the card shows the
              // Connected badge.
              const count = connectedCount(def.id);
              return (
                <StaggerItem key={def.id}>
                <div className="rounded-xl border border-border bg-card p-4 space-y-2">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                    <PlatformLogo platform={def.id} size={24} /> {def.name}
                    {count > 0 && <AvailabilityBadge availability={def.availability} connected />}
                  </p>
                  <p className="text-[13px] leading-relaxed text-muted-foreground">
                    {count > 0
                      ? `${count} account${count === 1 ? '' : 's'} connected.`
                      : 'Ready to connect — your app is set up.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => onConnectOAuth(def.id)}
                    disabled={busyPlatform === def.id}
                    className={secondaryButtonClass}
                  >
                    {busyPlatform === def.id
                      ? 'Connecting…'
                      : count > 0
                        ? `Add another ${def.name} account`
                        : `Connect ${def.name}`}
                  </button>
                </div>
                </StaggerItem>
              );
            }
            return (
              <StaggerItem key={def.id}>
              <div className="rounded-xl border border-border bg-card p-4 space-y-2">
                <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                  <PlatformLogo platform={def.id} size={24} /> {def.name} <AvailabilityBadge availability={def.availability} />
                </p>
              </div>
              </StaggerItem>
            );
          }
          // OAuth platforms. Gated platforms never reach this branch
          // (handled above) — only an operational OAuth platform
          // offers a Connect button here. Same add-another rule as
          // the gated card: once an account is connected the button
          // offers another instead of a first connect.
          const count = connectedCount(def.id);
          return (
            <StaggerItem key={def.id}>
            <div className="rounded-xl border border-border bg-card p-4 space-y-2">
              <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                <PlatformLogo platform={def.id} size={24} /> {def.name} <AvailabilityBadge availability={def.availability} connected={count > 0} />
              </p>
              {count > 0 && (
                <p className="text-[13px] leading-relaxed text-muted-foreground">
                  {count} account{count === 1 ? '' : 's'} connected.
                </p>
              )}
              <button
                type="button"
                onClick={() => onConnectOAuth(def.id)}
                disabled={busyPlatform === def.id}
                className={secondaryButtonClass}
              >
                {busyPlatform === def.id
                  ? 'Connecting…'
                  : count > 0
                    ? `Add another ${def.name} account`
                    : `Connect ${def.name}`}
              </button>
            </div>
            </StaggerItem>
          );
        })}
      </Stagger>
    </div>
  );
}
