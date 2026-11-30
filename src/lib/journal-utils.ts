import { DEFAULT_LANGUAGE, type AppLanguage, type JournalArticle, type JournalCategory } from '../types/index.ts';
import { JOURNAL_MONTHS, formatReadingTime } from './i18n/journal-cart.ts';

/**
 * Pure helper: parse raw multiline text into an array of paragraphs.
 * Paragraphs are separated by double newline (\n\n).
 */
export function parseArticleContent(rawText: string): string[] {
  return rawText
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

/**
 * Pure helper: format an array of paragraphs into raw text joined by \n\n.
 */
export function formatArticleContentToRaw(paragraphs: string[]): string {
  return paragraphs.join('\n\n');
}

/**
 * Maps Supabase relational query output to SSOT JournalArticle domain entity.
 */
export function mapSupabaseRowToJournalArticle(row: Record<string, unknown>): JournalArticle {
  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    subtitle: row.subtitle ? String(row.subtitle) : undefined,
    excerpt: String(row.excerpt || ''),
    content: parseArticleContent(String(row.content || '')),
    coverImage: String(row.cover_image || ''),
    category: row.category as JournalCategory,
    author: String(row.author || 'Dewan Kurator Aroma FGR'),
    readingTime: String(row.reading_time || '4 min baca'),
    publishedAt: String(row.published_at || new Date().toISOString().split('T')[0]),
    isPublished: Boolean(row.is_published ?? true),
    relatedProductSlugs: Array.isArray(row.related_product_slugs)
      ? (row.related_product_slugs as string[])
      : [],
  };
}

/**
 * Formats an ISO date in localized editorial format, UTC-stable for SSR.
 */
export function formatArticleDate(iso: string, lang: AppLanguage = DEFAULT_LANGUAGE): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return `${date.getUTCDate()} ${JOURNAL_MONTHS[lang][date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

export function formatArticleReadingTime(raw: string, lang: AppLanguage = DEFAULT_LANGUAGE): string {
  return formatReadingTime(raw, lang);
}

const GUIDE_CATEGORY_PRIORITY: Record<JournalCategory, number> = {
  OLFACTIVE_GUIDE: 0,
  RITUAL: 1,
  CRAFT: 2,
  PROVENANCE: 3,
};

/**
 * Selects up to `limit` published articles prioritized for beginner olfactory education.
 */
export function selectGuideArticles(
  articles: JournalArticle[],
  limit: number = 3
): JournalArticle[] {
  if (limit <= 0) return [];
  const published = articles.filter((article) => article.isPublished !== false);
  return [...published]
    .sort((a, b) => {
      const tierDiff =
        (GUIDE_CATEGORY_PRIORITY[a.category] ?? 99) -
        (GUIDE_CATEGORY_PRIORITY[b.category] ?? 99);
      if (tierDiff !== 0) return tierDiff;
      return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
    })
    .slice(0, limit);
}
