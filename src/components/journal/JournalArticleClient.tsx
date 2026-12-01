'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { Gender, JournalArticle, Product } from '../../types/index.ts';
import { formatArticleDate, formatArticleReadingTime } from '../../lib/journal-utils.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';
import { AdminQuickEditButton } from '../common/AdminQuickEditButton.tsx';

interface JournalArticleClientProps {
  article: JournalArticle;
  relatedProducts: Product[];
}

export function JournalArticleClient({
  article,
  relatedProducts,
}: JournalArticleClientProps) {
  const { lang, t } = useLanguage();
  const j = t.journalCart.journal;
  const genders = t.common.gender;
  const categoryLabel = j.categories[article.category] ?? article.category.replace(/_/g, ' ');

  return (
    <main className="w-full pb-24">
      {/* Article Breadcrumb & Header */}
      <article className="page-container py-12 sm:py-16 max-w-3xl">
        <nav className="mb-8 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
          <Link href="/" className="hover:text-[var(--ink)] transition-colors">
            {j.breadcrumbHome}
          </Link>
          <span>/</span>
          <Link href="/journal" className="hover:text-[var(--ink)] transition-colors">
            {j.breadcrumbJournal}
          </Link>
          <span>/</span>
          <span className="text-[var(--accent)] font-medium">{categoryLabel}</span>
        </nav>

        <header className="mb-12 border-b border-[var(--line)] pb-8">
          <div className="flex items-start justify-between gap-4">
            <h1 className="min-w-0 font-serif type-section-display font-normal leading-[1.1] tracking-tight text-[var(--ink)]">
              {article.title}
            </h1>
            <AdminQuickEditButton
              href={`/admin/journal/${article.id}/edit`}
              ariaLabel={j.editArticleAria(article.title)}
              variant="section"
            />
          </div>
          {article.subtitle && (
            <p className="mt-4 font-serif italic text-lg sm:text-xl text-[var(--muted)] font-normal">
              {article.subtitle}
            </p>
          )}
          <div className="mt-6 flex flex-wrap items-center gap-4 text-xs font-mono text-[var(--muted)]">
            <span>{j.byAuthor(article.author)}</span>
            <span>·</span>
            <span>{formatArticleReadingTime(article.readingTime, lang)}</span>
            <span>·</span>
            <span>{j.publishedAt(formatArticleDate(article.publishedAt, lang))}</span>
          </div>
        </header>

        <div className="relative mb-12 aspect-16/9 overflow-hidden">
          <Image
            src={article.coverImage}
            alt={article.title}
            fill
            priority
            sizes="(max-width: 768px) 100vw, 768px"
            className="object-cover"
          />
        </div>

        {/* Article Prose Content with Drop Cap */}
        <div className="prose prose-neutral dark:prose-invert max-w-none">
          {article.content.map((paragraph, index) => (
            <p
              key={index}
              className={`font-sans text-base sm:text-lg text-[var(--ink)]/90 leading-relaxed font-light mb-6 ${
                index === 0
                  ? 'first-letter:text-5xl first-letter:font-serif first-letter:float-left first-letter:mr-3 first-letter:text-[var(--accent)]'
                  : ''
              }`}
            >
              {paragraph}
            </p>
          ))}
        </div>

        {/* Related Perfumes Spotlight Banner */}
        {relatedProducts.length > 0 && (
          <div className="mt-16 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-8">
            <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-[var(--accent)] font-medium block mb-4">
              {j.relatedPerfumes}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {relatedProducts.map((p) => (
                <Link
                  key={p.id}
                  href={`/products/${p.slug}`}
                  className="flex items-center justify-between p-4 rounded-xl border border-[var(--line)] bg-[var(--bg)] hover:border-[var(--accent)]/50 transition group"
                >
                  <div>
                    <h4 className="font-serif text-base text-[var(--ink)] group-hover:text-[var(--accent)] transition-colors">
                      {p.name}
                    </h4>
                    <p className="font-mono text-[10px] uppercase text-[var(--muted)]">
                      {genders[(p.gender || p.category || 'UNISEX') as Gender] ?? p.category}
                    </p>
                  </div>
                  <span className="font-sans text-xs font-medium text-[var(--accent)] group-hover:underline">
                    {j.exploreCta} →
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Back to Journal Link */}
        <div className="mt-12 text-center">
          <Link
            href="/journal"
            className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[var(--muted)] hover:text-[var(--ink)] transition"
          >
            ← {j.backToAll}
          </Link>
        </div>
      </article>
    </main>
  );
}
