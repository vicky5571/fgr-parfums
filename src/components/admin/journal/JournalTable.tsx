'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { JournalArticle, OlfactoryGuideSlotNumber } from '../../../types/index.ts';
import { formatArticleDate } from '../../../lib/journal-utils.ts';
import { formatReadingTime } from '../../../lib/i18n/journal-cart.ts';
import { toggleArticlePublishedAction, deleteArticleAction } from '../../../actions/journal.ts';
import { useLanguage } from '../../../lib/i18n/language-context.ts';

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
  const { lang, t } = useLanguage();
  const j = t.admin.ops.journal;
  const catLabels = t.journalCart.journal.categories;
  const [searchTerm, setSearchTerm] = useState('');
  const [isPending, startTransition] = useTransition();

  const filteredArticles = articles.filter(
    (a) =>
      a.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (a.subtitle && a.subtitle.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  function handleTogglePublish(articleId: string, currentPublished: boolean) {
    startTransition(async () => {
      await toggleArticlePublishedAction(articleId, !currentPublished);
    });
  }

  function handleDelete(articleId: string, title: string) {
    const pinnedSlot = guideSlots[articleId];
    const isPinnedTeaser = Boolean(pinnedTeaserArticleId && pinnedTeaserArticleId === articleId);
    const confirmMsg = pinnedSlot
      ? j.deleteConfirmWithGuide(title, pinnedSlot)
      : isPinnedTeaser
        ? j.deleteConfirmWithTeaser(title)
        : j.deleteConfirm(title);
    if (!confirm(confirmMsg)) {
      return;
    }
    startTransition(async () => {
      await deleteArticleAction(articleId);
    });
  }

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

      <div tabIndex={0} role="region" aria-label={t.admin.pages.journal.title} className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-[var(--surface)]/85 [box-shadow:var(--panel-shadow)] backdrop-blur-sm">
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
                const guideSlot = guideSlots[article.id];
                const isPinnedTeaser = Boolean(pinnedTeaserArticleId && pinnedTeaserArticleId === article.id);
                return (
                  <tr key={article.id} className="hover:bg-[var(--surface-hover)]/45 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3.5">
                        <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg border border-[var(--line)] bg-[var(--bg)]">
                          <Image
                            src={article.coverImage || '/images/products/sello-cendana-01.webp'}
                            alt=""
                            fill
                            sizes="64px"
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 max-w-xs sm:max-w-md">
                            <span className="font-serif font-medium text-[var(--ink)] truncate">
                              {article.title}
                            </span>
                            {guideSlot && (
                              <Link
                                href="/admin/guide"
                                className={`shrink-0 rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider transition hover:opacity-85 ${
                                  isPub
                                    ? 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold-strong)]'
                                    : 'border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)]'
                                }`}
                              >
                                {isPub ? j.guideBadge(guideSlot) : j.guideDraftBadge(guideSlot)}
                              </Link>
                            )}
                            {isPinnedTeaser && (
                              <Link
                                href="/admin/teasers"
                                className={`shrink-0 rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider transition hover:opacity-85 ${
                                  isPub
                                    ? 'border-[var(--control-line)] bg-[var(--surface)] text-[var(--ink)]'
                                    : 'border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)]'
                                }`}
                              >
                                {isPub ? j.teaserBadge : j.teaserDraftBadge}
                              </Link>
                            )}
                          </div>
                          {article.subtitle && (
                            <div className="text-[11px] text-[var(--muted)] truncate max-w-xs sm:max-w-md">
                              {article.subtitle}
                            </div>
                          )}
                          <div className="font-mono text-[10px] text-[var(--muted)] mt-0.5">
                            /{article.slug}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 whitespace-nowrap">
                      <span className="rounded-md border border-[var(--gold-border)] bg-[var(--gold-soft)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider font-semibold text-[var(--gold-strong)]">
                        {catLabels[article.category] ?? article.category.replace(/_/g, ' ')}
                      </span>
                    </td>

                    <td className="px-5 py-4 whitespace-nowrap">
                      <div className="font-mono text-xs text-[var(--ink)]/85">
                        {formatArticleDate(article.publishedAt, lang)}
                      </div>
                      <div className="text-[11px] text-[var(--muted)]">
                        {formatReadingTime(article.readingTime, lang)}
                      </div>
                    </td>

                    <td className="px-5 py-4 text-center whitespace-nowrap">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleTogglePublish(article.id, isPub)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[10px] font-semibold tracking-wide transition-colors cursor-pointer ${
                          isPub
                            ? 'border border-[var(--ok-border)] bg-[var(--ok-bg)] text-[var(--ok-text)]'
                            : 'border border-[var(--control-line)] bg-[var(--bg)] text-[var(--muted)] hover:border-[var(--ink)]/50'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            isPub ? 'bg-[var(--ok-dot)]' : 'bg-[var(--muted)]'
                          }`}
                        />
                        {isPub ? j.publishedBadge : j.draftBadge}
                      </button>
                    </td>

                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          href={`/admin/journal/${article.id}/edit`}
                          className="rounded-lg border border-[var(--control-line)] bg-[var(--bg)] px-2.5 py-1 text-xs text-[var(--ink)]/85 transition hover:border-[var(--gold)] hover:text-[var(--gold)]"
                        >
                          {j.editBtn}
                        </Link>
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleDelete(article.id, article.title)}
                          className="rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1 text-xs text-[var(--muted)] transition hover:border-[var(--danger-border)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)] cursor-pointer"
                        >
                          {j.deleteBtn}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
