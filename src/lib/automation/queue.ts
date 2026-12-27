/**
 * Postgres-native job queue (replaces BullMQ + Redis).
 *
 * Jobs live in the job_queue table. Claiming uses the claim_due_jobs RPC
 * (FOR UPDATE SKIP LOCKED) so any number of concurrent serverless invocations
 * can drain the queue without double-processing.
 *
 * Idempotency: dedupe_key is unique - Meta webhook retries for the same event
 * can never create a second job (mirrors BullMQ's jobId dedupe).
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import { createServiceClient } from '@/lib/supabase/service';
import { createLogger } from '@/lib/logger';
import { debugLog } from '@/lib/debugLog';
import type { AutoDmJobPayload, JobQueueRow } from '@/lib/types';

const logger = createLogger('queue');

export interface EnqueueJobInput {
  jobType: 'auto_dm' | 'follow_up';
  payload: AutoDmJobPayload;
  dedupeKey: string;
}

export interface EnqueuedJob {
  id: string;
  dedupe_key: string;
}

export interface QueueDeps {
  db?: SupabaseClient;
  debugLog?: typeof debugLog;
}

/** Retry backoff: 5s → 25s → 125s (matches the original BullMQ config). */
export function retryBackoffMs(attempts: number): number {
  return 5000 * Math.pow(5, Math.max(0, attempts - 1));
}

/**
 * Batch-inserts candidate jobs in a single DB round-trip.
 * Deduplicates by `dedupeKey` in memory and ignores existing rows on conflict,
 * returning only newly inserted `{ id, dedupe_key }` records.
 */
export async function enqueueJobs(
  jobs: EnqueueJobInput[],
  deps?: QueueDeps
): Promise<EnqueuedJob[]> {
  if (jobs.length === 0) return [];

  const uniqueJobs: EnqueueJobInput[] = [];
  const seenKeys = new Set<string>();
  for (const job of jobs) {
    if (seenKeys.has(job.dedupeKey)) continue;
    seenKeys.add(job.dedupeKey);
    uniqueJobs.push(job);
  }

  const db = deps?.db ?? createServiceClient();
  const logDebug = deps?.debugLog ?? debugLog;

  const rows = uniqueJobs.map((job) => ({
    job_type: job.jobType,
    payload: job.payload,
    dedupe_key: job.dedupeKey,
  }));

  const { data, error } = await db
    .from('job_queue')
    .upsert(rows, { onConflict: 'dedupe_key', ignoreDuplicates: true })
    .select('id, dedupe_key');

  if (error) {
    logger.error({ err: error, count: uniqueJobs.length }, 'Failed to enqueue jobs batch');
    logDebug('webhook', 'error', 'job_enqueue_error', 'error', `job_queue batch insert failed: ${error.message}`, {
      count: uniqueJobs.length,
      error: error.message,
    });
    return [];
  }

  const inserted = ((data ?? []) as Array<{ id: string; dedupe_key: string }>).map((row) => ({
    id: row.id,
    dedupe_key: row.dedupe_key,
  }));

  const duplicateCount = uniqueJobs.length - inserted.length;
  if (duplicateCount > 0) {
    logger.info({ duplicateCount, submittedCount: uniqueJobs.length }, 'Duplicate jobs ignored');
  }

  return inserted;
}

export async function enqueueJob(
  jobType: 'auto_dm' | 'follow_up',
  payload: AutoDmJobPayload,
  dedupeKey: string,
  deps?: QueueDeps
): Promise<string | null> {
  const inserted = await enqueueJobs([{ jobType, payload, dedupeKey }], deps);
  return inserted[0]?.id ?? null;
}

/** Atomically claims up to `limit` due jobs for this invocation. */
export async function claimDueJobs(limit: number): Promise<JobQueueRow[]> {
  const db = createServiceClient();
  const { data, error } = await db.rpc('claim_due_jobs', { p_limit: limit });
  if (error) {
    logger.error({ err: error }, 'claim_due_jobs RPC failed');
    return [];
  }
  return (data ?? []) as JobQueueRow[];
}

export async function markJobDone(jobId: string): Promise<void> {
  const db = createServiceClient();
  await db.from('job_queue').update({ status: 'done', locked_at: null }).eq('id', jobId);
}

export async function markJobFailed(jobId: string, errorMessage: string): Promise<void> {
  const db = createServiceClient();
  await db
    .from('job_queue')
    .update({ status: 'failed', locked_at: null, last_error: errorMessage.slice(0, 2000) })
    .eq('id', jobId);
}

/**
 * Re-schedules a job. `countAttempt=false` is used for rate-limit delays -
 * waiting for the window to free up is not a failure.
 */
export async function rescheduleJob(
  job: JobQueueRow,
  delayMs: number,
  errorMessage: string | null,
  countAttempt: boolean
): Promise<void> {
  const db = createServiceClient();
  const attempts = countAttempt ? job.attempts + 1 : job.attempts;

  if (countAttempt && attempts >= job.max_attempts) {
    await markJobFailed(job.id, errorMessage ?? 'Max attempts exceeded');
    return;
  }

  await db
    .from('job_queue')
    .update({
      status: 'pending',
      locked_at: null,
      attempts,
      run_after: new Date(Date.now() + delayMs).toISOString(),
      last_error: errorMessage ? errorMessage.slice(0, 2000) : job.last_error,
    })
    .eq('id', job.id);
}
