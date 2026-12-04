'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { useLanguage } from '../../../lib/i18n/language-context.ts';
import { uploadAdminImageFile, resolveImageUploadError } from '../../../lib/admin-image-upload.ts';
import { removeImageItem, reorderImageItems } from '../../../lib/image-order.ts';

export interface FormImageItem {
  id?: string;
  imageUrl: string;
  altText?: string;
  displayOrder: number;
  isPrimary: boolean;
}

interface ImageUploaderProps {
  images: FormImageItem[];
  onChange: (images: FormImageItem[]) => void;
}

function findCardIndexAtPoint(clientX: number, clientY: number): number | null {
  for (const el of document.elementsFromPoint(clientX, clientY)) {
    const attr = el.getAttribute?.('data-image-card-index');
    if (attr !== null && attr !== undefined) {
      const parsed = Number.parseInt(attr, 10);
      if (!Number.isNaN(parsed)) return parsed;
    }
  }
  return null;
}

export function ImageUploader({ images, onChange }: ImageUploaderProps) {
  const { t } = useLanguage();
  const m = t.admin.productForm.images;
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);
  const [liveStatus, setLiveStatus] = useState('');

  const latestRef = useRef({ images, onChange, cancelledMsg: m.dragCancelledStatus, statusFmt: m.reorderedStatus });
  const cleanupDragRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    latestRef.current = { images, onChange, cancelledMsg: m.dragCancelledStatus, statusFmt: m.reorderedStatus };
  }, [images, onChange, m.dragCancelledStatus, m.reorderedStatus]);

  useEffect(() => () => cleanupDragRef.current?.(), []);

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploading(true);
    try {
      const finalUrl = await uploadAdminImageFile(file, 'products');
      onChange([
        ...images,
        { imageUrl: finalUrl, altText: file.name, displayOrder: images.length + 1, isPrimary: images.length === 0 },
      ]);
    } catch (err: unknown) {
      setUploadError(resolveImageUploadError(err, { tooLarge: m.maxSizeError, invalidFormat: m.invalidFormatError, formatFallback: (msg) => msg || m.uploadFailed }));
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  function applyReorder(fromIdx: number, toIdx: number) {
    const { images: cur, onChange: commit, statusFmt } = latestRef.current;
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= cur.length || toIdx >= cur.length) return;
    commit(reorderImageItems(cur, fromIdx, toIdx));
    setLiveStatus(statusFmt(fromIdx + 1, toIdx + 1));
  }

  function handleMoveStep(idx: number, delta: -1 | 1) {
    const toIdx = idx + delta;
    applyReorder(idx, toIdx);
    if (toIdx === 0 || toIdx === images.length - 1) {
      const fallbackDir = toIdx === 0 ? 'right' : 'left';
      requestAnimationFrame(() => {
        const target = document.querySelector<HTMLElement>(`[data-image-card-index="${toIdx}"] [data-move-dir="${fallbackDir}"]`);
        target?.focus();
      });
    }
  }

  function handleCardPointerDown(e: React.PointerEvent<HTMLElement>, idx: number) {
    if (!e.isPrimary || e.button !== 0 || images.length < 2) return;
    const isHandle = Boolean((e.target as HTMLElement).closest('[data-drag-handle="true"]'));
    if (!isHandle && (e.pointerType === 'touch' || (e.target as HTMLElement).closest('button'))) return;

    cleanupDragRef.current?.();
    const session = { pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, fromIdx: idx, overIdx: idx, active: false };

    const cleanup = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('keydown', onKeyDown);
      cleanupDragRef.current = null;
      setDraggingIdx(null);
      setDragOverIdx(null);
    };

    const onMove = (ev: PointerEvent) => {
      if (ev.pointerId !== session.pointerId) return;
      if (!session.active) {
        if (Math.hypot(ev.clientX - session.startX, ev.clientY - session.startY) < 6) return;
        session.active = true;
        setDraggingIdx(session.fromIdx);
        setDragOverIdx(session.fromIdx);
      }
      const hitIdx = findCardIndexAtPoint(ev.clientX, ev.clientY);
      if (hitIdx !== null && hitIdx !== session.overIdx) {
        session.overIdx = hitIdx;
        setDragOverIdx(hitIdx);
      }
    };

    const onUp = (ev: PointerEvent) => {
      if (ev.pointerId !== session.pointerId) return;
      const shouldCommit = session.active && session.overIdx !== session.fromIdx;
      const dest = session.overIdx;
      cleanup();
      if (shouldCommit) applyReorder(session.fromIdx, dest);
    };

    const onCancel = (ev: PointerEvent) => {
      if (ev.pointerId === session.pointerId) cleanup();
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key !== 'Escape') return;
      cleanup();
      setLiveStatus(latestRef.current.cancelledMsg);
    };

    cleanupDragRef.current = cleanup;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    window.addEventListener('keydown', onKeyDown);
  }

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-[var(--line)] bg-[var(--surface)] [box-shadow:var(--panel-shadow)] p-6 backdrop-blur-sm">
      <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
        <div>
          <h3 className="font-serif text-base font-bold text-[var(--ink)]">{m.heading}</h3>
          <p className="text-xs text-[var(--muted)]">
            {m.subheading}{images.length > 1 ? ` ${m.reorderHint}` : ''}
          </p>
        </div>
      </div>

      <p role="status" className="sr-only">{liveStatus}</p>

      {uploadError && (
        <div className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] p-3 text-xs text-[var(--danger-text)]">
          {uploadError}
        </div>
      )}

      {/* Grid Images */}
      <div className={`grid grid-cols-2 sm:grid-cols-4 gap-4 ${draggingIdx !== null ? 'cursor-grabbing select-none' : ''}`}>
        {images.map((img, idx) => {
          const isSource = draggingIdx === idx;
          const isTarget = dragOverIdx === idx && draggingIdx !== null && draggingIdx !== idx;
          return (
            <div
              key={img.id || img.imageUrl}
              data-image-card-index={idx}
              onPointerDown={(e) => handleCardPointerDown(e, idx)}
              className={`group relative aspect-4/5 overflow-hidden rounded-2xl border p-2 bg-[var(--bg)] transition ${
                images.length > 1 ? 'cursor-grab' : ''
              } ${isSource ? 'opacity-45 scale-[0.97] border-dashed border-[var(--gold)]' : ''} ${
                isTarget ? 'ring-2 ring-[var(--gold)] border-[var(--gold)] scale-[1.02] bg-[var(--gold-soft)]/25' : img.isPrimary ? 'border-[var(--gold)]' : 'border-[var(--line)]'
              }`}
            >
              <Image
                src={img.imageUrl}
                alt={img.altText || `Product Image ${idx + 1}`}
                width={160}
                height={200}
                draggable={false}
                className="h-full w-full object-contain select-none"
              />

              <div className="absolute top-2 left-2">
                <button
                  type="button"
                  onClick={() => onChange(images.map((item, i) => ({ ...item, isPrimary: i === idx })))}
                  className={`rounded-md px-2 py-0.5 text-[10px] font-semibold cursor-pointer ${
                    img.isPrimary ? 'bg-[var(--gold)] text-[var(--gold-ink)]' : 'bg-[var(--surface)]/90 text-[var(--muted)] hover:text-[var(--gold-strong)]'
                  }`}
                >
                  {img.isPrimary ? m.primaryBadge : m.setPrimaryBtn}
                </button>
              </div>

              <button
                type="button"
                onClick={() => onChange(removeImageItem(images, idx))}
                className="absolute top-2 right-2 rounded-md bg-[var(--surface)]/90 p-1 text-[var(--muted)] hover:text-[var(--danger-text)] cursor-pointer"
              >
                &times;
              </button>

              {images.length > 1 && (
                <div className="absolute inset-x-2 bottom-2 flex items-center justify-between rounded-lg border border-[var(--line)]/80 bg-[var(--surface)]/90 px-2 py-1 backdrop-blur-xs">
                  <span
                    data-drag-handle="true"
                    role="img"
                    aria-label={m.dragHandleAria(idx + 1)}
                    className="touch-none select-none cursor-grab active:cursor-grabbing font-mono text-[10px] text-[var(--muted)]"
                  >
                    &#x22EE;&#x22EE; #{idx + 1}
                  </span>
                  <div className="flex items-center gap-1">
                    <button type="button" data-move-dir="left" disabled={idx === 0} onClick={() => handleMoveStep(idx, -1)} aria-label={m.moveLeftAria(idx + 1)} className="rounded px-1.5 py-0.5 text-[11px] font-mono text-[var(--ink)] hover:bg-[var(--surface-hover)] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed">&larr;</button>
                    <button type="button" data-move-dir="right" disabled={idx === images.length - 1} onClick={() => handleMoveStep(idx, 1)} aria-label={m.moveRightAria(idx + 1)} className="rounded px-1.5 py-0.5 text-[11px] font-mono text-[var(--ink)] hover:bg-[var(--surface-hover)] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed">&rarr;</button>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* Upload Trigger Box */}
        <label className="flex aspect-4/5 flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--control-line)] bg-[var(--bg)] p-4 text-center cursor-pointer transition hover:border-[var(--gold)] hover:bg-[var(--surface-hover)]">
          <input type="file" accept="image/jpeg,image/png,image/webp,image/svg+xml,.jpg,.jpeg" onChange={handleFileSelect} disabled={uploading} className="hidden" />
          {uploading ? (
            <svg className="w-6 h-6 animate-spin text-[var(--muted)] mb-1" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
          ) : (
            <span className="text-2xl text-[var(--muted)] mb-1">+</span>
          )}
          <span className="text-xs font-semibold text-[var(--ink)]">{uploading ? m.uploadingLabel : m.uploadLabel}</span>
          <span className="mt-1 text-[10px] text-[var(--muted)]">{m.uploadHint}</span>
        </label>
      </div>
    </div>
  );
}
