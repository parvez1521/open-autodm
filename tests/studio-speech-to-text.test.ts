/**
 * Creator Studio speech-to-text (owner order, 2026-12-02 ~21:34 + ~21:37 IST).
 *
 * Transcript Tools gains audio/video upload → transcript, with the
 * SAME models Captionit runs (read from Captionit's own transcribe
 * runtime, open-caption-pr/.../features/transcribe/runtime.ts, and
 * verified live against Hugging Face):
 *   English          onnx-community/whisper-base_timestamped @ 608c49e…
 *   Hindi / Hinglish ishaan-g/whisper-hinglish-swift_timestamped
 *                    @ eb0fe25c… (ONNX export of the Oriserve Swift
 *                    fine-tune)
 *   Hindi (देवनागरी)  the same base_timestamped repo + revision as
 *                    English, token "hi" — no second download.
 *
 * The Hinglish trap, pinned here: the "en" token is correct ONLY
 * because the model is the Oriserve fine-tune trained with "en".
 * Forcing "en" on the STOCK base model for Hinglish was Captionit's
 * 2026-11-12 bug — so Hinglish must map to the fine-tune repo,
 * never to the stock repo.
 *
 * 2026-12-03: 20 more languages added (Bengali → Chinese), all on
 * the same stock base model with their own Whisper token, picked
 * from an animated dropdown instead of three pills. Tokens verified
 * against OpenAI Whisper's tokenizer.py LANGUAGES list.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import {
  SPEECH_LANGUAGE_CHOICES,
  SPEECH_MODELS,
  speechErrorMessage,
  wordsToSegments,
  type SpeechWord,
} from '@/lib/studio/speechModels';
import { speechLanguageToken } from '@/lib/studio/speechTranscribe';
import {
  LinearResampler,
  SPEECH_MAX_BYTES,
  SPEECH_SR,
  downmixToMono,
  validateSpeechFile,
} from '@/lib/studio/speechAudio';
import { capWordEnd, dropRepeatedRuns, isLooping } from '@/lib/studio/speechLoopGuard';

function readSrc(rel: string): string {
  return readFileSync(path.resolve(process.cwd(), 'src', rel), 'utf8');
}

const word = (text: string, startSec: number, endSec: number): SpeechWord => ({ text, startSec, endSec });

describe('Speech models — the same as Captionit', () => {
  it('English uses the stock whisper-base_timestamped export, token "en"', () => {
    expect(SPEECH_MODELS.en.id).toBe('onnx-community/whisper-base_timestamped');
    expect(SPEECH_MODELS.en.revision).toBe('608c49e61301901684bc36cac8f74b95ff6b5a8e');
    expect(SPEECH_MODELS.en.language).toBe('en');
    expect(SPEECH_MODELS.en.approxDownloadMb).toBe(90);
  });

  it('Hinglish uses the Oriserve Swift fine-tune ONNX export, NOT the stock model', () => {
    expect(SPEECH_MODELS.hinglish.id).toBe('ishaan-g/whisper-hinglish-swift_timestamped');
    expect(SPEECH_MODELS.hinglish.revision).toBe('eb0fe25c3aba1799633033ad4a58ef0cad877606');
    expect(SPEECH_MODELS.hinglish.id).not.toBe(SPEECH_MODELS.en.id);
    // The fine-tune was trained with "en": this token belongs to
    // the fine-tune, it is not the stock-model bug.
    expect(SPEECH_MODELS.hinglish.language).toBe('en');
  });

  it('Hindi (Devanagari) reuses the English model files with the "hi" token', () => {
    expect(SPEECH_MODELS.hindi.id).toBe(SPEECH_MODELS.en.id);
    expect(SPEECH_MODELS.hindi.revision).toBe(SPEECH_MODELS.en.revision);
    expect(SPEECH_MODELS.hindi.language).toBe('hi');
  });

  it('offers 23 languages — the three Captionit choices first, in order', () => {
    expect(SPEECH_LANGUAGE_CHOICES.map((m) => m.key)).toEqual([
      'en', 'hinglish', 'hindi',
      'bengali', 'tamil', 'telugu', 'marathi', 'gujarati', 'punjabi', 'urdu',
      'malayalam', 'kannada', 'spanish', 'french', 'german', 'portuguese',
      'italian', 'dutch', 'russian', 'arabic', 'japanese', 'korean', 'chinese',
    ]);
  });

  it('every added language runs on the stock base model — no new download', () => {
    const added = [
      'bengali', 'tamil', 'telugu', 'marathi', 'gujarati', 'punjabi', 'urdu',
      'malayalam', 'kannada', 'spanish', 'french', 'german', 'portuguese',
      'italian', 'dutch', 'russian', 'arabic', 'japanese', 'korean', 'chinese',
    ] as const;
    for (const key of added) {
      expect(SPEECH_MODELS[key].id).toBe(SPEECH_MODELS.en.id);
      expect(SPEECH_MODELS[key].revision).toBe(SPEECH_MODELS.en.revision);
      expect(SPEECH_MODELS[key].approxDownloadMb).toBe(90);
    }
  });

  it('passes the correct token per choice', () => {
    expect(speechLanguageToken('en')).toBe('en');
    expect(speechLanguageToken('hinglish')).toBe('en');
    expect(speechLanguageToken('hindi')).toBe('hi');
    expect(speechLanguageToken('bengali')).toBe('bn');
    expect(speechLanguageToken('tamil')).toBe('ta');
    expect(speechLanguageToken('telugu')).toBe('te');
    expect(speechLanguageToken('marathi')).toBe('mr');
    expect(speechLanguageToken('gujarati')).toBe('gu');
    expect(speechLanguageToken('punjabi')).toBe('pa');
    expect(speechLanguageToken('urdu')).toBe('ur');
    expect(speechLanguageToken('malayalam')).toBe('ml');
    expect(speechLanguageToken('kannada')).toBe('kn');
    expect(speechLanguageToken('spanish')).toBe('es');
    expect(speechLanguageToken('french')).toBe('fr');
    expect(speechLanguageToken('german')).toBe('de');
    expect(speechLanguageToken('portuguese')).toBe('pt');
    expect(speechLanguageToken('italian')).toBe('it');
    expect(speechLanguageToken('dutch')).toBe('nl');
    expect(speechLanguageToken('russian')).toBe('ru');
    expect(speechLanguageToken('arabic')).toBe('ar');
    expect(speechLanguageToken('japanese')).toBe('ja');
    expect(speechLanguageToken('korean')).toBe('ko');
    expect(speechLanguageToken('chinese')).toBe('zh');
  });

  it('shows each language with its native script', () => {
    expect(SPEECH_MODELS.bengali.choiceLabel).toBe('Bengali (বাংলা)');
    expect(SPEECH_MODELS.tamil.choiceLabel).toBe('Tamil (தமிழ்)');
    expect(SPEECH_MODELS.japanese.choiceLabel).toBe('Japanese (日本語)');
    expect(SPEECH_MODELS.arabic.choiceLabel).toBe('Arabic (العربية)');
    expect(SPEECH_MODELS.chinese.choiceLabel).toBe('Chinese (Mandarin) (中文)');
  });
});

describe('wordsToSegments — Captionit standalone rule', () => {
  it('groups a steady stream of words into one segment', () => {
    const words = [word('hello', 0, 0.4), word('world', 0.5, 0.9), word('again', 1.0, 1.4)];
    const segs = wordsToSegments(words);
    expect(segs).toHaveLength(1);
    expect(segs[0]).toEqual({ startSec: 0, endSec: 1.4, text: 'hello world again' });
  });

  it('splits on a >=900 ms silence gap', () => {
    const words = [word('one', 0, 0.4), word('two', 2.0, 2.4)];
    const segs = wordsToSegments(words);
    expect(segs).toHaveLength(2);
    expect(segs[0]?.text).toBe('one');
    expect(segs[1]?.text).toBe('two');
  });

  it('splits after 8 seconds and after 16 words', () => {
    const long: SpeechWord[] = [];
    for (let i = 0; i < 20; i++) long.push(word(`w${i}`, i * 0.4, i * 0.4 + 0.3));
    const segs = wordsToSegments(long);
    expect(segs.length).toBeGreaterThan(1);
    expect(segs.every((s) => s.text.split(' ').length <= 16)).toBe(true);
    const slow = [word('a', 0, 0.5), word('b', 9.0, 9.5)];
    expect(wordsToSegments(slow)).toHaveLength(2);
  });

  it('returns no segments for empty or blank words', () => {
    expect(wordsToSegments([])).toEqual([]);
    expect(wordsToSegments([word('  ', 0, 0.5)])).toEqual([]);
  });
});

describe('Speech audio helpers', () => {
  it('downmixes stereo by averaging and passes mono through', () => {
    const mono = new Float32Array([1, 2, 3]);
    expect(downmixToMono([mono])).toBe(mono);
    const out = downmixToMono([new Float32Array([2, 4]), new Float32Array([4, 8])]);
    expect(Array.from(out)).toEqual([3, 6]);
  });

  it('resamples 8 kHz up to 16 kHz (about double the samples)', () => {
    const r = new LinearResampler(8000);
    const out = r.push(new Float32Array(8000).fill(0.5));
    expect(out.length).toBeGreaterThan(15000);
    expect(out.length).toBeLessThan(17000);
    expect(r.flush().length).toBeLessThan(100);
  });

  it('passes 16 kHz audio through unchanged in length', () => {
    const r = new LinearResampler(SPEECH_SR);
    const input = new Float32Array(1600).fill(0.25);
    const out = r.push(input);
    expect(out.length).toBe(1600);
    expect(out[0]).toBeCloseTo(0.25);
  });

  it('rejects non-media files, empty files and files over 50 MB', () => {
    const fake = (name: string, size: number, type: string) =>
      ({ name, size, type }) as File;
    expect(validateSpeechFile(fake('notes.pdf', 100, 'application/pdf'))).toMatch(/video or audio/);
    expect(validateSpeechFile(fake('clip.mp4', 0, 'video/mp4'))).toMatch(/empty/);
    expect(validateSpeechFile(fake('clip.mp4', SPEECH_MAX_BYTES + 1, 'video/mp4'))).toMatch(/50 MB/);
    expect(validateSpeechFile(fake('clip.mp4', 1000, 'video/mp4'))).toBeNull();
    expect(validateSpeechFile(fake('song.mp3', 1000, ''))).toBeNull();
  });

  it('maps failure codes to one-line messages', () => {
    expect(speechErrorMessage('NO_AUDIO')).toMatch(/no audio track/);
    expect(speechErrorMessage('AUDIO_UNSUPPORTED')).toMatch(/can't decode/);
    expect(speechErrorMessage('LOAD_FAILED')).toMatch(/couldn't download/);
    expect(speechErrorMessage('SOMETHING_ELSE')).toMatch(/failed/);
  });
});

describe('Whisper loop guards', () => {
  it('isLooping spots a repeated token phrase', () => {
    expect(isLooping([1, 2, 1, 2, 1, 2, 1, 2])).toBe(true);
    expect(isLooping([1, 2, 3, 4, 5, 6, 7])).toBe(false);
  });

  it('dropRepeatedRuns removes a looped phrase but keeps real repetition', () => {
    const words = ['ha', 'ha', 'ha', 'ha', 'ha', 'hello', 'world'].map((text, i) => ({
      text,
      startSec: i,
      endSec: i + 0.5,
    }));
    const kept = dropRepeatedRuns(words);
    expect(kept.map((w) => w.text)).toEqual(['ha', 'ha', 'hello', 'world']);
  });

  it('capWordEnd never runs past the audio or the word', () => {
    expect(capWordEnd('hello', 1, 9, 10)).toBeLessThanOrEqual(1 + 0.6 + 0.12 * 5);
    expect(capWordEnd('hello', 9.8, 12, 10)).toBe(10);
  });
});

describe('Pricing — speech-to-text is claimed only now that it ships', () => {
  it('has a Speech-to-text row, Included on every plan', () => {
    const src = readSrc('components/pricing/PricingClient.tsx');
    expect(src).toContain('label: "Speech-to-text"');
    expect(src).toMatch(/Speech-to-text[\s\S]{0,300}Included/);
  });

  it('no longer claims the transcript tool has no speech-to-text', () => {
    const src = readSrc('components/pricing/PricingClient.tsx');
    expect(src).not.toContain('no audio, no speech-to-text');
  });
});

describe('Speech worker — transformers.js loads from the CDN, never bundled', () => {
  it('dynamic-imports the pinned CDN build with webpackIgnore and no static import', () => {
    const src = readSrc('lib/studio/speechWorker.ts');
    expect(src).toContain('https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.0/+esm');
    expect(src).toContain('webpackIgnore');
    expect(src).not.toContain('from "@huggingface/transformers"');
    expect(src).not.toContain("from '@huggingface/transformers'");
  });
});

describe('Transcript page — transcribe section is wired', () => {
  it('offers the media upload, the language dropdown and the progress UI', () => {
    const src = readSrc('app/(main)/studio/transcript/page.tsx');
    expect(src).toContain('Transcribe audio or video');
    expect(src).toContain('SPEECH_MEDIA_ACCEPT');
    expect(src).toContain('SPEECH_LANGUAGE_CHOICES');
    expect(src).toContain('runSpeechTranscribe');
    expect(src).toContain('wordsToSegments');
    expect(src).toContain('up to 50 MB, 15 min');
    expect(src).toContain('your file never leaves your device');
  });

  it('uses an animated dropdown, not the old language pills', () => {
    const src = readSrc('app/(main)/studio/transcript/page.tsx');
    expect(src).toContain('SpeechLanguageDropdown');
    expect(src).toContain('role="listbox"');
    expect(src).toContain('AnimatePresence');
    expect(src).toContain('aria-haspopup="listbox"');
    expect(src).toContain('aria-expanded={open}');
    // Keyboard: arrows move, Enter picks, Escape closes.
    expect(src).toContain('ArrowDown');
    expect(src).toContain('ArrowUp');
    expect(src).toContain('Escape');
    // The old pill group is gone.
    expect(src).not.toContain('role="group" aria-label="Spoken language"');
    expect(src).not.toContain('aria-pressed={sttLanguage === choice.key}');
  });
});

describe('Transcript page — upload card is gone entirely, STT only (2026-12-03)', () => {
  it('has no upload card at all — no file input, no Process button', () => {
    const src = readSrc('app/(main)/studio/transcript/page.tsx');
    // The whole caption-file upload card is gone.
    expect(src).not.toContain('Upload a caption file');
    expect(src).not.toContain('Caption file');
    expect(src).not.toContain('id="transcript-file"');
    expect(src).not.toContain('accept=".srt,.vtt,.txt,text/plain"');
    expect(src).not.toContain('Process transcript');
    expect(src).not.toContain('handleFile');
    expect(src).not.toContain('parseTranscript(input)');
    // Paste input is gone too (removed 2026-12-03).
    expect(src).not.toContain('<textarea');
    expect(src).not.toContain('transcript-input');
    expect(src).not.toContain('Transcript or caption contents');
    expect(src).not.toContain('Paste your transcript or caption file contents here');
    expect(src).not.toContain('Paste a transcript or upload a caption file');
    expect(src).not.toContain('handleInputChange');
    expect(src).not.toContain('Pasted transcript');
    // The header no longer offers upload or paste either.
    expect(src).not.toContain('upload, or transcribe audio');
    // STT card remains — the only way a transcript gets in.
    expect(src).toContain('Transcribe audio or video');
    expect(src).toContain('"Transcribe"');
    expect(src).toContain('runSpeechTranscribe');
  });

  it('Studio home blurb no longer offers a caption-file upload', () => {
    const src = readSrc('app/(main)/studio/page.tsx');
    expect(src).toContain('transcribed in your browser');
    expect(src).not.toContain('upload a caption file, no fetching');
  });
});
