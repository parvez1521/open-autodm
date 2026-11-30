/**
 * Workspace role gate for cross-post account connect / disconnect
 * (P1-6 fix 2026-12-01), mirroring GET /api/instagram/connect: in
 * workspace mode the caller must be owner/admin of the workspace —
 * the explicit ?workspace= selector (or x-workspace-id header) when
 * given, else their single membership. Legacy mode (flag off, no
 * selector) passes through unchanged, exactly like Instagram.
 *
 * Returns null when the caller may proceed, or a 403 JSON response
 * to return directly. Fail-closed on every lookup error and on zero
 * or several memberships (no default workspace to gate against).
 */

import { createServiceClient } from '@/lib/supabase/service';
import {
  listMembershipsForUser,
  requireWorkspaceRole,
  resolveWorkspaceContext,
} from '@/lib/tenancy/context';
import { readWorkspaceFlags } from '@/lib/tenancy/workspaceFlags';

function forbidden(): Response {
  return Response.json(
    {
      error: 'workspace_not_authorized',
      message: 'Only workspace owners and admins can connect or disconnect accounts.',
    },
    { status: 403 }
  );
}

export async function requirePublishAccountRole(
  request: Request,
  userId: string
): Promise<Response | null> {
  const url = new URL(request.url);
  const header = request.headers.get('x-workspace-id');
  const selector =
    header && header.trim().length > 0 ? header.trim() : url.searchParams.get('workspace');
  if (selector) {
    try {
      const ctx = await resolveWorkspaceContext(createServiceClient(), userId, selector);
      requireWorkspaceRole(ctx, ['owner', 'admin']);
      return null;
    } catch {
      return forbidden();
    }
  }
  if (!readWorkspaceFlags(process.env).workspaceRuntimeEnabled) return null;
  try {
    const db = createServiceClient();
    const memberships = await listMembershipsForUser(db, userId);
    if (memberships.length !== 1) throw new Error('No unique default workspace for workspace-mode connect');
    const ctx = await resolveWorkspaceContext(db, userId, memberships[0]!.workspaceId);
    requireWorkspaceRole(ctx, ['owner', 'admin']);
    return null;
  } catch {
    return forbidden();
  }
}
