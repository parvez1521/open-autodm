/**
 * Script Writer — truncated-output recovery (2026-12-06).
 *
 * The observed failure: Workers AI (@cf/meta/llama-3.3-70b-instruct-fp8-fast)
 * answered a 30s Hinglish "nvidia nemetron" request with ~1900 chars of
 * valid JSON cut mid-array in "hashtags" — ~475 tokens, far under the
 * 3000 cap, so the model emitted EOS early; it did not hit the token cap.
 * The route used to return 502 bad_model_output immediately, and the page
 * badge said "Free AI unavailable" while the binding was in fact answering.
 *
 * Fixtures below model that real raw: valid JSON head, 3 sections, caption,
 * hashtags array cut at `"hashtags": ["#Nvidia", "#Nemeton",`.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';

type MockLogger = {
  debug: ReturnType<typeof vi.fn>;
  info: ReturnType<typeof vi.fn>;
  warn: ReturnType<typeof vi.fn>;
  error: ReturnType<typeof vi.fn>;
};

const { mockGetAuthenticatedUser, mockGenerateWithAi, mockWorkersAiBindingStatus, mockLoggers } = vi.hoisted(() => ({
  mockGetAuthenticatedUser: vi.fn(),
  mockGenerateWithAi: vi.fn(),
  mockWorkersAiBindingStatus: vi.fn(),
  mockLoggers: [] as MockLogger[],
}));

vi.mock('@/lib/auth', () => ({
  getAuthenticatedUser: (req: Request) => mockGetAuthenticatedUser(req),
  unauthorized: () => Response.json({ error: 'Unauthorized' }, { status: 401 }),
}));

vi.mock('@/lib/logger', () => ({
  createLogger: () => {
    const logger: MockLogger = { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() };
    mockLoggers.push(logger);
    return logger;
  },
}));

vi.mock('@/lib/studio/groq', () => ({
  createPerUserRateLimiter: () => ({ check: () => null, record: () => {} }),
}));

vi.mock('@/lib/script-writer/providers', () => ({
  generateWithAi: (...args: unknown[]) => mockGenerateWithAi(...args),
  providerStatus: () => ({ workersAiRest: false, groq: false }),
  workersAiBindingStatus: () => mockWorkersAiBindingStatus(),
  NO_PROVIDER_MESSAGE: "Free AI isn't available right now — try again later.",
}));

import { POST, GET } from '@/app/api/script-writer/route';
import {
  buildContinuationMessages,
  buildScriptMessages,
  closeAndParseTruncatedJson,
  closeUnclosedJson,
  looksTruncatedJson,
  parseGeneratedScript,
  salvageTruncatedJson,
  stitchAndParse,
  stitchWithMethod,
} from '@/lib/script-writer/prompt';
import { freeAiBadge } from '@/lib/script-writer/status';

/** Find the route's "Model returned unparseable output" warn fields, if it fired. */
function scriptWriterWarn(): Record<string, unknown> | undefined {
  for (const logger of mockLoggers) {
    const call = logger.warn.mock.calls.find((c) => c[1] === 'Model returned unparseable output');
    if (call) return call[0] as Record<string, unknown>;
  }
  return undefined;
}

const MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';

/** The observed truncation shape: valid JSON, cut mid-array in "hashtags". */
const TRUNCATED =
  '{"title": "Nvidia Nemeton Explained", "hooks": ["Nvidia ka sabse powerful tool", "AI model banane ka secret", "Nemeton ke saath 10x faster"], "chosenHook": "Nvidia ka sabse powerful tool", "sections": [{"label": "Hook", "time": "0-3s", "spoken": "Nvidia ka Nemeton tumhara AI workflow badal dega", "onScreen": "Nvidia Nemeton Explained", "broll": "Laptop screen par Nemeton dashboard"}, {"label": "Open Loop", "time": "3-8s", "spoken": "Aur last wala point sabse important hai, end tak dekho", "onScreen": "Last point = game changer", "broll": "Creator camera ki taraf dekh raha hai"}, {"label": "Value", "time": "8-20s", "spoken": "Nemeton se tum apna khud ka AI model train kar sakte ho, bina coding ke", "onScreen": "No coding needed", "broll": "Screen recording of model training"}], "caption": "Nvidia Nemeton se apna AI model banao — comment LINK aur poori list DM me pao. #Nvidia #Nemeton #Altools #TechTips #AImodels #MachineLearning", "hashtags": ["#Nvidia", "#Nemeton",';

/** Only the remainder of the JSON — what a continuation call should return. */
const CONTINUATION =
  ' "#Altools", "#TechTips", "#AImodels", "#MachineLearning"], "ctaKeyword": "LINK", "shootingTips": ["Good light me face camera karke shoot karo", "Pehle 3 seconds me bold captions daalo", "Energy high rakho poore video me"]}';

/** The complete script (truncated + continuation stitched). */
const COMPLETE = TRUNCATED + CONTINUATION;

/** A truncation cut BEFORE any section completes — no syntactic close can
 *  produce a script (sections would be empty), so this is the true
 *  unrecoverable case: it must still 502, honestly. */
const EARLY_CUT =
  '{"title": "Nvidia Nemeton Explained", "hooks": ["Nvidia ka sabse powerful tool", "AI model banane ka secret"], "chosenHook": "Nvidia ka sabse powerful tool", "sections": [';

const PROSE =
  'Sure! Here is your viral script for Nvidia Nemeton. First, hook your viewers with a bold claim, then show the tool in action.';

const VALID_BODY = {
  topic: 'nvidia nemetron',
  niche: 'Tech & AI Tools',
  language: 'hinglish',
  durationSeconds: 30,
  tone: 'Educational',
  hookStyle: 'Auto (strongest)',
  ctaKeyword: 'LINK',
  provider: 'auto',
};

function postRequest(body: unknown): Request {
  return new Request('http://localhost/api/script-writer', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function getRequest(): Request {
  return new Request('http://localhost/api/script-writer', { method: 'GET' });
}

describe('looksTruncatedJson', () => {
  it('the observed mid-array cut is truncated', () => {
    expect(looksTruncatedJson(TRUNCATED)).toBe(true);
  });
  it('a complete script JSON is not truncated', () => {
    expect(looksTruncatedJson(COMPLETE)).toBe(false);
  });
  it('plain prose with no braces is not truncated', () => {
    expect(looksTruncatedJson(PROSE)).toBe(false);
  });
  it('empty output is not truncated', () => {
    expect(looksTruncatedJson('')).toBe(false);
  });
  it('a fenced truncated reply is still truncated', () => {
    expect(looksTruncatedJson(`\`\`\`json\n${TRUNCATED}\n\`\`\``)).toBe(true);
  });
  it('a lone opening brace counts as truncated', () => {
    expect(looksTruncatedJson('{')).toBe(true);
  });
});

describe('buildContinuationMessages', () => {
  it('replays the original messages and appends the partial output as the assistant turn', () => {
    const messages = buildScriptMessages({
      topic: 'nvidia nemetron',
      niche: 'Tech & AI Tools',
      language: 'hinglish',
      durationSeconds: 30,
      tone: 'Educational',
      hookStyle: 'Auto (strongest)',
      ctaKeyword: 'LINK',
    });
    const continued = buildContinuationMessages(messages, TRUNCATED);
    expect(continued).toHaveLength(messages.length + 1);
    expect(continued.slice(0, messages.length)).toEqual(messages);
    const last = continued[continued.length - 1]!;
    expect(last.role).toBe('assistant');
    expect(last.content).toBe(TRUNCATED);
  });
});

describe('stitchAndParse', () => {
  it('stitches the truncated head with the continuation into a complete script', () => {
    const script = stitchAndParse(TRUNCATED, CONTINUATION);
    expect(script).not.toBeNull();
    expect(script!.title).toBe('Nvidia Nemeton Explained');
    expect(script!.sections).toHaveLength(3);
    expect(script!.hashtags).toHaveLength(6);
    expect(script!.ctaKeyword).toBe('LINK');
    expect(script!.shootingTips).toHaveLength(3);
  });
  it('tolerates a continuation that repeats the tail of the truncated output', () => {
    const overlapping = '"#Nemeton", "#Altools", "#TechTips", "#AImodels", "#MachineLearning"], "ctaKeyword": "LINK", "shootingTips": ["Good light me face camera karke shoot karo", "Pehle 3 seconds me bold captions daalo", "Energy high rakho poore video me"]}';
    expect(stitchAndParse(TRUNCATED, overlapping)).not.toBeNull();
  });
  it('strips a repeated structural chunk the direct stitch cannot parse', () => {
    // Cut right after `"shootingTips": [`; the continuation repeats that
    // key, so the naive stitch is invalid JSON — only the overlap strip saves it.
    const cut = COMPLETE.indexOf('"shootingTips": [') + '"shootingTips": ['.length;
    const truncated2 = COMPLETE.slice(0, cut);
    const continuation2 = COMPLETE.slice(COMPLETE.indexOf('"shootingTips": ['));
    expect(parseGeneratedScript(truncated2 + continuation2)).toBeNull();
    const script = stitchAndParse(truncated2, continuation2);
    expect(script).not.toBeNull();
    expect(script!.shootingTips).toHaveLength(3);
  });
  it('parses when the continuation re-emits the whole object', () => {
    expect(stitchAndParse(TRUNCATED, COMPLETE)).not.toBeNull();
  });
  it('a garbage continuation still salvages the truncated partial (close the braces)', () => {
    // Round 2: the partial already holds title, hooks, 3 sections and the
    // caption — closing its open array/object beats a 502.
    const script = stitchAndParse(TRUNCATED, PROSE);
    expect(script).not.toBeNull();
    expect(script!.sections).toHaveLength(3);
    expect(script!.hashtags).toEqual(['#Nvidia', '#Nemeton']);
    expect(script!.shootingTips).toEqual([]);
  });
  it('the stitched script matches the direct parse of the complete JSON', () => {
    expect(stitchAndParse(TRUNCATED, CONTINUATION)).toEqual(parseGeneratedScript(COMPLETE));
  });
});

describe('closeUnclosedJson / salvageTruncatedJson', () => {
  it('closes the observed mid-array cut into valid JSON', () => {
    const closed = closeUnclosedJson(TRUNCATED);
    expect(closed).not.toBeNull();
    const parsed = JSON.parse(closed!) as { sections: unknown[]; hashtags: string[] };
    expect(parsed.sections).toHaveLength(3);
    expect(parsed.hashtags).toEqual(['#Nvidia', '#Nemeton']);
  });
  it('closes a cut inside an open string', () => {
    const cutMidString = TRUNCATED.slice(0, TRUNCATED.lastIndexOf('"#Nemeton')) + '"#Nemeton';
    const script = salvageTruncatedJson(cutMidString);
    expect(script).not.toBeNull();
    expect(script!.sections).toHaveLength(3);
    expect(script!.hashtags).toContain('#Nemeton');
  });
  it('salvages the observed truncation into a usable script', () => {
    const script = salvageTruncatedJson(TRUNCATED);
    expect(script).not.toBeNull();
    expect(script!.title).toBe('Nvidia Nemeton Explained');
    expect(script!.sections).toHaveLength(3);
    expect(script!.caption).toContain('Nvidia Nemeton');
    expect(script!.hashtags).toEqual(['#Nvidia', '#Nemeton']);
  });
  it('a complete JSON is returned unchanged', () => {
    expect(closeUnclosedJson(COMPLETE)).toBe(COMPLETE);
    expect(salvageTruncatedJson(COMPLETE)).toEqual(parseGeneratedScript(COMPLETE));
  });
  it('prose with no JSON object cannot be salvaged', () => {
    expect(closeUnclosedJson(PROSE)).toBeNull();
    expect(salvageTruncatedJson(PROSE)).toBeNull();
  });
  it('a cut before any section completes cannot be salvaged', () => {
    expect(looksTruncatedJson(EARLY_CUT)).toBe(true);
    expect(salvageTruncatedJson(EARLY_CUT)).toBeNull();
  });
});

describe('stitchWithMethod — which repair fired', () => {
  it('a full remainder stitches directly', () => {
    expect(stitchWithMethod(TRUNCATED, CONTINUATION)?.method).toBe('direct');
  });
  it('a continuation that stops early again is closed, not dropped', () => {
    // The model emitted EOS a second time, after only two more tags.
    const partialContinuation = ' "#Altools", "#TechTips"';
    const result = stitchWithMethod(TRUNCATED, partialContinuation);
    expect(result).not.toBeNull();
    expect(result!.method).toBe('close-stitched');
    expect(result!.script.sections).toHaveLength(3);
    expect(result!.script.hashtags).toEqual(['#Nvidia', '#Nemeton', '#Altools', '#TechTips']);
  });
  it('a garbage continuation falls back to closing the truncated head', () => {
    expect(stitchWithMethod(TRUNCATED, PROSE)?.method).toBe('close-truncated');
  });
  it('an unrecoverable cut fails on every method', () => {
    expect(stitchWithMethod(EARLY_CUT, PROSE)).toBeNull();
  });
});

describe('freeAiBadge — unknown is not unavailable', () => {
  it('unknown binding with no other provider says "Free AI", never "unavailable"', () => {
    const badge = freeAiBadge({ workersAiRest: false, groq: false, workersAiBinding: 'unknown' });
    expect(badge.label).toBe('Free AI');
    expect(badge.tone).toBe('unknown');
    expect(badge.label).not.toContain('unavailable');
  });
  it('a probed binding reports ready', () => {
    expect(freeAiBadge({ workersAiRest: false, groq: false, workersAiBinding: 'available' })).toEqual({
      label: 'Free AI ready',
      tone: 'ready',
    });
  });
  it('"unavailable" appears only when the binding is provably absent and nothing else is configured', () => {
    expect(freeAiBadge({ workersAiRest: false, groq: false, workersAiBinding: 'unavailable' })).toEqual({
      label: 'Free AI unavailable',
      tone: 'unavailable',
    });
  });
  it('a configured REST path or Groq key reports ready even with an unavailable binding', () => {
    expect(freeAiBadge({ workersAiRest: true, groq: false, workersAiBinding: 'unavailable' }).tone).toBe('ready');
    expect(freeAiBadge({ workersAiRest: false, groq: true, workersAiBinding: 'unavailable' }).tone).toBe('ready');
  });
});

describe('POST /api/script-writer — truncated-output recovery', () => {
  beforeEach(() => {
    mockGetAuthenticatedUser.mockReset();
    mockGenerateWithAi.mockReset();
    mockWorkersAiBindingStatus.mockReset();
    mockLoggers.forEach((l) => l.warn.mockClear());
    mockGetAuthenticatedUser.mockResolvedValue({ id: 'sw-user-1', email: 'a@example.test' });
  });

  it('a truncated reply is continued on the same provider and returns a complete script (2 generations max)', async () => {
    mockGenerateWithAi
      .mockResolvedValueOnce({ text: TRUNCATED, provider: 'workers-ai', model: MODEL })
      .mockResolvedValueOnce({ text: CONTINUATION, provider: 'workers-ai', model: MODEL });
    const res = await POST(postRequest(VALID_BODY));
    expect(res.status).toBe(200);
    const body = (await res.json()) as { script: { title: string; sections: unknown[]; hashtags: string[] } };
    expect(body.script.title).toBe('Nvidia Nemeton Explained');
    expect(body.script.sections).toHaveLength(3);
    expect(body.script.hashtags).toHaveLength(6);
    // Exactly 2 generations: primary + continuation, nothing more.
    expect(mockGenerateWithAi).toHaveBeenCalledTimes(2);
    const [, provider, opts] = mockGenerateWithAi.mock.calls[1]! as [unknown, string, { maxTokens: number }];
    expect(provider).toBe('workers-ai');
    expect(opts).toEqual({ maxTokens: 1000 });
    const contMessages = mockGenerateWithAi.mock.calls[1]![0] as { role: string; content: string }[];
    expect(contMessages[contMessages.length - 1]).toEqual({ role: 'assistant', content: TRUNCATED });
  });

  it('a truncated reply whose continuation is prose still returns the salvaged partial, not a 502', async () => {
    // Round 2: the continuation added nothing usable, but the partial
    // already holds the script — closing it beats failing the user.
    mockGenerateWithAi
      .mockResolvedValueOnce({ text: TRUNCATED, provider: 'workers-ai', model: MODEL })
      .mockResolvedValueOnce({ text: PROSE, provider: 'workers-ai', model: MODEL });
    const res = await POST(postRequest(VALID_BODY));
    expect(res.status).toBe(200);
    const body = (await res.json()) as { script: { title: string; sections: unknown[]; hashtags: string[] } };
    expect(body.script.title).toBe('Nvidia Nemeton Explained');
    expect(body.script.sections).toHaveLength(3);
    expect(body.script.hashtags).toEqual(['#Nvidia', '#Nemeton']);
    expect(mockGenerateWithAi).toHaveBeenCalledTimes(2);
  });

  it('a truncated reply whose continuation call returns null is salvaged with no third generation', async () => {
    // Round 2: the binding call itself can fail (returns null) — the
    // partial is still closed into a usable script, still 2 calls total.
    mockGenerateWithAi
      .mockResolvedValueOnce({ text: TRUNCATED, provider: 'workers-ai', model: MODEL })
      .mockResolvedValueOnce(null);
    const res = await POST(postRequest(VALID_BODY));
    expect(res.status).toBe(200);
    const body = (await res.json()) as { script: { title: string; sections: unknown[]; hashtags: string[] } };
    expect(body.script.title).toBe('Nvidia Nemeton Explained');
    expect(body.script.sections).toHaveLength(3);
    expect(mockGenerateWithAi).toHaveBeenCalledTimes(2);
  });

  it('an unrecoverable cut with a prose continuation 502s honestly and logs stitch-failed distinctly', async () => {
    mockGenerateWithAi
      .mockResolvedValueOnce({ text: EARLY_CUT, provider: 'workers-ai', model: MODEL })
      .mockResolvedValueOnce({ text: PROSE, provider: 'workers-ai', model: MODEL });
    const res = await POST(postRequest(VALID_BODY));
    expect(res.status).toBe(502);
    const body = (await res.json()) as { error: string; message: string };
    expect(body.error).toBe('bad_model_output');
    expect(body.message).toContain('cut off');
    expect(body.message).toContain('automatic repair');
    expect(mockGenerateWithAi).toHaveBeenCalledTimes(2);
    const warn = scriptWriterWarn();
    expect(warn).toBeDefined();
    expect(warn!.recovery).toBe('none');
    expect(warn!.recoveryDetail).toBe('stitch-failed');
    expect(warn!.continuationLen).toBe(PROSE.length);
    expect(warn!.continuationHead).toBe(PROSE.slice(0, 200));
  });

  it('an unrecoverable cut with a null continuation 502s honestly and logs continuation-null distinctly', async () => {
    mockGenerateWithAi
      .mockResolvedValueOnce({ text: EARLY_CUT, provider: 'workers-ai', model: MODEL })
      .mockResolvedValueOnce(null);
    const res = await POST(postRequest(VALID_BODY));
    expect(res.status).toBe(502);
    const body = (await res.json()) as { error: string; message: string };
    expect(body.error).toBe('bad_model_output');
    expect(body.message).toContain('cut off');
    expect(mockGenerateWithAi).toHaveBeenCalledTimes(2);
    const warn = scriptWriterWarn();
    expect(warn).toBeDefined();
    expect(warn!.recovery).toBe('none');
    expect(warn!.recoveryDetail).toBe('continuation-null');
    expect(warn!.continuationLen).toBe(0);
  });

  it('a non-JSON reply on auto still tries the Groq fallback, then 502s with the original message', async () => {
    mockGenerateWithAi
      .mockResolvedValueOnce({ text: PROSE, provider: 'workers-ai', model: MODEL })
      .mockResolvedValueOnce(null); // Groq dead without a key
    const res = await POST(postRequest(VALID_BODY));
    expect(res.status).toBe(502);
    const body = (await res.json()) as { error: string; message: string };
    expect(body.error).toBe('bad_model_output');
    expect(body.message).toContain('could not be parsed');
    expect(mockGenerateWithAi).toHaveBeenCalledTimes(2);
    expect(mockGenerateWithAi.mock.calls[1]![1]).toBe('groq');
  });

  it('a complete reply never triggers recovery', async () => {
    mockGenerateWithAi.mockResolvedValueOnce({ text: COMPLETE, provider: 'workers-ai', model: MODEL });
    const res = await POST(postRequest(VALID_BODY));
    expect(res.status).toBe(200);
    expect(mockGenerateWithAi).toHaveBeenCalledTimes(1);
  });

  it('explicit workers-ai + non-JSON retries once on the same provider', async () => {
    mockGenerateWithAi
      .mockResolvedValueOnce({ text: PROSE, provider: 'workers-ai', model: MODEL })
      .mockResolvedValueOnce({ text: COMPLETE, provider: 'workers-ai', model: MODEL });
    const res = await POST(postRequest({ ...VALID_BODY, provider: 'workers-ai' }));
    expect(res.status).toBe(200);
    expect(mockGenerateWithAi).toHaveBeenCalledTimes(2);
    expect(mockGenerateWithAi.mock.calls[1]![1]).toBe('workers-ai');
  });
});

describe('GET /api/script-writer — probed binding status', () => {
  beforeEach(() => {
    mockGetAuthenticatedUser.mockReset();
    mockWorkersAiBindingStatus.mockReset();
    mockGetAuthenticatedUser.mockResolvedValue({ id: 'sw-user-1', email: 'a@example.test' });
  });

  it('returns the probed binding state instead of a hard-coded "unknown"', async () => {
    mockWorkersAiBindingStatus.mockResolvedValue('available');
    const res = await GET(getRequest());
    expect(res.status).toBe(200);
    const body = (await res.json()) as { workersAiBinding: string; workersAiRest: boolean; groq: boolean };
    expect(body.workersAiBinding).toBe('available');
    expect(body.workersAiRest).toBe(false);
    expect(body.groq).toBe(false);
  });

  it('reports "unknown" honestly when the probe cannot tell', async () => {
    mockWorkersAiBindingStatus.mockResolvedValue('unknown');
    const res = await GET(getRequest());
    const body = (await res.json()) as { workersAiBinding: string };
    expect(body.workersAiBinding).toBe('unknown');
  });
});

describe('Script Writer page — long generate timeout (round 2)', () => {
  // The 15 s global apiClient default aborts every generate: the 70B model
  // takes 40–70 s per generation live, and a truncated reply costs a
  // second sequential continuation call. Only this page's generate call
  // gets a long timeout; the global default stays 15 s.
  const pageSrc = readFileSync(
    path.resolve(process.cwd(), 'src/app/(main)/script-writer/page.tsx'),
    'utf8',
  );
  const clientSrc = readFileSync(
    path.resolve(process.cwd(), 'src/lib/api/client.ts'),
    'utf8',
  );

  it('the generate call passes a 180 s timeout (two 70B generations + overhead)', () => {
    expect(pageSrc).toContain('SCRIPT_WRITER_GENERATE_TIMEOUT_MS = 180_000');
    expect(pageSrc).toContain('timeoutMs: SCRIPT_WRITER_GENERATE_TIMEOUT_MS');
  });

  it('a timeout surfaces its own message, not a generic network error', () => {
    expect(pageSrc).toContain('ApiTimeoutError');
    expect(pageSrc).toContain('kind: "timeout"');
  });

  it('the global apiClient default stays 15 s', () => {
    expect(clientSrc).toContain('API_REQUEST_TIMEOUT_MS = 15_000');
    expect(pageSrc).not.toContain('timeoutMs: 15_000');
  });
});
