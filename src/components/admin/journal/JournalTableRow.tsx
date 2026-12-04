'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { JournalArticle, OlfactoryGuideSlotNumber } from '../../../types/index.ts';
import { formatArticleDate } from '../../../lib/journal-utils.ts';
import { formatReadingTime } from '../../../lib/i18n/journal-cart.ts';
import { useLanguage } from '../../../lib/i18n/language-context.ts';

interface JournalTableRowProps {
  article: JournalArticle;
  guideSlot?: OlfactoryGuideSlotNumber;
  isPinnedTeaser: boolean;
  isConfirmingDelete: boolean;
  isPending: boolean;
  onTogglePublish: () => void;
  onStartDelete: () => void;
  onCancelDelete: () => void;
  onConfirmDelete: () => void;
}

export function JournalTableRow({
  article,
  guideSlot,
  isPinnedTeaser,
  isConfirmingDelete,
  isPending,
  onTogglePublish,
  onStartDelete,
  onCancelDelete,
  onConfirmDelete,
}: JournalTableRowProps) {
  const { lang, t } = useLanguage();
  const j = t.admin.ops.journal;
  const catLabels = t.journalCart.journal.categories;
  const isPub = article.isPublished !== false;

  return (
    <tr className="hover:bg-[var(--surface-hover)]/45 transition-colors">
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
          onClick={onTogglePublish}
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
          {isConfirmingDelete ? (
            <>
              <button
                type="button"
                disabled={isPending}
                onClick={onConfirmDelete}
                className="rounded-lg border border-[var(--danger-border)] bg-[var(--danger-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--danger-text)] transition hover:opacity-90 cursor-pointer disabled:opacity-50"
              >
                {j.confirmDeleteBtn}
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={onCancelDelete}
                className="rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1 text-xs text-[var(--muted)] transition hover:text-[var(--ink)] cursor-pointer disabled:opacity-50"
              >
                {j.cancelBtn}
              </button>
            </>
          ) : (
            <>
              <Link
                href={`/admin/journal/${article.id}/edit`}
                className="rounded-lg border border-[var(--control-line)] bg-[var(--bg)] px-2.5 py-1 text-xs text-[var(--ink)]/85 transition hover:border-[var(--gold)] hover:text-[var(--gold)]"
              >
                {j.editBtn}
              </Link>
              <button
                type="button"
                disabled={isPending}
                onClick={onStartDelete}
                className="rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1 text-xs text-[var(--muted)] transition hover:border-[var(--danger-border)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)] cursor-pointer disabled:opacity-50"
              >
                {j.deleteBtn}
              </button>
            </>
          )}
        </div>
      </td>
    </tr>
  );
}
