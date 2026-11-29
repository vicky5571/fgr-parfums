import type { JournalArticle } from '../types/index.ts';
import { MOCK_JOURNAL_ARTICLES } from './mock-journal.ts';
import { mapSupabaseRowToJournalArticle } from './journal-utils.ts';
import { isSupabaseConfigured } from './supabase/env.ts';
import { isValidUuid } from './supabase/ids.ts';
import { createPublicSupabaseClient } from './supabase/public.ts';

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
  if (!isSupabaseConfigured()) {
    return getAllArticles(options);
  }

  const serverMod = options?.includeDrafts ? await import('./supabase/server.ts') : null;
  try {
    const supabase = serverMod
      ? await serverMod.createServerSupabaseClient()
      : createPublicSupabaseClient();
    let query = supabase
      .from('journal_articles')
      .select('*')
      .order('published_at', { ascending: false });

    if (!options?.includeDrafts) {
      query = query.eq('is_published', true);
    }

    const { data, error } = await query;
    if (error || !data) {
      console.warn('Supabase query failed:', error?.message);
      return options?.includeDrafts ? [] : getAllArticles(options);
    }

    return (data as Record<string, unknown>[]).map(mapSupabaseRowToJournalArticle);
  } catch (err) {
    serverMod?.rethrowNextError(err);
    console.warn('Supabase connection error:', err);
    return options?.includeDrafts ? [] : getAllArticles(options);
  }
}

/**
 * Dual-Mode Single Article Fetcher by UUID id or URL slug.
 */
export async function fetchLiveArticleBySlugOrId(
  identifier: string,
  options?: { includeDrafts?: boolean }
): Promise<JournalArticle | undefined> {
  if (!isSupabaseConfigured()) {
    return memoryJournalStore.find((article) => {
      if (article.slug !== identifier && article.id !== identifier) return false;
      if (!options?.includeDrafts && article.isPublished === false) return false;
      return true;
    });
  }

  const serverMod = options?.includeDrafts ? await import('./supabase/server.ts') : null;
  try {
    const supabase = serverMod
      ? await serverMod.createServerSupabaseClient()
      : createPublicSupabaseClient();
    let query = supabase.from('journal_articles').select('*');
    query = isValidUuid(identifier)
      ? query.eq('id', identifier.trim())
      : query.eq('slug', identifier);

    if (!options?.includeDrafts) {
      query = query.eq('is_published', true);
    }

    const { data, error } = await query.maybeSingle();
    if (error) {
      return options?.includeDrafts ? undefined : getArticleBySlug(identifier, options);
    }
    if (!data) return undefined;

    return mapSupabaseRowToJournalArticle(data as Record<string, unknown>);
  } catch (err) {
    serverMod?.rethrowNextError(err);
    return options?.includeDrafts ? undefined : getArticleBySlug(identifier, options);
  }
}

/**
 * Dual-Mode Single Article Fetcher by slug (backwards-compatible wrapper).
 */
export async function fetchLiveArticleBySlug(
  slug: string,
  options?: { includeDrafts?: boolean }
): Promise<JournalArticle | undefined> {
  return fetchLiveArticleBySlugOrId(slug, options);
}

// Re-export mutations for backwards-compatible unified imports
export {
  mutateArticlePublishedStatus,
  saveArticleToDatabase,
  deleteArticleFromDatabase,
} from './journal-mutations.ts';
