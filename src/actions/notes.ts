'use server';

import { revalidatePath, updateTag } from 'next/cache';
import type { FragranceNote } from '../types/index.ts';
import {
  saveNoteToDatabase,
  deleteNoteFromDatabase,
} from '../lib/notes-data.ts';

function revalidateAllNotePaths() {
  updateTag('notes');
  updateTag('products');
  revalidatePath('/admin/notes');
  revalidatePath('/admin/products/new');
  revalidatePath('/admin/products/[id]/edit', 'page');
  revalidatePath('/catalog');
  revalidatePath('/bespoke');
  revalidatePath('/');
}

export async function saveNoteAction(
  payload: Partial<FragranceNote>
): Promise<{ success: boolean; data?: FragranceNote; error?: string }> {
  try {
    const res = await saveNoteToDatabase(payload);
    if (res.success) revalidateAllNotePaths();
    return res;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Database error';
    return { success: false, error: msg };
  }
}

export async function deleteNoteAction(
  id: string
): Promise<{ success: boolean; error?: string }> {
  if (!id) return { success: false, error: 'Note ID wajib diisi.' };
  try {
    const res = await deleteNoteFromDatabase(id);
    if (res.success) revalidateAllNotePaths();
    return res;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Database error';
    return { success: false, error: msg };
  }
}
