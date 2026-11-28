"use client";

import { useEffect, useMemo, useState } from "react";
import { MagnifyingGlass, Users, ChatCircle, PaperPlaneTilt, Image as ImageIcon, CursorClick, ArrowsClockwise, Warning, At, Envelope, DownloadSimple } from "@/components/phosphor";
import { cn } from "@/lib/utils";
import { PillToggle, InstagramGlyph, FacebookGlyph } from "@/components/ui/PillToggle";
import { useContacts, type ContactFromDB } from "@/hooks/useContacts";
import { useContactSettings, useSaveContactSettings } from "@/hooks/useContactSettings";
import { useLeads, type LeadFromDB } from "@/hooks/useLeads";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import {
  workspaceRequestScopeFromSelection,
  assertWorkspaceRequestScope,
} from "@/lib/tenancy/clientRequest";
import { getSharedSession } from "@/lib/api/client";

/**
 * Contacts - every unique audience member captured through an automation:
 * they commented a trigger keyword, DM'd one, story-replied one, or tapped a
 * flow button. Enriched with username + follow status from Instagram's
 * profile API as the engine interacts with them.
 *
 * Leads tab (2026-11-17): email/phone values audience members submitted
 * in reply to a lead-form ask. Read-only — these are values people
 * voluntarily typed in a DM; nothing here is ever sent anywhere.
 */

const TRIGGER_CONFIG: Record<string, { label: string; icon: React.ComponentType<{ className?: string }>; className: string }> = {
    comment: { label: "Comment", icon: ChatCircle, className: "bg-[#F97316]/10 text-[#F97316] border-[#F97316]/20" },
    dm: { label: "DM Keyword", icon: PaperPlaneTilt, className: "bg-blue-500/10 text-blue-500 border-blue-500/20" },
    story_reply: { label: "Story Reply", icon: ImageIcon, className: "bg-green-500/10 text-green-500 border-green-500/20" },
    story_mention: { label: "Story Mention", icon: At, className: "bg-amber-500/10 text-amber-500 border-amber-500/20" },
    button: { label: "Button Tap", icon: CursorClick, className: "bg-primary/10 text-primary border-primary/20" },
};

const AVATAR_GRADIENTS = [
    "from-pink-500 to-orange-400",
    "from-slate-500 to-slate-400",
    "from-emerald-500 to-teal-400",
    "from-amber-500 to-red-400",
    "from-sky-500 to-blue-500",
];

function avatarGradient(seed: string): string {
    let hash = 0;
    for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
    return AVATAR_GRADIENTS[hash % AVATAR_GRADIENTS.length]!;
}

function relationshipBadge(contact: ContactFromDB) {
    if (contact.follows_business === true) {
        return <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border bg-green-500/10 text-green-500 border-green-500/20">Follows You</span>;
    }
    if (contact.follows_business === false) {
        return <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border bg-amber-500/10 text-amber-500 border-amber-500/20">Not Following</span>;
    }
    return <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border bg-muted/40 text-muted-foreground border-border/50">Unknown</span>;
}

function formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/** "DM sent" column (owner request, 2026-11-27): date + time in the viewer's locale. */
function formatDateTime(iso: string): string {
    return new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
}

/** Channel tabs (owner request, 2026-11-28): Instagram and Facebook
 * contacts are shown separately — one `contacts` table holds both, so
 * without the split the list mixes the two channels. Same persistence
 * pattern as 'opendm-automations-channel' / 'opendm-analytics-channel':
 * the choice survives reloads; Instagram is the default on first visit. */
type ChannelTab = "instagram" | "facebook";
const CONTACTS_CHANNEL_STORAGE_KEY = "opendm-contacts-channel";

export function ContactsList() {
    const [channelTab, setChannelTab] = useState<ChannelTab>(() => {
        if (typeof window === "undefined") return "instagram";
        try {
            return window.localStorage.getItem(CONTACTS_CHANNEL_STORAGE_KEY) === "facebook" ? "facebook" : "instagram";
        } catch {
            return "instagram";
        }
    });
    useEffect(() => {
        try {
            window.localStorage.setItem(CONTACTS_CHANNEL_STORAGE_KEY, channelTab);
        } catch {
            // Storage unavailable (private mode) — the tab still
            // works for this visit; nothing else depends on it.
        }
    }, [channelTab]);
    // isPending (not isLoading): while the WorkspaceProvider scope is
    // 'unavailable' the query is DISABLED and TanStack reports
    // isLoading false with no data — the old flag skipped the
    // skeleton and the empty state ("No Contacts Yet") flashed on
    // every reload until the scope resolved. isPending stays true
    // while disabled-with-no-data, so the skeleton holds until the
    // contacts actually arrive. (2026-11-23, audit #12 follow-up —
    // same class as the 0080aff settings/dashboard fixes.)
    const { data: contacts, isPending, error: contactsError, refetch, isFetching } = useContacts(undefined, channelTab);
    const [search, setSearch] = useState("");
    // Leads tab (2026-11-17): the leads query only fires when the tab is
    // open, so the contacts page costs nothing extra by default.
    const [tab, setTab] = useState<"contacts" | "leads">("contacts");
    const { data: leads, isPending: leadsPending, error: leadsError, refetch: refetchLeads, isFetching: leadsFetching } = useLeads(undefined, tab === "leads");
    const [exporting, setExporting] = useState(false);
    const [exportError, setExportError] = useState<string | null>(null);
    const { workspaceRuntimeEnabled, selectedWorkspaceId } = useWorkspace();
    // "Save contacts" toggle (owner request, 2026-11-27): when off,
    // people who trigger an automation still get their DM — they just
    // aren't added to Contacts. The switch updates optimistically and
    // rolls back on a failed save (see useContactSettings).
    const { data: saveContacts, isPending: settingsPending, error: settingsError } = useContactSettings();
    const saveSettingsMutation = useSaveContactSettings();
    const [settingsSaveError, setSettingsSaveError] = useState<string | null>(null);

    async function handleSaveContactsToggle() {
        if (settingsPending || saveSettingsMutation.isPending) return;
        const next = !(saveContacts ?? true);
        setSettingsSaveError(null);
        try {
            await saveSettingsMutation.mutateAsync(next);
        } catch (err) {
            setSettingsSaveError(err instanceof Error ? err.message : "Could not save the setting.");
        }
    }

    // CSV export (owner decision, 2026-11-17): downloads every
    // captured contact as a dated CSV — backup/list only, no
    // bulk-DM or outreach action (Meta forbids cold-DMing exported
    // contacts). Same auth + workspace discipline as the list read:
    // the Bearer token rides from the shared session, the workspace
    // selector rides the x-workspace-id header when workspace mode
    // is on, and a missing selection fails before any request.
    async function handleExport() {
        setExportError(null);
        const scope = workspaceRequestScopeFromSelection({
            workspaceRuntimeEnabled,
            selectedWorkspaceId,
        });
        try {
            assertWorkspaceRequestScope(scope);
        } catch (err) {
            setExportError(err instanceof Error ? err.message : "Workspace is required to export.");
            return;
        }
        setExporting(true);
        try {
            const session = await getSharedSession();
            const headers = new Headers();
            if (session?.access_token) headers.set("Authorization", `Bearer ${session.access_token}`);
            if (scope.kind === "workspace") headers.set("x-workspace-id", scope.workspaceId);
            const res = await fetch("/api/contacts/export", { headers });
            if (!res.ok) {
                let message = `Export failed (${res.status})`;
                try {
                    const body = (await res.json()) as { error?: unknown };
                    if (typeof body?.error === "string" && body.error) message = body.error;
                } catch {
                    // Keep the status-based message.
                }
                throw new Error(message);
            }
            const blob = await res.blob();
            const match = /filename="([^"]+)"/.exec(res.headers.get("Content-Disposition") ?? "");
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = match?.[1] ?? "contacts.csv";
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
        } catch (err) {
            setExportError(err instanceof Error ? err.message : "Export failed.");
        } finally {
            setExporting(false);
        }
    }

    const filtered = useMemo(() => {
        if (!contacts) return [];
        const q = search.trim().toLowerCase();
        if (!q) return contacts;
        return contacts.filter((c) =>
            (c.username ?? "").toLowerCase().includes(q) ||
            c.audience_ig_user_id.includes(q) ||
            (c.automations?.name ?? "").toLowerCase().includes(q)
        );
    }, [contacts, search]);

    if (isPending) {
        return (
            <div className="flex flex-col space-y-4">
                {[1, 2, 3].map((i) => (
                    <div key={i} className="h-20 rounded-xl bg-muted/30 border border-border/40 animate-pulse" />
                ))}
            </div>
        );
    }

    // QA fix (2026-11-08): a failed contacts fetch used to render the
    // "No Contacts Yet" empty state — a settled failure is not an
    // empty list. It now gets its own retryable error state; the
    // empty state is reserved for a settled, successful empty result.
    if (contactsError && !contacts) {
        return (
            <div className="flex flex-col items-center justify-center p-12 text-center border border-destructive/30 rounded-xl" role="alert">
                <div className="w-11 h-11 rounded-xl bg-destructive/10 flex items-center justify-center mb-4">
                    <Warning className="w-5 h-5 text-destructive" />
                </div>
                <h3 className="text-[15px] font-heading font-semibold mb-1 text-foreground">Couldn&apos;t load your contacts</h3>
                <p className="text-[13px] text-muted-foreground max-w-sm">
                    {contactsError.message} This is a loading problem, not an empty audience — your captured contacts were not changed.
                </p>
                <button
                    onClick={() => void refetch()}
                    className="mt-4 inline-flex h-9 items-center rounded-lg bg-foreground px-4 text-sm font-semibold text-background transition-opacity hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                >
                    Try again
                </button>
            </div>
        );
    }

    return (
        <div className="flex flex-col space-y-4 w-full animate-in fade-in duration-500">
            {/* "Save contacts" toggle (owner request, 2026-11-27). */}
            <div className="flex items-center justify-between gap-4 bg-card p-4 rounded-xl border border-border">
                <div>
                    <p className="text-sm font-semibold text-foreground">Save contacts</p>
                    <p className="text-[13px] text-muted-foreground mt-0.5">
                        When on, everyone who triggers an automation is saved here as a contact.
                        When off, DMs still send — new people just won&apos;t be added.
                    </p>
                    {settingsError && (
                        <p className="text-[13px] text-muted-foreground mt-1">Couldn&apos;t load the setting — showing it as on.</p>
                    )}
                    {settingsSaveError && (
                        <p role="alert" className="text-[13px] text-destructive mt-1">
                            {settingsSaveError} Your contacts were not changed.
                        </p>
                    )}
                </div>
                <button
                    type="button"
                    role="switch"
                    aria-checked={saveContacts ?? true}
                    aria-label="Save contacts"
                    disabled={settingsPending || saveSettingsMutation.isPending}
                    onClick={() => void handleSaveContactsToggle()}
                    className={cn(
                        "relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-60",
                        (saveContacts ?? true) ? "bg-[#F97316]" : "bg-muted",
                    )}
                >
                    <span
                        className={cn(
                            "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all",
                            (saveContacts ?? true) ? "left-[22px]" : "left-0.5",
                        )}
                    />
                </button>
            </div>

            {/* Channel tabs: Instagram / Facebook (owner request,
                2026-11-28). Shared PillToggle treatment (2026-11-25).
                Switching refetches the list for that channel — the
                hook's queryKey names the channel, so a cached IG list
                can never render under the Facebook tab. */}
            <div className="self-start">
                <PillToggle
                    size="md"
                    value={channelTab}
                    onChange={setChannelTab}
                    ariaLabel="Instagram or Facebook contacts"
                    options={[
                        { value: "instagram", label: "Instagram", icon: InstagramGlyph },
                        { value: "facebook", label: "Facebook", icon: FacebookGlyph },
                    ]}
                />
            </div>

            {/* Tabs: Contacts / Leads (2026-11-17). Shared PillToggle
                treatment (2026-11-25). */}
            <div className="self-start">
                <PillToggle
                    size="sm"
                    value={tab}
                    onChange={setTab}
                    capitalize
                    ariaLabel="Contacts or leads"
                    options={[
                        { value: "contacts", label: `Contacts${contacts?.length ? ` (${contacts.length})` : ""}` },
                        { value: "leads", label: `Leads${leads?.length ? ` (${leads.length})` : ""}` },
                    ]}
                />
            </div>

            {tab === "leads" ? (
                <LeadsPanel leads={leads} isLoading={leadsPending} error={leadsError} onRetry={() => void refetchLeads()} isFetching={leadsFetching} />
            ) : !contacts || contacts.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-12 text-center border border-border border-dashed rounded-xl">
                    <div className="w-16 h-16 rounded-xl bg-primary/10 flex items-center justify-center mb-6">
                        <Users className="w-8 h-8 text-primary" />
                    </div>
                    <h3 className="text-xl font-heading font-bold mb-2 text-foreground">No Contacts Yet</h3>
                    <p className="text-muted-foreground max-w-sm">
                        Every person who triggers one of your automations - a comment, DM keyword, story reply,
                        or button tap - appears here automatically, with their follow status.
                    </p>
                </div>
            ) : (
                <>
            {/* Toolbar */}
            <div className="flex flex-col sm:flex-row gap-4 items-center justify-between bg-card p-3 rounded-xl border border-border">
                <div className="relative w-full sm:max-w-xs">
                    <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                        type="text"
                        placeholder="Search username or automation…"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full bg-background border border-border/50 rounded-xl pl-9 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                </div>
                <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                    <span className="text-xs font-semibold text-muted-foreground">
                        {`${filtered.length} contact${filtered.length !== 1 ? "s" : ""}`}
                    </span>
                    <button
                        onClick={() => void handleExport()}
                        disabled={exporting}
                        className="flex items-center justify-center space-x-2 px-4 py-2 border border-border/50 rounded-xl bg-background hover:bg-muted/50 transition-colors text-sm font-medium disabled:opacity-60"
                    >
                        <DownloadSimple className="w-4 h-4" />
                        <span>{exporting ? "Exporting…" : "Export CSV"}</span>
                    </button>
                    <button
                        onClick={() => void refetch()}
                        className="flex items-center justify-center space-x-2 px-4 py-2 border border-border/50 rounded-xl bg-background hover:bg-muted/50 transition-colors text-sm font-medium"
                    >
                        <ArrowsClockwise className={cn("w-4 h-4", isFetching && "animate-spin")} />
                        <span>Refresh</span>
                    </button>
                </div>
            </div>
            {exportError && (
                <p role="alert" className="text-[13px] text-destructive">
                    {exportError} Your contacts were not changed.
                </p>
            )}

            {/* Table */}
            <div className="w-full overflow-x-auto bg-card border border-border rounded-xl">
                <table className="w-full text-left text-sm whitespace-nowrap">
                    <thead className="bg-muted/30 text-muted-foreground uppercase tracking-widest text-[10px] font-bold border-b border-border/50">
                        <tr>
                            <th className="px-5 py-3">User</th>
                            <th className="px-5 py-3">Relationship</th>
                            <th className="px-5 py-3">Captured Via</th>
                            <th className="px-5 py-3">Automation</th>
                            <th className="px-5 py-3">Interactions</th>
                            <th className="px-5 py-3">Last Active</th>
                            <th className="px-5 py-3">DM sent</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border/30">
                        {filtered.map((contact) => {
                            const trigger = contact.last_trigger_type ? TRIGGER_CONFIG[contact.last_trigger_type] : null;
                            const TriggerIcon = trigger?.icon ?? ChatCircle;
                            // The audience id is an Instagram IGSID on the IG
                            // tab and a Facebook PSID on the FB tab — label
                            // it by channel so the two are never confused.
                            const isFbRow = contact.channel === "facebook";
                            const display = contact.username ? `@${contact.username}` : `${isFbRow ? "FB user" : "IG user"} ${contact.audience_ig_user_id.slice(-6)}`;
                            const initial = (contact.username ?? contact.audience_ig_user_id).charAt(0).toUpperCase();

                            return (
                                <tr
                                    key={contact.id}
                                    className="group hover:bg-muted/30 transition-colors"
                                >
                                    <td className="px-5 py-3">
                                        <div className="flex items-center space-x-3">
                                            <div className={cn("w-8 h-8 rounded-full bg-gradient-to-tr flex items-center justify-center shrink-0", avatarGradient(contact.audience_ig_user_id))}>
                                                <span className="text-white font-bold text-[11px] tracking-wider">{initial}</span>
                                            </div>
                                            <div className="flex flex-col">
                                                <span className="font-bold text-foreground group-hover:text-primary transition-colors">{display}</span>
                                                <span className="text-muted-foreground text-[10px] font-mono">{isFbRow ? "FB" : "IGSID"} …{contact.audience_ig_user_id.slice(-8)}</span>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-5 py-3">{relationshipBadge(contact)}</td>
                                    <td className="px-5 py-3">
                                        {trigger ? (
                                            <span className={cn("inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border", trigger.className)}>
                                                <TriggerIcon className="w-3 h-3" />
                                                {trigger.label}
                                            </span>
                                        ) : (
                                            <span className="text-muted-foreground text-xs">-</span>
                                        )}
                                    </td>
                                    <td className="px-5 py-3 font-medium text-foreground/80 max-w-[220px] truncate">
                                        {contact.automations?.name ?? "-"}
                                    </td>
                                    <td className="px-5 py-3">
                                        <span className="font-bold font-heading">{contact.total_triggers}</span>
                                    </td>
                                    <td className="px-5 py-3 text-muted-foreground">{formatDate(contact.last_interaction_at)}</td>
                                    <td className="px-5 py-3 text-muted-foreground">{contact.last_dm_sent_at ? formatDateTime(contact.last_dm_sent_at) : "—"}</td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
                </>
            )}
        </div>
    );
}

/* ─── Leads panel (2026-11-17) ───
 * Email/phone values audience members submitted in reply to a lead-form
 * ask. Read-only: values people voluntarily typed in a DM, shown so the
 * owner can follow up (manually — there is no bulk DM here). */
function LeadsPanel({ leads, isLoading, error, onRetry, isFetching }: {
    leads: LeadFromDB[] | undefined;
    isLoading: boolean;
    error: Error | null;
    onRetry: () => void;
    isFetching: boolean;
}) {
    if (isLoading) {
        return (
            <div className="flex flex-col space-y-4">
                {[1, 2, 3].map((i) => (
                    <div key={i} className="h-14 rounded-xl bg-muted/30 border border-border/40 animate-pulse" />
                ))}
            </div>
        );
    }

    if (error && !leads) {
        return (
            <div className="flex flex-col items-center justify-center p-12 text-center border border-destructive/30 rounded-xl" role="alert">
                <div className="w-11 h-11 rounded-xl bg-destructive/10 flex items-center justify-center mb-4">
                    <Warning className="w-5 h-5 text-destructive" />
                </div>
                <h3 className="text-[15px] font-heading font-semibold mb-1 text-foreground">Couldn&apos;t load your leads</h3>
                <p className="text-[13px] text-muted-foreground max-w-sm">
                    {error.message} This is a loading problem, not an empty list — your captured leads were not changed.
                </p>
                <button
                    onClick={onRetry}
                    className="mt-4 inline-flex h-9 items-center rounded-lg bg-foreground px-4 text-sm font-semibold text-background transition-opacity hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                >
                    Try again
                </button>
            </div>
        );
    }

    if (!leads || leads.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center p-12 text-center border border-border border-dashed rounded-xl">
                <div className="w-16 h-16 rounded-xl bg-primary/10 flex items-center justify-center mb-6">
                    <Envelope className="w-8 h-8 text-primary" />
                </div>
                <h3 className="text-xl font-heading font-bold mb-2 text-foreground">No Leads Yet</h3>
                <p className="text-muted-foreground max-w-sm">
                    Add a Lead form response to an automation and ask for an email or phone number — when someone
                    replies with one, it appears here with the automation that collected it.
                </p>
            </div>
        );
    }

    return (
        <div className="flex flex-col space-y-4 w-full">
            <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-muted-foreground">
                    {`${leads.length} lead${leads.length !== 1 ? "s" : ""}`}
                </span>
                <button
                    onClick={onRetry}
                    className="flex items-center justify-center space-x-2 px-4 py-2 border border-border/50 rounded-xl bg-background hover:bg-muted/50 transition-colors text-sm font-medium"
                >
                    <ArrowsClockwise className={cn("w-4 h-4", isFetching && "animate-spin")} />
                    <span>Refresh</span>
                </button>
            </div>
            <div className="w-full overflow-x-auto bg-card border border-border rounded-xl">
                <table className="w-full text-left text-sm whitespace-nowrap">
                    <thead className="bg-muted/30 text-muted-foreground uppercase tracking-widest text-[10px] font-bold border-b border-border/50">
                        <tr>
                            <th className="px-5 py-3">Value</th>
                            <th className="px-5 py-3">Field</th>
                            <th className="px-5 py-3">Person</th>
                            <th className="px-5 py-3">Automation</th>
                            <th className="px-5 py-3">Submitted</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border/30">
                        {leads.map((lead) => (
                            <tr key={lead.id} className="hover:bg-muted/30 transition-colors">
                                <td className="px-5 py-3 font-medium text-foreground">{lead.value}</td>
                                <td className="px-5 py-3">
                                    <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border bg-muted/40 text-muted-foreground border-border/50">
                                        {lead.field}
                                    </span>
                                </td>
                                <td className="px-5 py-3 text-foreground/80">
                                    {lead.username ? `@${lead.username}` : `IG user …${lead.audienceIgUserId.slice(-8)}`}
                                </td>
                                <td className="px-5 py-3 font-medium text-foreground/80 max-w-[220px] truncate">
                                    {lead.automationName}
                                </td>
                                <td className="px-5 py-3 text-muted-foreground">{formatDate(lead.submittedAt)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
