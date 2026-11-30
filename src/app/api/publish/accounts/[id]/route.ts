/**
 * DELETE /api/publish/accounts/[id] — disconnect a social account.
 *
 * Soft-disconnect: the row is kept (is_active = false) and its tokens
 * stay encrypted in place, so reconnecting the same account restores
 * it instead of creating a duplicate. The processor refuses to
 * publish through an inactive account, and queued jobs for it fail
 * closed with a "reconnect" message — nothing is ever posted through
 * a disconnected account. The row is never hard-deleted, so the
 * publishing history (attempts, published URLs) keeps its reference.
 */

import { getAuthenticatedUser, unauthorized } from '@/lib/auth';
import { createLogger } from '@/lib/logger';
import { createServiceClient } from '@/lib/supabase/service';
import { requirePublishAccountRole } from '@/lib/publish/workspaceRoleGate';
import type { SocialAccountRow } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const logger = createLogger('api:publish-accounts-disconnect');

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  const user = await getAuthenticatedUser(request);
  if (!user) return unauthorized();
  // P1-6: disconnecting an account needs owner/admin in workspace mode.
  const gate = await requirePublishAccountRole(request, user.id);
  if (gate) return gate;
  const { id } = await params;
  const db = createServiceClient();

  const { data: account, error: lookupError } = await db
    .from('social_accounts')
    .select('id, platform, display_name, is_active')
    .eq('id', id)
    .eq('user_id', user.id)
    .maybeSingle<Pick<SocialAccountRow, 'id' | 'platform' | 'display_name' | 'is_active'>>();
  if (lookupError || !account) {
    return Response.json({ error: 'Account not found' }, { status: 404 });
  }
  if (!account.is_active) {
    return Response.json({ disconnected: true, alreadyDisconnected: true });
  }

  const { error } = await db
    .from('social_accounts')
    .update({ is_active: false, last_error: null, updated_at: new Date().toISOString() })
    .eq('id', account.id);
  if (error) {
    logger.error({ err: error, userId: user.id, accountId: account.id }, 'Failed to disconnect social account');
    return Response.json({ error: 'Failed to disconnect this account.' }, { status: 500 });
  }
  return Response.json({ disconnected: true, platform: account.platform, displayName: account.display_name });
}
