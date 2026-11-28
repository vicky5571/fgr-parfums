'use client';

import React from 'react';
import Link from 'next/link';
import { useLanguage } from '../../lib/i18n/language-context.ts';
import type { AdminPageSection } from '../../lib/i18n/admin.ts';

interface AdminPageHeaderProps {
  section: AdminPageSection;
  entityLabel?: string;
  ctaHref?: string;
  breadcrumbParentHref?: string;
  variant?: 'section' | 'form' | 'auth';
}

export function AdminPageHeader({
  section,
  entityLabel,
  ctaHref,
  breadcrumbParentHref,
  variant = 'section',
}: AdminPageHeaderProps) {
  const { t } = useLanguage();
  const spec = t.admin.pages[section];

  if (variant === 'auth') {
    return (
      <div className="text-center mb-8">
        {spec.badge && (
          <span className="inline-block rounded-full bg-[var(--gold-soft)] px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-[var(--gold-strong)] border border-[var(--gold-border)] mb-3">
            {spec.badge}
          </span>
        )}
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[var(--ink)]">
          {spec.title}
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-[var(--muted)]">{spec.subtitle}</p>
      </div>
    );
  }

  if (variant === 'form') {
    const isEdit = section === 'editProduct' || section === 'editJournal';
    const crumbSuffix = isEdit && section === 'editProduct' && entityLabel ? ` ${entityLabel}` : '';
    const titleText =
      section === 'editProduct' && entityLabel ? `${spec.title} ${entityLabel}` : spec.title;
    const subtitleText =
      section === 'editJournal' && entityLabel ? `${spec.subtitle} "${entityLabel}".` : spec.subtitle;

    return (
      <>
        {spec.breadcrumbParent && breadcrumbParentHref && (
          <div className="flex items-center gap-3 text-xs font-mono text-[var(--muted)]">
            <Link href={breadcrumbParentHref} className="hover:text-[var(--gold)] transition-colors">
              {spec.breadcrumbParent}
            </Link>
            <span>/</span>
            <span className="text-[var(--gold)] font-medium">
              {spec.breadcrumbCurrent}
              {crumbSuffix}
            </span>
          </div>
        )}
        <div className="border-b border-[var(--line)] pb-4">
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[var(--ink)]">{titleText}</h1>
          <p className="mt-1 text-xs sm:text-sm text-[var(--muted)]">{subtitleText}</p>
        </div>
      </>
    );
  }

  if (spec.ctaLabel && ctaHref) {
    return (
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--line)] pb-6">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[var(--ink)]">{spec.title}</h1>
          <p className="mt-1 text-xs sm:text-sm text-[var(--muted)]">{spec.subtitle}</p>
        </div>
        <Link
          href={ctaHref}
          className="inline-flex items-center justify-center rounded-xl bg-[var(--gold)] px-5 py-2.5 text-xs sm:text-sm font-semibold text-[var(--gold-ink)] transition hover:bg-[var(--gold-strong)]"
        >
          {spec.ctaLabel}
        </Link>
      </div>
    );
  }

  return (
    <div className="border-b border-[var(--line)] pb-6">
      <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[var(--ink)]">{spec.title}</h1>
      <p className="mt-1 text-xs sm:text-sm text-[var(--muted)]">{spec.subtitle}</p>
    </div>
  );
}
