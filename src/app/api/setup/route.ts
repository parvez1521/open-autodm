/**
 * Setup Wizard API.
 *
 * GET  → current setup status + the exact values to paste into the Meta portal
 *        (webhook URL, verify token, OAuth redirect URI, pg_cron snippet).
 * POST → save Meta App ID + App Secret (secret is AES-256-GCM encrypted
 *        before it touches the DB). Generates a webhook verify token on
 *        first save and PRESERVES it on later saves so Meta's existing
 *        webhook subscription keeps validating.
 *
 * OWNER GUARD (security audit 2026-11-29, H-1): BOTH GET and POST require
 * the configured instance owner (OWNER_USER_ID / OWNER_EMAIL - see
 * src/lib/owner.ts) at ALL times — including first run. The live webhook
 * verify token is never returned to a non-owner. When no owner is
 * configured the guard fails closed: NOBODY can run setup through this
 * API. Fresh self-hosted installs must set OWNER_USER_ID or OWNER_EMAIL
 * in the deployment environment before opening the Setup Wizard.
 */

import { z } from 'zod';
import { getAuthenticatedUser, unauthorized } from '@/lib/auth';
import { createServiceClient } from '@/lib/supabase/service';
import { getMetaSettings, saveMetaSettings } from '@/lib/settings';
import { isInstanceOwner } from '@/lib/owner';
import { isAdminEmail } from '@/lib/admin/panel';
import { randomToken } from '@/lib/crypto';
import { getAppUrl, getEnv } from '@/lib/env';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SaveSetupSchema = z.object({
  metaAppId: z.string().regex(/^\d{5,25}$/, 'Meta App ID must be numeric'),
  // Instagram app ID (2026-11-24) — the ID under the Meta app's Instagram
  // product, NOT the Meta app ID. Optional on re-save (blank keeps the
  // stored value); required on first setup — the handler 400s when no
  // value exists to preserve, mirroring the secret rule.
  metaInstagramAppId: z
    .string()
    .regex(/^\d{5,25}$/, 'Instagram App ID must be numeric')
    .optional()
    .or(z.literal('').transform(() => undefined)),
  // Optional on re-save: the stored IG secret is never shown again, so a
  // save that only changes the App ID / Facebook secret leaves this blank
  // and the handler preserves the existing encrypted secret byte-identical
  // (it is what verifies live Instagram webhook signatures). Required on
  // first setup — the handler 400s when no secret exists to preserve.
  metaAppSecret: z
    .string()
    .regex(/^[0-9a-f]{32}$/i, 'Meta App Secret must be 32 hex characters')
    .optional()
    .or(z.literal('').transform(() => undefined)),
  // Optional: some Meta apps sign webhooks with the Facebook app secret.
  metaFbAppSecret: z
    .string()
    .regex(/^[0-9a-f]{32}$/i, 'Facebook App Secret must be 32 hex characters')
    .optional()
    .or(z.literal('').transform(() => undefined)),
});

function cronSnippet(appUrl: string): string {
  return `-- Run this ONCE in your Supabase project's SQL Editor.
-- It makes Supabase call your deployment every minute to process
-- queued/delayed DM jobs and auto-refresh Instagram tokens.
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'open-autodm-process-jobs',
  '* * * * *',
  $$
  select net.http_post(
    url := '${appUrl}/api/cron/process-jobs',
    headers := jsonb_build_object('Authorization', 'Bearer YOUR_CRON_SECRET'),
    timeout_milliseconds := 55000
  );
  $$
);`;
}

export async function GET(request: Request): Promise<Response> {
  const user = await getAuthenticatedUser(request);
  if (!user) return unauthorized();

  const settings = await getMetaSettings();
  const appUrl = getAppUrl(request);

  // Read the raw row too - settings is null until fully configured, but a
  // partially-saved verify token should survive wizard re-entry.
  const db = createServiceClient();
  const { data: row } = await db
    .from('app_settings')
    .select('meta_app_id, meta_instagram_app_id, webhook_verify_token, setup_completed')
    .eq('id', 1)
    .maybeSingle();

  // The verify token is a live credential for the webhook subscription.
  // H-1 (2026-11-29): only the instance owner may ever see it — the
  // first-run exception (any authenticated user could read it before
  // setup completed) was a setup-takeover vector. Everyone else gets
  // the same response shape with the token redacted.
  const maySeeToken = isInstanceOwner(user);

  // The Meta App ID identifies the platform's Meta app (security audit
  // Phase B, 2026-11-10 — finding #3): only the instance owner may see
  // it. Non-owner authenticated callers get the same response shape
  // with the ID redacted (null); the owner response is unchanged.
  const maySeeMetaAppId = isInstanceOwner(user);

  return Response.json({
    configured: !!settings,
    // Caller-admin flag (owner directive, 2026-11-10): whether THIS
    // caller's email is in ADMIN_EMAILS. Client surfaces (settings,
    // dashboard) use it to show or hide platform-admin affordances
    // like the Setup Wizard link — the allowlist itself is never
    // serialized, only the caller's own boolean.
    isAdmin: isAdminEmail(user.email, process.env),
    metaAppId: maySeeMetaAppId ? ((row?.meta_app_id as string | null) ?? null) : null,
    // Same owner-only redaction as the Meta App ID above.
    metaInstagramAppId: maySeeMetaAppId ? ((row?.meta_instagram_app_id as string | null) ?? null) : null,
    webhookVerifyToken: maySeeToken ? ((row?.webhook_verify_token as string | null) ?? null) : null,
    webhookUrl: `${appUrl}/api/webhook`,
    oauthRedirectUri: `${appUrl}/api/instagram/callback`,
    facebookOAuthRedirectUri: `${appUrl}/api/facebook/callback`,
    appUrl,
    cronSnippet: cronSnippet(appUrl),
  });
}

export async function POST(request: Request): Promise<Response> {
  const user = await getAuthenticatedUser(request);
  if (!user) return unauthorized();

  // H-1 (2026-11-29): setup requires the configured instance owner at
  // ALL times, including first run. Before this guard, any authenticated
  // user could complete first-run setup (POST Meta App ID/secrets) and
  // receive the webhook verify token. Fails closed when no owner is
  // configured — isInstanceOwner() is then false for every caller.
  if (!isInstanceOwner(user)) {
    return Response.json(
      {
        error:
          'Only the instance owner can run setup. ' +
          'If you are the owner, set OWNER_USER_ID or OWNER_EMAIL in the deployment environment to your account.',
      },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = SaveSetupSchema.safeParse(body);
  if (!parsed.success) {
    const detail = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    return Response.json({ error: `Validation failed - ${detail}` }, { status: 400 });
  }

  try {
    // Ensure env is valid before accepting credentials (fail loudly, but with
    // the actual list of missing vars so the self-hoster can fix it).
    getEnv();

    // Preserve the existing verify token if one was generated before -
    // regenerating it would silently break the webhook registered in Meta.
    const db = createServiceClient();
    const { data: existing } = await db
      .from('app_settings')
      .select('meta_app_secret_encrypted, meta_instagram_app_id, webhook_verify_token, setup_completed')
      .eq('id', 1)
      .maybeSingle();


    const verifyToken = (existing?.webhook_verify_token as string | null) ?? randomToken(16);

    // Preserve the stored IG secret when the wizard left it blank: the
    // secret is never displayed again, and overwriting it would break live
    // Instagram webhook signature verification. On first setup there is
    // nothing to preserve, so a missing secret is a 400.
    const existingEncryptedSecret = existing?.meta_app_secret_encrypted as string | null | undefined;
    if (parsed.data.metaAppSecret === undefined && !existingEncryptedSecret) {
      return Response.json(
        {
          error:
            'Meta App Secret is required for first-time setup - no existing secret to keep. ' +
            'Paste the 32-character Instagram app secret.',
        },
        { status: 400 }
      );
    }

    // Preserve the stored Instagram app ID when the wizard left it blank,
    // mirroring the secret rule above. On first setup there is nothing to
    // preserve, so a missing ID is a 400.
    const existingIgAppId = existing?.meta_instagram_app_id as string | null | undefined;
    if (parsed.data.metaInstagramAppId === undefined && !existingIgAppId) {
      return Response.json(
        {
          error:
            'Instagram App ID is required for first-time setup - no existing ID to keep. ' +
            'Copy it from Instagram → API setup with Instagram login → 3. Set up Instagram business login.',
        },
        { status: 400 }
      );
    }

    await saveMetaSettings({
      metaAppId: parsed.data.metaAppId,
      metaInstagramAppId: parsed.data.metaInstagramAppId,
      metaAppSecret: parsed.data.metaAppSecret,
      metaAppSecretEncrypted:
        parsed.data.metaAppSecret === undefined ? (existingEncryptedSecret ?? undefined) : undefined,
      metaFbAppSecret: parsed.data.metaFbAppSecret ?? null,
      webhookVerifyToken: verifyToken,
    });

    const appUrl = getAppUrl(request);
    return Response.json({
      success: true,
      webhookVerifyToken: verifyToken,
      webhookUrl: `${appUrl}/api/webhook`,
      oauthRedirectUri: `${appUrl}/api/instagram/callback`,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    // The single most common self-hosting mistake: migrations not applied yet.
    if (/app_settings/i.test(message) && /(find|exist|schema)/i.test(message)) {
      return Response.json(
        {
          error:
            'Database schema is missing - the migrations have not been applied to your Supabase project. ' +
            'Run: supabase link --project-ref <your-ref> && supabase db push, then try again.',
        },
        { status: 500 }
      );
    }
    return Response.json({ error: message }, { status: 500 });
  }
}
