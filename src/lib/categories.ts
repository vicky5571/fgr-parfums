import type { Category } from '../types/index.ts';
import { MOCK_PRODUCTS } from './mock-data.ts';

export const MOCK_CATEGORIES: Category[] = [
  {
    id: 'cat-unisex',
    slug: 'unisex',
    name: 'Unisex',
    description: 'Formula wewangian universal untuk segala karakter.',
    displayOrder: 1,
    isActive: true,
  },
  {
    id: 'cat-men',
    slug: 'men',
    name: 'Pria',
    description: 'Wewangian maskulin dengan karakter kayu, rempah, dan aroma tanah.',
    displayOrder: 2,
    isActive: true,
  },
  {
    id: 'cat-women',
    slug: 'women',
    name: 'Wanita',
    description: 'Wewangian feminin berkarakter bunga anggun dan aroma manis memikat.',
    displayOrder: 3,
    isActive: true,
  },
];

export let memoryCategoryStore: Category[] = [...MOCK_CATEGORIES];

export function resetMemoryCategories(): void {
  memoryCategoryStore = [...MOCK_CATEGORIES];
}

function countCategoryProductsInMemory(categoryId: string, slug: string): number {
  return MOCK_PRODUCTS.filter((p) => {
    if (p.categories?.some((c) => c.id === categoryId || c.slug === slug)) return true;
    return p.category?.toLowerCase() === slug.toLowerCase();
  }).length;
}

export async function getAllCategories(): Promise<Category[]> {
  const isSupabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  if (isSupabaseConfigured) {
    try {
      const { createServerSupabaseClient } = await import('./supabase/server.ts');
      const supabase = await createServerSupabaseClient();
      const { data, error } = await supabase
        .from('categories')
        .select('*, product_categories(count)')
        .order('display_order', { ascending: true });

      if (!error && data) {
        return data.map((row: any) => ({
          id: row.id,
          slug: row.slug,
          name: row.name,
          description: row.description ?? undefined,
          displayOrder: row.display_order ?? 0,
          isActive: row.is_active ?? true,
          createdAt: row.created_at,
          updatedAt: row.updated_at,
          productCount: Array.isArray(row.product_categories) && row.product_categories[0]
            ? row.product_categories[0].count
            : 0,
        }));
      }
    } catch {
      // Fall through to memory
    }
  }

  return memoryCategoryStore
    .map((cat) => ({
      ...cat,
      productCount: countCategoryProductsInMemory(cat.id, cat.slug),
    }))
    .sort((a, b) => a.displayOrder - b.displayOrder);
}

export async function mutateCategoryActive(id: string, isActive: boolean): Promise<void> {
  const isSupabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  if (isSupabaseConfigured) {
    const { createServerSupabaseClient } = await import('./supabase/server.ts');
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase
      .from('categories')
      .update({ is_active: isActive, updated_at: new Date().toISOString() })
      .eq('id', id);
    if (error) throw new Error(error.message);
  }

  const item = memoryCategoryStore.find((c) => c.id === id || c.slug === id);
  if (item) {
    item.isActive = isActive;
  }
}

export async function saveCategoryToDatabase(
  input: Partial<Category>
): Promise<{ success: boolean; data?: Category; error?: string }> {
  if (!input.name || !input.name.trim()) {
    return { success: false, error: 'Nama kategori wajib diisi.' };
  }

  const name = input.name.trim();
  const slug = input.slug?.trim() || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

  const isSupabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  if (isSupabaseConfigured) {
    try {
      const { createServerSupabaseClient } = await import('./supabase/server.ts');
      const supabase = await createServerSupabaseClient();
      const payload = {
        name,
        slug,
        description: input.description ?? null,
        display_order: input.displayOrder ?? 0,
        is_active: input.isActive ?? true,
        updated_at: new Date().toISOString(),
      };

      if (input.id) {
        const { data, error } = await supabase
          .from('categories')
          .update(payload)
          .eq('id', input.id)
          .select()
          .single();
        if (error) return { success: false, error: error.message };
        return { success: true, data };
      }

      const { data, error } = await supabase
        .from('categories')
        .insert(payload)
        .select()
        .single();
      if (error) return { success: false, error: error.message };
      return { success: true, data };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Database error';
      return { success: false, error: msg };
    }
  }

  // Memory fallback
  if (input.id) {
    const existing = memoryCategoryStore.find((c) => c.id === input.id);
    if (existing) {
      existing.name = name;
      existing.slug = slug;
      existing.description = input.description;
      existing.displayOrder = input.displayOrder ?? existing.displayOrder;
      existing.isActive = input.isActive ?? existing.isActive;
      return { success: true, data: existing };
    }
  }

  const newCat: Category = {
    id: `cat-${Date.now()}`,
    name,
    slug,
    description: input.description,
    displayOrder: input.displayOrder ?? memoryCategoryStore.length + 1,
    isActive: input.isActive ?? true,
  };
  memoryCategoryStore.push(newCat);
  return { success: true, data: newCat };
}

export async function deleteCategoryFromDatabase(
  id: string
): Promise<{ success: boolean; error?: string }> {
  const isSupabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  if (isSupabaseConfigured) {
    try {
      const { createServerSupabaseClient } = await import('./supabase/server.ts');
      const supabase = await createServerSupabaseClient();

      // Deletion Guard
      const { count, error: countErr } = await supabase
        .from('product_categories')
        .select('*', { count: 'exact', head: true })
        .eq('category_id', id);

      if (countErr) return { success: false, error: countErr.message };
      if ((count ?? 0) > 0) {
        return {
          success: false,
          error: `Kategori masih digunakan oleh ${count} wewangian aktif. Pindahkan relasi sebelum menghapus.`,
        };
      }

      const { error: delErr } = await supabase.from('categories').delete().eq('id', id);
      if (delErr) return { success: false, error: delErr.message };
      return { success: true };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Database error';
      return { success: false, error: msg };
    }
  }

  // Memory fallback deletion guard
  const target = memoryCategoryStore.find((c) => c.id === id);
  if (!target) return { success: true };

  const count = countCategoryProductsInMemory(target.id, target.slug);
  if (count > 0) {
    return {
      success: false,
      error: `Kategori masih digunakan oleh ${count} wewangian aktif. Pindahkan relasi sebelum menghapus.`,
    };
  }

  memoryCategoryStore = memoryCategoryStore.filter((c) => c.id !== id);
  return { success: true };
}
