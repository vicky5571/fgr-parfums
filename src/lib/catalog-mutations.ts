import type { AvailabilityStatus, Gender, GenderCategory, NoteStory, Product } from '../types/index.ts';
import { persistProductNotes } from './note-persistence.ts';
import { ensureMemoryNotesExist, memoryNotesStore } from './notes-data.ts';
import { canonicalizePyramidPayload } from './note-pyramid-helpers.ts';
import { MOCK_PRODUCTS } from './mock-data.ts';
import { createAdminClient, isSupabaseAdminConfigured } from './supabase/admin.ts';
import { isSupabaseConfigured } from './supabase/env.ts';
import { resolveDatabaseUuid } from './supabase/ids.ts';

async function getCatalogWriteClient() {
  if (isSupabaseAdminConfigured()) return createAdminClient();
  const { createServerSupabaseClient } = await import('./supabase/server.ts');
  return createServerSupabaseClient();
}

export interface AdminProductInput {
  id?: string;
  name: string;
  slug?: string;
  tagline?: string;
  description: string;
  gender?: Gender;
  category?: GenderCategory;
  longevity?: string;
  sillage?: string;
  isFeatured: boolean;
  isActive: boolean;
  notes: {
    top: string[];
    middle: string[];
    base: string[];
  };
  noteStories: NoteStory[];
  variants: Array<{
    id?: string;
    name: string;
    sizeMl?: number;
    price: number;
    status: AvailabilityStatus;
    sku?: string;
    displayOrder: number;
  }>;
  images: Array<{
    id?: string;
    imageUrl: string;
    altText?: string;
    displayOrder: number;
    isPrimary: boolean;
  }>;
}

export async function mutateVariantStatus(
  variantId: string,
  status: AvailabilityStatus
): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await getCatalogWriteClient();
    const { data, error } = await supabase
      .from('product_variants')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', variantId)
      .select('id');
    if (error) throw new Error(error.message);
    if (!data || data.length === 0) throw new Error('Varian tidak ditemukan atau gagal diperbarui.');
  }

  // Mutasi memory fallback
  for (const product of MOCK_PRODUCTS) {
    const v = product.variants?.find((item) => item.id === variantId);
    if (v) {
      v.status = status;
      break;
    }
  }
}

export async function mutateProductActive(
  productId: string,
  isActive: boolean
): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await getCatalogWriteClient();
    const { data, error } = await supabase
      .from('products')
      .update({ is_active: isActive, updated_at: new Date().toISOString() })
      .eq('id', productId)
      .select('id');
    if (error) throw new Error(error.message);
    if (!data || data.length === 0) throw new Error('Wewangian tidak ditemukan atau gagal diperbarui.');
  }

  const product = MOCK_PRODUCTS.find((p) => p.id === productId);
  if (product) {
    product.isActive = isActive;
  }
}

export async function saveProductToDatabase(
  input: AdminProductInput,
  slug: string,
  productId: string
): Promise<void> {
  const supabaseReady = isSupabaseConfigured();
  const resolvedProductId = resolveDatabaseUuid(productId, supabaseReady, productId);
  const now = new Date().toISOString();

  if (supabaseReady) {
    const supabase = await getCatalogWriteClient();
    const gender = (input.gender || input.category || 'UNISEX') as Gender;

    const { error: prodErr } = await supabase.from('products').upsert({
      id: resolvedProductId,
      name: input.name,
      slug,
      tagline: input.tagline || null,
      description: input.description,
      gender,
      longevity: input.longevity || null,
      sillage: input.sillage || null,
      is_featured: input.isFeatured,
      is_active: input.isActive,
      updated_at: now,
    });
    if (prodErr) {
      if (prodErr.code === '23505') {
        throw new Error('Slug URL sudah digunakan oleh parfum lain.');
      }
      throw new Error(prodErr.message);
    }

    const { error: delVarErr } = await supabase
      .from('product_variants')
      .delete()
      .eq('product_id', resolvedProductId);
    if (delVarErr) throw new Error(delVarErr.message);

    const variantRows = input.variants.map((v, i) => ({
      id: resolveDatabaseUuid(v.id, true, ''),
      product_id: resolvedProductId,
      name: v.name,
      size_ml: v.sizeMl || null,
      price: v.price,
      status: v.status,
      sku: v.sku || null,
      display_order: v.displayOrder ?? i,
    }));
    const { error: insVarErr } = await supabase.from('product_variants').insert(variantRows);
    if (insVarErr) throw new Error(insVarErr.message);

    const { error: delImgErr } = await supabase
      .from('product_images')
      .delete()
      .eq('product_id', resolvedProductId);
    if (delImgErr) throw new Error(delImgErr.message);

    if (input.images && input.images.length > 0) {
      const imageRows = input.images.map((img, i) => ({
        id: resolveDatabaseUuid(img.id, true, ''),
        product_id: resolvedProductId,
        image_url: img.imageUrl,
        alt_text: img.altText || null,
        display_order: img.displayOrder ?? i,
        is_primary: img.isPrimary,
      }));
      const { error: insImgErr } = await supabase.from('product_images').insert(imageRows);
      if (insImgErr) throw new Error(insImgErr.message);
    }

    // Persist fragrance notes and their editorial story on the pivot (ADR-0010).
    await persistProductNotes(supabase, resolvedProductId, input.notes, input.noteStories || []);
  }

  // Memory fallback
  const canonical = canonicalizePyramidPayload(input.notes, input.noteStories || [], memoryNotesStore);
  ensureMemoryNotesExist([
    ...canonical.notes.top,
    ...canonical.notes.middle,
    ...canonical.notes.base,
  ]);
  const gender = (input.gender || input.category || 'UNISEX') as Gender;
  const existingIdx = MOCK_PRODUCTS.findIndex((p) => p.id === productId || p.slug === slug);

  const formattedProduct: Product = {
    id: productId,
    slug,
    name: input.name,
    tagline: input.tagline,
    description: input.description,
    gender,
    category: gender,
    longevity: input.longevity,
    sillage: input.sillage,
    isFeatured: input.isFeatured,
    isActive: input.isActive,
    createdAt: now,
    updatedAt: now,
    variants: input.variants.map((v, i) => ({
      id: v.id || `var-${productId}-${i}`,
      productId,
      name: v.name,
      sizeMl: v.sizeMl,
      price: v.price,
      status: v.status,
      sku: v.sku,
      displayOrder: v.displayOrder ?? i,
    })),
    images: input.images.map((img, i) => ({
      id: img.id || `img-${productId}-${i}`,
      productId,
      imageUrl: img.imageUrl,
      altText: img.altText,
      displayOrder: img.displayOrder ?? i,
      isPrimary: img.isPrimary,
    })),
    notes: canonical.notes,
    noteStories: canonical.noteStories,
  };

  if (existingIdx >= 0) {
    MOCK_PRODUCTS[existingIdx] = formattedProduct;
  } else {
    MOCK_PRODUCTS.unshift(formattedProduct);
  }
}

export async function deleteProductFromDatabase(productId: string): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await getCatalogWriteClient();
    const { error: slotErr } = await supabase
      .from('highlight_slots')
      .update({ product_id: null, is_enabled: false })
      .eq('product_id', productId);
    if (slotErr && slotErr.code !== '42P01' && slotErr.code !== 'PGRST205') {
      throw new Error(slotErr.message);
    }
    const { data, error } = await supabase.from('products').delete().eq('id', productId).select('id');
    if (error) throw new Error(error.message);
    if (!data || data.length === 0) {
      throw new Error('Wewangian tidak ditemukan atau gagal dihapus dari database.');
    }
  }

  const idx = MOCK_PRODUCTS.findIndex((p) => p.id === productId);
  if (idx >= 0) {
    MOCK_PRODUCTS.splice(idx, 1);
  } else if (!isSupabaseConfigured()) {
    throw new Error('Wewangian tidak ditemukan.');
  }
}
