/**
 * Brand gradient sweep (2026-12-06) — owner order with a screenshot of
 * the Facebook comment funnel editor: solid orange was still showing in
 * many places (wizard step circles, Next button, process-running
 * indicators) instead of the orange→pink brand gradient.
 *
 * The sweep converts every solid-orange PRIMARY fill to the brand
 * gradient (linear-gradient(120deg, #F97316, #EC4899)) with dark text
 * (text-primary-foreground is #1A1A1A). Deliberately NOT converted:
 *  - orange TEXT accents (text-primary, logo wordmark) — only fills.
 *  - bg-primary/* tints (10/5/15/20/30/50) — subtle tints, not fills.
 *  - tiny dot markers (pricing pointer dots, ticker dot, pipeline
 *    travelling dots) — a gradient is invisible at that size.
 *  - the blue Messenger DM bubble in the ConfigureStep preview —
 *    Facebook's own UI inside a preview mockup.
 *  - disabled admin button, scrollbar thumb, OG-image pill, dead
 *    .ig-thread/.ig-ring classes (no call sites).
 */

import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const SRC = path.resolve(process.cwd(), "src");
const read = (rel: string) => fs.readFileSync(path.join(SRC, rel), "utf8");

// The exact brand gradient class, as used by the sidebar active pill.
const GRADIENT_CLASS = "bg-[linear-gradient(120deg,#F97316,#EC4899)]";

describe("brand gradient sweep — wizard (ConfigureStep)", () => {
  const step = read("components/automations/new-flow/steps/ConfigureStep.tsx");

  it("active step circle, step card number and Next button are gradient with dark text", () => {
    expect(step).toContain(`${GRADIENT_CLASS} text-primary-foreground`);
    expect(step).toContain(
      `rounded-full ${GRADIENT_CLASS} text-[12px] font-bold text-primary-foreground`,
    );
    expect(step).toContain(
      `rounded-lg ${GRADIENT_CLASS} px-4 text-[13px] font-semibold text-primary-foreground`,
    );
  });

  it("done steps stay a tint and the connector stays a tinted line", () => {
    expect(step).toContain("bg-primary/15 text-primary");
    expect(step).toContain("bg-primary/50");
  });

  it("the Messenger DM bubbles in the phone preview are untouched", () => {
    // The preview mock renders Facebook's own blue bubble (#3797f0),
    // not ours — the sweep never touches it.
    const phone = read("components/automations/new-flow/steps/PhoneComponents.tsx");
    expect(phone).toContain("bg-[#3797f0]");
    expect(phone).not.toContain("linear-gradient(120deg,#F97316,#EC4899)");
  });
});

describe("brand gradient sweep — primary buttons", () => {
  it("the shared Studio primary button is gradient with dark text", () => {
    const ui = read("components/studio/ui.tsx");
    expect(ui).toContain(`rounded-md ${GRADIENT_CLASS} px-4 py-2`);
    expect(ui).toContain("text-primary-foreground");
  });

  it("the workspace invite button is gradient with dark text, not orange-700", () => {
    const members = read("components/workspace/WorkspaceMembers.tsx");
    expect(members).toContain(GRADIENT_CLASS);
    expect(members).toContain("text-primary-foreground");
    expect(members).not.toContain("bg-orange-700");
  });
});

describe("brand gradient sweep — progress and process-running indicators", () => {
  it("demo progress bar, script pacing rail and transcript progress are gradient", () => {
    expect(read("components/home/DemoShowcase.tsx")).toContain(
      `block h-full rounded-full ${GRADIENT_CLASS}`,
    );
    expect(read("components/home/ScriptSampleShowcase.tsx")).toContain(
      `absolute inset-0 origin-left ${GRADIENT_CLASS}`,
    );
    expect(read("app/(main)/studio/transcript/page.tsx")).toContain(
      `h-full rounded-full ${GRADIENT_CLASS} transition-all`,
    );
  });

  it("settings DM usage bar and scroll progress hairline are gradient", () => {
    expect(read("app/(main)/settings/page.tsx")).toContain(
      `h-full rounded-full ${GRADIENT_CLASS}`,
    );
    expect(read("components/motion/primitives.tsx")).toContain(
      `h-[2px] origin-left ${GRADIENT_CLASS}`,
    );
  });

  it("the app loader bar is gradient", () => {
    expect(read("components/ui/AppLoader.tsx")).toContain(
      `loader-bar h-full w-1/3 rounded-full ${GRADIENT_CLASS}`,
    );
  });

  it("the pipeline rail fill and mock fills use the brand gradient constant", () => {
    const pipeline = read("components/home/PipelineShowcase.tsx");
    expect(pipeline).toContain('import { BRAND_GRADIENT } from "@/lib/brand"');
    expect(pipeline).toContain("style={{ background: BRAND_GRADIENT }}");
    // The tiny travelling dots keep solid orange — a gradient is
    // invisible at 5px.
    expect(pipeline).toContain("style={{ background: ACCENT_ORANGE }}");
  });
});

describe("brand gradient sweep — banners, bubbles and nodes", () => {
  it("both Best value banners are gradient", () => {
    expect(read("components/home/LandingPage.tsx")).toContain(
      `-mx-5 -mt-5 mb-4 ${GRADIENT_CLASS} px-3`,
    );
    expect(read("components/pricing/PricingClient.tsx")).toContain(
      `-mx-6 -mt-6 mb-6 ${GRADIENT_CLASS} px-3`,
    );
  });

  it("the pipeline demo DM bubble is gradient with dark text", () => {
    expect(read("components/home/PipelineShowcase.tsx")).toContain(
      `rounded-br-sm ${GRADIENT_CLASS} px-4 py-2.5 text-sm font-medium text-primary-foreground`,
    );
  });

  it("the NodeEditor hub node ends in brand pink, not orange-600", () => {
    const node = read("components/ui/NodeEditor.tsx");
    expect(node).toContain("from-[#F97316] to-[#EC4899]");
    expect(node).not.toContain("to-[#ea580c]");
  });
});

describe("brand gradient sweep — no solid-orange primary fill remains", () => {
  it("no bare bg-primary fill is left in src (tints bg-primary/* are allowed)", () => {
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.(tsx?|css)$/.test(entry.name)) files.push(full);
      }
    };
    walk(SRC);
    // Documented exceptions — deliberately left solid orange:
    //  - the disabled admin overrides button (a disabled state; a
    //    gradient would look wrong there),
    //  - tiny dot markers (pricing pointer dots, ticker dot) and the
    //    2px text caret — a gradient is invisible at that size.
    const isException = (file: string, line: string) =>
      file.endsWith("admin/overrides/page.tsx") ||
      line.includes("h-1 w-1") ||
      line.includes("h-1.5 w-1.5") ||
      line.includes("h-[13px] w-[2px]");
    const offenders: string[] = [];
    for (const f of files) {
      const lines = fs.readFileSync(f, "utf8").split("\n");
      lines.forEach((line, i) => {
        // Bare bg-primary: not followed by / (tint), - (e.g. -foreground)
        // or a word character. CSS custom properties (--primary) are not
        // the bg-primary utility and are excluded by the leading \b + bg-.
        if (/\bbg-primary(?![\w/-])/.test(line) && !isException(f, line)) {
          offenders.push(`${path.relative(process.cwd(), f)}:${i + 1}`);
        }
      });
    }
    expect(offenders).toEqual([]);
  });

  it("the gradient value is the brand constant's 120deg orange→pink", () => {
    const brand = read("lib/brand.ts");
    expect(brand).toContain("linear-gradient(120deg, ${BRAND_ORANGE}, ${BRAND_PINK})");
  });
});
