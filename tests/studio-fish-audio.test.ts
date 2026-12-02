/**
 * Area — Creator Studio Fish Audio TTS client (Programme S2 follow-up).
 *
 * Pins the pure pieces: the curated voice catalogue (21 voices, real
 * Fish model IDs verified against the live public /model API on
 * 2026-12-02 — Bunty first, no celebrity or character clones), the
 * fixed preview texts, the exact Fish request shape (the `model`
 * header must be `s2.1-pro-free` — a missing or misspelled header
 * makes the server fall back to paid s2.1-pro and 402), error
 * mapping, and the per-voice preview cache. No real key exists in
 * this environment and none is needed — fetch is injected.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import {
  FISH_GENERATE_MAX_CHARS,
  FISH_PREVIEW_TEXT_EN,
  FISH_PREVIEW_TEXT_HI,
  FISH_TTS_URL,
  FISH_VOICES,
  FishError,
  clearFishPreviewCache,
  getFishPreview,
  getFishVoice,
  fishVoicesForSampleLanguage,
  previewTextForVoice,
  synthesizeFishSpeech,
} from '@/lib/studio/fishAudio';

const MP3_BYTES = new Uint8Array([0x49, 0x44, 0x33, 0x04, 0x00, 0x00]).buffer;

function okAudioResponse(bytes: ArrayBuffer = MP3_BYTES): Response {
  return new Response(bytes, {
    status: 200,
    headers: { 'Content-Type': 'audio/mpeg' },
  });
}

function errorResponse(status: number, message?: string): Response {
  return new Response(
    JSON.stringify({ status, message: message ?? 'Fish error' }),
    { status, headers: { 'Content-Type': 'application/json' } }
  );
}

beforeEach(() => {
  clearFishPreviewCache();
  vi.restoreAllMocks();
});

describe('Fish voice catalogue', () => {
  it('contains exactly 21 curated voices with unique, real Fish IDs', () => {
    expect(FISH_VOICES).toHaveLength(21);
    const ids = FISH_VOICES.map((v) => v.id);
    expect(new Set(ids).size).toBe(21);
    for (const id of ids) {
      expect(id).toMatch(/^[0-9a-f]{32}$/);
    }
    const names = FISH_VOICES.map((v) => v.name);
    expect(new Set(names).size).toBe(21);
  });

  it('lists Bunty first among the Hindi voices (the owner’s reel voice)', () => {
    const bunty = getFishVoice('6366ea69a97d41ada9eb855a64e56fba');
    expect(bunty).toBeDefined();
    expect(bunty?.name).toBe('Bunty');
    expect(bunty?.author).toBe('Suman Chaudhary');
    expect(bunty?.languages).toEqual(['hi', 'en']);
    expect(bunty?.gender).toBe('male');
    expect(bunty?.sampleLanguage).toBe('hi');
  });

  it('uses Fish Official voices for the English narration set', () => {
    for (const name of ['Sarah', 'Selene', 'Adrian', 'Ethan']) {
      const voice = FISH_VOICES.find((v) => v.name === name);
      expect(voice?.author).toBe('Fish Official');
      expect(voice?.sampleLanguage).toBe('en');
    }
  });

  it('contains no celebrity or character clones', () => {
    const banned = /bachchan|modi|mortal|smash|osho|markiplier|miku/i;
    for (const v of FISH_VOICES) {
      expect(v.name).not.toMatch(banned);
      expect(v.author).not.toMatch(banned);
    }
  });

  it('splits cleanly by preview language (12 English, 9 Hindi)', () => {
    expect(fishVoicesForSampleLanguage('en')).toHaveLength(12);
    expect(fishVoicesForSampleLanguage('hi')).toHaveLength(9);
    for (const v of FISH_VOICES) {
      expect(v.sampleLanguage === 'en' || v.sampleLanguage === 'hi').toBe(
        true
      );
      expect(previewTextForVoice(v).length).toBeGreaterThan(20);
      expect(previewTextForVoice(v).length).toBeLessThanOrEqual(200);
    }
    expect(FISH_PREVIEW_TEXT_EN).toContain('preview');
    expect(FISH_PREVIEW_TEXT_HI.length).toBeGreaterThan(20);
  });

  it('caps Fish generation at 5000 characters per request', () => {
    expect(FISH_GENERATE_MAX_CHARS).toBe(5000);
  });
});

describe('synthesizeFishSpeech request shape', () => {
  it('posts the exact Fish request: Bearer key, JSON body, model HEADER', async () => {
    const fetchFn = vi.fn(async () => okAudioResponse());
    const audio = await synthesizeFishSpeech({
      apiKey: 'test-key',
      voiceId: '6366ea69a97d41ada9eb855a64e56fba',
      text: 'Hello world',
      fetchFn,
    });
    expect(audio.byteLength).toBeGreaterThan(0);
    expect(fetchFn).toHaveBeenCalledTimes(1);
    const [url, init] = fetchFn.mock.calls[0] as unknown as [
      string,
      RequestInit & { headers: Record<string, string> },
    ];
    expect(url).toBe(FISH_TTS_URL);
    expect(init.method).toBe('POST');
    // The model header is the critical detail: missing or misspelled,
    // the server falls back to paid s2.1-pro and 402s with no credit.
    expect(init.headers['model']).toBe('s2.1-pro-free');
    expect(init.headers['Authorization']).toBe('Bearer test-key');
    expect(init.headers['Content-Type']).toBe('application/json');
    const body = JSON.parse(init.body as string) as Record<string, unknown>;
    expect(body).toEqual({
      text: 'Hello world',
      reference_id: '6366ea69a97d41ada9eb855a64e56fba',
      format: 'mp3',
    });
    // The model must NOT also appear in the JSON body.
    expect(body).not.toHaveProperty('model');
  });

  it('maps Fish error statuses to typed codes', async () => {
    const cases: Array<[number, string]> = [
      [401, 'unauthorized'],
      [402, 'quota'],
      [429, 'rate_limited'],
      [500, 'unavailable'],
      [503, 'unavailable'],
    ];
    for (const [status, code] of cases) {
      const fetchFn = vi.fn(async () => errorResponse(status));
      await expect(
        synthesizeFishSpeech({
          apiKey: 'test-key',
          voiceId: '6366ea69a97d41ada9eb855a64e56fba',
          text: 'Hello',
          fetchFn,
        })
      ).rejects.toMatchObject({ code });
      expect(fetchFn).toHaveBeenCalledTimes(1);
    }
  });

  it('treats an empty 200 and a non-JSON error body as bad/unavailable', async () => {
    const empty = vi.fn(async () => new Response(new ArrayBuffer(0), { status: 200 }));
    await expect(
      synthesizeFishSpeech({
        apiKey: 'k',
        voiceId: '6366ea69a97d41ada9eb855a64e56fba',
        text: 'Hi',
        fetchFn: empty,
      })
    ).rejects.toMatchObject({ code: 'bad_response' });

    const html = vi.fn(
      async () => new Response('<html>oops</html>', { status: 500 })
    );
    await expect(
      synthesizeFishSpeech({
        apiKey: 'k',
        voiceId: '6366ea69a97d41ada9eb855a64e56fba',
        text: 'Hi',
        fetchFn: html,
      })
    ).rejects.toMatchObject({ code: 'unavailable' });
  });

  it('treats a network failure and a timeout as unavailable', async () => {
    const failing = vi.fn(async () => {
      throw new Error('network down');
    });
    await expect(
      synthesizeFishSpeech({
        apiKey: 'k',
        voiceId: '6366ea69a97d41ada9eb855a64e56fba',
        text: 'Hi',
        fetchFn: failing,
      })
    ).rejects.toMatchObject({ code: 'unavailable' });

    // A fetch that never resolves on its own but honours the abort
    // signal, like a real fetch: the timeout must fire instead.
    const hanging = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            const err = new Error('Aborted');
            err.name = 'AbortError';
            reject(err);
          });
        })
    );
    await expect(
      synthesizeFishSpeech({
        apiKey: 'k',
        voiceId: '6366ea69a97d41ada9eb855a64e56fba',
        text: 'Hi',
        fetchFn: hanging,
        timeoutMs: 20,
      })
    ).rejects.toMatchObject({ code: 'unavailable' });
  });
});

describe('Fish preview cache', () => {
  it('calls Fish once per voice and serves the second preview from cache', async () => {
    const fetchFn = vi.fn(async () => okAudioResponse());
    const first = await getFishPreview({
      apiKey: 'k',
      voiceId: '6366ea69a97d41ada9eb855a64e56fba',
      fetchFn,
    });
    expect(first.cached).toBe(false);
    expect(fetchFn).toHaveBeenCalledTimes(1);
    const second = await getFishPreview({
      apiKey: 'k',
      voiceId: '6366ea69a97d41ada9eb855a64e56fba',
      fetchFn,
    });
    expect(second.cached).toBe(true);
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(second.audio.byteLength).toBe(first.audio.byteLength);
  });

  it('generates the fixed sample text per voice language, not the user text', async () => {
    const fetchFn = vi.fn(async () => okAudioResponse());
    await getFishPreview({
      apiKey: 'k',
      voiceId: '6366ea69a97d41ada9eb855a64e56fba',
      fetchFn,
    });
    const firstCall = fetchFn.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    const body = JSON.parse(firstCall[1].body as string) as Record<
      string,
      unknown
    >;
    expect(body['text']).toBe(FISH_PREVIEW_TEXT_HI);

    await getFishPreview({
      apiKey: 'k',
      voiceId: '933563129e564b19a115bedd57b7406a',
      fetchFn,
    });
    const secondCall = fetchFn.mock.calls[1] as unknown as [
      string,
      RequestInit,
    ];
    const bodyEn = JSON.parse(secondCall[1].body as string) as Record<
      string,
      unknown
    >;
    expect(bodyEn['text']).toBe(FISH_PREVIEW_TEXT_EN);
  });

  it('rejects an unknown voice without calling Fish', async () => {
    const fetchFn = vi.fn(async () => okAudioResponse());
    await expect(
      getFishPreview({ apiKey: 'k', voiceId: 'not-a-voice', fetchFn })
    ).rejects.toBeInstanceOf(FishError);
    expect(fetchFn).not.toHaveBeenCalled();
  });
});

/**
 * "View more voices" (owner order 2026-12-02): the Fish list shows the
 * first 5 voices per language tab, then a highlighted brand-gradient
 * button expands the rest inline; "Show less" collapses again. The
 * selected voice is never touched by expand/collapse.
 */
describe('Fish voice list: View more voices (source pins)', () => {
  const CLIENT = readFileSync(
    path.resolve(
      process.cwd(),
      'src/app/(main)/studio/voiceover/voiceoverClient.tsx'
    ),
    'utf8'
  );

  it('shows the first 5 voices by default', () => {
    expect(CLIENT).toContain('FISH_VOICES_VISIBLE_DEFAULT = 5');
    expect(CLIENT).toContain(
      'fishVoices.slice(0, FISH_VOICES_VISIBLE_DEFAULT)'
    );
  });

  it('renders the visible slice, not the full list', () => {
    expect(CLIENT).toContain('{fishVisibleVoices.map((v) => {');
    expect(CLIENT).not.toContain('{fishVoices.map((v) => {');
  });

  it('has a highlighted View more voices button with the remaining count', () => {
    expect(CLIENT).toContain('View more voices ({fishHiddenCount} more)');
    expect(CLIENT).toContain(
      'bg-[linear-gradient(120deg,#F97316,#EC4899)]'
    );
  });

  it('has a Show less collapse control', () => {
    expect(CLIENT).toContain('Show less');
  });

  it('keeps expand state per language tab', () => {
    expect(CLIENT).toContain('Record<"en" | "hi", boolean>');
    expect(CLIENT).toContain('fishListExpanded[fishSampleLanguage]');
  });

  it('expand/collapse never touches the selected voice', () => {
    const expandCalls = CLIENT.match(/setFishListExpanded\(\(prev\) => \(\{/g);
    expect(expandCalls).toHaveLength(2);
    expect(CLIENT).not.toMatch(
      /setFishListExpanded[\s\S]{0,200}setFishVoiceId/
    );
  });
});
