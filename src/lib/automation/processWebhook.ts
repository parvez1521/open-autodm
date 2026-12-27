/**
 * Webhook payload processing - routes Meta events to queue jobs.
 *
 * Runs AFTER the 200 response has been sent to Meta (via `after()`), so
 * nothing here is latency-critical. Ported 1:1 from the proven receiver:
 *
 *  comment events → keyword/post match → auto_dm job
 *  DM events      → quick-reply/postback session routing → follow_up job
 *                 → story replies (message.reply_to.story) → story_reply keyword match
 *                 → plain DMs → dm_reply keyword match
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import { createServiceClient } from '@/lib/supabase/service';
import { createLogger } from '@/lib/logger';
import { debugLog } from '@/lib/debugLog';
import { keywordMatches } from '@/lib/automation/keywordMatch';
import { enqueueJobs, type EnqueueJobInput } from '@/lib/automation/queue';
import { recordContactInteraction, type ContactTriggerType } from '@/lib/automation/contacts';
import type {
  AutomationType,
  MetaWebhookBody,
  MetaCommentChangeValue,
  MetaWebhookMessaging,
  AutoDmJobPayload,
} from '@/lib/types';

const logger = createLogger('webhook');

/** Max event age accepted for processing: 24h window + 1h queue buffer. */
const MAX_EVENT_AGE_MS = 25 * 60 * 60 * 1000;

interface ActiveAutomation {
  id: string;
  type: AutomationType;
  post_id: string | null;
  keywords: string[] | null;
}

interface PartitionedAutomations {
  comment_dm: ActiveAutomation[];
  story_reply: ActiveAutomation[];
  dm_reply: ActiveAutomation[];
}

interface PendingEventJob {
  dedupeKey: string;
  automationId: string;
  jobType: 'auto_dm' | 'follow_up';
  sessionId?: string;
  sessionStep?: number;
}

interface PendingEvent {
  contact: {
    instagramAccountId: string;
    audienceIgUserId: string;
    username?: string | null;
    triggerType: ContactTriggerType;
  };
  jobs: PendingEventJob[];
}

export interface ProcessWebhookDeps {
  db?: SupabaseClient;
  enqueueJobs?: typeof enqueueJobs;
  recordContactInteraction?: typeof recordContactInteraction;
  debugLog?: typeof debugLog;
}

interface EntryContext {
  db: SupabaseClient;
  logDebug: typeof debugLog;
  instagramAccountId: string;
  igAccountIgsid: string;
  loadAutomations: () => Promise<PartitionedAutomations | null>;
  pendingJobs: EnqueueJobInput[];
  pendingEvents: PendingEvent[];
}

export async function processWebhookPayload(
  body: MetaWebhookBody,
  deps?: ProcessWebhookDeps
): Promise<number> {
  const logDebug = deps?.debugLog ?? debugLog;

  if (body.object !== 'instagram') {
    logDebug('webhook', 'info', 'payload_routing', 'skipped', `Webhook object "${body.object}" is not instagram - ignoring`, {});
    return 0;
  }

  logDebug('webhook', 'info', 'payload_routing', 'ok', `Processing instagram webhook - ${body.entry.length} entr${body.entry.length === 1 ? 'y' : 'ies'}`, {
    entryIds: body.entry.map((e) => e.id),
  });

  const db = deps?.db ?? createServiceClient();
  const batchEnqueue = deps?.enqueueJobs ?? ((jobs: EnqueueJobInput[]) => enqueueJobs(jobs, { db, debugLog: logDebug }));
  const trackContact = deps?.recordContactInteraction ?? recordContactInteraction;
  let enqueued = 0;

  for (const entry of body.entry) {
    logDebug('webhook', 'info', 'entry_processing', 'processing', `Entry for IG account ${entry.id}`, {
      entryId: entry.id,
      changeFields: entry.changes?.map((c) => c.field) ?? [],
      messagingCount: entry.messaging?.length ?? 0,
    });

    const { data: igAccount, error } = await db
      .from('instagram_accounts')
      .select('id, instagram_user_id')
      .eq('instagram_user_id', entry.id)
      .eq('is_active', true)
      .single();

    if (error || !igAccount) {
      logDebug('webhook', 'warn', 'ig_account_lookup', 'skipped', `No active IG account for entry.id=${entry.id}`, {
        entryId: entry.id,
        hint: 'Meta console "Test" button sends entry.id=0 (fake) - real comments from the connected account are required.',
      });
      continue;
    }

    const instagramAccountId = igAccount.id as string;
    let automationsLoaded = false;
    let cachedAutomations: PartitionedAutomations | null = null;

    const loadAutomations = async (): Promise<PartitionedAutomations | null> => {
      if (automationsLoaded) return cachedAutomations;
      automationsLoaded = true;

      const { data: automations, error: automationsError } = await db
        .from('automations')
        .select('id, type, post_id, keywords')
        .eq('instagram_account_id', instagramAccountId)
        .eq('is_active', true);

      if (automationsError) {
        logDebug('webhook', 'error', 'automations_fetch', 'error', `DB error fetching automations: ${automationsError.message}`, {});
        cachedAutomations = null;
        return null;
      }

      const partitioned: PartitionedAutomations = {
        comment_dm: [],
        story_reply: [],
        dm_reply: [],
      };

      for (const row of (automations ?? []) as ActiveAutomation[]) {
        if (row.type === 'comment_dm') {
          partitioned.comment_dm.push(row);
        } else if (row.type === 'story_reply') {
          partitioned.story_reply.push(row);
        } else if (row.type === 'dm_reply') {
          partitioned.dm_reply.push(row);
        }
      }

      cachedAutomations = partitioned;
      return partitioned;
    };

    const ctx: EntryContext = {
      db,
      logDebug,
      instagramAccountId,
      igAccountIgsid: entry.id,
      loadAutomations,
      pendingJobs: [],
      pendingEvents: [],
    };

    if (entry.changes?.length) {
      for (const change of entry.changes) {
        if (change.field === 'comments') {
          await collectCommentJobs(ctx, change.value, entry.time);
        } else {
          logDebug('webhook', 'info', 'change_field_ignored', 'skipped', `Ignoring change field "${change.field}"`, {
            field: change.field,
          });
        }
      }
    } else if (!entry.messaging?.length) {
      logDebug('webhook', 'warn', 'entry_empty', 'skipped', `Entry ${entry.id} has no changes and no messaging`, {
        hint: 'Likely a read-receipt or unsupported event. Check the per-account subscription includes "comments".',
      });
    }

    if (entry.messaging) {
      for (const messaging of entry.messaging) {
        await collectDmJobs(ctx, messaging);
      }
    }

    if (ctx.pendingJobs.length === 0) continue;

    const inserted = await batchEnqueue(ctx.pendingJobs);
    enqueued += inserted.length;

    const insertedByDedupeKey = new Map<string, string>();
    for (const row of inserted) {
      insertedByDedupeKey.set(row.dedupe_key, row.id);
    }

    for (const event of ctx.pendingEvents) {
      let eventEnqueuedCount = 0;
      let capturedAutomationId: string | null = null;

      for (const job of event.jobs) {
        const jobId = insertedByDedupeKey.get(job.dedupeKey);
        if (jobId) {
          // Consume dedupeKey so duplicate events in the same payload cannot double-record contacts
          insertedByDedupeKey.delete(job.dedupeKey);
          eventEnqueuedCount += 1;
          capturedAutomationId = capturedAutomationId ?? job.automationId;

          if (job.jobType === 'follow_up') {
            logDebug('webhook', 'info', 'job_enqueued', 'ok', `Follow-up job enqueued (${jobId})`, {
              sessionId: job.sessionId,
              sessionStep: job.sessionStep,
            });
          } else if (event.contact.triggerType === 'comment') {
            logDebug('webhook', 'info', 'job_enqueued', 'ok', `AutoDM job enqueued - ${jobId}`, { jobId });
          }
        } else if (job.jobType === 'follow_up') {
          logDebug('webhook', 'info', 'job_enqueued', 'skipped', 'Follow-up job duplicate - ignored', {
            sessionId: job.sessionId,
            sessionStep: job.sessionStep,
          });
        }
      }

      if (eventEnqueuedCount > 0) {
        trackContact({
          instagramAccountId: event.contact.instagramAccountId,
          audienceIgUserId: event.contact.audienceIgUserId,
          username: event.contact.username,
          triggerType: event.contact.triggerType,
          automationId: capturedAutomationId,
        });
      }
    }
  }

  return enqueued;
}

async function collectCommentJobs(
  ctx: EntryContext,
  comment: MetaCommentChangeValue,
  entryTime: number
): Promise<void> {
  const { logDebug, instagramAccountId, igAccountIgsid } = ctx;

  // Only top-level comments trigger - replies are ignored (incl. our own replies)
  if (comment.parent_id) {
    logDebug('webhook', 'info', 'comment_event', 'skipped', `Comment ${comment.id} is a reply - ignored`, {
      commentId: comment.id,
    });
    return;
  }

  // Never react to the account's own comments (self-trigger loop guard)
  if (comment.from.id === igAccountIgsid) {
    logDebug('webhook', 'info', 'comment_event', 'skipped', 'Comment authored by the connected account itself - ignored', {});
    return;
  }

  // Meta may omit comment.timestamp on IG comment webhooks - fall back to entry.time
  const triggerTimestamp = (comment.timestamp ?? entryTime) * 1000;
  const eventAgeMs = Date.now() - triggerTimestamp;

  logDebug('webhook', 'info', 'comment_event', 'processing', `Comment received: "${comment.text.slice(0, 80)}"`, {
    commentId: comment.id,
    commenterId: comment.from.id,
    commenterUsername: comment.from.username ?? null,
    postId: comment.media.id,
    ageSeconds: Math.round(eventAgeMs / 1000),
  });

  if (eventAgeMs > MAX_EVENT_AGE_MS) {
    logDebug('webhook', 'warn', 'window_check', 'skipped', `Comment ${Math.round(eventAgeMs / 3600000)}h old - beyond processing window`, {});
    return;
  }

  const partitioned = await ctx.loadAutomations();
  if (!partitioned) return;

  const automations = partitioned.comment_dm;
  if (!automations.length) {
    logDebug('webhook', 'info', 'automations_fetch', 'skipped', 'No active comment_dm automations for this account', {});
    return;
  }

  logDebug('webhook', 'info', 'automations_fetch', 'ok', `Checking ${automations.length} active automation(s)`, {
    automationIds: automations.map((a) => a.id),
  });

  const eventJobs: PendingEventJob[] = [];
  for (const automation of automations) {
    if (automation.post_id && automation.post_id !== comment.media.id) {
      logDebug('webhook', 'info', 'post_filter', 'skipped', `Automation ${automation.id}: different post`, {
        automationId: automation.id,
      });
      continue;
    }

    if (!keywordMatches(comment.text, automation.keywords)) {
      logDebug('webhook', 'info', 'keyword_match', 'skipped', `Automation ${automation.id}: no keyword match`, {
        automationId: automation.id,
        keywords: automation.keywords ?? null,
      });
      continue;
    }

    logDebug('webhook', 'info', 'keyword_match', 'ok', `Automation ${automation.id}: keyword matched - enqueuing`, {
      automationId: automation.id,
    });

    const payload: AutoDmJobPayload = {
      automationId: automation.id,
      instagramAccountId,
      igAccountIgsid,
      triggerType: 'comment',
      triggerUserId: comment.from.id,
      triggerUsername: comment.from.username ?? null,
      triggerEventId: comment.id,
      triggerTimestamp,
      postId: comment.media.id,
      commentText: comment.text,
      messageText: null,
    };

    const dedupeKey = `event_${automation.id}_${comment.id}`;
    ctx.pendingJobs.push({ jobType: 'auto_dm', payload, dedupeKey });
    eventJobs.push({ dedupeKey, automationId: automation.id, jobType: 'auto_dm' });
  }

  if (eventJobs.length > 0) {
    ctx.pendingEvents.push({
      contact: {
        instagramAccountId,
        audienceIgUserId: comment.from.id,
        username: comment.from.username ?? null,
        triggerType: 'comment',
      },
      jobs: eventJobs,
    });
  }
}

async function collectDmJobs(
  ctx: EntryContext,
  messaging: MetaWebhookMessaging
): Promise<void> {
  const { db, logDebug, instagramAccountId, igAccountIgsid } = ctx;

  // Filter echoes (our own sends), read receipts, delivery receipts
  if (messaging.message?.is_echo || messaging.read || messaging.delivery) {
    const kind = messaging.message?.is_echo ? 'echo' : messaging.read ? 'read_receipt' : 'delivery_receipt';
    logDebug('webhook', 'info', 'dm_event_filtered', 'skipped', `DM event filtered - ${kind}`, { kind });
    return;
  }
  // Self-messaging loop guard
  if (messaging.sender.id === messaging.recipient.id) return;

  const message = messaging.message;
  const triggerTimestamp = messaging.timestamp;
  const eventAgeMs = Date.now() - triggerTimestamp;

  logDebug('webhook', 'info', 'dm_event', 'processing', `DM received from ${messaging.sender.id}`, {
    senderId: messaging.sender.id,
    hasQuickReply: !!message?.quick_reply,
    hasPostback: !!messaging.postback,
  });

  if (eventAgeMs > MAX_EVENT_AGE_MS) {
    logDebug('webhook', 'warn', 'window_check', 'skipped', `DM event ${Math.round(eventAgeMs / 3600000)}h old - beyond window`, {});
    return;
  }

  // ── Priority: session button tap (quick_reply OR postback) ───────────────
  // Both carry "SESSION_{uuid}_STEP_{n}". NEVER route on message.text - the
  // visible label could collide across automations.
  const tapPayload = messaging.message?.quick_reply?.payload ?? messaging.postback?.payload;
  if (tapPayload) {
    const sessionMatch = /^SESSION_([0-9a-f-]+)_STEP_(\d+)$/i.exec(tapPayload);
    if (sessionMatch) {
      const sessionId = sessionMatch[1] as string;
      const sessionStep = parseInt(sessionMatch[2] as string, 10);
      const eventMid = message?.mid ?? `postback_${messaging.sender.id}_${triggerTimestamp}`;
      const eventText = message?.text ?? messaging.postback?.title ?? null;

      logDebug('webhook', 'info', 'quick_reply_tap', 'processing', `Button tap - session ${sessionId} step ${sessionStep}`, {
        sessionId,
        sessionStep,
        senderId: messaging.sender.id,
      });

      const { data: session, error: sessionError } = await db
        .from('automation_sessions')
        .select('id, automation_id, completed, expires_at')
        .eq('id', sessionId)
        .maybeSingle();

      if (sessionError) {
        logDebug('webhook', 'error', 'session_lookup', 'error', `DB error fetching session: ${sessionError.message}`, {
          sessionId,
        });
        // Fall through to keyword matching rather than dropping the event
      } else if (!session) {
        logDebug('webhook', 'warn', 'session_lookup', 'skipped', `Session ${sessionId} not found - tap ignored`, { sessionId });
        return;
      } else if (session.completed || new Date(session.expires_at as string) < new Date()) {
        logDebug('webhook', 'info', 'session_lookup', 'skipped',
          `Session ${sessionId} is ${session.completed ? 'completed' : 'expired'} - tap ignored`, { sessionId });
        return;
      } else {
        const automationId = session.automation_id as string;
        const followUpPayload: AutoDmJobPayload = {
          automationId,
          instagramAccountId,
          igAccountIgsid,
          triggerType: 'dm_reply_followup',
          triggerUserId: messaging.sender.id,
          triggerEventId: eventMid,
          triggerTimestamp,
          postId: null,
          commentText: null,
          messageText: eventText,
          isFollowUp: true,
          sessionId,
          sessionStep,
        };
        const dedupeKey = `followup_${sessionId}_${sessionStep}_${eventMid}`;
        ctx.pendingJobs.push({ jobType: 'follow_up', payload: followUpPayload, dedupeKey });
        ctx.pendingEvents.push({
          contact: {
            instagramAccountId,
            audienceIgUserId: messaging.sender.id,
            triggerType: 'button',
          },
          jobs: [{ dedupeKey, automationId, jobType: 'follow_up', sessionId, sessionStep }],
        });
        return;
      }
    }
  }

  // ── Keyword matching - story replies vs plain DMs ────────────────────────
  // A story reply arrives as a normal messaging event with message.reply_to.story
  // set. It routes ONLY to story_reply automations; plain DMs route ONLY to
  // dm_reply automations - one event never fires both types.
  if (!message?.text) {
    logDebug('webhook', 'info', 'dm_event', 'skipped', 'DM has no text - skipping keyword match', {});
    return;
  }

  const isStoryReply = !!message.reply_to?.story;
  const automationType = isStoryReply ? 'story_reply' : 'dm_reply';
  const triggerType = isStoryReply ? 'story_reply' : 'dm';

  if (isStoryReply) {
    logDebug('webhook', 'info', 'story_reply_event', 'processing', `Story reply received: "${message.text.slice(0, 60)}"`, {
      senderId: messaging.sender.id,
      storyId: message.reply_to?.story?.id ?? null,
    });
  }

  const partitioned = await ctx.loadAutomations();
  if (!partitioned) return;

  const automations = partitioned[automationType];
  if (!automations.length) {
    logDebug('webhook', 'info', 'automations_fetch', 'skipped', `No active ${automationType} automations`, {});
    return;
  }

  const eventJobs: PendingEventJob[] = [];
  for (const automation of automations) {
    if (!keywordMatches(message.text, automation.keywords)) {
      logDebug('webhook', 'info', 'keyword_match', 'skipped', `${automationType} ${automation.id}: no keyword match`, {
        automationId: automation.id,
      });
      continue;
    }

    logDebug('webhook', 'info', 'keyword_match', 'ok', `${automationType} ${automation.id}: matched - enqueuing`, {
      automationId: automation.id,
    });

    const payload: AutoDmJobPayload = {
      automationId: automation.id,
      instagramAccountId,
      igAccountIgsid,
      triggerType,
      triggerUserId: messaging.sender.id,
      triggerUsername: null,
      triggerEventId: message.mid,
      triggerTimestamp,
      postId: null,
      commentText: null,
      messageText: message.text,
    };

    const dedupeKey = `event_${automation.id}_${message.mid}`;
    ctx.pendingJobs.push({ jobType: 'auto_dm', payload, dedupeKey });
    eventJobs.push({ dedupeKey, automationId: automation.id, jobType: 'auto_dm' });
  }

  if (eventJobs.length > 0) {
    ctx.pendingEvents.push({
      contact: {
        instagramAccountId,
        audienceIgUserId: messaging.sender.id,
        triggerType: isStoryReply ? 'story_reply' : 'dm',
      },
      jobs: eventJobs,
    });
  } else if (automations.length > 0) {
    logger.debug({ senderId: messaging.sender.id, automationType }, 'Message matched no automations');
  }
}
