import type { Product } from '../types/index.ts';
import { MOCK_PRODUCTS, DEFAULT_STORE_CONFIG, HIGHLIGHT_STORIES } from './mock-data.ts';
import {
  PRODUCT_SELECT_FIELDS,
  mapSupabaseRowToProduct,
  type SupabaseProductRow,
} from './catalog-mapper.ts';

export { getHighlightStories } from './highlight-data.ts';
export { DEFAULT_STORE_CONFIG, MOCK_PRODUCTS, HIGHLIGHT_STORIES };
export { getAllNotesWithUsage } from './notes-data.ts';
export { mapSupabaseRowToProduct, type SupabaseProductRow };

/**
 * Synchronous local data access (mock / fallback).
 */
export function getAllProducts(): Product[] {
  return MOCK_PRODUCTS.filter((p) => p.isActive);
}

export function getProductBySlug(slug: string): Product | undefined {
  return MOCK_PRODUCTS.find((p) => p.slug === slug && p.isActive);
}

/**
 * Extracts deduplicated sorted canonical fragrance note names from a list of products.
 */
export function getFragranceNotesFromProducts(products: Product[]): string[] {
  const noteSet = new Set<string>();
  for (const product of products) {
    if (!product.isActive || !product.notes) continue;
    product.notes.top.forEach((n) => noteSet.add(n));
    product.notes.middle.forEach((n) => noteSet.add(n));
    product.notes.base.forEach((n) => noteSet.add(n));
  }
  return Array.from(noteSet).sort();
}

export function getAllFragranceNotes(): string[] {
  return getFragranceNotesFromProducts(MOCK_PRODUCTS);
}

export function filterProducts(gender?: string, note?: string): Product[] {
  return getAllProducts().filter((product) => {
    const productGender = product.gender || product.category;
    if (gender && gender !== 'ALL' && productGender !== gender) {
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
      .select(PRODUCT_SELECT_FIELDS)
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

/**
 * Dual-Mode Single Product Fetcher:
 * Queries active product by slug in Supabase, otherwise falls back to mock catalog.
 */
export async function fetchLiveProductBySlug(slug: string): Promise<Product | undefined> {
  const isSupabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  if (!isSupabaseConfigured) return getProductBySlug(slug);

  try {
    const { createServerSupabaseClient } = await import('./supabase/server.ts');
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from('products')
      .select(PRODUCT_SELECT_FIELDS)
      .eq('slug', slug)
      .eq('is_active', true)
      .maybeSingle();

    if (error || !data) return getProductBySlug(slug);
    return mapSupabaseRowToProduct(data as unknown as SupabaseProductRow);
  } catch {
    return getProductBySlug(slug);
  }
}
