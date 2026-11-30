/**
 * P1-12 tests: the missed-schedule flag fires only when a scheduled
 * draft is well past its time with targets still waiting.
 */
import { describe, expect, it } from 'vitest';
import { isMissedSchedule, MISSED_SCHEDULE_AFTER_MS } from '@/lib/publish/missedSchedule';

const now = new Date('2026-12-01T12:00:00Z');
const past = (ms: number) => new Date(now.getTime() - ms).toISOString();

describe('isMissedSchedule (P1-12)', () => {
  it('flags a scheduled draft 20 minutes past with a pending target', () => {
    expect(isMissedSchedule(past(20 * 60 * 1000), 'scheduled', ['pending'], now)).toBe(true);
  });

  it('does not flag within the 15-minute trickle-out window', () => {
    expect(isMissedSchedule(past(5 * 60 * 1000), 'scheduled', ['pending'], now)).toBe(false);
    expect(isMissedSchedule(past(MISSED_SCHEDULE_AFTER_MS - 1000), 'scheduled', ['processing'], now)).toBe(false);
  });

  it('does not flag once every target is terminal', () => {
    expect(isMissedSchedule(past(60 * 60 * 1000), 'scheduled', ['published', 'failed'], now)).toBe(false);
  });

  it('does not flag non-scheduled drafts or missing times', () => {
    expect(isMissedSchedule(past(60 * 60 * 1000), 'published', ['pending'], now)).toBe(false);
    expect(isMissedSchedule(null, 'scheduled', ['pending'], now)).toBe(false);
    expect(isMissedSchedule('not-a-date', 'scheduled', ['pending'], now)).toBe(false);
  });
});
