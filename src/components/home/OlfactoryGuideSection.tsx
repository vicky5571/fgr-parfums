'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import type { JournalArticle, OlfactoryGuideConfig, OlfactoryGuideLocaleCopy } from '../../types/index.ts';
import { resolveGuideCopy } from '../../lib/guide-resolver.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';
import { AdminQuickEditButton } from '../common/AdminQuickEditButton.tsx';

interface OlfactoryGuideSectionProps {
  articles: JournalArticle[];
  config?: OlfactoryGuideConfig;
  hideQuickEdit?: boolean;
}

export function OlfactoryGuideSection({
  articles,
  config,
  hideQuickEdit = false,
}: OlfactoryGuideSectionProps) {
  const { lang, t } = useLanguage();
  const guide = t.home.guide;

  if (articles.length === 0) return null;

  const guideCopy: OlfactoryGuideLocaleCopy = config
    ? resolveGuideCopy(config, lang)
    : {
        eyebrow: guide.eyebrow,
        heading: guide.heading,
        body: guide.body,
        ctaLabel: guide.cta,
      };
  const ctaHref = config?.ctaHref || '/journal';

  return (
    <section
      aria-labelledby="olfactory-guide-heading"
      className="pt-16 pb-4 sm:pt-20 sm:pb-6 [content-visibility:auto] [contain-intrinsic-block-size:auto_460px]"
    >
      <div className="page-container">
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-7 sm:p-12 lg:p-14 transition-colors">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Column: Brand Emblem, Headline & Journal CTA */}
            <div className="lg:col-span-5">
              <div
                aria-hidden="true"
                className="relative mb-5 h-12 w-12 overflow-hidden rounded-xl border border-[var(--line)] transition-colors"
              >
                <Image
                  src="/images/brand/fgr-logo.webp"
                  alt=""
                  fill
                  sizes="48px"
                  className="object-cover object-[50%_52%] scale-[1.5]"
                />
              </div>

              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <span className="block font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--accent)]">
                    {guideCopy.eyebrow}
                  </span>

                  <h2
                    id="olfactory-guide-heading"
                    className="mt-3 font-serif text-3xl font-normal leading-[1.1] tracking-tight text-[var(--ink)] sm:text-4xl lg:text-[42px]"
                  >
                    {guideCopy.heading}
                  </h2>
                </div>
                {!hideQuickEdit && (
                  <AdminQuickEditButton
                    href="/admin/guide"
                    ariaLabel={guide.editSectionAria}
                    variant="section"
                    tone="surface"
                  />
                )}
              </div>

              <p className="mt-4 font-sans text-xs font-light leading-relaxed text-[var(--muted)] sm:text-sm">
                {guideCopy.body}
              </p>

              <div className="mt-7">
                <Link
                  href={ctaHref}
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--ink)] px-6 py-3 font-sans text-xs font-semibold tracking-wide text-[var(--bg)] transition-transform hover:scale-[1.02] motion-reduce:transform-none motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                >
                  {guideCopy.ctaLabel}
                </Link>
              </div>
            </div>

            {/* Right Column: Indexed 01-03 Curriculum Links */}
            <div className="lg:col-span-7">
              <ol className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
                {articles.map((article, index) => {
                  const numberLabel = String(index + 1).padStart(2, '0');
                  return (
                    <li key={article.id}>
                      <Link
                        href={`/journal/${article.slug}`}
                        className="group flex items-center justify-between gap-4 px-2 py-5 transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--accent)]"
                      >
                        <div className="flex min-w-0 items-baseline gap-5">
                          <span className="shrink-0 font-mono text-xs tracking-wider text-[var(--accent)]">
                            {numberLabel}
                          </span>
                          <div className="min-w-0">
                            <span className="block font-serif text-lg leading-snug text-[var(--ink)] sm:text-xl">
                              {article.title}
                            </span>
                            <span className="mt-1 block font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                              {guide.categories[article.category] ?? article.category.replace(/_/g, ' ')}
                            </span>
                          </div>
                        </div>
                        <span
                          className="shrink-0 font-mono text-sm text-[var(--accent)] opacity-45 transition-all group-hover:translate-x-0.5 group-hover:opacity-100 motion-reduce:transform-none motion-reduce:transition-none"
                          aria-hidden="true"
                        >
                          &#8599;
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
