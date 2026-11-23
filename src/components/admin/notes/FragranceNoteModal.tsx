'use client';

import React, { useState, useEffect } from 'react';
import type { FragranceNote } from '../../../types/index.ts';
import { saveNoteAction } from '../../../actions/notes.ts';

interface FragranceNoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  note?: FragranceNote | null;
  onSuccess?: () => void;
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

export function FragranceNoteModal({ isOpen, onClose, note, onSuccess }: FragranceNoteModalProps) {
  const [name, setName] = useState('');
  const [olfactoryFamily, setOlfactoryFamily] = useState('Woody');
  const [description, setDescription] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (note) {
      setName(note.name);
      setOlfactoryFamily(note.olfactoryFamily || 'Woody');
      setDescription(note.description || '');
    } else {
      setName('');
      setOlfactoryFamily('Woody');
      setDescription('');
    }
    setError(null);
  }, [note, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Nama aroma note wajib diisi.');
      return;
    }

    setIsSaving(true);
    setError(null);

    const res = await saveNoteAction({
      id: note?.id,
      name: name.trim(),
      olfactoryFamily: olfactoryFamily.trim(),
      description: description.trim() || undefined,
    });

    setIsSaving(false);
    if (!res.success) {
      setError(res.error || 'Gagal menyimpan aroma note.');
      return;
    }

    onSuccess?.();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-neutral-800 bg-neutral-900 p-6 text-neutral-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-neutral-800 pb-4">
          <h3 className="font-serif text-lg font-medium text-amber-400">
            {note ? 'Edit Catatan Aroma' : 'Tambah Catatan Aroma Baru'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-neutral-400 hover:text-white"
            aria-label="Tutup modal"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-red-500/30 bg-red-950/40 p-3 text-xs text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block font-mono text-xs text-neutral-400 mb-1">
              Nama Aroma <span className="text-amber-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Calabrian Bergamot, Mysore Sandalwood"
              required
              className="w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 focus:border-amber-500/60 focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-xs text-neutral-400 mb-1">
              Famili Olfaktori
            </label>
            <select
              value={olfactoryFamily}
              onChange={(e) => setOlfactoryFamily(e.target.value)}
              className="w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 focus:border-amber-500/60 focus:outline-none"
            >
              {COMMON_FAMILIES.map((fam) => (
                <option key={fam} value={fam}>
                  {fam}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-mono text-xs text-neutral-400 mb-1">Deskripsi & Karakter</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Karakteristik bahan baku olfaktori dan sumber bahan..."
              className="w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 focus:border-amber-500/60 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-neutral-800">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="rounded-lg px-4 py-2 text-xs font-medium text-neutral-400 hover:bg-neutral-800"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-lg bg-amber-500 px-5 py-2 text-xs font-medium text-black hover:bg-amber-400 disabled:opacity-50"
            >
              {isSaving ? 'Menyimpan...' : 'Simpan Catatan Aroma'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
