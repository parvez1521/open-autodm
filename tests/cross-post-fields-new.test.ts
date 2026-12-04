/**
 * Cross-posting module validator tests: the per-platform field
 * validators for the kept platforms. Each validator returns an
 * errors object (empty = valid); the API route surfaces the first
 * error as the 400 message.
 */

import { describe, expect, it } from 'vitest';
import {
  validateThreadsFields,
  validateTikTokFields,
} from '../src/lib/publish/fields';






describe('validateTikTokFields', () => {
  it('accepts a title up to 2200 chars with a valid privacy level', () => {
    expect(validateTikTokFields({ title: 'My clip', privacyLevel: 'PUBLIC_TO_EVERYONE' })).toEqual({});
    expect(validateTikTokFields({ title: 'x'.repeat(2200), privacyLevel: 'SELF_ONLY' })).toEqual({});
  });

  it('rejects an empty title and an unknown privacy level', () => {
    expect(validateTikTokFields({ title: '', privacyLevel: 'PUBLIC_TO_EVERYONE' }).title).toBeTruthy();
    expect(validateTikTokFields({ title: 'T', privacyLevel: 'FRIENDS' }).privacyLevel).toBeTruthy();
  });
});

describe('validateThreadsFields', () => {
  it('caps text at 500 chars', () => {
    expect(validateThreadsFields({ text: 'x'.repeat(500) })).toEqual({});
    expect(validateThreadsFields({ text: 'x'.repeat(501) }).text).toBeTruthy();
    expect(validateThreadsFields({ text: '' }).text).toBeTruthy();
  });
});


