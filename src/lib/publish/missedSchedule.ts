/**
 * Missed-schedule flag (P1-12, 2026-12-01). The cron drain claims one
 * job per minute, so a scheduled multi-platform post legitimately
 * trickles out over a few minutes — that is not a miss. A draft is
 * flagged only when its scheduled time is well past (15 minutes) and
 * targets are still waiting: then something is actually stuck (drain
 * down, jobs held, or an account paused) and the user should see it
 * in the Posts and Calendar tabs instead of a stale "scheduled" pill.
 */

export const MISSED_SCHEDULE_AFTER_MS = 15 * 60 * 1000;

export function isMissedSchedule(
  scheduledAt: string | null | undefined,
  draftStatus: string,
  targetStatuses: string[],
  now: Date = new Date()
): boolean {
  if (draftStatus !== 'scheduled' || !scheduledAt) return false;
  const when = new Date(scheduledAt).getTime();
  if (Number.isNaN(when)) return false;
  if (now.getTime() - when < MISSED_SCHEDULE_AFTER_MS) return false;
  return targetStatuses.some((s) => s === 'pending' || s === 'processing');
}
