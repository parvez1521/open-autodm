/**
 * /api/publish/media — the Media Library for cross-posting.
 *
 * GET    — list the caller's uploaded media (video bucket +
 *          image bucket), newest first, with the public URL and
 *          which draft (if any) still references each file.
 * DELETE — remove one file. Refused while a live draft (draft /
 *          ready / publishing / scheduled) still references it —
 *          deleting that file would break the post. Files referenced
 *          only by terminal drafts (published / failed / partial)
 *          can be deleted; the 7-day cleanup removes them anyway.
 *
 * Uploads themselves happen browser → Supabase Storage directly
 * (the Publish composer uploads with the user's session, RLS
 * scoped to their own folder) — this route only lists and deletes.
 */

import { getAuthenticatedUser, unauthorized } from '@/lib/auth';
import { createLogger } from '@/lib/logger';
import { createServiceClient } from '@/lib/supabase/service';
import {
  CROSS_POST_BUCKET,
  CROSS_POST_IMAGE_BUCKET,
  MAX_VIDEO_BYTES,
  crossPostImagePublicUrl,
  crossPostPublicUrl,
} from '@/lib/publish/fields';
import type { CrossPostDraftRow } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const logger = createLogger('api:publish-media');

const LIVE_DRAFT_STATUSES = ['draft', 'ready', 'publishing', 'scheduled'];

export async function GET(request: Request): Promise<Response> {
  const user = await getAuthenticatedUser(request);
  if (!user) return unauthorized();
  const db = createServiceClient();

  const url = new URL(request.url);
  const bucketParam = url.searchParams.get('bucket');
  const limitRaw = Number(url.searchParams.get('limit') ?? '50');
  const offsetRaw = Number(url.searchParams.get('offset') ?? '0');
  const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(Math.floor(limitRaw), 1), 100) : 50;
  const offset = Number.isFinite(offsetRaw) ? Math.max(Math.floor(offsetRaw), 0) : 0;

  const buckets =
    bucketParam === 'image'
      ? [{ bucket: CROSS_POST_IMAGE_BUCKET, kind: 'image' as const }]
      : bucketParam === 'video'
        ? [{ bucket: CROSS_POST_BUCKET, kind: 'video' as const }]
        : [
            { bucket: CROSS_POST_BUCKET, kind: 'video' as const },
            { bucket: CROSS_POST_IMAGE_BUCKET, kind: 'image' as const },
          ];

  // Which drafts reference which files, so the library can show it.
  const { data: drafts } = await db
    .from('cross_post_drafts')
    .select('id, title, storage_path, post_kind, status')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(200);
  const byPath = new Map<string, { draftId: string; title: string; status: string }>();
  for (const draft of (drafts ?? []) as Pick<CrossPostDraftRow, 'id' | 'title' | 'storage_path' | 'post_kind' | 'status'>[]) {
    if (draft.storage_path) {
      byPath.set(draft.storage_path, { draftId: draft.id, title: draft.title, status: draft.status });
    }
  }

  const items: Record<string, unknown>[] = [];
  for (const { bucket, kind } of buckets) {
    const { data: files, error } = await db.storage
      .from(bucket)
      .list(user.id, { limit, offset, sortBy: { column: 'created_at', order: 'desc' } });
    if (error) {
      logger.error({ err: error, userId: user.id, bucket }, 'Failed to list cross-post media');
      return Response.json({ error: 'Failed to load media' }, { status: 500 });
    }
    for (const file of files ?? []) {
      const path = `${user.id}/${file.name}`;
      const usedBy = byPath.get(path) ?? null;
      let publicUrl: string | null = null;
      try {
        publicUrl = kind === 'image' ? crossPostImagePublicUrl(path) : crossPostPublicUrl(path);
      } catch {
        publicUrl = null;
      }
      items.push({
        bucket,
        kind,
        path,
        name: file.name,
        sizeBytes: (file.metadata as { size?: number } | null)?.size ?? null,
        mimeType: (file.metadata as { mimetype?: string } | null)?.mimetype ?? null,
        createdAt: file.created_at,
        publicUrl,
        usedBy,
      });
    }
  }
  // Newest first across both buckets.
  items.sort((a, b) => String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? '')));
  return Response.json({ media: items });
}

export async function DELETE(request: Request): Promise<Response> {
  const user = await getAuthenticatedUser(request);
  if (!user) return unauthorized();
  const db = createServiceClient();

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: 'Invalid request body.' }, { status: 400 });
  }
  const bucket = body.bucket === CROSS_POST_IMAGE_BUCKET ? CROSS_POST_IMAGE_BUCKET : CROSS_POST_BUCKET;
  const path = typeof body.path === 'string' ? body.path : '';
  if (!path || !path.startsWith(`${user.id}/`)) {
    return Response.json({ error: 'Invalid media path.' }, { status: 400 });
  }

  const { data: drafts } = await db
    .from('cross_post_drafts')
    .select('id, title, status')
    .eq('user_id', user.id)
    .eq('storage_path', path)
    .in('status', LIVE_DRAFT_STATUSES)
    .limit(1);
  if (drafts && drafts.length > 0) {
    const draft = drafts[0] as Pick<CrossPostDraftRow, 'id' | 'title' | 'status'>;
    return Response.json(
      { error: `This file is still used by "${draft.title}" (${draft.status}). Delete or publish that post first.` },
      { status: 409 }
    );
  }

  const { error } = await db.storage.from(bucket).remove([path]);
  if (error) {
    logger.error({ err: error, userId: user.id, bucket, path }, 'Failed to delete cross-post media');
    return Response.json({ error: 'Failed to delete this file.' }, { status: 500 });
  }
  return Response.json({ deleted: true, path });
}

/**
 * POST — register an uploaded file in the media catalogue
 * (cross_post_media) so the composer can pick it later. The file
 * itself is uploaded browser → Storage directly; this route only
 * records its metadata. Re-registering the same path updates the
 * row instead of duplicating it.
 */
export async function POST(request: Request): Promise<Response> {
  const user = await getAuthenticatedUser(request);
  if (!user) return unauthorized();
  const db = createServiceClient();

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: 'Invalid request body.' }, { status: 400 });
  }
  const bucket = body.bucket === CROSS_POST_IMAGE_BUCKET ? CROSS_POST_IMAGE_BUCKET : CROSS_POST_BUCKET;
  const mediaKind = bucket === CROSS_POST_IMAGE_BUCKET ? 'image' : 'video';
  const path = typeof body.path === 'string' ? body.path : '';
  const mimeType = typeof body.mimeType === 'string' ? body.mimeType : '';
  const fileSizeBytes = typeof body.fileSizeBytes === 'number' ? body.fileSizeBytes : null;
  const width = typeof body.width === 'number' ? body.width : null;
  const height = typeof body.height === 'number' ? body.height : null;
  const durationSec = typeof body.durationSec === 'number' ? body.durationSec : null;

  if (!path || !path.startsWith(`${user.id}/`)) {
    return Response.json({ error: 'Invalid media path.' }, { status: 400 });
  }
  if (!mimeType) return Response.json({ error: 'MIME type is required.' }, { status: 400 });
  if (fileSizeBytes === null || fileSizeBytes <= 0 || fileSizeBytes > MAX_VIDEO_BYTES) {
    return Response.json({ error: 'File must be between 1 byte and 50 MB.' }, { status: 400 });
  }

  const row = {
    user_id: user.id,
    workspace_id: null,
    storage_path: path,
    media_kind: mediaKind,
    mime_type: mimeType,
    file_size_bytes: fileSizeBytes,
    width,
    height,
    duration_sec: durationSec,
  };

  const { data: existing } = await db
    .from('cross_post_media')
    .select('id')
    .eq('user_id', user.id)
    .eq('storage_path', path)
    .maybeSingle<{ id: string }>();

  if (existing) {
    const { data, error } = await db
      .from('cross_post_media')
      .update(row)
      .eq('id', existing.id)
      .select('*')
      .maybeSingle();
    if (error || !data) {
      logger.error({ err: error, userId: user.id, path }, 'Failed to update cross-post media row');
      return Response.json({ error: 'Failed to save this file.' }, { status: 500 });
    }
    return Response.json({ media: data });
  }

  const { data, error } = await db
    .from('cross_post_media')
    .insert(row)
    .select('*')
    .maybeSingle();
  if (error || !data) {
    logger.error({ err: error, userId: user.id, path }, 'Failed to insert cross-post media row');
    return Response.json({ error: 'Failed to save this file.' }, { status: 500 });
  }
  return Response.json({ media: data }, { status: 201 });
}
