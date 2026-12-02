/**
 * Cross-posting module validator tests: the per-platform field
 * validators for the kept platforms. Each validator returns an
 * errors object (empty = valid); the API route surfaces the first
 * error as the 400 message.
 */

import { describe, expect, it } from 'vitest';
import {
  validatePinterestFields,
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

describe('validatePinterestFields', () => {
  it('accepts a pin with title, description and board', () => {
    expect(
      validatePinterestFields({ title: 'Pin', description: 'Desc', boardId: 'board-1', link: '' })
    ).toEqual({});
  });

  it('requires a board and caps title/description', () => {
    expect(
      validatePinterestFields({ title: 'Pin', description: 'D', boardId: '', link: '' }).boardId
    ).toBeTruthy();
    expect(
      validatePinterestFields({ title: 'x'.repeat(101), description: 'D', boardId: 'b', link: '' }).title
    ).toBeTruthy();
    expect(
      validatePinterestFields({ title: 'T', description: 'x'.repeat(501), boardId: 'b', link: '' })
        .description
    ).toBeTruthy();
  });

  it('rejects a non-URL link', () => {
    expect(
      validatePinterestFields({ title: 'T', description: 'D', boardId: 'b', link: 'not-a-url' }).link
    ).toBeTruthy();
  });
});

