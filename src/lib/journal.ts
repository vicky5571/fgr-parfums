import type { JournalArticle } from '../types/index.ts';
import { MOCK_JOURNAL_ARTICLES } from './mock-journal.ts';
import { mapSupabaseRowToJournalArticle } from './journal-utils.ts';

// Re-export pure helpers
export {
  parseArticleContent,
  formatArticleContentToRaw,
  mapSupabaseRowToJournalArticle,
  formatArticleDate,
  formatArticleReadingTime,
  selectGuideArticles,
} from './journal-utils.ts';

// In-memory fallback store for offline / development environments
export let memoryJournalStore: JournalArticle[] = [...MOCK_JOURNAL_ARTICLES].map((a) => ({
  ...a,
  isPublished: a.isPublished ?? true,
}));

export function updateMemoryJournalStore(newStore: JournalArticle[]): void {
  memoryJournalStore = newStore;
}

/**
 * Synchronous local data access (mock / fallback).
 */
export function getAllArticles(options?: { includeDrafts?: boolean }): JournalArticle[] {
  const list = options?.includeDrafts
    ? memoryJournalStore
    : memoryJournalStore.filter((a) => a.isPublished !== false);

  return [...list].sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );
}

/**
 * Mencari artikel jurnal berdasarkan slug URL unik (synchronous fallback).
 */
export function getArticleBySlug(
  slug: string,
  options?: { includeDrafts?: boolean }
): JournalArticle | undefined {
  return memoryJournalStore.find((article) => {
    if (article.slug !== slug) return false;
    if (!options?.includeDrafts && article.isPublished === false) return false;
    return true;
  });
}

/**
 * Dual-Mode Data Fetcher:
 * Queries Supabase when configured, otherwise falls back seamlessly to local mock store.
 */
export async function fetchLiveArticles(options?: {
  includeDrafts?: boolean;
}): Promise<JournalArticle[]> {
  const isSupabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  if (!isSupabaseConfigured) {
    return getAllArticles(options);
  }

  try {
    const { createServerSupabaseClient } = await import('./supabase/server.ts');
    const supabase = await createServerSupabaseClient();
    let query = supabase
      .from('journal_articles')
      .select('*')
      .order('published_at', { ascending: false });

    if (!options?.includeDrafts) {
      query = query.eq('is_published', true);
    }

    const { data, error } = await query;
    if (error || !data) {
      console.warn('Supabase query failed, falling back to mock journal:', error?.message);
      return getAllArticles(options);
    }

    return (data as Record<string, unknown>[]).map(mapSupabaseRowToJournalArticle);
  } catch (err) {
    console.warn('Supabase connection error, falling back to mock journal:', err);
    return getAllArticles(options);
  }
}

/**
 * Dual-Mode Single Article Fetcher:
 * Queries Supabase by slug, otherwise falls back to local mock store.
 */
export async function fetchLiveArticleBySlug(
  slug: string,
  options?: { includeDrafts?: boolean }
): Promise<JournalArticle | undefined> {
  const isSupabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  if (!isSupabaseConfigured) {
    return getArticleBySlug(slug, options);
  }

  try {
    const { createServerSupabaseClient } = await import('./supabase/server.ts');
    const supabase = await createServerSupabaseClient();
    let query = supabase
      .from('journal_articles')
      .select('*')
      .eq('slug', slug);

    if (!options?.includeDrafts) {
      query = query.eq('is_published', true);
    }

    const { data, error } = await query.maybeSingle();
    if (error || !data) {
      return getArticleBySlug(slug, options);
    }

    return mapSupabaseRowToJournalArticle(data as Record<string, unknown>);
  } catch {
    return getArticleBySlug(slug, options);
  }
}

// Re-export mutations for backwards-compatible unified imports
export {
  mutateArticlePublishedStatus,
  saveArticleToDatabase,
  deleteArticleFromDatabase,
} from './journal-mutations.ts';
