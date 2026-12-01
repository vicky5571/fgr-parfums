'use client';

import React from 'react';
import type { AppLanguage, HighlightSlotId } from '../../../types/index.ts';
import type { AdminHighlightsMessages } from '../../../lib/i18n/admin-highlights.ts';

export interface HighlightStatusBannerState {
  kind: 'ok' | 'info' | 'danger';
  msg: string;
}

interface HighlightActionToolbarProps {
  activeSlotId: HighlightSlotId;
  hasUndoSnapshot: boolean;
  isTranslating: boolean;
  isSaving: boolean;
  status: HighlightStatusBannerState | null;
  labels: AdminHighlightsMessages;
  onTranslate: (from: AppLanguage, to: AppLanguage) => void;
  onUndo: () => void;
  onRestoreSeed: () => void;
  onDismissStatus: () => void;
}

export function HighlightActionToolbar({
  activeSlotId,
  hasUndoSnapshot,
  isTranslating,
  isSaving,
  status,
  labels,
  onTranslate,
  onUndo,
  onRestoreSeed,
  onDismissStatus,
}: HighlightActionToolbarProps) {
  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--line)]">
        <span className="inline-block w-fit font-mono text-[10px] uppercase tracking-widest px-2.5 py-1 rounded-full border border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold-strong)]">
          {labels.slotBadge(activeSlotId)}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isTranslating || isSaving}
            onClick={() => onTranslate('id', 'en')}
            className="rounded-lg border border-[var(--gold-border)] bg-[var(--gold-soft)] px-3 py-1.5 font-mono text-[11px] font-semibold text-[var(--gold-strong)] hover:opacity-85 disabled:opacity-50 cursor-pointer"
          >
            {isTranslating ? labels.translatingBtn : labels.autoTranslateIdToEn}
          </button>
          <button
            type="button"
            disabled={isTranslating || isSaving}
            onClick={() => onTranslate('en', 'id')}
            className="rounded-lg border border-[var(--gold-border)] bg-[var(--gold-soft)] px-3 py-1.5 font-mono text-[11px] font-semibold text-[var(--gold-strong)] hover:opacity-85 disabled:opacity-50 cursor-pointer"
          >
            {isTranslating ? labels.translatingBtn : labels.autoTranslateEnToId}
          </button>
          {hasUndoSnapshot && (
            <button
              type="button"
              onClick={onUndo}
              className="rounded-lg border border-[var(--control-line)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--ink)] hover:border-[var(--gold)] cursor-pointer"
            >
              {labels.undoDraftBtn}
            </button>
          )}
          <button
            type="button"
            onClick={onRestoreSeed}
            className="rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
          >
            {labels.restoreSeedBtn}
          </button>
        </div>
      </div>

      {status && (
        <div
          className="flex items-start justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs"
          style={{
            backgroundColor: `var(--${status.kind}-bg)`,
            color: `var(--${status.kind}-text)`,
            borderColor: `var(--${status.kind}-border)`,
          }}
        >
          <span>{status.msg}</span>
          <button
            type="button"
            onClick={onDismissStatus}
            className="font-mono text-[10px] uppercase hover:underline cursor-pointer"
          >
            {labels.dismissBtn}
          </button>
        </div>
      )}
    </>
  );
}
