'use client';

import { useState, type RefObject } from 'react';

/**
 * Media dropzone for the Cross Posting composer (owner, 2026-12-05 —
 * Threads-composer style).
 *
 * Replaces the plain native file input: a dashed dropzone with a
 * stacked-cards "+" icon, an "Add media" heading and the REAL format
 * subtext (video: MP4/MOV/WebM/AVI; image: JPG/PNG/WebP/GIF — up to
 * 50 MB). Only the formats Cross Posting actually accepts are named.
 *
 * Click (or Enter/Space) opens the file picker; dropping a file
 * onto the zone picks it. The hidden input keeps the same accept
 * list and the same onPickFile handler the old input used, so
 * validation, the 7-day auto-delete note, per-platform media
 * errors and the library picker (all rendered by the parent) are
 * untouched. Full dark theme (existing tokens only); the drag-over
 * state is a static class swap — no hover animation.
 */
export function MediaDropzone({
  postKind,
  accept,
  onPickFile,
  mediaHint,
  inputRef,
}: {
  postKind: 'video' | 'image';
  /** The exact accept list the old native input used. */
  accept: string;
  onPickFile: (file: File | null) => void;
  mediaHint?: string | null;
  /** The composer's single file input — the dropzone clicks it. */
  inputRef: RefObject<HTMLInputElement | null>;
}) {
  const [dragOver, setDragOver] = useState(false);
  const subtext =
    postKind === 'image'
      ? `JPG, PNG, WebP or GIF — up to 50 MB.${mediaHint ? ` ${mediaHint}` : ''}`
      : `MP4, MOV, WebM or AVI — up to 50 MB. The video is deleted automatically 7 days after publishing.${mediaHint ? ` ${mediaHint}` : ''}`;

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Add media"
      onClick={() => inputRef.current?.click()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        onPickFile(e.dataTransfer.files?.[0] ?? null);
      }}
      className={
        'flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-10 text-center ' +
        (dragOver ? 'border-foreground bg-muted' : 'border-border bg-background')
      }
    >
      <input
        ref={inputRef}
        id="compose-media"
        type="file"
        accept={accept}
        tabIndex={-1}
        onChange={(e) => onPickFile(e.target.files?.[0] ?? null)}
        className="sr-only"
      />
      <svg
        width="56"
        height="56"
        viewBox="0 0 56 56"
        fill="none"
        aria-hidden="true"
        className="text-muted-foreground"
      >
        <rect
          x="20"
          y="6"
          width="26"
          height="34"
          rx="5"
          transform="rotate(6 33 23)"
          stroke="currentColor"
          strokeWidth="2"
          opacity="0.45"
        />
        <rect
          x="10"
          y="12"
          width="26"
          height="34"
          rx="5"
          fill="var(--background)"
          stroke="currentColor"
          strokeWidth="2"
        />
        <path
          d="M23 25v12M17 31h12"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
      <p className="mt-3 text-[15px] font-semibold text-foreground">Add media</p>
      <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{subtext}</p>
    </div>
  );
}
