import type { JournalArticle, JournalCategory } from '../types/index.ts';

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
    author: String(row.author || 'Dewan Kurator Aroma FRG'),
    readingTime: String(row.reading_time || '4 min baca'),
    publishedAt: String(row.published_at || new Date().toISOString().split('T')[0]),
    isPublished: Boolean(row.is_published ?? true),
    relatedProductSlugs: Array.isArray(row.related_product_slugs)
      ? (row.related_product_slugs as string[])
      : [],
  };
}

const MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

/**
 * Formats an ISO date as editorial Indonesian copy, UTC-stable for SSR.
 */
export function formatArticleDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}
