import Link from "next/link";
import {
  Crosshair,
  Lightbulb,
  PencilLine,
  Waveform,
  FileText,
  Presentation,
  FileMagnifyingGlass,
  Books,
  ArrowRight,
} from "@/components/phosphor";
import { cn } from "@/lib/utils";
import { Stagger, StaggerItem } from "@/components/motion/primitives";
import type { Icon } from "@phosphor-icons/react";

/**
 * Creator Studio — landing page (Programmes S1 + S2 + S3; landing
 * layout from the Studio restructure).
 *
 * An intro band, the five-step workflow as a numbered journey, and a
 * full directory of the Studio's tools grouped by category — every
 * tool lives on its own dedicated page. (The thumbnail tool is
 * paused by owner decision, 2026-11-07: out of the workflow and the
 * directory, its route redirected by middleware; the editor code is
 * untouched.)
 */

const STEPS = [
  {
    n: 1,
    name: "Find a niche",
    blurb: "Score a topic before you commit to it, demand, competition, ease and earning potential.",
    href: "/studio/niche",
    icon: Crosshair,
    status: "live" as const,
  },
  {
    n: 2,
    name: "Pick the next video",
    blurb: "Generate video ideas in proven formats, audience questions and trending angles.",
    href: "/studio/ideas",
    icon: Lightbulb,
    status: "live" as const,
  },
  {
    n: 3,
    name: "Write the script",
    blurb: "Build a structured script with a hook, sections and a closing call to action.",
    href: "/studio/script",
    icon: PencilLine,
    status: "live" as const,
  },
  {
    n: 4,
    name: "Add a voiceover",
    blurb: "Turn the script into narration with free voices — on your device, or Fish Audio with true previews.",
    href: "/studio/voiceover",
    icon: Waveform,
    status: "live" as const,
  },
  {
    n: 5,
    name: "Publish with SEO",
    blurb: "Titles, a structured description and a right-sized tag list, ready to paste.",
    href: "/studio/seo",
    icon: FileMagnifyingGlass,
    status: "live" as const,
  },
];

const DIRECTORY: {
  label: string;
  tools: { name: string; blurb?: string; href: string; icon: Icon }[];
}[] = [
  {
    label: "Create",
    tools: [
      {
        name: "Niche Finder",
        href: "/studio/niche",
        icon: Crosshair,
      },
      {
        name: "Next Video Ideas",
        href: "/studio/ideas",
        icon: Lightbulb,
      },
      {
        name: "Script Builder",
        href: "/studio/script",
        icon: PencilLine,
      },
      {
        name: "Voiceover Studio",
        href: "/studio/voiceover",
        icon: Waveform,
      },
      {
        name: "Transcript Tools",
        blurb: "Clean, format and reuse transcripts — upload a caption file, no fetching.",
        href: "/studio/transcript",
        icon: FileText,
      },
      {
        name: "Presentations",
        blurb: "Turn a topic into a slide deck, present in the browser or export it.",
        href: "/studio/presentations",
        icon: Presentation,
      },
    ],
  },
  {
    label: "Grow",
    tools: [
      {
        name: "SEO Workspace",
        href: "/studio/seo",
        icon: FileMagnifyingGlass,
      },
      {
        name: "Prompt Library",
        blurb: "Ready-to-use prompts for hooks, scripts, thumbnails, SEO and brand outreach.",
        href: "/studio/prompts",
        icon: Books,
      },
    ],
  },
];

export default function StudioHomePage() {
  let toolIndex = 0;
  return (
    // Motion pass (2026-11-08): the home's sections arrive as a
    // staggered sequence (shared motion system) instead of all at once.
    <Stagger className="space-y-12">
      <StaggerItem>
      <section>
        <h2 className="text-lg font-semibold tracking-tight">
          One video, planned and packaged end to end
        </h2>
      </section>
      </StaggerItem>

      <StaggerItem>
      <section>
        <h2 className="text-sm font-medium text-muted-foreground mb-3">
          The workflow, one video, start to finish
        </h2>
        <ol className="border-t border-border">
          {STEPS.map((step) => {
            const live = step.status === "live";
            const row = (
              <div
                className={cn(
                  "flex items-center gap-4 border-b border-border py-5 sm:gap-5",
                  !live && "opacity-60"
                )}
              >
                <span
                  aria-hidden="true"
                  className="w-8 shrink-0 font-mono text-sm tabular-nums text-muted-foreground"
                >
                  {String(step.n).padStart(2, "0")}
                </span>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground">
                  <step.icon className="w-5 h-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-base font-semibold">{step.name}</p>
                  <p className="mt-0.5 text-[13px] leading-relaxed text-muted-foreground">
                    {step.blurb}
                  </p>
                </div>
                {live ? (
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-primary">
                    Open <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                ) : (
                  <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                    Coming in {step.status}
                  </span>
                )}
              </div>
            );
            return (
              <li key={step.n}>
                {live ? (
                  <Link href={step.href!} className="block">
                    {row}
                  </Link>
                ) : (
                  row
                )}
              </li>
            );
          })}
        </ol>
      </section>
      </StaggerItem>

      <StaggerItem>
      <section>
        <h2 className="text-sm font-medium text-muted-foreground mb-3">All tools</h2>
        <div className="space-y-8">
          {DIRECTORY.map((group) => (
            <div key={group.label}>
              <h3 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground/70 mb-1">
                {group.label}
              </h3>
              <div className="border-t border-border">
                {group.tools.map((tool) => {
                  toolIndex += 1;
                  const index = toolIndex;
                  return (
                    <Link
                      key={tool.name}
                      href={tool.href}
                      className="flex items-center gap-4 border-b border-border py-4 transition-colors hover:bg-muted/40 sm:gap-5"
                    >
                      <span
                        aria-hidden="true"
                        className="w-8 shrink-0 font-mono text-sm tabular-nums text-muted-foreground"
                      >
                        {String(index).padStart(2, "0")}
                      </span>
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground">
                        <tool.icon className="w-4.5 h-4.5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium">{tool.name}</span>
                        {tool.blurb && (
                          <span className="mt-0.5 block text-[13px] leading-relaxed text-muted-foreground">
                            {tool.blurb}
                          </span>
                        )}
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-primary">
                        Open <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>
      </StaggerItem>

    </Stagger>
  );
}
