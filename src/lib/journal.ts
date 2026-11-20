import type { JournalArticle } from '../types/index.ts';
import { MOCK_JOURNAL_ARTICLES } from './mock-journal.ts';

/**
 * Mengambil seluruh artikel jurnal wewangian yang tersedia
 */
export function getAllArticles(): JournalArticle[] {
  return [...MOCK_JOURNAL_ARTICLES].sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );
}

/**
 * Mencari artikel jurnal berdasarkan slug URL unik
 */
export function getArticleBySlug(slug: string): JournalArticle | undefined {
  return MOCK_JOURNAL_ARTICLES.find((article) => article.slug === slug);
}

const MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

/** Formats an ISO date as editorial Indonesian copy, UTC-stable for SSR. */
export function formatArticleDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}
