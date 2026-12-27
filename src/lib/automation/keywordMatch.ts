/**
 * Keyword matching rules (identical to the proven original):
 *  - null / empty keywords  → any text triggers (wildcard)
 *  - ["*ANY*"]              → explicit wildcard
 *  - otherwise              → case-insensitive whole-word match
 */

export type KeywordMatcher = (normalizedText: string) => boolean;

const MATCH_ALL: KeywordMatcher = () => true;
const MATCH_NONE: KeywordMatcher = () => false;

/** Upper bound on cached compiled keyword matchers to prevent unbounded growth. */
export const MAX_MATCHER_CACHE_SIZE = 500;

const matcherCache = new Map<string, KeywordMatcher>();

/**
 * Compiles a keyword list into a reusable matcher predicate expecting
 * already-lowercased text. Compiled alternation RegExps are cached in a
 * bounded module-level Map keyed by the canonical normalized keyword list.
 */
export function compileKeywordMatcher(keywords: string[] | null): KeywordMatcher {
  if (!keywords || keywords.length === 0 || keywords.includes('*ANY*')) {
    return MATCH_ALL;
  }

  const uniqueSet = new Set<string>();
  for (const keyword of keywords) {
    const normalized = keyword.toLowerCase().trim();
    if (normalized) {
      uniqueSet.add(normalized);
    }
  }

  if (uniqueSet.size === 0) {
    return MATCH_NONE;
  }

  const normalizedKeywords = Array.from(uniqueSet).sort();
  const cacheKey = JSON.stringify(normalizedKeywords);

  const cached = matcherCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const pattern = normalizedKeywords.map(escapeRegex).join('|');
  // Never add `g` or `y` flags so `lastIndex` state never leaks across calls.
  const wordBoundaryRegex = new RegExp(`\\b(?:${pattern})\\b`);
  const matcher: KeywordMatcher = (normalizedText: string) => wordBoundaryRegex.test(normalizedText);

  if (matcherCache.size >= MAX_MATCHER_CACHE_SIZE) {
    const oldestKey = matcherCache.keys().next().value;
    if (oldestKey !== undefined) {
      matcherCache.delete(oldestKey);
    }
  }
  matcherCache.set(cacheKey, matcher);

  return matcher;
}

export function keywordMatches(text: string, keywords: string[] | null): boolean {
  return compileKeywordMatcher(keywords)(text.toLowerCase());
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export interface IndexedAutomation<T> {
  automation: T;
  matches: KeywordMatcher;
  order: number;
}

export interface PostAutomationIndex<T> {
  byPostId: Map<string, IndexedAutomation<T>[]>;
  wildcard: IndexedAutomation<T>[];
  totalCount: number;
}

/**
 * Indexes comment_dm automations by `post_id` (plus a wildcard list for
 * `post_id == null` / empty) and precompiles each automation's keyword matcher.
 */
export function indexAutomationsByPostId<
  T extends { post_id?: string | null; keywords: string[] | null },
>(automations: readonly T[]): PostAutomationIndex<T> {
  const byPostId = new Map<string, IndexedAutomation<T>[]>();
  const wildcard: IndexedAutomation<T>[] = [];

  for (let i = 0; i < automations.length; i++) {
    const automation = automations[i];
    if (!automation) continue;

    const entry: IndexedAutomation<T> = {
      automation,
      matches: compileKeywordMatcher(automation.keywords),
      order: i,
    };

    if (automation.post_id) {
      let bucket = byPostId.get(automation.post_id);
      if (!bucket) {
        bucket = [];
        byPostId.set(automation.post_id, bucket);
      }
      bucket.push(entry);
    } else {
      wildcard.push(entry);
    }
  }

  return { byPostId, wildcard, totalCount: automations.length };
}

/**
 * Returns post-specific and wildcard (`post_id == null`) automations for a
 * given `postId`, merged in their original deterministic order.
 */
export function getAutomationsForPost<T>(
  index: PostAutomationIndex<T>,
  postId: string
): readonly IndexedAutomation<T>[] {
  const specific = index.byPostId.get(postId);
  const wildcards = index.wildcard;

  if (!specific || specific.length === 0) {
    return wildcards;
  }
  if (wildcards.length === 0) {
    return specific;
  }

  const merged: IndexedAutomation<T>[] = [];
  let i = 0;
  let j = 0;

  while (i < specific.length && j < wildcards.length) {
    const a = specific[i];
    const b = wildcards[j];
    if (!a || !b) break;
    if (a.order < b.order) {
      merged.push(a);
      i++;
    } else {
      merged.push(b);
      j++;
    }
  }

  while (i < specific.length) {
    const a = specific[i];
    if (a) merged.push(a);
    i++;
  }

  while (j < wildcards.length) {
    const b = wildcards[j];
    if (b) merged.push(b);
    j++;
  }

  return merged;
}
