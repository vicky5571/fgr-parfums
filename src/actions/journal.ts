'use server';

import { revalidatePath, updateTag } from 'next/cache';
import type { JournalArticle } from '../types/index.ts';
import { isSupabaseConfigured } from '../lib/supabase/env.ts';
import { resolveBackofficeActor } from '../lib/users-data.ts';
import {
  mutateArticlePublishedStatus,
  saveArticleToDatabase,
  deleteArticleFromDatabase,
} from '../lib/journal.ts';

async function ensureJournalBackofficeAccess(): Promise<string | null> {
  if (!isSupabaseConfigured()) return null;
  const actor = await resolveBackofficeActor();
  return actor ? null : 'Unauthorized backoffice session.';
}

function revalidateAllJournalPaths() {
  updateTag('journal');
  updateTag('highlights');
  updateTag('olfactory-guide');
  updateTag('editorial-teasers');
  revalidatePath('/admin/journal');
  revalidatePath('/admin/guide');
  revalidatePath('/admin/teasers');
  revalidatePath('/admin/highlights');
  revalidatePath('/journal');
  revalidatePath('/journal/[slug]', 'page');
  revalidatePath('/');
}

/**
 * Toggle status publikasi artikel jurnal secara instan.
 */
export async function toggleArticlePublishedAction(
  id: string,
  isPublished: boolean
): Promise<{ success: boolean; error?: string }> {
  const authError = await ensureJournalBackofficeAccess();
  if (authError) {
    return { success: false, error: authError };
  }
  if (!id) {
    return { success: false, error: 'Article ID wajib diisi.' };
  }

  try {
    await mutateArticlePublishedStatus(id, isPublished);
    revalidateAllJournalPaths();
    return { success: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Database error';
    return { success: false, error: msg };
  }
}

/**
 * Menyimpan artikel jurnal baru atau memperbarui yang sudah ada.
 */
export async function saveArticleAction(
  input: Partial<JournalArticle>
): Promise<{ success: boolean; data?: JournalArticle; error?: string }> {
  const authError = await ensureJournalBackofficeAccess();
  if (authError) {
    return { success: false, error: authError };
  }
  if (!input.title || !input.excerpt || !input.category) {
    return { success: false, error: 'Judul, ringkasan, dan kategori artikel wajib diisi.' };
  }

  try {
    const result = await saveArticleToDatabase(input);
    if (result.success) {
      revalidateAllJournalPaths();
    }
    return result;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Database error';
    return { success: false, error: msg };
  }
}

/**
 * Menghapus artikel jurnal dari database.
 */
export async function deleteArticleAction(
  id: string
): Promise<{ success: boolean; error?: string }> {
  const authError = await ensureJournalBackofficeAccess();
  if (authError) {
    return { success: false, error: authError };
  }
  if (!id) {
    return { success: false, error: 'Article ID wajib diisi.' };
  }

  try {
    const result = await deleteArticleFromDatabase(id);
    if (result.success) {
      revalidateAllJournalPaths();
    }
    return result;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Database error';
    return { success: false, error: msg };
  }
}
