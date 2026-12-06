/**
 * Next.js middleware.
 *  1. Refreshes the Supabase session cookie (required by @supabase/ssr).
 *  2. Protects app routes; redirects unauthenticated users to the login page.
 *  3. Stamps the geo display-currency cookie (owner instruction,
 *     2026-11-08 ~19:38 IST, extended 2026-11-29 to per-country
 *     display): the Vercel edge country header decides which ONE
 *     currency pricing surfaces render (IN → INR, Eurozone → EUR,
 *     GB → GBP, … — never two at once). DISPLAY ONLY — the cookie
 *     is never a charge currency; checkout bills INR (India) or USD
 *     (everywhere else) regardless of what it holds. Re-set on
 *     every visit when the edge country header is present, so a
 *     stale value self-heals (2026-12-05) — the cookie used to be
 *     set only when absent, which left a stale pre-Dec-4 USD value
 *     in place forever once it became HttpOnly and the client could
 *     no longer read it. Set on the final pass-through response so
 *     the Supabase cookie rebuild above cannot drop it.
 *  4. Stamps the verified user's email onto the request headers
 *     forwarded to the page (2026-11-23, slow-load fix — see
 *     src/lib/verifiedUserEmailHeader.ts): the (main) layout used to
 *     run its own supabase.auth.getUser() on every page load just
 *     for the sidebar email, one more Auth round-trip after the
 *     verification above. The header is deleted when unverified, so
 *     a client-sent spoof can never survive; it is display-only.
 *  5. Session-expired signal (production-pages audit, 2026-11-23):
 *     when a protected route redirects an unverified visitor to
 *     /login AND a Supabase session cookie is present, the session
 *     existed but could not be verified — expired or revoked — so
 *     the redirect carries ?session=expired and the login form says
 *     so instead of silently treating it as never-signed-in.
 *  6. Security headers on redirects (SiteOne recheck, 2026-12-04):
 *     every redirect this middleware returns goes through
 *     redirectWithSecurityHeaders() — a bare NextResponse.redirect()
 *     carries none of the next.config.ts header set, so the 307s
 *     used to go out headerless.
 *
 * /api/* is fully excluded: the webhook and cron endpoints must never be
 * touched by session logic, and app API routes authenticate via Bearer JWT.
 */

import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { isIdentityAllowed } from '@/lib/signupProtection';
import { applySecurityHeaders } from '@/lib/securityHeaders';
import { GEO_CURRENCY_COOKIE, currencyForCountry } from '@/lib/billing/geo';
import { VERIFIED_USER_EMAIL_HEADER } from '@/lib/verifiedUserEmailHeader';

const SUPABASE_URL = process.env['NEXT_PUBLIC_SUPABASE_URL']!;
const SUPABASE_ANON_KEY = process.env['NEXT_PUBLIC_SUPABASE_ANON_KEY']!;

/**
 * A Supabase session cookie is present on the request. @supabase/ssr
 * names its session cookies `sb-<project-ref>-auth-token` (split
 * into numbered parts, `.0`/`.1`, when the session is large) and
 * this app sets no cookieOptions.name override, so the default
 * naming applies. Matching on the `auth-token` infix covers the
 * base name and its chunks; no other cookie in this app contains
 * it. Used only to tell an expired session apart from a visitor
 * who was never signed in — never an authorization input.
 */
function hasSupabaseSessionCookie(request: NextRequest): boolean {
  return request.cookies.getAll().some((cookie) => cookie.name.includes('auth-token'));
}

/**
 * Redirect with the site-wide security headers stamped on it.
 * Next.js `headers()` (next.config.ts) applies to page and route
 * responses but NOT to middleware redirect responses — a bare
 * NextResponse.redirect() goes out with no HSTS/CSP/nosniff/DENY
 * at all (SiteOne recheck 2026-12-04: the 307s from /studio,
 * /billing, … to /login carried none, while the /login target had
 * the full set). Every redirect this middleware returns goes
 * through here, never a bare NextResponse.redirect().
 */
function redirectWithSecurityHeaders(url: URL, status?: number): NextResponse {
  const response = NextResponse.redirect(url, status);
  applySecurityHeaders(response);
  return response;
}

export async function middleware(request: NextRequest) {
  // P0 readiness (owner decision, 2026-11-30; fixed 2026-11-30, P0
  // review C3): app.opendm.in is RETIRED. It served the old
  // self-hosted product and contradicts the hosted service at
  // opendm.in. This host check runs FIRST — before the Supabase
  // client is created and before getUser() — so a request to the
  // retired host is redirected without a Supabase Auth round-trip
  // that could fail or time out and take the redirect down with it.
  // Every request to that host is permanently redirected to the
  // same path on opendm.in (the console now lives at
  // opendm.in/login). /auth/callback is covered: the matcher below
  // no longer excludes auth/, so an email-confirmation link that
  // still points at app.opendm.in lands on opendm.in/auth/callback
  // and the Supabase session cookie is minted on opendm.in — the
  // host the user actually stays on.
  // /api/* is DELIBERATELY still excluded (see matcher below):
  // Meta webhook deliveries and Instagram/Facebook OAuth callbacks
  // must keep reaching the host Meta has on file until the Meta
  // dashboard callback/redirect URIs are updated to opendm.in
  // (deploy checklist). Redirecting /api/* before that dashboard
  // change would break live webhook delivery and OAuth.
  // Deploy note: this redirect only takes effect when the worker
  // serving app.opendm.in is redeployed from this branch; until
  // then the old instance keeps serving. The DNS record for
  // app.opendm.in can be removed once the owner confirms no
  // console traffic still targets it.
  if (request.nextUrl.hostname === 'app.opendm.in') {
    const redirectUrl = new URL(request.nextUrl.pathname + request.nextUrl.search, 'https://opendm.in');
    return redirectWithSecurityHeaders(redirectUrl, 301);
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    // SiteOne audit 2026-12-04: the Supabase session cookie was set
    // without the Secure flag. The site is HTTPS-only, so Secure
    // costs nothing. HttpOnly is deliberately NOT set: the browser
    // client (@supabase/ssr createBrowserClient, used by the
    // settings page, auth forms, account switcher and session
    // footer) reads the session from document.cookie — an HttpOnly
    // cookie would make every client-side auth call see a signed-out
    // user. The cookie is a short-lived JWT the server re-verifies
    // on every request, never a long-lived credential.
    cookieOptions: { secure: true, sameSite: 'lax', path: '/' },
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => supabaseResponse.cookies.set(name, value, options));
      },
    },
  });

  // getUser() also refreshes the session token when needed - call it before
  // any redirect decisions.
  const {
    data: { user: verifiedUser },
  } = await supabase.auth.getUser();

  // S-02 gate (Phase 10.4): page protection applies the same
  // signup-protection decision as the API layer (src/lib/auth.ts) — an
  // anonymous identity, or one outside the owner's INSTANCE_ALLOWED_*
  // allowlist when configured, is treated as unauthenticated here too.
  const user =
    verifiedUser &&
    isIdentityAllowed({
      id: verifiedUser.id,
      email: verifiedUser.email,
      isAnonymous: verifiedUser.is_anonymous,
    })
      ? verifiedUser
      : null;

  const pathname = request.nextUrl.pathname;

  const isProtectedRoute =
    pathname.startsWith('/dashboard') ||
    pathname.startsWith('/automations') ||
    pathname.startsWith('/analytics') ||
    pathname.startsWith('/billing') ||
    pathname.startsWith('/settings') ||
    pathname.startsWith('/script-writer') ||
    pathname.startsWith('/text-to-voice') ||
    pathname.startsWith('/studio') ||
    pathname.startsWith('/setup') ||
    // Affiliate dashboard only — the public /affiliates page stays open.
    pathname.startsWith('/affiliates/dashboard');

  if (isProtectedRoute && !user) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = '/login';
    // Session-expired signal (see header note 5): a session cookie
    // is present but getUser() could not verify it, so the session
    // expired or was revoked. No cookie at all means simply
    // signed-out. A verified-but-disallowed identity
    // (verifiedUser non-null) is not an expiry either — the session
    // itself is valid, the identity is refused.
    if (!verifiedUser && hasSupabaseSessionCookie(request)) {
      redirectUrl.searchParams.set('session', 'expired');
    }
    return redirectWithSecurityHeaders(redirectUrl);
  }

  // Thumbnail Editor paused (owner decision, 2026-11-07): the tool is
  // hidden from the Studio navigation, the Studio directory and the
  // landing page, and its route redirects to the Studio home. The
  // editor's code stays in the tree untouched — removing this block
  // (and restoring the hidden entries) brings it back.
  if (
    user &&
    (pathname === '/studio/thumbnail' || pathname.startsWith('/studio/thumbnail/'))
  ) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = '/studio';
    return redirectWithSecurityHeaders(redirectUrl);
  }

  // Homepage bounce REMOVED (owner directive, 2026-11-10, Task F):
  // signed-in users used to be redirected from / to /dashboard,
  // which made the homepage unreachable while logged in ("homepage
  // hi gayab kar diya"). The landing page now renders for everyone;
  // its CTAs point at /login, and the middleware rule below carries
  // a signed-in visitor from /login onward to the console. The
  // post-login destination itself (plan picker vs dashboard) is
  // decided at the auth surfaces — see lib/billing/planChoiceServer.

  if (pathname === '/login' && user) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = '/dashboard';
    return redirectWithSecurityHeaders(redirectUrl);
  }

  // Geo display currency (see header note 3): read the edge country
  // header — x-vercel-ip-country on Vercel, cf-ipcountry on
  // Cloudflare — and persist the resolved DISPLAY currency as a
  // cookie the client pricing surfaces read
  // (lib/billing/useDisplayCurrency). Per-country since 2026-11-29
  // (IN → INR, Eurozone → EUR, GB → GBP, … — see lib/billing/geo).
  // This cookie is DISPLAY ONLY: checkout never reads it as a
  // charge currency (lib/billing/geo serverCurrencyForRequest).
  // No header (local dev, tests) → no cookie; the client falls back
  // to timezone, then INR.
  //
  // Refresh (2026-12-05, currency bug): the cookie became HttpOnly
  // on 2026-12-04, so the client can never read it — and a stale
  // pre-Dec-4 value (USD for a visitor in India) persisted forever
  // because the cookie was only set when absent. When the edge
  // country header IS present the cookie is now (re)set on every
  // visit, even when one already exists, so a stale value is
  // overwritten on the next request. No header → leave any existing
  // cookie untouched and set none.
  const country =
    request.headers.get('x-vercel-ip-country') ?? request.headers.get('cf-ipcountry');
  if (country) {
    // SiteOne audit 2026-12-04 set Secure + HttpOnly on this
    // cookie. HttpOnly was WRONG here and is deliberately NOT set
    // (fix, 2026-12-05): this is a DISPLAY-ONLY currency code, not
    // a credential — there is nothing sensitive in it — and its
    // ONLY client reader is document.cookie
    // (lib/billing/useDisplayCurrency), which cannot read an
    // HttpOnly cookie. With HttpOnly the display fell back to the
    // browser TIMEZONE, which is not a location signal: a visitor
    // whose IP geolocates outside India but whose Mac runs
    // Asia/Kolkata saw ₹ while the checkout route (which reads the
    // same edge header server-side) refused INR with
    // CURRENCY_MISMATCH — the dismissible "Prices for your region
    // are in USD" banner the owner hit on /billing. The cookie and
    // the checkout route must read the SAME edge header, and the
    // client must be able to read the cookie, or the two sides can
    // disagree. Secure + SameSite=lax stay; checkout never reads
    // this cookie as a charge currency (serverCurrencyForRequest).
    supabaseResponse.cookies.set(GEO_CURRENCY_COOKIE, currencyForCountry(country), {
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
      sameSite: 'lax',
      secure: true,
    });
  }

  // Verified-user email header (see header note 4): the (main)
  // layout reads this instead of running its own getUser() — one
  // fewer Auth round-trip per page load. Set only for the user
  // verified above; DELETED when unverified so a client-sent spoof
  // can never survive into a page render. The final response is
  // rebuilt from the request headers, and every cookie the session
  // refresh / geo logic set on the original passthrough response is
  // carried over.
  const requestHeaders = new Headers(request.headers);
  if (user?.email) {
    requestHeaders.set(VERIFIED_USER_EMAIL_HEADER, user.email);
  } else {
    requestHeaders.delete(VERIFIED_USER_EMAIL_HEADER);
  }
  const finalResponse = NextResponse.next({ request: { headers: requestHeaders } });
  supabaseResponse.cookies.getAll().forEach((cookie) => {
    finalResponse.cookies.set(cookie);
  });

  return finalResponse;
}

export const config = {
  matcher: [
    /*
     * Everything EXCEPT:
     *  - /api/* (webhook + cron + Bearer-authenticated app APIs, and
     *    Meta OAuth callbacks — see the app.opendm.in note at the
     *    top of middleware(): /api/* is deliberately NOT redirected
     *    until the Meta dashboard callback/redirect URIs point at
     *    opendm.in)
     *  - _next static assets, favicon
     * NOTE (P0 review C3, 2026-11-30): auth/ is NOT excluded any
     * more — /auth/callback must run through middleware so the
     * retired-host redirect applies to it (see above).
     */
    '/((?!api/|_next/static|_next/image|favicon.ico|icon.svg|logo.svg).*)',
  ],
};
