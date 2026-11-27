import {
  DEFAULT_NOTE_CATEGORIES,
  type NoteCategory,
  type NoteCategoryCode,
} from '../types/index.ts';

export { DEFAULT_NOTE_CATEGORIES };

/**
 * Loads the fixed pyramid tier note categories from Supabase, falling back to seeded defaults offline.
 */
export async function getAllNoteCategories(): Promise<NoteCategory[]> {
  const isSupabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  if (isSupabaseConfigured) {
    try {
      const { createServerSupabaseClient } = await import('./supabase/server.ts');
      const supabase = await createServerSupabaseClient();
      const { data, error } = await supabase
        .from('note_categories')
        .select('code, label, display_order')
        .order('display_order', { ascending: true });
      if (!error && data && data.length > 0) {
        return data.map((row: { code: string; label: string; display_order: number }) => ({
          code: row.code as NoteCategoryCode,
          label: row.label,
          displayOrder: row.display_order,
        }));
      }
    } catch {
      // Fall through to seeded defaults
    }
  }
  return DEFAULT_NOTE_CATEGORIES.map((c) => ({ ...c }));
}
