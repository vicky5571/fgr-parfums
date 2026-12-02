import type { EditorialTeasersConfig, EditorialTeasersLocaleCopy } from '../types/index.ts';
import { HOME_DICTIONARY } from './i18n/home.ts';

export function buildTeasersLocaleDefault(lang: 'en' | 'id'): EditorialTeasersLocaleCopy {
  const src = HOME_DICTIONARY[lang].teasers;
  return {
    journal: {
      eyebrow: src.journalEyebrow,
      fallbackTitle: src.journalFallbackTitle,
      fallbackExcerpt: src.journalFallbackExcerpt,
      ctaLabel: src.journalCta,
    },
    bespoke: {
      eyebrow: src.bespokeEyebrow,
      title: src.bespokeTitle,
      body: src.bespokeBody,
      ctaLabel: src.bespokeCta,
    },
  };
}

export function buildDefaultEditorialTeasersConfig(): EditorialTeasersConfig {
  return {
    featuredArticleId: null,
    journalCtaHref: '/journal',
    bespokeCtaHref: '/bespoke',
    locales: {
      en: buildTeasersLocaleDefault('en'),
      id: buildTeasersLocaleDefault('id'),
    },
  };
}
