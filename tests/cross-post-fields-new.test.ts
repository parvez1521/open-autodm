/**
 * Cross-posting module validator tests: the per-platform field
 * validators for the 9 new platforms. Each validator returns an
 * errors object (empty = valid); the API route surfaces the first
 * error as the 400 message.
 */

import { describe, expect, it } from 'vitest';
import {
  validateBlueskyFields,
  validateDiscordFields,
  validateMastodonFields,
  validatePinterestFields,
  validateRedditFields,
  validateTelegramFields,
  validateThreadsFields,
  validateTikTokFields,
  validateWordPressFields,
} from '../src/lib/publish/fields';

describe('validateTelegramFields', () => {
  it('accepts a short text post', () => {
    expect(validateTelegramFields({ text: 'Hello', hasMedia: false })).toEqual({});
  });

  it('rejects empty text', () => {
    expect(validateTelegramFields({ text: '', hasMedia: false }).text).toBeTruthy();
  });

  it('caps text at 4096 chars (1024 with media)', () => {
    expect(validateTelegramFields({ text: 'x'.repeat(4096), hasMedia: false })).toEqual({});
    expect(validateTelegramFields({ text: 'x'.repeat(4097), hasMedia: false }).text).toBeTruthy();
    expect(validateTelegramFields({ text: 'x'.repeat(1024), hasMedia: true })).toEqual({});
    expect(validateTelegramFields({ text: 'x'.repeat(1025), hasMedia: true }).text).toBeTruthy();
  });
});

describe('validateBlueskyFields', () => {
  it('accepts text up to 300 graphemes', () => {
    expect(validateBlueskyFields({ text: 'Hello' })).toEqual({});
    expect(validateBlueskyFields({ text: 'x'.repeat(300) })).toEqual({});
    expect(validateBlueskyFields({ text: 'x'.repeat(301) }).text).toBeTruthy();
  });

  it('rejects empty text', () => {
    expect(validateBlueskyFields({ text: '   ' }).text).toBeTruthy();
  });
});

describe('validateMastodonFields', () => {
  it('accepts a public toot up to 500 chars', () => {
    expect(validateMastodonFields({ text: 'Hello', visibility: 'public', spoilerText: '' })).toEqual({});
    expect(validateMastodonFields({ text: 'x'.repeat(500), visibility: 'unlisted', spoilerText: '' })).toEqual({});
  });

  it('rejects text over 500 chars and bad visibility', () => {
    expect(validateMastodonFields({ text: 'x'.repeat(501), visibility: 'public', spoilerText: '' }).text).toBeTruthy();
    expect(
      validateMastodonFields({ text: 'Hi', visibility: 'everyone', spoilerText: '' }).visibility
    ).toBeTruthy();
  });
});

describe('validateDiscordFields', () => {
  it('caps messages at 2000 chars', () => {
    expect(validateDiscordFields({ text: 'x'.repeat(2000) })).toEqual({});
    expect(validateDiscordFields({ text: 'x'.repeat(2001) }).text).toBeTruthy();
    expect(validateDiscordFields({ text: '' }).text).toBeTruthy();
  });
});

describe('validateWordPressFields', () => {
  it('accepts a post with title and content', () => {
    expect(validateWordPressFields({ title: 'My post', content: 'Body', status: 'publish' })).toEqual({});
  });

  it('rejects a missing title and a bad status', () => {
    expect(validateWordPressFields({ title: '', content: 'Body', status: 'publish' }).title).toBeTruthy();
    expect(validateWordPressFields({ title: 'T', content: 'B', status: 'trash' }).status).toBeTruthy();
  });
});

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

describe('validateRedditFields', () => {
  it('accepts a self post with subreddit and title', () => {
    expect(
      validateRedditFields({ title: 'My post', subreddit: 'test', kind: 'self', text: 'Body', url: '' })
    ).toEqual({});
  });

  it('requires a subreddit and a title under 300 chars', () => {
    expect(
      validateRedditFields({ title: 'T', subreddit: '', kind: 'self', text: 'B', url: '' }).subreddit
    ).toBeTruthy();
    expect(
      validateRedditFields({ title: 'x'.repeat(301), subreddit: 'test', kind: 'self', text: 'B', url: '' })
        .title
    ).toBeTruthy();
  });

  it('requires text for self posts and a URL for link posts', () => {
    expect(
      validateRedditFields({ title: 'T', subreddit: 'test', kind: 'self', text: '', url: '' }).text
    ).toBeTruthy();
    expect(
      validateRedditFields({ title: 'T', subreddit: 'test', kind: 'link', text: '', url: '' }).url
    ).toBeTruthy();
    expect(
      validateRedditFields({ title: 'T', subreddit: 'test', kind: 'link', text: '', url: 'https://example.com' })
    ).toEqual({});
  });
});
