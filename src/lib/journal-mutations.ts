import type { JournalArticle } from '../types/index.ts';
import {
  parseArticleContent,
  formatArticleContentToRaw,
} from './journal-utils.ts';
import {
  memoryJournalStore,
  updateMemoryJournalStore,
} from './journal.ts';

/**
 * Toggle status publikasi artikel jurnal.
 */
export async function mutateArticlePublishedStatus(
  id: string,
  isPublished: boolean
): Promise<void> {
  const isSupabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  if (isSupabaseConfigured) {
    const { createServerSupabaseClient } = await import('./supabase/server.ts');
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase
      .from('journal_articles')
      .update({ is_published: isPublished, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (error) throw new Error(error.message);
  }

  // Memory fallback
  const found = memoryJournalStore.find((a) => a.id === id || a.slug === id);
  if (found) {
    found.isPublished = isPublished;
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

  const id = input.id || `art-${slug}-${Date.now()}`;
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
    coverImage: input.coverImage || '/images/products/sello-cendana-01.jpeg',
    category: input.category,
    author: input.author || 'Dewan Kurator Aroma FRG',
    readingTime: input.readingTime || '4 min baca',
    publishedAt: input.publishedAt || now.split('T')[0],
    isPublished: input.isPublished ?? true,
    relatedProductSlugs: input.relatedProductSlugs || [],
  };

  const isSupabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  if (isSupabaseConfigured) {
    try {
      const { createServerSupabaseClient } = await import('./supabase/server.ts');
      const supabase = await createServerSupabaseClient();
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

/**
 * Menghapus artikel dari database (atau memory fallback).
 */
export async function deleteArticleFromDatabase(
  id: string
): Promise<{ success: boolean; error?: string }> {
  const isSupabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  if (isSupabaseConfigured) {
    try {
      const { createServerSupabaseClient } = await import('./supabase/server.ts');
      const supabase = await createServerSupabaseClient();
      const { error } = await supabase.from('journal_articles').delete().eq('id', id);
      if (error) return { success: false, error: error.message };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Database error';
      return { success: false, error: msg };
    }
  }

  updateMemoryJournalStore(memoryJournalStore.filter((a) => a.id !== id && a.slug !== id));
  return { success: true };
}
