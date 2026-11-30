/**
 * Server-side media verification (P1-7 fix 2026-12-01). POST
 * /api/publish used to trust the client-asserted `fileSizeBytes` —
 * a caller could claim any size for any path. Now the route stats
 * the object in Supabase Storage via the service client and uses
 * the real size + MIME type; an unknown path is rejected outright.
 */

import type { SupabaseClient } from '@supabase/supabase-js';

export interface CrossPostMediaStat {
  sizeBytes: number;
  mimeType: string | null;
}

interface StorageFileObject {
  name: string;
  metadata?: { size?: number; mimetype?: string } | null;
}

/**
 * Stats one object in a cross-post bucket. Returns null when the
 * object does not exist (or the listing fails) — the caller rejects
 * the request rather than guessing.
 */
export async function statCrossPostMedia(
  db: SupabaseClient,
  bucket: string,
  storagePath: string
): Promise<CrossPostMediaStat | null> {
  const slash = storagePath.lastIndexOf('/');
  const folder = slash > 0 ? storagePath.slice(0, slash) : '';
  const name = slash >= 0 ? storagePath.slice(slash + 1) : storagePath;
  if (!name) return null;
  const { data, error } = await db.storage
    .from(bucket)
    .list(folder, { limit: 100, search: name });
  if (error || !data) return null;
  const file = (data as StorageFileObject[]).find((f) => f.name === name);
  if (!file) return null;
  const size = file.metadata?.size;
  if (typeof size !== 'number') return null;
  return { sizeBytes: size, mimeType: file.metadata?.mimetype ?? null };
}
