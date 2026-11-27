import type { AvailabilityStatus, Gender, GenderCategory, NoteStory, Product } from '../types/index.ts';
import { persistProductNotes } from './note-persistence.ts';
import { ensureMemoryNotesExist, memoryNotesStore } from './notes-data.ts';
import { canonicalizePyramidPayload } from './note-pyramid-helpers.ts';
import { MOCK_PRODUCTS } from './mock-data.ts';
import { MOCK_CATEGORIES } from './categories.ts';

export interface AdminProductInput {
  id?: string;
  name: string;
  slug?: string;
  tagline?: string;
  description: string;
  gender?: Gender;
  category?: GenderCategory;
  categorySlugs?: string[];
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
  const isSupabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  if (isSupabaseConfigured) {
    const { createServerSupabaseClient } = await import('./supabase/server.ts');
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase
      .from('product_variants')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', variantId);
    if (error) throw new Error(error.message);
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
  const isSupabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  if (isSupabaseConfigured) {
    const { createServerSupabaseClient } = await import('./supabase/server.ts');
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase
      .from('products')
      .update({ is_active: isActive, updated_at: new Date().toISOString() })
      .eq('id', productId);
    if (error) throw new Error(error.message);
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
  const isSupabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  const now = new Date().toISOString();

  if (isSupabaseConfigured) {
    const { createServerSupabaseClient } = await import('./supabase/server.ts');
    const supabase = await createServerSupabaseClient();

    const gender = (input.gender || input.category || 'UNISEX') as Gender;

    const { error: prodErr } = await supabase.from('products').upsert({
      id: productId,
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
    if (prodErr) throw new Error(prodErr.message);

    await supabase.from('product_variants').delete().eq('product_id', productId);
    const variantRows = input.variants.map((v, i) => ({
      id: v.id || `var-${productId}-${i}`,
      product_id: productId,
      name: v.name,
      size_ml: v.sizeMl || null,
      price: v.price,
      status: v.status,
      sku: v.sku || null,
      display_order: v.displayOrder ?? i,
    }));
    await supabase.from('product_variants').insert(variantRows);

    if (input.images && input.images.length > 0) {
      await supabase.from('product_images').delete().eq('product_id', productId);
      const imageRows = input.images.map((img, i) => ({
        id: img.id || `img-${productId}-${i}`,
        product_id: productId,
        image_url: img.imageUrl,
        alt_text: img.altText || null,
        display_order: img.displayOrder ?? i,
        is_primary: img.isPrimary,
      }));
      await supabase.from('product_images').insert(imageRows);
    }

    // Persist fragrance notes and their editorial story on the pivot (ADR-0010).
    await persistProductNotes(supabase, productId, input.notes, input.noteStories || []);

    if (input.categorySlugs && input.categorySlugs.length > 0) {
      await supabase.from('product_categories').delete().eq('product_id', productId);
      const { data: catRows } = await supabase.from('categories').select('id').in('slug', input.categorySlugs);
      if (catRows && catRows.length > 0) {
        await supabase.from('product_categories').insert(catRows.map((c: any) => ({ product_id: productId, category_id: c.id })));
      }
    }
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
  const matchedCategories = input.categorySlugs && input.categorySlugs.length > 0
    ? MOCK_CATEGORIES.filter((c) => input.categorySlugs?.includes(c.slug))
    : [MOCK_CATEGORIES.find((c) => c.slug.toUpperCase() === gender) || MOCK_CATEGORIES[0]];

  const formattedProduct: Product = {
    id: productId,
    slug,
    name: input.name,
    tagline: input.tagline,
    description: input.description,
    gender,
    category: gender,
    categories: matchedCategories,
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
  const isSupabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  if (isSupabaseConfigured) {
    const { createServerSupabaseClient } = await import('./supabase/server.ts');
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase.from('products').delete().eq('id', productId);
    if (error) throw new Error(error.message);
  }

  const idx = MOCK_PRODUCTS.findIndex((p) => p.id === productId);
  if (idx >= 0) {
    MOCK_PRODUCTS.splice(idx, 1);
  }
}
