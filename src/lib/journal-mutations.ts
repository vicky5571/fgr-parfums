import type { JournalArticle } from '../types/index.ts';
import {
  parseArticleContent,
  formatArticleContentToRaw,
} from './journal-utils.ts';
import {
  memoryJournalStore,
  updateMemoryJournalStore,
} from './journal.ts';
import { createAdminClient, isSupabaseAdminConfigured } from './supabase/admin.ts';
import { isSupabaseConfigured } from './supabase/env.ts';
import { resolveDatabaseUuid } from './supabase/ids.ts';

const JOURNAL_REFERENCE_LINKS: ReadonlyArray<{ table: string; column: string }> = [
  { table: 'highlight_slots', column: 'journal_id' },
  { table: 'editorial_teasers_settings', column: 'featured_article_id' },
  { table: 'olfactory_guide_settings', column: 'slot_1_article_id' },
  { table: 'olfactory_guide_settings', column: 'slot_2_article_id' },
  { table: 'olfactory_guide_settings', column: 'slot_3_article_id' },
];

function isMissingRelationError(error: { code?: string | null } | null): boolean {
  return Boolean(error && (error.code === '42P01' || error.code === 'PGRST205'));
}

async function getJournalWriteClient() {
  if (isSupabaseAdminConfigured()) return createAdminClient();
  const { createServerSupabaseClient } = await import('./supabase/server.ts');
  return createServerSupabaseClient();
}

/**
 * Toggle status publikasi artikel jurnal.
 */
export async function mutateArticlePublishedStatus(
  id: string,
  isPublished: boolean
): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await getJournalWriteClient();
    const { data, error } = await supabase
      .from('journal_articles')
      .update({ is_published: isPublished, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select('id');

    if (error) throw new Error(error.message);
    if (!data || data.length === 0) {
      throw new Error('Artikel tidak ditemukan atau gagal diperbarui di database.');
    }
  }

  // Memory fallback
  const found = memoryJournalStore.find((a) => a.id === id || a.slug === id);
  if (found) {
    found.isPublished = isPublished;
  } else if (!isSupabaseConfigured()) {
    throw new Error('Artikel tidak ditemukan.');
  }
}

/**
 * Menyimpan artikel baru atau memperbarui artikel yang ada.
 */
export async function saveArticleToDatabase(
  input: Partial<JournalArticle>
): Promise<{ success: boolean; data?: JournalArticle; error?: string }> {
  if (!input.title || !input.excerpt || !input.category) {
    return { success: false, error: 'Judul, ringkasan, dan kategori artikel wajib diisi.' };
  }

  const slug =
    input.slug ||
    input.title
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

  const supabaseReady = isSupabaseConfigured();
  const id = resolveDatabaseUuid(input.id, supabaseReady, `art-${slug}-${Date.now()}`);
  const now = new Date().toISOString();
  const rawContent = Array.isArray(input.content)
    ? formatArticleContentToRaw(input.content)
    : String(input.content || '');

  const articleToSave: JournalArticle = {
    id,
    slug,
    title: input.title,
    subtitle: input.subtitle,
    excerpt: input.excerpt,
    content: parseArticleContent(rawContent),
    coverImage: input.coverImage || '/images/products/sello-cendana-01.webp',
    category: input.category,
    author: input.author || 'Dewan Kurator Aroma FGR',
    readingTime: input.readingTime || '4 min baca',
    publishedAt: input.publishedAt || now.split('T')[0],
    isPublished: input.isPublished ?? true,
    relatedProductSlugs: input.relatedProductSlugs || [],
  };

  if (supabaseReady) {
    try {
      const supabase = await getJournalWriteClient();
      const row = {
        id,
        slug,
        title: articleToSave.title,
        subtitle: articleToSave.subtitle || null,
        excerpt: articleToSave.excerpt,
        content: rawContent,
        cover_image: articleToSave.coverImage,
        category: articleToSave.category,
        author: articleToSave.author,
        reading_time: articleToSave.readingTime,
        published_at: articleToSave.publishedAt,
        is_published: articleToSave.isPublished,
        related_product_slugs: articleToSave.relatedProductSlugs,
        updated_at: now,
      };

      const { error } = await supabase.from('journal_articles').upsert(row, { onConflict: 'id' });
      if (error) {
        if (error.code === '23505') {
          return { success: false, error: 'Slug sudah digunakan, gunakan variasi slug lain.' };
        }
        return { success: false, error: error.message };
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Database error';
      return { success: false, error: msg };
    }
  }

  // Memory fallback update
  const existingIndex = memoryJournalStore.findIndex((a) => a.id === id || a.slug === slug);
  if (existingIndex >= 0) {
    memoryJournalStore[existingIndex] = articleToSave;
  } else {
    memoryJournalStore.unshift(articleToSave);
  }

  return { success: true, data: articleToSave };
}

async function unlinkJournalReferences(
  supabase: Awaited<ReturnType<typeof getJournalWriteClient>>,
  id: string
): Promise<string | null> {
  for (const { table, column } of JOURNAL_REFERENCE_LINKS) {
    const { error } = await supabase
      .from(table)
      .update({ [column]: null })
      .eq(column, id);
    if (error && !isMissingRelationError(error)) return error.message;
  }
  return null;
}

/**
 * Menghapus artikel dari database (atau memory fallback).
 */
export async function deleteArticleFromDatabase(
  id: string
): Promise<{ success: boolean; error?: string }> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await getJournalWriteClient();
      const unlinkError = await unlinkJournalReferences(supabase, id);
      if (unlinkError) return { success: false, error: unlinkError };

      const { data, error } = await supabase
        .from('journal_articles')
        .delete()
        .eq('id', id)
        .select('id');
      if (error) return { success: false, error: error.message };
      if (!data || data.length === 0) {
        return {
          success: false,
          error: 'Artikel tidak ditemukan atau gagal dihapus dari database.',
        };
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Database error';
      return { success: false, error: msg };
    }
  }

  const existsInMemory = memoryJournalStore.some((a) => a.id === id || a.slug === id);
  if (!existsInMemory && !isSupabaseConfigured()) {
    return { success: false, error: 'Artikel tidak ditemukan.' };
  }

  updateMemoryJournalStore(memoryJournalStore.filter((a) => a.id !== id && a.slug !== id));
  return { success: true };
}
