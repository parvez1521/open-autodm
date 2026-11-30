/**
 * Server-side environment validation.
 *
 * Fail loudly: any server module that needs env vars imports from here.
 * The first access throws a clear error listing every missing/invalid var
 * instead of failing mysteriously deep inside a request.
 *
 * NEXT_PUBLIC_* vars are validated separately (they are inlined at build
 * time and must be read as literal property accesses).
 */

import { z } from 'zod';

const serverEnvSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20, 'SUPABASE_SERVICE_ROLE_KEY is required'),
  TOKEN_ENCRYPTION_KEY: z
    .string()
    .regex(/^[0-9a-f]{64}$/i, 'TOKEN_ENCRYPTION_KEY must be exactly 64 hex characters (32 bytes)'),
  CRON_SECRET: z.string().min(16, 'CRON_SECRET must be at least 16 characters'),
  // Optional instance-owner identity for the Setup Wizard guard (see
  // src/lib/owner.ts). Either may be set; OWNER_USER_ID wins when both are.
  OWNER_EMAIL: z.string().email().optional().or(z.literal('').transform(() => undefined)),
  OWNER_USER_ID: z.string().uuid().optional().or(z.literal('').transform(() => undefined)),
  // Optional cross-post OAuth clients (Publish P2/P3, 2026-11-30).
  // The app boots without them; the YouTube / LinkedIn connect routes
  // answer "not configured" until the owner sets them (Cloudflare
  // worker vars) and registers the callback URLs in the Google Cloud
  // OAuth client / LinkedIn app.
  GOOGLE_CLIENT_ID: z.string().optional().or(z.literal('').transform(() => undefined)),
  GOOGLE_CLIENT_SECRET: z.string().optional().or(z.literal('').transform(() => undefined)),
  LINKEDIN_CLIENT_ID: z.string().optional().or(z.literal('').transform(() => undefined)),
  LINKEDIN_CLIENT_SECRET: z.string().optional().or(z.literal('').transform(() => undefined)),
  // Optional gated-platform OAuth clients (cross-posting module,
  // 2026-11-30). Same fail-closed pattern: the connect routes answer
  // "<platform>_not_configured" until the owner creates the platform
  // app and sets these worker vars. TikTok uses a client KEY (not id).
  TIKTOK_CLIENT_KEY: z.string().optional().or(z.literal('').transform(() => undefined)),
  TIKTOK_CLIENT_SECRET: z.string().optional().or(z.literal('').transform(() => undefined)),
  THREADS_CLIENT_ID: z.string().optional().or(z.literal('').transform(() => undefined)),
  THREADS_CLIENT_SECRET: z.string().optional().or(z.literal('').transform(() => undefined)),
  PINTEREST_CLIENT_ID: z.string().optional().or(z.literal('').transform(() => undefined)),
  PINTEREST_CLIENT_SECRET: z.string().optional().or(z.literal('').transform(() => undefined)),
  REDDIT_CLIENT_ID: z.string().optional().or(z.literal('').transform(() => undefined)),
  REDDIT_CLIENT_SECRET: z.string().optional().or(z.literal('').transform(() => undefined)),
});

const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url('NEXT_PUBLIC_SUPABASE_URL must be a valid URL'),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(20, 'NEXT_PUBLIC_SUPABASE_ANON_KEY is required'),
  NEXT_PUBLIC_APP_URL: z.string().url('NEXT_PUBLIC_APP_URL must be a valid URL (no trailing slash)').optional(),
});

type ServerEnv = z.infer<typeof serverEnvSchema> & z.infer<typeof publicEnvSchema>;

let cached: ServerEnv | null = null;

export function getEnv(): ServerEnv {
  if (cached) return cached;

  const serverResult = serverEnvSchema.safeParse({
    SUPABASE_SERVICE_ROLE_KEY: process.env['SUPABASE_SERVICE_ROLE_KEY'],
    TOKEN_ENCRYPTION_KEY: process.env['TOKEN_ENCRYPTION_KEY'],
    CRON_SECRET: process.env['CRON_SECRET'],
    OWNER_EMAIL: process.env['OWNER_EMAIL'],
    OWNER_USER_ID: process.env['OWNER_USER_ID'],
    GOOGLE_CLIENT_ID: process.env['GOOGLE_CLIENT_ID'],
    GOOGLE_CLIENT_SECRET: process.env['GOOGLE_CLIENT_SECRET'],
    LINKEDIN_CLIENT_ID: process.env['LINKEDIN_CLIENT_ID'],
    LINKEDIN_CLIENT_SECRET: process.env['LINKEDIN_CLIENT_SECRET'],
    TIKTOK_CLIENT_KEY: process.env['TIKTOK_CLIENT_KEY'],
    TIKTOK_CLIENT_SECRET: process.env['TIKTOK_CLIENT_SECRET'],
    THREADS_CLIENT_ID: process.env['THREADS_CLIENT_ID'],
    THREADS_CLIENT_SECRET: process.env['THREADS_CLIENT_SECRET'],
    PINTEREST_CLIENT_ID: process.env['PINTEREST_CLIENT_ID'],
    PINTEREST_CLIENT_SECRET: process.env['PINTEREST_CLIENT_SECRET'],
    REDDIT_CLIENT_ID: process.env['REDDIT_CLIENT_ID'],
    REDDIT_CLIENT_SECRET: process.env['REDDIT_CLIENT_SECRET'],
  });

  const publicResult = publicEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env['NEXT_PUBLIC_SUPABASE_URL'],
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env['NEXT_PUBLIC_SUPABASE_ANON_KEY'],
    NEXT_PUBLIC_APP_URL: process.env['NEXT_PUBLIC_APP_URL'],
  });

  const issues: string[] = [];
  if (!serverResult.success) {
    issues.push(...serverResult.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`));
  }
  if (!publicResult.success) {
    issues.push(...publicResult.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`));
  }
  if (issues.length > 0) {
    throw new Error(
      `[open-autoDM] Invalid or missing environment variables:\n  - ${issues.join('\n  - ')}\n` +
        'See .env.example for the full list and how to generate each value.'
    );
  }

  cached = { ...serverResult.data!, ...publicResult.data! } as ServerEnv;
  return cached;
}

/**
 * Resolve the deployment's public base URL.
 * Prefers NEXT_PUBLIC_APP_URL; falls back to the incoming request origin so
 * the app works out-of-the-box on preview deployments too.
 */
export function getAppUrl(request?: Request): string {
  const fromEnv = process.env['NEXT_PUBLIC_APP_URL'];
  if (fromEnv) return fromEnv.replace(/\/$/, '');
  if (request) {
    const url = new URL(request.url);
    const proto = request.headers.get('x-forwarded-proto') ?? url.protocol.replace(':', '');
    const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? url.host;
    return `${proto}://${host}`;
  }
  throw new Error('NEXT_PUBLIC_APP_URL is not set and no request context is available');
}

/**
 * Safe navigation link for the dashboard in public documentation and legal pages.
 * Always resolves to a site-relative href ('/') for bulletproof internal routing,
 * with a clean label matching the public URL or generic fallback.
 */
export function getDashboardLink(appUrlOverride?: string): { href: string; label: string } {
  const fromEnv = appUrlOverride ?? process.env['NEXT_PUBLIC_APP_URL'];
  if (fromEnv) {
    return {
      href: '/',
      label: fromEnv.replace(/\/$/, ''),
    };
  }
  return {
    href: '/',
    label: 'the dashboard',
  };
}
