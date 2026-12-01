'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type { BespokeVesselConfig } from '../../../types/index.ts';
import { MAX_VESSEL_SIZE_ML, MIN_VESSEL_SIZE_ML } from '../../../lib/bespoke-vessel-utils.ts';
import { updateBespokeVesselAction } from '../../../actions/bespoke-vessels.ts';
import { useLanguage } from '../../../lib/i18n/language-context.ts';

interface VesselRenameModalProps {
  vessel: BespokeVesselConfig | null;
  onClose: () => void;
  onSuccess: (updated: BespokeVesselConfig) => void;
}

export function VesselRenameModal({ vessel, onClose, onSuccess }: VesselRenameModalProps) {
  const { t } = useLanguage();
  const m = t.admin.ops.vessels.modal;
  const [sizeMlInput, setSizeMlInput] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (vessel) {
      setSizeMlInput(String(vessel.sizeMl));
      setSubtitle(vessel.subtitle);
      setError(null);
    }
  }, [vessel]);

  useEffect(() => {
    if (!vessel) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSaving) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [vessel, isSaving, onClose]);

  if (!vessel) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedSize = sizeMlInput.trim() === '' ? Number.NaN : Number(sizeMlInput.trim());
    if (!Number.isInteger(parsedSize) || parsedSize < MIN_VESSEL_SIZE_ML || parsedSize > MAX_VESSEL_SIZE_ML) {
      setError(m.sizeInvalid(MIN_VESSEL_SIZE_ML, MAX_VESSEL_SIZE_ML));
      return;
    }

    const trimmedSubtitle = subtitle.trim();
    if (!trimmedSubtitle) {
      setError(m.subtitleRequired);
      return;
    }

    setIsSaving(true);
    setError(null);

    const res = await updateBespokeVesselAction({
      id: vessel.id,
      sizeMl: parsedSize,
      isAvailable: vessel.isAvailable,
      priceEdp: vessel.priceEdp,
      priceExtrait: vessel.priceExtrait,
      label: `${parsedSize}ml`,
      subtitle: trimmedSubtitle,
    });

    setIsSaving(false);
    if (!res.success || !res.data) {
      setError(res.error || m.updateFailed);
      return;
    }

    onSuccess(res.data);
    onClose();
  };

  const trimmedSize = sizeMlInput.trim();
  const previewLabel = trimmedSize ? `${trimmedSize}ml` : '...';

  const modalContent = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rename-vessel-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isSaving) onClose();
      }}
    >
      <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 text-[var(--ink)] [box-shadow:var(--panel-shadow)]">
        <div className="flex items-center justify-between border-b border-[var(--line)] pb-4">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
              {m.slotPrefix(vessel.id, vessel.sizeMl)}
            </span>
            <h3 id="rename-vessel-title" className="font-serif text-lg font-medium text-[var(--gold)]">
              {m.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="touch-target rounded p-1 text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer disabled:opacity-50"
            aria-label={m.closeAria}
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-[var(--danger-border)] bg-[var(--danger-bg)] p-3 text-xs text-[var(--danger-text)]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label htmlFor="vessel-size-ml" className="block font-mono text-xs text-[var(--muted)] mb-1">
              {m.sizeLabel} <span className="text-[var(--gold)]">*</span>
            </label>
            <input
              id="vessel-size-ml"
              type="number"
              min={MIN_VESSEL_SIZE_ML}
              max={MAX_VESSEL_SIZE_ML}
              step={1}
              inputMode="numeric"
              required
              autoFocus
              value={sizeMlInput}
              onChange={(e) => setSizeMlInput(e.target.value)}
              placeholder={`${m.sizeExamplePrefix} ${vessel.id === 1 ? '35' : '50'}`}
              className="w-full rounded-lg border border-[var(--control-line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="vessel-subtitle" className="block font-mono text-xs text-[var(--muted)] mb-1">
              {m.subtitleLabel} <span className="text-[var(--gold)]">*</span>
            </label>
            <input
              id="vessel-subtitle"
              type="text"
              maxLength={60}
              required
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder={vessel.id === 1 ? m.subtitlePlaceholderTravel : m.subtitlePlaceholderAtelier}
              className="w-full rounded-lg border border-[var(--control-line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
            />
          </div>

          <div className="rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2.5 text-xs">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)] block mb-0.5">
              {m.previewLabel}
            </span>
            <span className="font-serif text-base font-semibold text-[var(--ink)]">
              {previewLabel} {subtitle.trim() || '...'}
            </span>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-[var(--line)]">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="rounded-lg px-4 py-2 text-xs font-medium text-[var(--muted)] hover:bg-[var(--surface-hover)] cursor-pointer disabled:opacity-50"
            >
              {m.cancelBtn}
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-lg bg-[var(--gold)] px-5 py-2 text-xs font-medium text-[var(--gold-ink)] hover:bg-[var(--gold-strong)] disabled:opacity-50 cursor-pointer"
            >
              {isSaving ? m.savingBtn : m.saveBtn}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
}
