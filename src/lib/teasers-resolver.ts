import type {
  AppLanguage,
  EditorialTeasersConfig,
  EditorialTeasersLocaleCopy,
  JournalArticle,
} from '../types/index.ts';
import { buildTeasersLocaleDefault } from './teasers-defaults.ts';

/**
 * Resolves the featured article displayed on the Journal teaser card:
 * - Pinned Published article when `featuredArticleId` matches an active published essay
 * - Graceful fallback to newest published article (`published[0]`) on `Auto Latest`, Draft pin, or fallback mode
 */
export function resolveTeaserJournalArticle(params: {
  config?: EditorialTeasersConfig;
  articles: ReadonlyArray<JournalArticle>;
  fromFallback?: boolean;
}): JournalArticle | undefined {
  const published = params.articles.filter((a) => a.isPublished !== false);
  if (published.length === 0) return undefined;

  if (!params.fromFallback && params.config?.featuredArticleId) {
    const pinned = published.find((a) => a.id === params.config?.featuredArticleId);
    if (pinned) return pinned;
  }

  return published[0];
}

/** Resolves bilingual teaser card strings with per-field fallback to static HOME_DICTIONARY defaults. */
export function resolveTeasersCopy(
  config: EditorialTeasersConfig | undefined,
  lang: AppLanguage
): EditorialTeasersLocaleCopy {
  const fallback = buildTeasersLocaleDefault(lang);
  const custom = config?.locales?.[lang];
  if (!custom) return fallback;

  return {
    journal: {
      eyebrow: custom.journal.eyebrow.trim() || fallback.journal.eyebrow,
      fallbackTitle: custom.journal.fallbackTitle.trim() || fallback.journal.fallbackTitle,
      fallbackExcerpt: custom.journal.fallbackExcerpt.trim() || fallback.journal.fallbackExcerpt,
      ctaLabel: custom.journal.ctaLabel.trim() || fallback.journal.ctaLabel,
    },
    bespoke: {
      eyebrow: custom.bespoke.eyebrow.trim() || fallback.bespoke.eyebrow,
      title: custom.bespoke.title.trim() || fallback.bespoke.title,
      body: custom.bespoke.body.trim() || fallback.bespoke.body,
      ctaLabel: custom.bespoke.ctaLabel.trim() || fallback.bespoke.ctaLabel,
    },
  };
}
