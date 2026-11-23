import type { FragranceNote } from '../types/index.ts';
import { MOCK_PRODUCTS } from './mock-data.ts';

export interface FragranceNoteWithStats extends FragranceNote {
  totalUsage: number;
  topCount: number;
  middleCount: number;
  baseCount: number;
}

const DEFAULT_FAMILIES: Record<string, string> = {
  bergamot: 'Citrus', cardamom: 'Spicy', lavender: 'Floral / Fresh', rose: 'Floral',
  'damask rose': 'Floral', iris: 'Floral / Powdery', jasmine: 'Floral', sandalwood: 'Woody',
  cedar: 'Woody', cedarwood: 'Woody', oud: 'Woody / Oriental', amber: 'Amber / Resin',
  vetiver: 'Earthy / Green', patchouli: 'Earthy / Woody', vanilla: 'Gourmand', musk: 'Musky',
};

function inferOlfactoryFamily(name: string): string {
  const lower = name.toLowerCase();
  for (const [key, family] of Object.entries(DEFAULT_FAMILIES)) {
    if (lower.includes(key)) return family;
  }
  return 'Aromatic';
}

function buildInitialNotes(): FragranceNote[] {
  const noteSet = new Set<string>();
  for (const p of MOCK_PRODUCTS) {
    if (!p.notes) continue;
    p.notes.top.forEach((n) => noteSet.add(n));
    p.notes.middle.forEach((n) => noteSet.add(n));
    p.notes.base.forEach((n) => noteSet.add(n));
  }

  return Array.from(noteSet).sort().map((name, i) => ({
    id: `note-${i + 1}`,
    name,
    olfactoryFamily: inferOlfactoryFamily(name),
    description: `Catatan aroma ${name} berkualitas tinggi.`,
  }));
}

export let memoryNotesStore: FragranceNote[] = buildInitialNotes();

export function resetMemoryNotes(): void {
  memoryNotesStore = buildInitialNotes();
}

function calculateNoteUsageInMemory(noteName: string) {
  let top = 0, middle = 0, base = 0;
  const target = noteName.toLowerCase();
  for (const p of MOCK_PRODUCTS) {
    if (!p.notes) continue;
    if (p.notes.top.some((n) => n.toLowerCase() === target)) top++;
    if (p.notes.middle.some((n) => n.toLowerCase() === target)) middle++;
    if (p.notes.base.some((n) => n.toLowerCase() === target)) base++;
  }
  return { total: top + middle + base, top, middle, base };
}

export async function getAllNotesWithUsage(): Promise<FragranceNoteWithStats[]> {
  const isSupabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  if (isSupabaseConfigured) {
    try {
      const { createServerSupabaseClient } = await import('./supabase/server.ts');
      const supabase = await createServerSupabaseClient();
      const { data, error } = await supabase
        .from('fragrance_notes')
        .select('*, product_notes(note_type)')
        .order('name', { ascending: true });

      if (!error && data) {
        return data.map((row: any) => {
          const notes = Array.isArray(row.product_notes) ? row.product_notes : [];
          return {
            id: row.id,
            name: row.name,
            description: row.description ?? undefined,
            olfactoryFamily: row.olfactory_family ?? inferOlfactoryFamily(row.name),
            createdAt: row.created_at,
            totalUsage: notes.length,
            topCount: notes.filter((n: any) => n.note_type === 'TOP').length,
            middleCount: notes.filter((n: any) => n.note_type === 'MIDDLE').length,
            baseCount: notes.filter((n: any) => n.note_type === 'BASE').length,
            productCount: notes.length,
          };
        });
      }
    } catch {
      // Fall through to memory
    }
  }

  return memoryNotesStore.map((note) => {
    const stats = calculateNoteUsageInMemory(note.name);
    return {
      ...note,
      totalUsage: stats.total,
      topCount: stats.top,
      middleCount: stats.middle,
      baseCount: stats.base,
      productCount: stats.total,
    };
  }).sort((a, b) => a.name.localeCompare(b.name));
}

export async function saveNoteToDatabase(
  input: Partial<FragranceNote>
): Promise<{ success: boolean; data?: FragranceNote; error?: string }> {
  if (!input.name || !input.name.trim()) {
    return { success: false, error: 'Nama aroma note wajib diisi.' };
  }

  const name = input.name.trim();
  const olfactoryFamily = input.olfactoryFamily?.trim() || inferOlfactoryFamily(name);
  const description = input.description?.trim();

  const isSupabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  if (isSupabaseConfigured) {
    try {
      const { createServerSupabaseClient } = await import('./supabase/server.ts');
      const supabase = await createServerSupabaseClient();
      const payload = { name, olfactory_family: olfactoryFamily, description: description ?? null };
      const query = input.id
        ? supabase.from('fragrance_notes').update(payload).eq('id', input.id)
        : supabase.from('fragrance_notes').insert(payload);
      const { data, error } = await query.select().single();
      if (error) return { success: false, error: error.message };
      return { success: true, data };
    } catch (err: unknown) {
      return { success: false, error: err instanceof Error ? err.message : 'Database error' };
    }
  }

  // Memory fallback
  if (input.id) {
    const existing = memoryNotesStore.find((n) => n.id === input.id);
    if (existing) {
      const oldName = existing.name;
      existing.name = name;
      existing.olfactoryFamily = olfactoryFamily;
      existing.description = description;

      if (oldName.toLowerCase() !== name.toLowerCase()) {
        for (const p of MOCK_PRODUCTS) {
          if (!p.notes) continue;
          p.notes.top = p.notes.top.map((n) => (n.toLowerCase() === oldName.toLowerCase() ? name : n));
          p.notes.middle = p.notes.middle.map((n) => (n.toLowerCase() === oldName.toLowerCase() ? name : n));
          p.notes.base = p.notes.base.map((n) => (n.toLowerCase() === oldName.toLowerCase() ? name : n));
        }
      }
      return { success: true, data: existing };
    }
  }

  const newNote: FragranceNote = { id: `note-${Date.now()}`, name, olfactoryFamily, description };
  memoryNotesStore.push(newNote);
  return { success: true, data: newNote };
}

export async function deleteNoteFromDatabase(
  id: string
): Promise<{ success: boolean; error?: string }> {
  const isSupabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  if (isSupabaseConfigured) {
    try {
      const { createServerSupabaseClient } = await import('./supabase/server.ts');
      const supabase = await createServerSupabaseClient();
      const { count, error: countErr } = await supabase
        .from('product_notes')
        .select('*', { count: 'exact', head: true })
        .eq('note_id', id);

      if (countErr) return { success: false, error: countErr.message };
      if ((count ?? 0) > 0) {
        return {
          success: false,
          error: `Aroma note masih terhubung dengan ${count} wewangian aktif. Hapus dari piramida wewangian sebelum menghapus.`,
        };
      }

      const { error: delErr } = await supabase.from('fragrance_notes').delete().eq('id', id);
      if (delErr) return { success: false, error: delErr.message };
      return { success: true };
    } catch (err: unknown) {
      return { success: false, error: err instanceof Error ? err.message : 'Database error' };
    }
  }

  // Memory fallback deletion guard
  const target = memoryNotesStore.find((n) => n.id === id);
  if (!target) return { success: true };

  const stats = calculateNoteUsageInMemory(target.name);
  if (stats.total > 0) {
    return {
      success: false,
      error: `Aroma note masih terhubung dengan ${stats.total} wewangian aktif. Hapus dari piramida wewangian sebelum menghapus.`,
    };
  }

  memoryNotesStore = memoryNotesStore.filter((n) => n.id !== id);
  return { success: true };
}
