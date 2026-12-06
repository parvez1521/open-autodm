'use client';

import { useCallback, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useWorkspace } from '@/components/workspace/WorkspaceProvider';
import {
  sendWorkspaceRequest,
  workspaceRequestScopeFromSelection,
} from '@/lib/tenancy/clientRequest';
import { createBrowserClient } from '@/lib/supabase/clients';
import { usePublishMedia } from '@/hooks/usePublish';
import {
  CROSS_POST_BUCKET,
  CROSS_POST_IMAGE_BUCKET,
  validateImageFile,
  validateVideoFile,
} from '@/lib/publish/fields';
import { cn } from '@/lib/utils';
import { formatBytes, formatMediaDisplayName, secondaryButtonClass } from './publishStyles';

export function MediaTab() {
  const queryClient = useQueryClient();
  const { workspaceRuntimeEnabled, selectedWorkspaceId } = useWorkspace();
  const requestScope = workspaceRequestScopeFromSelection({
    workspaceRuntimeEnabled,
    selectedWorkspaceId,
  });
  const mediaQuery = usePublishMedia();
  const media = mediaQuery.data ?? [];
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [deletingPath, setDeletingPath] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const refresh = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ['publish-media'] });
  }, [queryClient]);

  const onUpload = useCallback(
    async (picked: File | null) => {
      if (!picked) return;
      setUploadError(null);
      const isImage = picked.type.startsWith('image/');
      const error = isImage
        ? validateImageFile({ size: picked.size, type: picked.type, name: picked.name })
        : validateVideoFile({ size: picked.size, type: picked.type, name: picked.name });
      if (error) {
        setUploadError(error);
        return;
      }
      setBusy(true);
      try {
        const supabase = createBrowserClient();
        const { data: { session } } = await supabase.auth.getSession();
        const userId = session?.user?.id;
        if (!userId) throw new Error('Your session expired. Sign in again and try once more.');
        // Flat path under the user's own folder: the media list endpoint
        // lists files directly under that folder.
        const safe = picked.name.split('/').pop()?.replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 100) || 'file';
        const path = `${userId}/${crypto.randomUUID()}-${safe}`;
        const bucket = isImage ? CROSS_POST_IMAGE_BUCKET : CROSS_POST_BUCKET;
        const { error: uploadError } = await supabase.storage
          .from(bucket)
          .upload(path, picked, { contentType: picked.type, upsert: false });
        if (uploadError) throw new Error(`Upload failed: ${uploadError.message}`);
        if (fileInputRef.current) fileInputRef.current.value = '';
        await refresh();
      } catch (err) {
        setUploadError(err instanceof Error ? err.message : 'Upload failed. Try again.');
      } finally {
        setBusy(false);
      }
    },
    [refresh]
  );

  const onDelete = useCallback(
    async (bucket: string, path: string) => {
      setDeleteError(null);
      setDeletingPath(path);
      try {
        await sendWorkspaceRequest(requestScope, '/publish/media', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ bucket, path }),
        });
        await refresh();
      } catch (err) {
        setDeleteError(err instanceof Error ? err.message : 'Delete failed. Try again.');
      } finally {
        setDeletingPath(null);
      }
    },
    [requestScope, refresh]
  );

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-card p-6 space-y-3">
        <h2 className="text-[15px] font-semibold">Upload media</h2>
        <p className="text-[13px] leading-relaxed text-muted-foreground">
          Add videos or images to your library, then pick them in the composer. Videos and images up to 50 MB.
        </p>
        <input
          ref={fileInputRef}
          type="file"
          accept="video/mp4,video/quicktime,video/webm,video/x-msvideo,image/jpeg,image/png,image/webp,image/gif,.mp4,.mov,.webm,.avi,.jpg,.jpeg,.png,.webp,.gif"
          disabled={busy}
          onChange={(e) => onUpload(e.target.files?.[0] ?? null)}
          className="block w-full text-sm text-muted-foreground file:mr-3 file:rounded-lg file:border file:border-border file:bg-background file:px-3 file:py-2 file:text-[13px] file:font-medium file:text-foreground disabled:opacity-50"
        />
        {busy && <p className="text-[13px] text-muted-foreground">Uploading…</p>}
        {uploadError && <p className="text-[13px] text-red-600">{uploadError}</p>}
      </div>

      {deleteError && <p className="text-[13px] text-red-600">{deleteError}</p>}

      {mediaQuery.isPending ? (
        <p className="text-sm text-muted-foreground">Loading media…</p>
      ) : mediaQuery.isError ? (
        <div className="rounded-xl border border-border bg-card p-6">
          <p className="text-[13px] text-red-600">Could not load media.</p>
          <button type="button" onClick={() => mediaQuery.refetch()} className={cn(secondaryButtonClass, 'mt-3')}>
            Retry
          </button>
        </div>
      ) : media.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Your library is empty. Upload a video or image above — it will show up here and in the composer.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {media.map((item) => (
            <div key={item.path} className="rounded-xl border border-border bg-card p-4 space-y-3">
              {item.kind === 'image' && item.publicUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.publicUrl} alt={item.name} className="max-h-48 w-full rounded-lg object-cover" />
              ) : item.kind === 'video' && item.publicUrl ? (
                <video src={item.publicUrl} muted controls className="max-h-48 w-full rounded-lg" />
              ) : (
                <div className="flex h-24 items-center justify-center rounded-lg bg-background text-[13px] text-muted-foreground">
                  No preview available
                </div>
              )}
              <div>
                <p className="truncate text-[13px] font-medium" title={item.name}>{formatMediaDisplayName(item)}</p>
                <p className="mt-1 text-[12px] text-muted-foreground">
                  {item.kind} · {formatBytes(item.sizeBytes)}
                  {item.createdAt ? ` · ${new Date(item.createdAt).toLocaleDateString()}` : ''}
                </p>
                {item.usedBy ? (
                  <p className="mt-1 text-[12px] text-muted-foreground">
                    Used by “{item.usedBy.title}” ({item.usedBy.status})
                  </p>
                ) : (
                  <p className="mt-1 text-[12px] text-muted-foreground">Not used by any post yet.</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => onDelete(item.bucket, item.path)}
                disabled={deletingPath === item.path}
                className={secondaryButtonClass}
              >
                {deletingPath === item.path ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
