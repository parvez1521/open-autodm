import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  compileKeywordMatcher,
  getAutomationsForPost,
  indexAutomationsByPostId,
  keywordMatches,
  MAX_MATCHER_CACHE_SIZE,
} from './keywordMatch.ts';

function escapeRegexBaseline(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Original reference implementation for differential / regression checks. */
function baselineKeywordMatches(text: string, keywords: string[] | null): boolean {
  if (!keywords || keywords.length === 0 || keywords.includes('*ANY*')) {
    return true;
  }
  const normalizedText = text.toLowerCase();
  return keywords.some((keyword) => {
    const normalizedKeyword = keyword.toLowerCase().trim();
    if (!normalizedKeyword) return false;
    const wordBoundaryRegex = new RegExp(`\\b${escapeRegexBaseline(normalizedKeyword)}\\b`);
    return wordBoundaryRegex.test(normalizedText);
  });
}

describe('compileKeywordMatcher & keywordMatches', () => {
  it('matches any text when keywords is null, empty, or includes *ANY*', () => {
    for (const keywords of [null, [], ['*ANY*'], ['link', '*ANY*'], ['  ', '*ANY*']]) {
      const matcher = compileKeywordMatcher(keywords);
      assert.equal(matcher(''), true);
      assert.equal(matcher('hello world'), true);
      assert.equal(keywordMatches('anything here', keywords), true);
    }
  });

  it('preserves exact *ANY* check before trimming or case folding', () => {
    // Only exact "*ANY*" is a wildcard, matching the original implementation.
    assert.equal(keywordMatches('random text', [' *ANY* ']), false);
    assert.equal(keywordMatches('random text', ['*any*']), false);
    assert.equal(
      keywordMatches('random text', [' *ANY* ']),
      baselineKeywordMatches('random text', [' *ANY* '])
    );
    assert.equal(
      keywordMatches('random text', ['*any*']),
      baselineKeywordMatches('random text', ['*any*'])
    );
  });

  it('returns false for whitespace-only keyword arrays', () => {
    for (const keywords of [[''], ['   '], ['', '  ', '\t\n']]) {
      const matcher = compileKeywordMatcher(keywords);
      assert.equal(matcher(''), false);
      assert.equal(matcher('hello world'), false);
      assert.equal(keywordMatches('hello world', keywords), false);
    }
  });

  it('trims, deduplicates, and ignores empty entries in keyword arrays', () => {
    const keywords = ['  LINK ', '', '   ', 'link', 'GUIDE\t', 'guide'];
    const matcher = compileKeywordMatcher(keywords);

    assert.equal(matcher('send me the link please'), true);
    assert.equal(matcher('need the guide!'), true);
    assert.equal(matcher('no match here'), false);
    assert.equal(keywordMatches('Send me the LINK please', keywords), true);
  });

  it('escapes regex metacharacters identically to baseline', () => {
    const keywords = ['a.b', 'foo|bar', '(test)', '[item]', 'what?', 'price+bonus', '100^2'];
    const texts = [
      'check a.b now',
      'check axb now',
      'try foo|bar today',
      'try foo today',
      'say (test) please',
      'say test please',
      'want [item] here',
      'want i here',
      'ask what? now',
      'ask wha now',
      'get price+bonus deal',
      'get pricebonus deal',
      'calc 100^2 value',
    ];

    const matcher = compileKeywordMatcher(keywords);
    for (const text of texts) {
      const expected = baselineKeywordMatches(text, keywords);
      assert.equal(matcher(text.toLowerCase()), expected, `compiled mismatch for "${text}"`);
      assert.equal(keywordMatches(text, keywords), expected, `keywordMatches mismatch for "${text}"`);
    }
  });

  it('handles case folding and whole-word boundaries', () => {
    const keywords = ['Price', 'LINK', 'pro', 'product'];
    const matcher = compileKeywordMatcher(keywords);

    assert.equal(keywordMatches('What is the PRICE?', keywords), true);
    assert.equal(keywordMatches('What are the prices?', keywords), false);
    assert.equal(keywordMatches('Drop the Link!', keywords), true);
    assert.equal(keywordMatches('Do not blink!', keywords), false);
    assert.equal(keywordMatches('Love this PRODUCT', keywords), true);
    assert.equal(matcher('pro'), true);
    assert.equal(matcher('production'), false);
  });

  it('is stateless across repeated calls on the same cached matcher (no g/y flag lastIndex leak)', () => {
    const matcher1 = compileKeywordMatcher(['alpha', 'beta']);
    const matcher2 = compileKeywordMatcher(['BETA', '  alpha  ']);
    assert.equal(matcher1, matcher2, 'canonical normalized keyword lists should reuse cached matcher');

    for (let i = 0; i < 10; i++) {
      assert.equal(matcher1('alpha'), true);
      assert.equal(matcher1('beta'), true);
      assert.equal(matcher1('gamma'), false);
    }
  });

  it('handles more unique keyword lists than MAX_MATCHER_CACHE_SIZE without errors', () => {
    const total = MAX_MATCHER_CACHE_SIZE + 50;
    for (let i = 0; i < total; i++) {
      const kw = `unique_kw_${i}`;
      const matcher = compileKeywordMatcher([kw]);
      assert.equal(matcher(`hello ${kw} world`), true);
      assert.equal(matcher('hello other world'), false);
    }
  });
});

describe('indexAutomationsByPostId & getAutomationsForPost', () => {
  interface MockAutomation {
    id: string;
    post_id: string | null;
    keywords: string[] | null;
  }

  it('matches post-specific and wildcard (post_id == null) automations in deterministic original order', () => {
    const automations: MockAutomation[] = [
      { id: 'wild-1', post_id: null, keywords: ['info'] },
      { id: 'post-a-1', post_id: 'post_A', keywords: ['info', 'link'] },
      { id: 'post-b-1', post_id: 'post_B', keywords: ['info'] },
      { id: 'wild-2', post_id: null, keywords: ['*ANY*'] },
      { id: 'post-a-2', post_id: 'post_A', keywords: ['guide'] },
      { id: 'wild-3', post_id: '', keywords: ['info'] },
    ];

    const index = indexAutomationsByPostId(automations);

    const comments = [
      { postId: 'post_A', text: 'Send INFO please' },
      { postId: 'post_A', text: 'Need the guide' },
      { postId: 'post_B', text: 'INFO' },
      { postId: 'post_C', text: 'INFO' },
      { postId: 'post_C', text: 'unrelated' },
    ];

    for (const comment of comments) {
      // Reference linear scan matching original processCommentEvent behavior
      const expectedIds = automations
        .filter((a) => !a.post_id || a.post_id === comment.postId)
        .filter((a) => baselineKeywordMatches(comment.text, a.keywords))
        .map((a) => a.id);

      const normalizedText = comment.text.toLowerCase();
      const actualIds = getAutomationsForPost(index, comment.postId)
        .filter(({ matches }) => matches(normalizedText))
        .map(({ automation }) => automation.id);

      assert.deepEqual(
        actualIds,
        expectedIds,
        `mismatch for postId=${comment.postId}, text="${comment.text}"`
      );
    }
  });

  it('produces zero mismatches on the 500 comments x 20 automations x 10 keywords benchmark dataset', () => {
    const numComments = 500;
    const numAutomations = 20;
    const keywordsPerAutomation = 10;

    const posts = ['post_1', 'post_2', 'post_3', 'post_4', 'post_5'];
    const automations: MockAutomation[] = Array.from({ length: numAutomations }, (_, aIdx) => ({
      id: `auto_${aIdx}`,
      post_id: aIdx % 4 === 0 ? null : (posts[aIdx % posts.length] ?? null),
      keywords: Array.from({ length: keywordsPerAutomation }, (_, kIdx) => `kw_${aIdx}_${kIdx}`),
    }));

    const comments = Array.from({ length: numComments }, (_, cIdx) => {
      const postId = posts[cIdx % posts.length] ?? 'post_1';
      const hit = cIdx % 3 === 0 ? `KW_${cIdx % numAutomations}_${cIdx % keywordsPerAutomation}` : 'hello';
      return {
        postId,
        text: `Hey creator, can I get ${hit} for this reel #${cIdx}?`,
      };
    });

    const index = indexAutomationsByPostId(automations);
    let mismatches = 0;

    for (const comment of comments) {
      const expectedIds = automations
        .filter((a) => !a.post_id || a.post_id === comment.postId)
        .filter((a) => baselineKeywordMatches(comment.text, a.keywords))
        .map((a) => a.id);

      const normalizedText = comment.text.toLowerCase();
      const actualIds = getAutomationsForPost(index, comment.postId)
        .filter(({ matches }) => matches(normalizedText))
        .map(({ automation }) => automation.id);

      if (JSON.stringify(actualIds) !== JSON.stringify(expectedIds)) {
        mismatches += 1;
      }
    }

    assert.equal(mismatches, 0);
  });
});
