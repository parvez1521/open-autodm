/**
 * Viral Script Writer - the Instagram tuning lives here, not in a
 * fine-tune. Free models cannot be fine-tuned for this product, so the
 * model is steered with a system prompt that encodes how high-retention
 * Reels are actually structured, plus strict output rules:
 *
 *  1. Hook first (0-3s): pattern interrupt / curiosity gap / bold claim.
 *     No intro, no "hey guys", no logo moment - the first line must make
 *     a scroller stop.
 *  2. Open loop: the hook promises something that is only paid off near
 *     the end, so viewers stay.
 *  3. Value in short spoken bursts, one idea per section, sized to the
 *     chosen duration at a natural speaking pace (~2.4 words/second).
 *  4. CTA tied to open-autoDM: the script ends by asking viewers to
 *     comment ONE keyword - the exact keyword the creator will use as
 *     their automation trigger - and tells them what arrives in DM.
 *  5. Language discipline: the script is written in exactly the
 *     language the creator picked (English / Hindi / Hinglish roman).
 *     Hinglish means Hindi in Roman script mixed with English tech
 *     words, the way Indian creators actually speak on camera.
 */

export interface ScriptWriterInput {
  topic: string;
  niche: string;
  language: "english" | "hindi" | "hinglish";
  durationSeconds: 15 | 30 | 45 | 60 | 90;
  tone: string;
  hookStyle: string;
  audience?: string;
  ctaKeyword: string;
  ctaResource?: string;
}

export interface ScriptSection {
  label: string;
  time: string;
  spoken: string;
  onScreen: string;
  broll: string;
}

export interface GeneratedScript {
  title: string;
  hooks: string[];
  chosenHook: string;
  sections: ScriptSection[];
  caption: string;
  hashtags: string[];
  ctaKeyword: string;
  shootingTips: string[];
}

const LANGUAGE_RULES: Record<ScriptWriterInput["language"], string> = {
  english:
    "Write every spoken line and on-screen text in clear, conversational English. Short sentences. Speak like a creator talking to one friend, not like an essay.",
  hindi:
    "Write every spoken line and on-screen text in Hindi (Devanagari script). Natural spoken Hindi, not textbook Hindi.",
  hinglish:
    "Write every spoken line and on-screen text in Hinglish: Hindi written in Roman (Latin) script, mixed with common English words (tool, free, link, video, AI) exactly the way Indian tech creators speak on camera. Example: 'Ye tool bilkul free hai aur tumhara kaam 10x fast kar dega.' Never use Devanagari in spoken lines.",
};

function wordBudget(seconds: number): number {
  // Natural on-camera pace is roughly 140-150 words per minute.
  return Math.round(seconds * 2.4);
}

export function buildScriptMessages(input: ScriptWriterInput): { role: "system" | "user"; content: string }[] {
  const words = wordBudget(input.durationSeconds);
  const system = `You are an expert Instagram Reels scriptwriter who has written scripts for top Indian and global creators. You write ONLY high-retention short-form scripts. You never write generic, essay-like content.

STRUCTURE YOU MUST FOLLOW:
- HOOK (0-3s): one spoken line, max 12 words. It must create a curiosity gap, a pattern interrupt, a myth-bust, or a bold specific claim. No greetings, no "in this video", no introducing yourself.
- OPEN LOOP: the second section must tease the payoff ("...aur last wala point sabse important hai") so viewers watch till the end.
- VALUE: each middle section carries exactly ONE idea, spoken in short punchy lines. Use specifics - numbers, names, steps - never vague advice.
- PAYOFF: deliver what the hook promised.
- CTA (last 3-5s): ask viewers to comment the exact keyword "${input.ctaKeyword.toUpperCase()}" to receive ${input.ctaResource ? `"${input.ctaResource}"` : "the resource"} in their DMs automatically. One keyword only. Also ask them to follow for more, in one short line maximum.

LANGUAGE: ${LANGUAGE_RULES[input.language]}

TIMING: Total spoken words across ALL sections must be close to ${words} words (for a ${input.durationSeconds}-second Reel at natural pace). Split the time range sensibly across 4-6 sections.

HOOKS: First generate 3 alternative hooks (different angles), then pick the strongest as chosenHook and build the script starting with it.

OUTPUT: Respond with ONLY a valid JSON object, no markdown fences, no commentary, in exactly this shape:
{
  "title": "short internal title for this script",
  "hooks": ["hook 1", "hook 2", "hook 3"],
  "chosenHook": "the hook you picked (must be one of hooks)",
  "sections": [
    { "label": "Hook", "time": "0-3s", "spoken": "exact words to say", "onScreen": "bold on-screen text for this part", "broll": "what to show on screen / B-roll idea" }
  ],
  "caption": "ready-to-paste Instagram caption, 2-4 lines, ending with the comment keyword CTA",
  "hashtags": ["#tag1", "#tag2"],
  "ctaKeyword": "${input.ctaKeyword.toUpperCase()}",
  "shootingTips": ["2-4 short practical tips for filming THIS script: framing, energy, captions, first-frame"]
}
Hashtags: 8-12, a mix of niche and broad reach tags, no spaces inside a tag. On-screen text must be short (max 6 words per section) and high-contrast readable.`;

  const user = `Write a viral Instagram Reel script with these inputs:
- Topic: ${input.topic}
- Niche: ${input.niche}
- Tone: ${input.tone}
- Hook style preference: ${input.hookStyle}
- Duration: ${input.durationSeconds} seconds
- Target audience: ${input.audience?.trim() ? input.audience : "general Instagram audience interested in this niche"}
- Comment keyword for the DM automation: ${input.ctaKeyword.toUpperCase()}
- What the viewer gets in DM: ${input.ctaResource?.trim() ? input.ctaResource : "the link / resource mentioned in the video"}`;

  return [
    { role: "system", content: system },
    { role: "user", content: user },
  ];
}

export type ScriptChatMessage = { role: "system" | "user" | "assistant"; content: string };

/**
 * True when the model output starts as a script JSON object but never
 * closes it — the truncated-output failure observed 2026-12-06
 * (1900 chars, cut mid-array in "hashtags", ~475 tokens, far under the
 * 3000 cap: the model emitted EOS early, it did not hit the token cap).
 * Complete JSON returns false; non-JSON prose returns false.
 */
export function looksTruncatedJson(raw: string): boolean {
  const cleaned = raw.replace(/```json/gi, "").replace(/```/g, "").trim();
  if (!cleaned.startsWith("{")) return false;
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  try {
    JSON.parse(cleaned.slice(start, end + 1));
    return false; // parses: complete, not truncated
  } catch {
    return true; // starts as JSON, never closes: truncated (or malformed — continuation is still the best repair)
  }
}

/**
 * Continuation messages for a truncated reply: replay the original
 * prompt, then hand the model its own partial output back as the
 * assistant's last message, so the next tokens continue the JSON
 * exactly where it stopped instead of restarting it.
 *
 * Round 3 (2026-12-06): the model did NOT continue — live, it restarted
 * a brand-new object (`{"title": "Nvidia Nemeton", ...`) and truncated
 * again mid-sections. A bare assistant turn gives it no instruction to
 * continue, so the trailing user turn now says so explicitly: output
 * ONLY the remainder, never a new object. (If it restarts anyway, the
 * route detects the restart and salvages the primary instead.)
 */
export const CONTINUATION_INSTRUCTION =
  'Continue the JSON object above from exactly where it stopped. Output ONLY the remaining text that comes after the partial JSON — do NOT repeat any part of it, do NOT start a new JSON object, do NOT emit another "{" and do NOT add any commentary or markdown fences.';

export function buildContinuationMessages(
  messages: { role: "system" | "user"; content: string }[],
  truncated: string,
): ScriptChatMessage[] {
  return [...messages, { role: "assistant", content: truncated }, { role: "user", content: CONTINUATION_INSTRUCTION }];
}

/**
 * True when a continuation is a fresh script object rather than the
 * remainder of the truncated one: it opens a new object and re-declares
 * the title. A true remainder starts mid-value (a string fragment, a
 * closing bracket, a key) — never with a fresh object. A section-object
 * remainder also opens with `{`, but it declares "label", not "title",
 * so the title check is what separates a restart from a remainder.
 * Live 2026-12-06: both observed continuations restarted this way
 * (1684 / 1839 chars, cut mid-sections again).
 */
export function looksLikeFreshRestart(raw: string): boolean {
  const cleaned = raw.replace(/```json/gi, "").replace(/```/g, "").trim();
  if (!cleaned.startsWith("{")) return false;
  return /"title"\s*:/.test(cleaned.slice(0, 300));
}

/** Drop a repeated overlap between the end of `a` and the start of `b` (min 8 chars — shorter matches are ambiguous: a lone `"` may be the closing quote of the still-open string). */
function stripOverlap(a: string, b: string): string {
  const max = Math.min(a.length, b.length);
  for (let len = max; len >= 8; len--) {
    if (a.endsWith(b.slice(0, len))) return b.slice(len);
  }
  return b;
}

/**
 * Close the unclosed constructs at the end of a truncated JSON string:
 * an open string gets its closing quote, then every open array/object
 * gets its closer, innermost first. Returns null when the input does not
 * start as a JSON object or its brackets are unbalanced (not a clean
 * truncation). A complete JSON comes back unchanged.
 *
 * Round 2 (2026-12-06): the observed truncation already holds the whole
 * script except the tail of "hashtags" — closing it is worth more than a
 * 502, and it also rescues a continuation that stopped early a second
 * time or returned prose. Pure string surgery: no extra generation.
 */
export function closeUnclosedJson(raw: string): string | null {
  const cleaned = raw.replace(/```json/gi, "").replace(/```/g, "").trim();
  const start = cleaned.indexOf("{");
  if (start === -1) return null;
  let body = cleaned.slice(start);
  const stack: string[] = [];
  let inString = false;
  let escaped = false;
  for (const ch of body) {
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === "{" || ch === "[") stack.push(ch);
    else if (ch === "}" || ch === "]") {
      const open = stack.pop();
      if ((ch === "}" && open !== "{") || (ch === "]" && open !== "[")) return null;
    }
  }
  // A trailing lone backslash would swallow the string-closing quote.
  if (escaped) body = body.slice(0, -1);
  // A dangling comma before the cut (`"#Nemeton",`) would make the
  // closed JSON invalid — JSON has no trailing commas. Only strip it
  // outside an open string: inside one, the comma is string content.
  if (!inString) {
    body = body.replace(/,\s*$/, "");
  }
  let closed = body;
  if (inString) closed += '"';
  while (stack.length > 0) {
    closed += stack.pop() === "{" ? "}" : "]";
  }
  return closed;
}

/** Parse a truncated reply after closing its open constructs. */
export function closeAndParseTruncatedJson(raw: string): GeneratedScript | null {
  const closed = closeUnclosedJson(raw);
  if (!closed) return null;
  return parseGeneratedScript(closed);
}

/**
 * Salvage a truncated reply with no continuation available — the
 * continuation call itself answered nothing. Same close repair as the
 * stitch's last resort, named for the route's continuation-null path.
 */
export function salvageTruncatedJson(truncated: string): GeneratedScript | null {
  return closeAndParseTruncatedJson(truncated);
}

export type StitchMethod =
  | "direct"
  | "overlap"
  | "continuation-only"
  | "close-stitched"
  | "close-overlap"
  | "close-truncated";

/**
 * Repair a truncated reply with its continuation, reporting which
 * attempt saved it. Tries, in order:
 * direct stitch, stitch with a repeated overlap removed, the
 * continuation on its own (the model may have re-emitted the whole
 * object), then the same three strings with their open constructs
 * closed — a continuation that stopped early a second time still
 * contributes its remainder, and a garbage continuation still leaves
 * the truncated head to be closed on its own.
 */
export function stitchWithMethod(
  truncated: string,
  continuation: string,
): { script: GeneratedScript; method: StitchMethod } | null {
  const direct = parseGeneratedScript(truncated + continuation);
  if (direct) return { script: direct, method: "direct" };
  const overlapped = truncated + stripOverlap(truncated, continuation);
  const overlap = parseGeneratedScript(overlapped);
  if (overlap) return { script: overlap, method: "overlap" };
  const alone = parseGeneratedScript(continuation);
  if (alone) return { script: alone, method: "continuation-only" };
  const closeStitched = closeAndParseTruncatedJson(truncated + continuation);
  if (closeStitched) return { script: closeStitched, method: "close-stitched" };
  const closeOverlap = closeAndParseTruncatedJson(overlapped);
  if (closeOverlap) return { script: closeOverlap, method: "close-overlap" };
  const closeTruncated = closeAndParseTruncatedJson(truncated);
  if (closeTruncated) return { script: closeTruncated, method: "close-truncated" };
  return null;
}

/** Repair a truncated reply with its continuation (see stitchWithMethod). */
export function stitchAndParse(truncated: string, continuation: string): GeneratedScript | null {
  return stitchWithMethod(truncated, continuation)?.script ?? null;
}

export function parseGeneratedScript(raw: string): GeneratedScript | null {
  const cleaned = raw.replace(/```json/gi, "").replace(/```/g, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  try {
    const obj = JSON.parse(cleaned.slice(start, end + 1)) as Partial<GeneratedScript>;
    if (!obj || !Array.isArray(obj.sections) || obj.sections.length === 0) return null;
    return {
      title: String(obj.title ?? "Untitled script"),
      hooks: Array.isArray(obj.hooks) ? obj.hooks.map(String) : [],
      chosenHook: String(obj.chosenHook ?? obj.hooks?.[0] ?? ""),
      sections: obj.sections.map((s) => ({
        label: String((s as ScriptSection).label ?? ""),
        time: String((s as ScriptSection).time ?? ""),
        spoken: String((s as ScriptSection).spoken ?? ""),
        onScreen: String((s as ScriptSection).onScreen ?? ""),
        broll: String((s as ScriptSection).broll ?? ""),
      })),
      caption: String(obj.caption ?? ""),
      // A stitched hybrid can smuggle a nested object into "hashtags"
      // (a restarted continuation embedded in the array) — String()
      // turns it into "[object Object]". Only real tags survive.
      hashtags: Array.isArray(obj.hashtags)
        ? obj.hashtags.map((h) => String(h).trim()).filter((h) => h.startsWith("#"))
        : [],
      ctaKeyword: String(obj.ctaKeyword ?? ""),
      shootingTips: Array.isArray(obj.shootingTips) ? obj.shootingTips.map(String) : [],
    };
  } catch {
    return null;
  }
}
