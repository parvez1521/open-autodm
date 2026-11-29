/**
 * Link click redirect (2026-11-17; interstitial hardening 2026-11-29, H-7).
 *
 * Every link an automation sends is rewritten to a short /r/[code] URL.
 * GET /r/{code} records the click (link_clicks row + atomic click_count
 * increment) and shows an interstitial warning page with the full
 * destination URL and its registrable domain — the visitor clicks
 * "Continue" to proceed. A bare 302 to an owner-supplied URL used to
 * let any authenticated user mint a trusted-domain short link to an
 * arbitrary phishing/malware site. Unknown codes 404; non-https
 * destinations stored before the hardening now 404 too (recordLinkClick
 * rejects them). No auth: the code is an unguessable random token, and
 * the route never exposes any account data.
 */

import { NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/service';
import { recordLinkClick } from '@/lib/automation/linkTracking';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Common two-part public suffixes, so the warning shows the registrable
// domain (example.co.uk) instead of just the last two labels (co.uk).
// Not exhaustive — the full destination URL is always shown alongside.
const TWO_PART_SUFFIXES = new Set([
  'co.uk', 'org.uk', 'ac.uk', 'gov.uk', 'me.uk', 'net.uk',
  'com.au', 'net.au', 'org.au', 'edu.au',
  'co.nz', 'org.nz', 'net.nz',
  'co.jp', 'or.jp', 'ne.jp',
  'co.in', 'net.in', 'org.in',
  'com.br', 'com.mx', 'com.ar', 'com.cn', 'com.tw', 'co.kr',
  'com.sg', 'com.hk', 'co.il', 'com.tr', 'com.pl', 'com.ua',
  'co.th', 'com.vn', 'com.ph', 'com.my', 'co.ke', 'co.za',
]);

/** Registrable domain (eTLD+1) for a hostname, best-effort. */
export function getRegistrableDomain(hostname: string): string {
  const host = hostname.toLowerCase().replace(/\.$/, '');
  const labels = host.split('.');
  if (labels.length <= 2) return host;
  const lastTwo = labels.slice(-2).join('.');
  if (TWO_PART_SUFFIXES.has(lastTwo)) return labels.slice(-3).join('.');
  return lastTwo;
}

function interstitialHtml(destination: string): string {
  const url = new URL(destination);
  const domain = getRegistrableDomain(url.hostname);
  const safeUrl = escapeHtml(destination);
  const safeDomain = escapeHtml(domain);
  const safeHost = escapeHtml(url.hostname);
  const hostNote = safeHost !== safeDomain ? ` (${safeHost})` : '';
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex" />
<title>You&rsquo;re leaving Open AutoDM</title>
<style>
  body { margin: 0; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; background: #0f0f10; color: #f2f2f2; }
  main { max-width: 560px; margin: 12vh auto 0; padding: 32px 24px; }
  h1 { font-size: 22px; margin: 0 0 16px; }
  p { line-height: 1.6; color: #c9c9c9; }
  code { display: block; word-break: break-all; background: #1c1c1e; border: 1px solid #333; border-radius: 8px; padding: 12px; color: #fff; font-size: 14px; }
  .domain { color: #fff; }
  .continue { display: inline-block; margin: 8px 0 16px; background: #ff5a1f; color: #fff; text-decoration: none; font-weight: 600; padding: 12px 20px; border-radius: 10px; }
  .back { color: #c9c9c9; }
  .warn { font-size: 13px; color: #999; }
</style>
</head>
<body>
<main>
<h1>You&rsquo;re leaving Open AutoDM</h1>
<p>This link was sent by an automation. You&rsquo;re about to visit:</p>
<p><code>${safeUrl}</code></p>
<p class="domain">Domain: <strong>${safeDomain}</strong>${hostNote}</p>
<p><a class="continue" href="${safeUrl}">Continue to ${safeDomain}</a></p>
<p><a class="back" href="#" onclick="history.back();return false;">Go back</a></p>
<p class="warn">Open AutoDM does not control the destination site. If you weren&rsquo;t expecting this link, don&rsquo;t continue.</p>
</main>
</body>
</html>`;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ code: string }> },
): Promise<NextResponse> {
  const { code } = await params;
  const destination = await recordLinkClick(createServiceClient(), code, null);
  if (!destination) {
    return NextResponse.json({ error: 'Link not found' }, { status: 404 });
  }
  return new NextResponse(interstitialHtml(destination), {
    status: 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'referrer-policy': 'no-referrer',
      'x-robots-tag': 'noindex',
    },
  });
}
