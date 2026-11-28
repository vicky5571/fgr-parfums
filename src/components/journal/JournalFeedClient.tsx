'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { JournalArticle } from '../../types/index.ts';
import { formatArticleDate, formatArticleReadingTime } from '../../lib/journal-utils.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';

interface JournalFeedClientProps {
  articles: JournalArticle[];
}

export function JournalFeedClient({ articles }: JournalFeedClientProps) {
  const { lang, t } = useLanguage();
  const j = t.journalCart.journal;

  const featuredArticle = articles[0];
  const secondaryArticles = articles.slice(1);

  const getCategoryLabel = (category: JournalArticle['category']) =>
    j.categories[category] ?? category.replace(/_/g, ' ');

  return (
    <main className="w-full pb-24">
      <section className="border-b border-[var(--line)] py-14 sm:py-20">
        <div className="page-container">
          <div className="mb-6 flex items-center gap-4">
            <span className="h-px w-10 bg-[var(--accent)]" />
            <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-[var(--accent)]">
              {j.eyebrow}
            </span>
          </div>
          <h1 className="font-serif text-5xl font-normal tracking-tight sm:text-6xl lg:text-7xl">
            {j.title}
          </h1>
          <p className="mt-5 max-w-xl font-sans text-sm sm:text-base font-light leading-relaxed text-[var(--muted)]">
            {j.subtitle}
          </p>
        </div>
      </section>

      {/* Featured essay */}
      {featuredArticle && (
        <section className="py-14 sm:py-20">
          <div className="page-container">
            <Link
              href={`/journal/${featuredArticle.slug}`}
              className="group grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center"
            >
              <div className="relative aspect-16/10 overflow-hidden lg:col-span-7">
                <Image
                  src={featuredArticle.coverImage}
                  alt={featuredArticle.title}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                />
              </div>

              <div className="lg:col-span-5">
                <div className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                  <span className="text-[var(--accent)]">
                    {getCategoryLabel(featuredArticle.category)}
                  </span>
                  <span>·</span>
                  <span>{formatArticleDate(featuredArticle.publishedAt, lang)}</span>
                </div>
                <h2 className="mt-4 font-serif text-3xl font-normal leading-tight sm:text-4xl">
                  {featuredArticle.title}
                </h2>
                {featuredArticle.subtitle && (
                  <p className="mt-3 font-serif text-base italic text-[var(--muted)]">
                    {featuredArticle.subtitle}
                  </p>
                )}
                <p className="mt-5 font-sans text-xs sm:text-sm font-light leading-relaxed text-[var(--muted)] line-clamp-4">
                  {featuredArticle.excerpt}
                </p>
                <span className="mt-7 inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--accent)] group-hover:underline">
                  {j.readEssay} <span aria-hidden="true">↗</span>
                </span>
              </div>
            </Link>
          </div>
        </section>
      )}

      {/* Archive list */}
      <section className="pb-10">
        <div className="page-container">
          <div className="flex items-center justify-between border-b border-[var(--line)] pb-4">
            <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-[var(--muted)]">
              {j.moreArchive}
            </span>
            <span className="font-mono text-[10px] text-[var(--muted)]">
              {j.essayCount(secondaryArticles.length)}
            </span>
          </div>

          {secondaryArticles.map((article) => (
            <Link
              key={article.id}
              href={`/journal/${article.slug}`}
              className="group grid grid-cols-1 gap-5 border-b border-[var(--line)] py-8 sm:grid-cols-12 sm:items-center"
            >
              <div className="relative aspect-16/10 overflow-hidden sm:col-span-4">
                <Image
                  src={article.coverImage}
                  alt={article.title}
                  fill
                  sizes="(max-width: 640px) 100vw, 30vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                />
              </div>

              <div className="sm:col-span-8">
                <div className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                  <span className="text-[var(--accent)]">{getCategoryLabel(article.category)}</span>
                  <span>·</span>
                  <span>{formatArticleDate(article.publishedAt, lang)}</span>
                  <span>·</span>
                  <span>{formatArticleReadingTime(article.readingTime, lang)}</span>
                </div>
                <h3 className="mt-3 font-serif text-2xl font-normal leading-snug group-hover:text-[var(--accent)] sm:text-3xl">
                  {article.title}
                </h3>
                <p className="mt-3 font-sans text-xs sm:text-sm font-light leading-relaxed text-[var(--muted)] line-clamp-2">
                  {article.excerpt}
                </p>
                <span className="mt-5 inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--accent)] group-hover:underline">
                  {j.readEssay} <span aria-hidden="true">↗</span>
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
