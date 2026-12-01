'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  DEFAULT_NOTE_CATEGORIES,
  type FragranceNote,
  type NoteCategory,
  type NoteCategoryCode,
} from '../../../types/index.ts';
import { inferOlfactoryFamily } from '../../../lib/note-defaults.ts';
import { saveNoteAction } from '../../../actions/notes.ts';
import { Select } from '../../ui/Select.tsx';
import { NoteBespokeFields } from './NoteBespokeFields.tsx';
import { useLanguage } from '../../../lib/i18n/language-context.ts';

interface FragranceNoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  note?: FragranceNote | null;
  noteCategories?: NoteCategory[];
  initialName?: string;
  onSuccess?: (savedNote?: FragranceNote) => void;
}

const COMMON_FAMILIES = [
  'Woody',
  'Floral',
  'Citrus',
  'Oriental / Amber',
  'Fresh / Green',
  'Spicy',
  'Gourmand',
  'Musky',
  'Aromatic',
];

function resolveInitialFamily(seedName: string): string {
  const inferred = inferOlfactoryFamily(seedName).toLowerCase();
  return (
    COMMON_FAMILIES.find(
      (f) => f.toLowerCase().includes(inferred) || inferred.includes(f.toLowerCase())
    ) || 'Woody'
  );
}

export function FragranceNoteModal({
  isOpen,
  onClose,
  note,
  noteCategories = DEFAULT_NOTE_CATEGORIES,
  initialName = '',
  onSuccess,
}: FragranceNoteModalProps) {
  const { t } = useLanguage();
  const n = t.admin.ops.notes;
  const [name, setName] = useState('');
  const [olfactoryFamily, setOlfactoryFamily] = useState('Woody');
  const [noteCategory, setNoteCategory] = useState<NoteCategoryCode>('ALL');
  const [description, setDescription] = useState('');
  const [bespokeSurcharge, setBespokeSurcharge] = useState(0);
  const [liquidColor, setLiquidColor] = useState<string | null>(null);
  const [isBespokeActive, setIsBespokeActive] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (note) {
      setName(note.name);
      setOlfactoryFamily(note.olfactoryFamily || 'Woody');
      setNoteCategory(note.noteCategory ?? 'ALL');
      setDescription(note.description || '');
      setBespokeSurcharge(note.bespokeSurcharge ?? 0);
      setLiquidColor(note.liquidColor ?? null);
      setIsBespokeActive(note.isBespokeActive ?? true);
    } else {
      const seed = initialName.trim();
      setName(seed);
      setOlfactoryFamily(seed ? resolveInitialFamily(seed) : 'Woody');
      setNoteCategory('ALL');
      setDescription('');
      setBespokeSurcharge(0);
      setLiquidColor(null);
      setIsBespokeActive(true);
    }
    setError(null);
  }, [note, initialName, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!name.trim()) {
      setError(n.nameRequired);
      return;
    }

    setIsSaving(true);
    setError(null);

    const res = await saveNoteAction({
      id: note?.id,
      name: name.trim(),
      olfactoryFamily: olfactoryFamily.trim(),
      noteCategory,
      description: description.trim() || undefined,
      bespokeSurcharge,
      liquidColor,
      isBespokeActive,
    });

    setIsSaving(false);
    if (!res.success) {
      setError(res.error || n.saveFailed);
      return;
    }

    onSuccess?.(res.data);
    onClose();
  };

  const modalContent = (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 text-[var(--ink)] [box-shadow:var(--panel-shadow)]">
        <div className="flex items-center justify-between border-b border-[var(--line)] pb-4">
          <h3 className="font-serif text-lg font-medium text-[var(--gold)]">
            {note ? n.modalTitleEdit : n.modalTitleAdd}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="touch-target rounded p-1 text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
            aria-label={n.closeAria}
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
            <label className="block font-mono text-xs text-[var(--muted)] mb-1">
              {n.nameLabel} <span className="text-[var(--gold)]">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={n.namePlaceholder}
              required
              className="w-full rounded-lg border border-[var(--control-line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
            />
          </div>

          <Select
            label={n.familyLabel}
            value={olfactoryFamily}
            onChange={(val) => setOlfactoryFamily(val)}
            options={COMMON_FAMILIES.map((fam) => ({ value: fam, label: fam }))}
          />

          <Select
            label={n.categoryLabel}
            value={noteCategory}
            onChange={(val) => setNoteCategory(val as NoteCategoryCode)}
            options={noteCategories.map((cat) => ({
              value: cat.code,
              label: n.noteCategories[cat.code] ?? cat.label,
            }))}
          />

          <div>
            <label className="block font-mono text-xs text-[var(--muted)] mb-1">{n.descriptionLabel}</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder={n.descriptionPlaceholder}
              className="w-full rounded-lg border border-[var(--control-line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
            />
          </div>

          <NoteBespokeFields
            noteName={name}
            olfactoryFamily={olfactoryFamily}
            bespokeSurcharge={bespokeSurcharge}
            liquidColor={liquidColor}
            isBespokeActive={isBespokeActive}
            onChangeSurcharge={setBespokeSurcharge}
            onChangeColor={setLiquidColor}
            onChangeBespokeActive={setIsBespokeActive}
          />

          <div className="flex justify-end gap-3 pt-3 border-t border-[var(--line)]">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="rounded-lg px-4 py-2 text-xs font-medium text-[var(--muted)] hover:bg-[var(--surface-hover)] cursor-pointer"
            >
              {n.cancelBtn}
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-lg bg-[var(--gold)] px-5 py-2 text-xs font-medium text-[var(--gold-ink)] hover:bg-[var(--gold-strong)] disabled:opacity-50 cursor-pointer"
            >
              {isSaving ? n.savingBtn : n.saveBtn}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
}
