/**
 * Area — Creator Studio "All voices" page helpers (2026-12-02).
 *
 * Pins the page's contract against the two single sources of
 * truth: the Fish catalogue (21 curated voices, Bunty first in
 * Hindi) and the Kokoro catalogue (28 English voices) — and the
 * ?voice=<id> deep link that opens a voice in Voiceover Studio.
 * No id, name or count is copied into these tests from the page;
 * every assertion reads the same lists the page reads.
 */

import { describe, it, expect } from 'vitest';
import {
  KOKORO_PREVIEW_TEXT,
  allVoicesCount,
  fishVoicesByGroup,
  kokoroVoicesByGroup,
  resolveVoiceoverVoice,
  voiceoverHrefForVoice,
} from '@/lib/studio/allVoices';
import { FISH_VOICES } from '@/lib/studio/fishAudio';
import { KOKORO_VOICES } from '@/lib/studio/voiceover';

describe('All voices page — Fish catalogue', () => {
  it('lists all 21 curated Fish voices, English 12 + Hindi 9', () => {
    const groups = fishVoicesByGroup();
    expect(groups.en).toHaveLength(12);
    expect(groups.hi).toHaveLength(9);
    expect(groups.en.length + groups.hi.length).toBe(FISH_VOICES.length);
    expect(FISH_VOICES).toHaveLength(21);
    const ids = [...groups.en, ...groups.hi].map((v) => v.id);
    expect(new Set(ids).size).toBe(21);
  });

  it('keeps Bunty first in the Hindi group (the owner\'s reel voice)', () => {
    expect(fishVoicesByGroup().hi[0]?.name).toBe('Bunty');
    expect(fishVoicesByGroup().hi[0]?.id).toBe(
      '6366ea69a97d41ada9eb855a64e56fba'
    );
  });

  it('every Fish voice carries its preview language', () => {
    for (const v of FISH_VOICES) {
      expect(v.sampleLanguage === 'en' || v.sampleLanguage === 'hi').toBe(true);
    }
  });
});

describe('All voices page — Kokoro catalogue', () => {
  it('lists all 28 Kokoro voices, English (US) 20 + English (GB) 8', () => {
    const groups = kokoroVoicesByGroup();
    expect(groups['en-US']).toHaveLength(20);
    expect(groups['en-GB']).toHaveLength(8);
    expect(groups['en-US'].length + groups['en-GB'].length).toBe(
      KOKORO_VOICES.length
    );
    expect(KOKORO_VOICES).toHaveLength(28);
  });

  it('counts 49 free sample voices in total', () => {
    expect(allVoicesCount()).toBe(49);
  });
});

describe('?voice= deep link into Voiceover Studio', () => {
  it('resolves a Fish English voice to the Fish engine + English tab', () => {
    expect(resolveVoiceoverVoice('933563129e564b19a115bedd57b7406a')).toEqual({
      engine: 'fish',
      voiceId: '933563129e564b19a115bedd57b7406a',
      language: 'en-US',
    });
  });

  it('resolves Bunty to the Fish engine + Hindi tab', () => {
    expect(resolveVoiceoverVoice('6366ea69a97d41ada9eb855a64e56fba')).toEqual({
      engine: 'fish',
      voiceId: '6366ea69a97d41ada9eb855a64e56fba',
      language: 'hi',
    });
  });

  it('resolves a Kokoro voice to the Kokoro engine + its accent tab', () => {
    expect(resolveVoiceoverVoice('af_heart')).toEqual({
      engine: 'kokoro',
      voiceId: 'af_heart',
      language: 'en-US',
    });
    expect(resolveVoiceoverVoice('bm_fable')).toEqual({
      engine: 'kokoro',
      voiceId: 'bm_fable',
      language: 'en-GB',
    });
  });

  it('ignores unknown, empty and missing ids (tool keeps its default)', () => {
    expect(resolveVoiceoverVoice('no-such-voice')).toBeNull();
    expect(resolveVoiceoverVoice('')).toBeNull();
    expect(resolveVoiceoverVoice(undefined)).toBeNull();
    expect(resolveVoiceoverVoice(null)).toBeNull();
    expect(resolveVoiceoverVoice('  af_heart  ')).toEqual({
      engine: 'kokoro',
      voiceId: 'af_heart',
      language: 'en-US',
    });
  });

  it('builds the Voiceover Studio href for a voice', () => {
    expect(voiceoverHrefForVoice('af_heart')).toBe(
      '/studio/voiceover?voice=af_heart'
    );
    expect(voiceoverHrefForVoice('6366ea69a97d41ada9eb855a64e56fba')).toBe(
      '/studio/voiceover?voice=6366ea69a97d41ada9eb855a64e56fba'
    );
  });

  it('keeps a fixed sample text for Kokoro previews', () => {
    expect(KOKORO_PREVIEW_TEXT.length).toBeGreaterThan(10);
  });
});
