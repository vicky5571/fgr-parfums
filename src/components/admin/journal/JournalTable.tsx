'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import type { JournalArticle, OlfactoryGuideSlotNumber } from '../../../types/index.ts';
import { toggleArticlePublishedAction, deleteArticleAction } from '../../../actions/journal.ts';
import { useLanguage } from '../../../lib/i18n/language-context.ts';
import { JournalTableRow } from './JournalTableRow.tsx';

interface JournalTableProps {
  articles: JournalArticle[];
  guideSlots?: Record<string, OlfactoryGuideSlotNumber>;
  pinnedTeaserArticleId?: string | null;
}

export function JournalTable({
  articles,
  guideSlots = {},
  pinnedTeaserArticleId = null,
}: JournalTableProps) {
  const router = useRouter();
  const { t } = useLanguage();
  const j = t.admin.ops.journal;
  const [searchTerm, setSearchTerm] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const filteredArticles = articles.filter(
    (a) =>
      a.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (a.subtitle && a.subtitle.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  function runMutation(
    task: () => Promise<{ success: boolean; error?: string }>,
    fallbackError: string,
    onSuccess?: () => void
  ) {
    setActionError(null);
    startTransition(async () => {
      try {
        const res = await task();
        if (!res.success) {
          setActionError(res.error || fallbackError);
          return;
        }
        onSuccess?.();
        router.refresh();
      } catch (err: unknown) {
        setActionError(err instanceof Error ? err.message : fallbackError);
      }
    });
  }

  const staged = confirmDeleteId ? articles.find((a) => a.id === confirmDeleteId) ?? null : null;
  const stagedSlot = staged ? guideSlots[staged.id] : undefined;
  const confirmWarning = staged
    ? stagedSlot
      ? j.deleteConfirmWithGuide(staged.title, stagedSlot)
      : pinnedTeaserArticleId && pinnedTeaserArticleId === staged.id
        ? j.deleteConfirmWithTeaser(staged.title)
        : j.deleteConfirm(staged.title)
    : null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <input
          type="text"
          placeholder={j.searchPlaceholder}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full sm:w-80 rounded-xl border border-[var(--control-line)] bg-[var(--bg)] px-4 py-2 text-xs sm:text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
        />
        <span className="text-xs text-[var(--muted)]">
          Total: <strong className="text-[var(--ink)]">{j.totalCount(filteredArticles.length)}</strong>
        </span>
      </div>

      {actionError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-4 py-2.5 text-xs text-[var(--danger-text)]"
        >
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="shrink-0 font-mono uppercase tracking-wider underline cursor-pointer"
          >
            {j.cancelBtn}
          </button>
        </div>
      )}

      {confirmWarning && (
        <div
          role="status"
          className="rounded-xl border border-[var(--gold-border)] bg-[var(--gold-soft)] px-4 py-2.5 text-xs text-[var(--gold-strong)]"
        >
          {confirmWarning}
        </div>
      )}

      <div
        tabIndex={0}
        role="region"
        aria-label={t.admin.pages.journal.title}
        className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-[var(--surface)]/85 [box-shadow:var(--panel-shadow)] backdrop-blur-sm"
      >
        <table className="w-full text-left text-xs sm:text-sm text-[var(--ink)]/85">
          <thead className="border-b border-[var(--line)] bg-[var(--surface-hover)]/75 text-[11px] uppercase tracking-wider text-[var(--muted)]">
            <tr>
              <th className="px-5 py-4">{j.colArticle}</th>
              <th className="px-5 py-4">{j.colCategory}</th>
              <th className="px-5 py-4">{j.colPublished}</th>
              <th className="px-5 py-4 text-center">{j.colStatus}</th>
              <th className="px-5 py-4 text-right">{j.colAction}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line)]">
            {filteredArticles.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center text-xs text-[var(--muted)]">
                  {j.emptyState}
                </td>
              </tr>
            ) : (
              filteredArticles.map((article) => {
                const isPub = article.isPublished !== false;
                return (
                  <JournalTableRow
                    key={article.id}
                    article={article}
                    guideSlot={guideSlots[article.id]}
                    isPinnedTeaser={Boolean(pinnedTeaserArticleId && pinnedTeaserArticleId === article.id)}
                    isConfirmingDelete={confirmDeleteId === article.id}
                    isPending={isPending}
                    onTogglePublish={() =>
                      runMutation(() => toggleArticlePublishedAction(article.id, !isPub), j.statusUpdateFailed)
                    }
                    onStartDelete={() => {
                      setActionError(null);
                      setConfirmDeleteId(article.id);
                    }}
                    onCancelDelete={() => setConfirmDeleteId(null)}
                    onConfirmDelete={() =>
                      runMutation(() => deleteArticleAction(article.id), j.deleteFailed, () => setConfirmDeleteId(null))
                    }
                  />
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
