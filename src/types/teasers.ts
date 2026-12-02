import type { AppLanguage } from './index.ts';

export interface EditorialTeaserJournalLocaleCopy {
  eyebrow: string;
  fallbackTitle: string;
  fallbackExcerpt: string;
  ctaLabel: string;
}

export interface EditorialTeaserBespokeLocaleCopy {
  eyebrow: string;
  title: string;
  body: string;
  ctaLabel: string;
}

export interface EditorialTeasersLocaleCopy {
  journal: EditorialTeaserJournalLocaleCopy;
  bespoke: EditorialTeaserBespokeLocaleCopy;
}

export interface EditorialTeasersConfig {
  featuredArticleId: string | null;
  journalCtaHref: string;
  bespokeCtaHref: string;
  locales: Record<AppLanguage, EditorialTeasersLocaleCopy>;
  updatedAt?: string;
}

export type EditorialTeasersUpdateInput = Omit<EditorialTeasersConfig, 'updatedAt'>;

export interface EditorialTeasersSaveResult {
  success: boolean;
  data?: EditorialTeasersConfig;
  error?: string;
}

export type EditorialTeaserSectionSide = 'journal' | 'bespoke';

export interface EditorialTeasersTranslateInput {
  from: AppLanguage;
  to: AppLanguage;
  copy: EditorialTeasersLocaleCopy;
  section?: EditorialTeaserSectionSide;
}

export interface EditorialTeasersTranslateResult {
  success: boolean;
  translated?: EditorialTeasersLocaleCopy;
  rateLimited?: boolean;
  error?: string;
}

export interface EditorialTeasersLoadResult {
  config: EditorialTeasersConfig;
  fromFallback: boolean;
  migrationMissing: boolean;
}
