'use client';

import React from 'react';
import Link from 'next/link';
import type { JournalArticle } from '../../../types/index.ts';
import type { AdminTeasersMessages } from '../../../lib/i18n/admin-teasers.ts';

interface TeasersPinRoutesCardProps {
  featuredArticleId: string | null;
  journalCtaHref: string;
  bespokeCtaHref: string;
  articles: JournalArticle[];
  labels: AdminTeasersMessages;
  onChangeFeaturedArticle: (id: string | null) => void;
  onChangeJournalHref: (href: string) => void;
  onChangeBespokeHref: (href: string) => void;
}

const INPUT_CLS =
  'w-full rounded-lg border border-[var(--control-line)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--ink)] focus:border-[var(--gold)] focus:outline-none';
const LABEL_CLS = 'block font-mono text-[10px] uppercase tracking-wider text-[var(--muted)] mb-1';
const PRESETS = ['/journal', '/bespoke', '/catalog'] as const;

export function TeasersPinRoutesCard({
  featuredArticleId,
  journalCtaHref,
  bespokeCtaHref,
  articles,
  labels,
  onChangeFeaturedArticle,
  onChangeJournalHref,
  onChangeBespokeHref,
}: TeasersPinRoutesCardProps) {
  const publishedArticles = articles.filter((a) => a.isPublished !== false);
  const selected = featuredArticleId ? articles.find((a) => a.id === featuredArticleId) : undefined;
  const isDraftOrMissing = Boolean(featuredArticleId && (!selected || selected.isPublished === false));

  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-4">
      <div>
        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ink)]">
          {labels.pinHeading}
        </span>
        <p className="text-[11px] text-[var(--muted)] mt-0.5">{labels.pinSubheading}</p>
      </div>

      <div>
        <div className="flex items-center justify-between gap-2 mb-1">
          <label className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
            {labels.pinSelectLabel}
          </label>
          {selected && (
            <Link
              href={`/admin/journal/${selected.id}/edit`}
              className="font-mono text-[10px] text-[var(--gold-strong)] hover:underline"
            >
              {labels.pinEditLink}
            </Link>
          )}
        </div>
        <select
          value={featuredArticleId || ''}
          onChange={(e) => onChangeFeaturedArticle(e.target.value || null)}
          className={INPUT_CLS}
        >
          <option value="">{labels.pinAutoOption}</option>
          {isDraftOrMissing && featuredArticleId && (
            <option value={featuredArticleId}>
              {selected ? `${selected.title} ${labels.pinDraftOptionSuffix}` : labels.pinDraftOptionSuffix}
            </option>
          )}
          {publishedArticles.map((art) => (
            <option key={art.id} value={art.id}>
              {art.title}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className={LABEL_CLS}>{labels.journalCtaHrefLabel}</label>
          <input
            type="text"
            value={journalCtaHref}
            onChange={(e) => onChangeJournalHref(e.target.value)}
            placeholder="/journal"
            className={`${INPUT_CLS} font-mono`}
          />
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {PRESETS.map((route) => (
              <button
                key={`j-${route}`}
                type="button"
                onClick={() => onChangeJournalHref(route)}
                className={`rounded-md border px-2 py-0.5 font-mono text-[10px] cursor-pointer ${
                  journalCtaHref === route
                    ? 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold-strong)] font-semibold'
                    : 'border-[var(--line)] bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                {route}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className={LABEL_CLS}>{labels.bespokeCtaHrefLabel}</label>
          <input
            type="text"
            value={bespokeCtaHref}
            onChange={(e) => onChangeBespokeHref(e.target.value)}
            placeholder="/bespoke"
            className={`${INPUT_CLS} font-mono`}
          />
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {PRESETS.map((route) => (
              <button
                key={`b-${route}`}
                type="button"
                onClick={() => onChangeBespokeHref(route)}
                className={`rounded-md border px-2 py-0.5 font-mono text-[10px] cursor-pointer ${
                  bespokeCtaHref === route
                    ? 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold-strong)] font-semibold'
                    : 'border-[var(--line)] bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                {route}
              </button>
            ))}
          </div>
        </div>
      </div>

      <p className="text-[11px] text-[var(--muted)]">{labels.ctaHrefHint}</p>
    </div>
  );
}
