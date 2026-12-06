"use client";

/** Small shared building blocks for Creator Studio pages (Programme S1). */

import { useState } from "react";
import { Check, Copy, Lightning, Cpu } from "@/components/phosphor";
// Type-only import from the main entry (erased at build time): the
// ssr entry does not export the Icon type.
import type { Icon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import type { EngineLabel } from "@/lib/studio/types";

export function EngineBadge({ engine }: { engine: EngineLabel }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
        engine === "free-ai"
          ? "border-emerald-500/40 text-emerald-600"
          : "border-border text-muted-foreground"
      )}
      title={
        engine === "free-ai"
          ? "Produced by a free AI model (Groq free tier)"
          : "Produced by Studio's built-in offline engine"
      }
    >
      {engine === "free-ai" ? <Lightning className="w-3 h-3" /> : <Cpu className="w-3 h-3" />}
      {engine === "free-ai" ? "Free AI" : "Built-in engine"}
    </span>
  );
}

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        } catch {
          // Clipboard can be unavailable (permissions); fail quietly.
        }
      }}
      className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
    >
      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
      {copied ? "Copied" : label}
    </button>
  );
}

export const studioInputClass =
  "w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-ring/40";

export const studioLabelClass = "block text-xs font-medium text-muted-foreground mb-1.5";

export const studioPrimaryButtonClass =
  "inline-flex items-center justify-center gap-2 rounded-md bg-[linear-gradient(120deg,#F97316,#EC4899)] px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-all disabled:opacity-40 disabled:saturate-50 disabled:cursor-not-allowed";

export const studioCardClass = "rounded-xl border border-border bg-card p-5";

/**
 * Shared page header for every Creator Studio tool (Studio restructure).
 *
 * One dedicated header per tool page: an icon tile, the tool's name, a
 * one-line purpose, and up to three short "what you get" points.
 * Server-safe — no hooks, presentation only.
 */
export function StudioToolHeader({
  icon: Icon,
  title,
  purpose,
  points,
}: {
  icon: Icon;
  title: string;
  purpose?: string;
  points?: string[];
}) {
  const shown = points?.slice(0, 3) ?? [];
  return (
    <header>
      <div className="flex items-start gap-3.5">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon className="w-5 h-5" />
        </span>
        <div className="min-w-0">
          <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
          {purpose && <p className="mt-1 text-sm text-muted-foreground">{purpose}</p>}
        </div>
      </div>
      {shown.length > 0 && (
        <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((point) => (
            <li
              key={point}
              className="flex items-start gap-2 rounded-lg bg-muted/50 px-3 py-2 text-[13px] text-muted-foreground"
            >
              <Check className="mt-0.5 w-3.5 h-3.5 shrink-0 text-primary" />
              <span>{point}</span>
            </li>
          ))}
        </ul>
      )}
    </header>
  );
}
