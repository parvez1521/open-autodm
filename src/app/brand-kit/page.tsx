/**
 * Brand Kit (owner, 2026-12-03): the Open AutoDM logo, colours,
 * typography and usage rules — all read from the codebase, one line
 * per section. Full dark; pink-orange gradient accents only.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { LogoMark, LogoWordmark } from '@/components/ui/Logo';
import { ArrowLeft, EnvelopeSimple } from '@/components/phosphor';
import { BRAND_COLORS, BRAND_FONTS, BRAND_GRADIENT, BRAND_VOICE } from '@/lib/brand';
import { CopyButton } from './CopyButton';
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export const metadata: Metadata = {
  title: 'Brand Kit',
  description: 'The Open AutoDM logo, colours and type — orange to pink on dark.',
  alternates: { canonical: '/brand-kit' },
  openGraph: {
    title: 'Brand Kit | open-autoDM',
    description: 'The Open AutoDM logo, colours and type — orange to pink on dark.',
    url: '/brand-kit',
  },
  twitter: {
    title: 'Brand Kit | open-autoDM',
    description: 'The Open AutoDM logo, colours and type — orange to pink on dark.',
  },
};

const DO_LIST = [
  'Keep clear space around the logo — at least the height of the bolt on every side.',
  'Use the gradient mark on dark backgrounds.',
  'Use the wordmark as “open-autoDM”, lowercase open, capital DM.',
  'Use the gradient for the logo and small accents only.',
];

const DONT_LIST = [
  'Do not recolour the mark — it is always orange to pink.',
  'Do not stretch, rotate or outline the logo.',
  'Do not use the gradient as a page background.',
  'Do not add shadows, glows or effects to the logo.',
];

export default function BrandKitPage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans">
      <header className="sticky top-0 z-40 w-full border-b border-border bg-background">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center space-x-2.5">
            <LogoMark className="w-8 h-8" />
            <LogoWordmark className="text-lg" />
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to home</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-8 sm:py-12">
        <h1 className="text-3xl sm:text-4xl font-heading font-extrabold tracking-tight mb-2">
          Brand Kit
        </h1>
        <p className="text-base text-muted-foreground max-w-2xl mb-10">
          The Open AutoDM logo, colours and type.
        </p>

        {/* Logo */}
        <section className="mb-10">
          <h2 className="text-xl font-heading font-bold mb-4">Logo</h2>
          <div className="rounded-2xl border border-border bg-card p-8 flex flex-col items-center gap-6">
            <LogoMark className="w-32 h-32" />
            <span className="flex items-center gap-2.5">
              <LogoMark className="h-8 w-8" />
              <LogoWordmark className="text-2xl" />
            </span>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <a
                href="/logo.svg"
                download="open-autodm-logo.svg"
                className="rounded-full px-4 py-2 text-sm font-medium text-[#1A1A1A]"
                style={{ background: BRAND_GRADIENT }}
              >
                Download SVG
              </a>
              <a
                href="/logo-1024.png"
                download="open-autodm-logo-1024.png"
                className="rounded-full border border-border px-4 py-2 text-sm font-medium text-foreground"
              >
                Download PNG (1024 × 1024)
              </a>
            </div>
          </div>
        </section>

        {/* Colours */}
        <section className="mb-10">
          <h2 className="text-xl font-heading font-bold mb-4">Colours</h2>
          <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
            {BRAND_COLORS.map((color) => (
              <li key={color.name} className="flex items-center gap-4 px-4 sm:px-5 py-3">
                <span
                  aria-hidden="true"
                  className="h-10 w-10 shrink-0 rounded-full border border-border"
                  style={{ background: color.css }}
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-foreground">{color.name}</span>
                  <span className="block text-xs text-muted-foreground">{color.role}</span>
                </span>
                <code className="hidden sm:block text-xs text-muted-foreground">{color.hex}</code>
                <CopyButton value={color.css} label={`${color.name} ${color.css}`} />
              </li>
            ))}
          </ul>
        </section>

        {/* Typography */}
        <section className="mb-10">
          <h2 className="text-xl font-heading font-bold mb-4">Typography</h2>
          <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
            {BRAND_FONTS.map((font) => (
              <li key={font.name} className="px-4 sm:px-5 py-4">
                <p className={`text-2xl text-foreground ${font.className}`}>{font.sample}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {font.name} — {font.role}
                </p>
              </li>
            ))}
          </ul>
        </section>

        {/* Usage */}
        <section className="mb-10">
          <h2 className="text-xl font-heading font-bold mb-4">Usage</h2>
          <div className="rounded-2xl border border-border bg-card px-4 sm:px-5 py-4">
            <h3 className="text-sm font-medium text-foreground mb-2">Do</h3>
            <ul className="list-disc pl-5 space-y-1.5 text-sm text-muted-foreground mb-5">
              {DO_LIST.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ul>
            <h3 className="text-sm font-medium text-foreground mb-2">Don’t</h3>
            <ul className="list-disc pl-5 space-y-1.5 text-sm text-muted-foreground">
              {DONT_LIST.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* Voice */}
        <section>
          <h2 className="text-xl font-heading font-bold mb-4">Voice</h2>
          <p className="text-sm text-muted-foreground">{BRAND_VOICE}</p>
        </section>
      </main>

      <footer className="border-t border-border mt-16 py-8 bg-card">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[12px] text-muted-foreground">
          <div className="flex items-center gap-2">
            <LogoMark className="w-4 h-4 opacity-75" />
            <span>open-autoDM</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/brand-kit" className="text-foreground font-medium">Brand Kit</Link>
            <span>·</span>
            <Link href="/privacy-policy" className="hover:text-foreground">Privacy Policy</Link>
            <span>·</span>
            <Link href="/terms" className="hover:text-foreground">Terms of Service</Link>
            <span>·</span>
            <Link href="/data-deletion" className="hover:text-foreground">Data Deletion</Link>
            <span>·</span>
            <Link href="/cookie-policy" className="hover:text-foreground">Cookie Policy</Link>
            <span>·</span>
            <Link href="/accessibility" className="hover:text-foreground">Accessibility</Link>
            <span>·</span>
            <Link href="/security" className="hover:text-foreground">Security</Link>
            <span>·</span>
            <Link href="/refund" className="hover:text-foreground">Refund &amp; Cancellation</Link>
            <span>·</span>
            <a href="mailto:support@opendm.in" className="inline-flex items-center gap-1 hover:text-foreground">
              <EnvelopeSimple className="w-3 h-3" />
              <span>Contact Operator</span>
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
