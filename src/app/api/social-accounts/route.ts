/**
 * GET /api/social-accounts — lists the caller's connected YouTube /
 * LinkedIn accounts (social_accounts, P2/P3 2026-11-30) for the
 * Publish page account pickers. Never returns tokens.
 *
 * ?platform=youtube | linkedin (optional — no filter returns all).
 */

import { getAuthenticatedUser, unauthorized } from '@/lib/auth';
import { createServiceClient } from '@/lib/supabase/service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<Response> {
  const user = await getAuthenticatedUser(request);
  if (!user) return unauthorized();

  const url = new URL(request.url);
  const platform = url.searchParams.get('platform');

  const db = createServiceClient();
  let query = db
    .from('social_accounts')
    .select('id, platform, platform_user_id, display_name, avatar_url, is_active')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .order('connected_at', { ascending: false });
  if (platform === 'youtube' || platform === 'linkedin') query = query.eq('platform', platform);

  const { data, error } = await query;
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ accounts: data ?? [] });
}
