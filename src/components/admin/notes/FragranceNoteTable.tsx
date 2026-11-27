'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { NoteCategory } from '../../../types/index.ts';
import { DEFAULT_NOTE_CATEGORIES } from '../../../types/index.ts';
import type { FragranceNoteWithStats } from '../../../lib/notes-data.ts';
import {
  formatNoteCategoryLabel,
  formatPyramidUsageSummary,
} from '../../../lib/note-defaults.ts';
import { getIngredientColor } from '../../../lib/bespoke-colors.ts';
import { formatRupiah } from '../../../lib/formatters.ts';
import { deleteNoteAction } from '../../../actions/notes.ts';
import { FragranceNoteModal } from './FragranceNoteModal.tsx';

interface FragranceNoteTableProps {
  initialNotes: FragranceNoteWithStats[];
  noteCategories?: NoteCategory[];
}

export function FragranceNoteTable({
  initialNotes,
  noteCategories = DEFAULT_NOTE_CATEGORIES,
}: FragranceNoteTableProps) {
  const router = useRouter();
  const [deletedIds, setDeletedIds] = useState<string[]>([]);
  const notes = initialNotes.filter((n) => !deletedIds.includes(n.id));
  const [selectedNote, setSelectedNote] = useState<FragranceNoteWithStats | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Hapus master catatan aroma "${name}"?`)) return;

    setDeletingId(id);
    setErrorBanner(null);
    const res = await deleteNoteAction(id);
    setDeletingId(null);

    if (res.success) {
      setDeletedIds((prev) => [...prev, id]);
      router.refresh();
    } else {
      setErrorBanner(res.error || 'Gagal menghapus aroma note.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="font-mono text-xs uppercase tracking-wider text-neutral-400">
          Total: {notes.length} Catatan Aroma
        </p>
        <button
          type="button"
          onClick={() => {
            setSelectedNote(null);
            setIsModalOpen(true);
          }}
          className="rounded-lg bg-amber-500 px-4 py-2 font-mono text-xs font-medium text-black hover:bg-amber-400"
        >
          + Tambah Catatan Aroma
        </button>
      </div>

      {errorBanner && (
        <div className="rounded-xl border border-red-500/30 bg-red-950/40 p-4 text-xs text-red-200">
          <div className="flex items-center justify-between">
            <span>{errorBanner}</span>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              className="ml-4 text-neutral-400 hover:text-white"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-neutral-800 bg-neutral-900/60">
        <table className="w-full text-left font-sans text-xs text-neutral-300">
          <thead className="border-b border-neutral-800 bg-neutral-950/80 font-mono text-[11px] uppercase tracking-wider text-neutral-400">
            <tr>
              <th className="px-4 py-3">Nama Aroma</th>
              <th className="px-4 py-3">Famili Olfaktori</th>
              <th className="px-4 py-3">Deskripsi</th>
              <th className="px-4 py-3 text-center">Penggunaan di Piramida</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-800/60">
            {notes.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-neutral-500">
                  Belum ada catatan aroma yang terdaftar.
                </td>
              </tr>
            ) : (
              notes.map((item) => (
                <tr key={item.id} className="hover:bg-neutral-800/40">
                  <td className="px-4 py-3 font-medium text-neutral-100">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/20"
                        style={{ backgroundColor: getIngredientColor(item.name, [item]) }}
                        aria-hidden="true"
                      />
                      <span>{item.name}</span>
                      <span className="rounded bg-neutral-800/90 px-1.5 py-0.5 font-mono text-[10px] text-neutral-300 border border-neutral-700">
                        {formatNoteCategoryLabel(item.noteCategory)}
                      </span>
                      {(item.bespokeSurcharge ?? 0) > 0 && (
                        <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] text-amber-300 border border-amber-500/25">
                          +{formatRupiah(item.bespokeSurcharge!)}
                        </span>
                      )}
                      {item.isBespokeActive === false && (
                        <span className="rounded bg-neutral-800 px-1.5 py-0.5 font-mono text-[10px] text-neutral-500 border border-neutral-700">
                          Nonaktif Bespoke
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-neutral-400">
                    <span className="rounded-full bg-neutral-800 px-2.5 py-0.5 text-[10px] text-neutral-300 border border-neutral-700/60">
                      {item.olfactoryFamily || 'Aromatic'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-neutral-400 max-w-xs truncate">
                    {item.description || '-'}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div className="inline-flex items-center gap-1.5 font-mono text-[10px]">
                      <span className="rounded bg-neutral-800 px-1.5 py-0.5 text-amber-400" title="Total Wewangian">
                        {item.totalUsage}x
                      </span>
                      <span
                        className="text-neutral-400 whitespace-nowrap"
                        title={`Top: ${item.topCount} · Heart: ${item.middleCount} · Base: ${item.baseCount}`}
                      >
                        {formatPyramidUsageSummary(item)}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center justify-end gap-1">
                      <button
                        type="button"
                        aria-label={`Edit ${item.name}`}
                        title="Edit"
                        onClick={() => {
                          setSelectedNote(item);
                          setIsModalOpen(true);
                        }}
                        className="inline-flex min-h-7 min-w-7 items-center justify-center rounded-md p-1.5 text-neutral-400 hover:bg-neutral-800 hover:text-amber-400 transition cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2"
                      >
                        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                          <path d="M12 20h9" />
                          <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4 12.5-12.5z" />
                        </svg>
                      </button>
                      <button
                        type="button"
                        aria-label={`Hapus ${item.name}`}
                        title={deletingId === item.id ? 'Menghapus...' : 'Hapus'}
                        disabled={deletingId === item.id}
                        aria-busy={deletingId === item.id}
                        onClick={() => handleDelete(item.id, item.name)}
                        className={`inline-flex min-h-7 min-w-7 items-center justify-center rounded-md p-1.5 text-neutral-500 hover:bg-neutral-800 hover:text-red-400 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2 ${
                          deletingId === item.id ? 'animate-pulse text-red-400' : ''
                        }`}
                      >
                        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                          <path d="M3 6h18" />
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                          <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                        </svg>
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <FragranceNoteModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        note={selectedNote}
        noteCategories={noteCategories}
        onSuccess={() => router.refresh()}
      />
    </div>
  );
}
