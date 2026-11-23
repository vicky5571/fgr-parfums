import type {
  Product,
  Gender,
  ProductVariant,
  ProductImage,
  FragrancePyramid,
  NoteLayer,
  NoteStory,
} from '../types/index.ts';
import { MOCK_PRODUCTS, DEFAULT_STORE_CONFIG, HIGHLIGHT_STORIES } from './mock-data.ts';
export { getHighlightStories } from './highlight-data.ts';

export { DEFAULT_STORE_CONFIG, MOCK_PRODUCTS, HIGHLIGHT_STORIES };
export { getAllCategories, MOCK_CATEGORIES } from './categories.ts';
export { getAllNotesWithUsage } from './notes-data.ts';

/**
 * Synchronous local data access (mock / fallback)
 */
export function getAllProducts(): Product[] {
  return MOCK_PRODUCTS.filter((p) => p.isActive);
}

export function getProductBySlug(slug: string): Product | undefined {
  return MOCK_PRODUCTS.find((p) => p.slug === slug && p.isActive);
}

export function getAllFragranceNotes(): string[] {
  const noteSet = new Set<string>();
  for (const product of MOCK_PRODUCTS) {
    if (!product.isActive || !product.notes) continue;
    product.notes.top.forEach((n) => noteSet.add(n));
    product.notes.middle.forEach((n) => noteSet.add(n));
    product.notes.base.forEach((n) => noteSet.add(n));
  }
  return Array.from(noteSet).sort();
}

export function filterProducts(category?: string, note?: string): Product[] {
  return getAllProducts().filter((product) => {
    if (category && category !== 'ALL' && product.category !== category) {
      return false;
    }
    if (note && note !== 'ALL') {
      if (!product.notes) return false;
      const allProductNotes = [
        ...product.notes.top,
        ...product.notes.middle,
        ...product.notes.base,
      ];
      if (!allProductNotes.includes(note)) {
        return false;
      }
    }
    return true;
  });
}

/**
 * Type interface for Supabase raw catalog response
 */
export interface SupabaseProductRow {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  description: string;
  gender?: 'UNISEX' | 'MEN' | 'WOMEN';
  category?: 'UNISEX' | 'MEN' | 'WOMEN';
  longevity: string | null;
  sillage: string | null;
  is_featured: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  variants?: Array<{
    id: string;
    product_id: string;
    name: string;
    size_ml: number | null;
    price: number;
    status: 'IN_STOCK' | 'OUT_OF_STOCK' | 'PRE_ORDER';
    sku: string | null;
    display_order: number;
  }>;
  images?: Array<{
    id: string;
    product_id: string;
    image_url: string;
    alt_text: string | null;
    display_order: number;
    is_primary: boolean;
  }>;
  product_notes?: Array<{
    note_type: 'TOP' | 'MIDDLE' | 'BASE';
    fragrance_notes: {
      id: string;
      name: string;
    } | null;
    story_tagline: string | null;
    story_paragraph: string | null;
  }>;
}

/**
 * Maps Supabase relational query output to SSOT Product domain model
 */
export function mapSupabaseRowToProduct(row: SupabaseProductRow): Product {
  const notes: FragrancePyramid = { top: [], middle: [], base: [] };
  const storyMap = new Map<string, NoteStory>();

  if (row.product_notes) {
    for (const item of row.product_notes) {
      if (item.fragrance_notes?.name) {
        const note = item.fragrance_notes.name;
        const layer: NoteLayer =
          item.note_type === 'TOP' ? 'top' :
          item.note_type === 'MIDDLE' ? 'middle' : 'base';
        notes[layer].push(note);
        storyMap.set(`${note.toLowerCase()}|${layer}`, {
          note,
          layer,
          tagline: item.story_tagline ?? '',
          paragraph: item.story_paragraph ?? '',
        });
      }
    }
  }

  const noteStories: NoteStory[] = [];
  for (const layer of ['top', 'middle', 'base'] as const) {
    for (const note of notes[layer]) {
      const story = storyMap.get(`${note.toLowerCase()}|${layer}`);
      if (story) noteStories.push(story);
    }
  }

  const variants: ProductVariant[] = (row.variants || []).map((v) => ({
    id: v.id,
    productId: v.product_id,
    name: v.name,
    sizeMl: v.size_ml ?? undefined,
    price: v.price,
    status: v.status,
    sku: v.sku ?? undefined,
    displayOrder: v.display_order,
  }));

  const images: ProductImage[] = (row.images || []).map((img) => ({
    id: img.id,
    productId: img.product_id,
    imageUrl: img.image_url,
    altText: img.alt_text ?? undefined,
    displayOrder: img.display_order,
    isPrimary: img.is_primary,
  }));

  const gender = (row.gender || row.category || 'UNISEX') as Gender;

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    tagline: row.tagline ?? undefined,
    description: row.description,
    gender,
    category: gender,
    longevity: row.longevity ?? undefined,
    sillage: row.sillage ?? undefined,
    isFeatured: row.is_featured,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    variants,
    images,
    notes,
    noteStories,
  };
}

/**
 * Dual-Mode Data Fetcher:
 * Queries Supabase when NEXT_PUBLIC_SUPABASE_URL is configured,
 * otherwise falls back seamlessly to local mock dataset.
 */
export async function fetchLiveProducts(): Promise<Product[]> {
  const isSupabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  if (!isSupabaseConfigured) {
    return getAllProducts();
  }

  try {
    const { createServerSupabaseClient } = await import('./supabase/server.ts');
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from('products')
      .select(`
        *,
        variants:product_variants(*),
        images:product_images(*),
        product_notes(
          note_type,
          story_tagline,
          story_paragraph,
          fragrance_notes(id, name)
        )
      `)
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (error || !data) {
      console.warn('Supabase query failed, falling back to mock catalog:', error?.message);
      return getAllProducts();
    }

    return (data as unknown as SupabaseProductRow[]).map(mapSupabaseRowToProduct);
  } catch (err) {
    console.warn('Supabase connection error, falling back to mock catalog:', err);
    return getAllProducts();
  }
}
