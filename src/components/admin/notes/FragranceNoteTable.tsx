'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { NoteCategory } from '../../../types/index.ts';
import { DEFAULT_NOTE_CATEGORIES } from '../../../types/index.ts';
import type { FragranceNoteWithStats } from '../../../lib/notes-data.ts';
import { formatPyramidUsageSummary } from '../../../lib/note-defaults.ts';
import { getIngredientColor } from '../../../lib/bespoke-colors.ts';
import { formatRupiah } from '../../../lib/formatters.ts';
import { deleteNoteAction } from '../../../actions/notes.ts';
import { FragranceNoteModal } from './FragranceNoteModal.tsx';
import { useLanguage } from '../../../lib/i18n/language-context.ts';

interface FragranceNoteTableProps {
  initialNotes: FragranceNoteWithStats[];
  noteCategories?: NoteCategory[];
}

export function FragranceNoteTable({
  initialNotes,
  noteCategories = DEFAULT_NOTE_CATEGORIES,
}: FragranceNoteTableProps) {
  const router = useRouter();
  const { lang, t } = useLanguage();
  const n = t.admin.ops.notes;
  const nt = n.table;
  const [deletedIds, setDeletedIds] = useState<string[]>([]);
  const notes = initialNotes.filter((item) => !deletedIds.includes(item.id));
  const [selectedNote, setSelectedNote] = useState<FragranceNoteWithStats | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(n.deleteConfirm(name))) return;

    setDeletingId(id);
    setErrorBanner(null);
    const res = await deleteNoteAction(id);
    setDeletingId(null);

    if (res.success) {
      setDeletedIds((prev) => [...prev, id]);
      router.refresh();
    } else {
      setErrorBanner(res.error || n.deleteFailed);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="font-mono text-xs uppercase tracking-wider text-[var(--muted)]">
          {n.totalLabel(notes.length)}
        </p>
        <button
          type="button"
          onClick={() => {
            setSelectedNote(null);
            setIsModalOpen(true);
          }}
          className="rounded-lg bg-[var(--gold)] px-4 py-2 font-mono text-xs font-medium text-[var(--gold-ink)] hover:bg-[var(--gold-strong)] cursor-pointer transition-colors"
        >
          {n.addBtn}
        </button>
      </div>

      {errorBanner && (
        <div className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] p-4 text-xs text-[var(--danger-text)]">
          <div className="flex items-center justify-between">
            <span>{errorBanner}</span>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              className="ml-4 text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
            >
              {n.dismissBtn}
            </button>
          </div>
        </div>
      )}

      <div tabIndex={0} role="region" aria-label={t.admin.pages.notes.title} className="overflow-x-auto rounded-xl border border-[var(--line)] bg-[var(--surface)]/85">
        <table className="w-full text-left font-sans text-xs text-[var(--ink)]/85">
          <thead className="border-b border-[var(--line)] bg-[var(--surface-hover)]/75 font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
            <tr>
              <th className="px-4 py-3">{nt.colName}</th>
              <th className="px-4 py-3">{nt.colFamily}</th>
              <th className="px-4 py-3">{nt.colDescription}</th>
              <th className="px-4 py-3 text-center">{nt.colUsage}</th>
              <th className="px-4 py-3 text-right">{nt.colAction}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line)]">
            {notes.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-[var(--muted)]">
                  {nt.emptyState}
                </td>
              </tr>
            ) : (
              notes.map((item) => (
                <tr key={item.id} className="hover:bg-[var(--surface-hover)]/45">
                  <td className="px-4 py-3 font-medium text-[var(--ink)]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full border border-[var(--ink)]/20"
                        style={{ backgroundColor: getIngredientColor(item.name, [item]) }}
                        aria-hidden="true"
                      />
                      <span>{item.name}</span>
                      <span className="rounded bg-[var(--bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--ink)]/85 border border-[var(--line)]">
                        {item.noteCategory === 'ALL'
                          ? t.admin.productForm.palette.allFamilies
                          : item.noteCategory === 'TOP'
                            ? t.admin.productForm.layerShort.top
                            : item.noteCategory === 'HEART'
                              ? t.admin.productForm.layerShort.middle
                              : item.noteCategory === 'BASE'
                                ? t.admin.productForm.layerShort.base
                                : t.admin.productForm.palette.allFamilies}
                      </span>
                      {(item.bespokeSurcharge ?? 0) > 0 && (
                        <span className="rounded bg-[var(--gold-soft)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--gold-strong)] border border-[var(--gold-border)]">
                          +{formatRupiah(item.bespokeSurcharge!)}
                        </span>
                      )}
                      {item.isBespokeActive === false && (
                        <span className="rounded bg-[var(--bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--muted)] border border-[var(--control-line)]">
                          {nt.inactiveBespoke}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-[var(--muted)]">
                    <span className="rounded-full bg-[var(--bg)] px-2.5 py-0.5 text-[10px] text-[var(--ink)]/85 border border-[var(--line)]">
                      {item.olfactoryFamily || 'Aromatic'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[var(--muted)] max-w-xs truncate">
                    {item.description || '-'}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div className="inline-flex items-center gap-1.5 font-mono text-[10px]">
                      <span className="rounded border border-[var(--gold-border)] bg-[var(--gold-soft)] px-1.5 py-0.5 font-semibold text-[var(--gold-strong)]" title={nt.totalUsageTitle}>
                        {item.totalUsage}x
                      </span>
                      <span
                        className="text-[var(--muted)] whitespace-nowrap"
                        title={nt.usageTooltip(item.topCount, item.middleCount, item.baseCount)}
                      >
                        {formatPyramidUsageSummary(item, lang)}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center justify-end gap-1">
                      <button
                        type="button"
                        aria-label={nt.editAria(item.name)}
                        title={t.admin.catalog.editBtn}
                        onClick={() => {
                          setSelectedNote(item);
                          setIsModalOpen(true);
                        }}
                        className="inline-flex min-h-7 min-w-7 items-center justify-center rounded-md p-1.5 text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--gold)] transition cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--gold)] focus-visible:outline-offset-2"
                      >
                        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                          <path d="M12 20h9" />
                          <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4 12.5-12.5z" />
                        </svg>
                      </button>
                      <button
                        type="button"
                        aria-label={nt.deleteAria(item.name)}
                        title={deletingId === item.id ? nt.deletingTitle : t.admin.catalog.deleteBtn}
                        disabled={deletingId === item.id}
                        aria-busy={deletingId === item.id}
                        onClick={() => handleDelete(item.id, item.name)}
                        className={`inline-flex min-h-7 min-w-7 items-center justify-center rounded-md p-1.5 text-[var(--muted)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)] transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-[var(--gold)] focus-visible:outline-offset-2 ${
                          deletingId === item.id ? 'animate-pulse text-[var(--danger-text)]' : ''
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
