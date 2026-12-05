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

const { mockGetAuthenticatedUser, mockGenerateWithAi, mockWorkersAiBindingStatus } = vi.hoisted(() => ({
  mockGetAuthenticatedUser: vi.fn(),
  mockGenerateWithAi: vi.fn(),
  mockWorkersAiBindingStatus: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  getAuthenticatedUser: (req: Request) => mockGetAuthenticatedUser(req),
  unauthorized: () => Response.json({ error: 'Unauthorized' }, { status: 401 }),
}));

vi.mock('@/lib/logger', () => ({
  createLogger: () => ({ debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() }),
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
  looksTruncatedJson,
  parseGeneratedScript,
  stitchAndParse,
} from '@/lib/script-writer/prompt';
import { freeAiBadge } from '@/lib/script-writer/status';

const MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';

/** The observed truncation shape: valid JSON, cut mid-array in "hashtags". */
const TRUNCATED =
  '{"title": "Nvidia Nemeton Explained", "hooks": ["Nvidia ka sabse powerful tool", "AI model banane ka secret", "Nemeton ke saath 10x faster"], "chosenHook": "Nvidia ka sabse powerful tool", "sections": [{"label": "Hook", "time": "0-3s", "spoken": "Nvidia ka Nemeton tumhara AI workflow badal dega", "onScreen": "Nvidia Nemeton Explained", "broll": "Laptop screen par Nemeton dashboard"}, {"label": "Open Loop", "time": "3-8s", "spoken": "Aur last wala point sabse important hai, end tak dekho", "onScreen": "Last point = game changer", "broll": "Creator camera ki taraf dekh raha hai"}, {"label": "Value", "time": "8-20s", "spoken": "Nemeton se tum apna khud ka AI model train kar sakte ho, bina coding ke", "onScreen": "No coding needed", "broll": "Screen recording of model training"}], "caption": "Nvidia Nemeton se apna AI model banao — comment LINK aur poori list DM me pao. #Nvidia #Nemeton #Altools #TechTips #AImodels #MachineLearning", "hashtags": ["#Nvidia", "#Nemeton",';

/** Only the remainder of the JSON — what a continuation call should return. */
const CONTINUATION =
  ' "#Altools", "#TechTips", "#AImodels", "#MachineLearning"], "ctaKeyword": "LINK", "shootingTips": ["Good light me face camera karke shoot karo", "Pehle 3 seconds me bold captions daalo", "Energy high rakho poore video me"]}';

/** The complete script (truncated + continuation stitched). */
const COMPLETE = TRUNCATED + CONTINUATION;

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
  it('returns null when the continuation is garbage too', () => {
    expect(stitchAndParse(TRUNCATED, PROSE)).toBeNull();
  });
  it('the stitched script matches the direct parse of the complete JSON', () => {
    expect(stitchAndParse(TRUNCATED, CONTINUATION)).toEqual(parseGeneratedScript(COMPLETE));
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

  it('a truncated reply whose continuation also fails 502s with the honest cut-off message', async () => {
    mockGenerateWithAi
      .mockResolvedValueOnce({ text: TRUNCATED, provider: 'workers-ai', model: MODEL })
      .mockResolvedValueOnce({ text: PROSE, provider: 'workers-ai', model: MODEL });
    const res = await POST(postRequest(VALID_BODY));
    expect(res.status).toBe(502);
    const body = (await res.json()) as { error: string; message: string };
    expect(body.error).toBe('bad_model_output');
    expect(body.message).toContain('cut off');
    expect(body.message).toContain('automatic repair');
    expect(mockGenerateWithAi).toHaveBeenCalledTimes(2);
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
