'use server';

import { revalidatePath } from 'next/cache';
import type { Category } from '../types/index.ts';
import {
  saveCategoryToDatabase,
  mutateCategoryActive,
  deleteCategoryFromDatabase,
} from '../lib/categories.ts';

function revalidateAllCategoryPaths() {
  revalidatePath('/admin/categories');
  revalidatePath('/catalog');
  revalidatePath('/');
}

export async function saveCategoryAction(
  payload: Partial<Category>
): Promise<{ success: boolean; data?: Category; error?: string }> {
  try {
    const res = await saveCategoryToDatabase(payload);
    if (res.success) revalidateAllCategoryPaths();
    return res;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Database error';
    return { success: false, error: msg };
  }
}

export async function toggleCategoryActiveAction(
  id: string,
  isActive: boolean
): Promise<{ success: boolean; error?: string }> {
  if (!id) return { success: false, error: 'Category ID wajib diisi.' };
  try {
    await mutateCategoryActive(id, isActive);
    revalidateAllCategoryPaths();
    return { success: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Database error';
    return { success: false, error: msg };
  }
}

export async function deleteCategoryAction(
  id: string
): Promise<{ success: boolean; error?: string }> {
  if (!id) return { success: false, error: 'Category ID wajib diisi.' };
  try {
    const res = await deleteCategoryFromDatabase(id);
    if (res.success) revalidateAllCategoryPaths();
    return res;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Database error';
    return { success: false, error: msg };
  }
}
