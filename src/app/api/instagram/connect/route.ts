/**
 * GET /api/instagram/connect - build the Instagram Business Login URL.
 * Returns { url }; the frontend navigates the browser there.
 */

import { NextResponse } from 'next/server';
import { getAuthenticatedUser, unauthorized } from '@/lib/auth';
import { getMetaSettings } from '@/lib/settings';
import {
  buildOAuthUrl,
  OAUTH_NONCE_COOKIE,
  OAUTH_NONCE_MAX_AGE_SECONDS,
  signOAuthState,
} from '@/lib/instagram/oauth';
import { getAppUrl } from '@/lib/env';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<Response> {
  const user = await getAuthenticatedUser(request);
  if (!user) return unauthorized();

  const settings = await getMetaSettings();
  if (!settings) {
    return Response.json(
      { error: 'setup_required', message: 'Complete the Setup Wizard (Meta App ID + Secret) before connecting Instagram.' },
      { status: 409 }
    );
  }

  const { token: state, nonce } = await signOAuthState(user.id);
  const redirectUri = `${getAppUrl(request)}/api/instagram/callback`;
  const url = buildOAuthUrl(settings.metaAppId, redirectUri, state);

  const response = NextResponse.json({ url });
  response.cookies.set(OAUTH_NONCE_COOKIE, nonce, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/api/instagram/callback',
    maxAge: OAUTH_NONCE_MAX_AGE_SECONDS,
  });
  return response;
}
