import type {
  AppLanguage,
  JournalArticle,
  OlfactoryGuideConfig,
  OlfactoryGuideLocaleCopy,
  OlfactoryGuideSlotNumber,
} from '../types/index.ts';
import { DEFAULT_GUIDE_SEED_SLUGS } from './guide-defaults.ts';
import { cloneGuideConfig } from './guide-validation.ts';
import { HOME_DICTIONARY } from './i18n/home.ts';
import { selectGuideArticles } from './journal-utils.ts';

/**
 * Option A Visibility Contract:
 * - Unmigrated/default fallback delegates cleanly to selectGuideArticles(articles, 3).
 * - Configured mode returns only non-null slots resolving to published articles in exact 01..03 order (no backfill).
 */
export function resolveGuideShowcaseArticles(params: {
  config: OlfactoryGuideConfig;
  articles: ReadonlyArray<JournalArticle>;
  fromFallback?: boolean;
}): JournalArticle[] {
  if (params.fromFallback) {
    return selectGuideArticles([...params.articles], 3);
  }

  const articleMap = new Map(params.articles.map((a) => [a.id, a]));
  const slotIds = [
    params.config.slot1ArticleId,
    params.config.slot2ArticleId,
    params.config.slot3ArticleId,
  ];
  const seen = new Set<string>();
  const resolved: JournalArticle[] = [];

  for (const id of slotIds) {
    if (!id || seen.has(id)) continue;
    const article = articleMap.get(id);
    if (!article || article.isPublished === false) continue;
    seen.add(id);
    resolved.push(article);
  }

  return resolved;
}

export function resolveGuideCopy(
  config: OlfactoryGuideConfig,
  language: AppLanguage
): OlfactoryGuideLocaleCopy {
  const saved = config.locales[language];
  const fallback = HOME_DICTIONARY[language].guide;
  return {
    eyebrow: saved.eyebrow.trim() || fallback.eyebrow,
    heading: saved.heading.trim() || fallback.heading,
    body: saved.body.trim() || fallback.body,
    ctaLabel: saved.ctaLabel.trim() || fallback.cta,
  };
}

export function buildGuideSlotBadgeMap(
  config: OlfactoryGuideConfig
): Map<string, OlfactoryGuideSlotNumber> {
  const map = new Map<string, OlfactoryGuideSlotNumber>();
  const slots: ReadonlyArray<[string | null, OlfactoryGuideSlotNumber]> = [
    [config.slot1ArticleId, 1],
    [config.slot2ArticleId, 2],
    [config.slot3ArticleId, 3],
  ];
  for (const [articleId, slotNum] of slots) {
    if (articleId && !map.has(articleId)) {
      map.set(articleId, slotNum);
    }
  }
  return map;
}

export function remapFallbackGuideSlotsToEntities(
  config: OlfactoryGuideConfig,
  articles: ReadonlyArray<JournalArticle>
): OlfactoryGuideConfig {
  const bySlug = new Map(articles.map((a) => [a.slug, a]));
  const resolveSlugId = (slug: string) => bySlug.get(slug)?.id ?? null;
  return {
    ...cloneGuideConfig(config),
    slot1ArticleId: resolveSlugId(DEFAULT_GUIDE_SEED_SLUGS[0]),
    slot2ArticleId: resolveSlugId(DEFAULT_GUIDE_SEED_SLUGS[1]),
    slot3ArticleId: resolveSlugId(DEFAULT_GUIDE_SEED_SLUGS[2]),
  };
}
