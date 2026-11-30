/**
 * OAuth callback ownership guard (cross-posting module, P0-1 fix
 * 2026-12-01). The social_accounts upsert conflicts on
 * (platform, platform_user_id), so without a check one user could
 * steal another user's connected account by re-running OAuth for
 * the same platform account. Call before the upsert: if a row
 * already exists for (platform, platform_user_id) and its user_id
 * differs from the state user, the callback must redirect with
 * `*_error=already_connected` and write nothing.
 */

import type { SupabaseClient } from '@supabase/supabase-js';

export async function isSocialAccountOwnedByAnotherUser(
  db: SupabaseClient,
  platform: string,
  platformUserId: string,
  userId: string
): Promise<boolean> {
  const { data, error } = await db
    .from('social_accounts')
    .select('user_id')
    .eq('platform', platform)
    .eq('platform_user_id', platformUserId)
    .maybeSingle<{ user_id: string }>();
  if (error) throw new Error(`Account ownership check failed: ${error.message}`);
  return Boolean(data && data.user_id !== userId);
}
