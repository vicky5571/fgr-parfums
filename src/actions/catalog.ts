'use server';

import { revalidatePath, updateTag } from 'next/cache';
import type { AvailabilityStatus } from '../types/index.ts';
import { isSupabaseConfigured } from '../lib/supabase/env.ts';
import { resolveDatabaseUuid } from '../lib/supabase/ids.ts';
import { resolveBackofficeActor } from '../lib/users-data.ts';
import {
  type AdminProductInput,
  mutateVariantStatus,
  mutateProductActive,
  saveProductToDatabase,
  deleteProductFromDatabase,
} from '../lib/catalog-mutations.ts';

export type { AdminProductInput };

async function ensureCatalogBackofficeAccess(): Promise<string | null> {
  if (!isSupabaseConfigured()) return null;
  const actor = await resolveBackofficeActor();
  return actor ? null : 'Unauthorized backoffice session.';
}

function revalidateAllCatalogPaths() {
  updateTag('products');
  updateTag('notes');
  updateTag('highlights');
  revalidatePath('/admin');
  revalidatePath('/admin/highlights');
  revalidatePath('/admin/notes');
  revalidatePath('/');
  revalidatePath('/catalog');
  revalidatePath('/products/[slug]', 'page');
}

/**
 * Memperbarui status ketersediaan varian produk secara instan (<500ms).
 */
export async function updateVariantStatusAction(
  variantId: string,
  status: AvailabilityStatus
): Promise<{ success: boolean; error?: string }> {
  const authError = await ensureCatalogBackofficeAccess();
  if (authError) return { success: false, error: authError };
  if (!variantId || !['IN_STOCK', 'OUT_OF_STOCK', 'PRE_ORDER'].includes(status)) {
    return { success: false, error: 'Parameter variantId atau status tidak valid.' };
  }

  try {
    await mutateVariantStatus(variantId, status);
    revalidateAllCatalogPaths();
    return { success: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Database error';
    return { success: false, error: msg };
  }
}

/**
 * Toggle status aktif/arsip suatu parfum di etalase katalog.
 */
export async function toggleProductActiveAction(
  productId: string,
  isActive: boolean
): Promise<{ success: boolean; error?: string }> {
  const authError = await ensureCatalogBackofficeAccess();
  if (authError) return { success: false, error: authError };
  if (!productId) {
    return { success: false, error: 'Product ID wajib diisi.' };
  }

  try {
    await mutateProductActive(productId, isActive);
    revalidateAllCatalogPaths();
    return { success: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Database error';
    return { success: false, error: msg };
  }
}

/**
 * Menyimpan / memperbarui produk, varian, dan relasi notes secara atomik.
 */
export async function saveProductAction(
  input: AdminProductInput
): Promise<{ success: boolean; productId?: string; error?: string }> {
  const authError = await ensureCatalogBackofficeAccess();
  if (authError) return { success: false, error: authError };
  if (!input.name || !input.description || (!input.gender && !input.category)) {
    return { success: false, error: 'Nama, deskripsi, dan gender wewangian wajib diisi.' };
  }

  if (!input.variants || input.variants.length === 0) {
    return { success: false, error: 'Wewangian harus memiliki setidaknya 1 varian botol.' };
  }

  const slug =
    input.slug ||
    input.name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

  const productId = resolveDatabaseUuid(
    input.id,
    isSupabaseConfigured(),
    `prod-${slug}-${Date.now()}`
  );

  try {
    await saveProductToDatabase(input, slug, productId);
    revalidateAllCatalogPaths();
    return { success: true, productId };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Database error';
    return { success: false, error: msg };
  }
}

/**
 * Menghapus produk beserta relasinya (cascade).
 */
export async function deleteProductAction(
  productId: string
): Promise<{ success: boolean; error?: string }> {
  const authError = await ensureCatalogBackofficeAccess();
  if (authError) return { success: false, error: authError };
  if (!productId) return { success: false, error: 'Product ID wajib diisi.' };

  try {
    await deleteProductFromDatabase(productId);
    revalidateAllCatalogPaths();
    return { success: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Database error';
    return { success: false, error: msg };
  }
}
