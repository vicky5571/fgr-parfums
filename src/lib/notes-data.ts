import type { FragranceNote } from '../types/index.ts';
import { MOCK_PRODUCTS } from './mock-data.ts';
import {
  buildInitialNotes,
  inferOlfactoryFamily,
  mapSupabaseRowToNote,
  normalizeBespokeNoteInput,
  type RawNoteRow,
} from './note-defaults.ts';

export interface FragranceNoteWithStats extends FragranceNote {
  totalUsage: number;
  topCount: number;
  middleCount: number;
  baseCount: number;
}

export let memoryNotesStore: FragranceNote[] = buildInitialNotes();

export function resetMemoryNotes(): void {
  memoryNotesStore = buildInitialNotes();
}

/**
 * Registers unseen note names into the offline memory master store with inferred family defaults.
 */
export function ensureMemoryNotesExist(noteNames: string[]): void {
  const existingKeys = new Set(memoryNotesStore.map((n) => n.name.trim().toLowerCase()));
  for (const rawName of noteNames) {
    const trimmed = rawName.trim();
    const key = trimmed.toLowerCase();
    if (!key || existingKeys.has(key)) continue;
    existingKeys.add(key);
    memoryNotesStore.push({
      id: `note-auto-${Date.now()}-${existingKeys.size}`,
      name: trimmed,
      olfactoryFamily: inferOlfactoryFamily(trimmed),
      noteCategory: 'ALL',
      bespokeSurcharge: 0,
      liquidColor: null,
      isBespokeActive: true,
    });
  }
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
        return data.map((row: RawNoteRow & { product_notes?: Array<{ note_type: string }> }) => {
          const notes = Array.isArray(row.product_notes) ? row.product_notes : [];
          return {
            ...mapSupabaseRowToNote(row),
            totalUsage: notes.length,
            topCount: notes.filter((n) => n.note_type === 'TOP').length,
            middleCount: notes.filter((n) => n.note_type === 'MIDDLE').length,
            baseCount: notes.filter((n) => n.note_type === 'BASE').length,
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

  const existingInMemory = input.id ? memoryNotesStore.find((n) => n.id === input.id) : undefined;
  const normalized = normalizeBespokeNoteInput(input, existingInMemory);
  if (!normalized.valid) {
    return { success: false, error: normalized.error };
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
      const payload: Record<string, unknown> = {
        name,
        olfactory_family: olfactoryFamily,
        description: description ?? null,
      };
      if (!input.id || 'noteCategory' in input) payload.note_category_code = normalized.noteCategory;
      if (!input.id || 'bespokeSurcharge' in input) payload.bespoke_surcharge = normalized.bespokeSurcharge;
      if (!input.id || 'liquidColor' in input) payload.liquid_color = normalized.liquidColor;
      if (!input.id || 'isBespokeActive' in input) payload.is_bespoke_active = normalized.isBespokeActive;

      const query = input.id
        ? supabase.from('fragrance_notes').update(payload).eq('id', input.id)
        : supabase.from('fragrance_notes').insert(payload);
      const { data, error } = await query.select().single();
      if (error) return { success: false, error: error.message };
      return { success: true, data: mapSupabaseRowToNote(data as RawNoteRow) };
    } catch (err: unknown) {
      return { success: false, error: err instanceof Error ? err.message : 'Database error' };
    }
  }

  // Memory fallback
  if (existingInMemory) {
    const oldName = existingInMemory.name;
    existingInMemory.name = name;
    existingInMemory.olfactoryFamily = olfactoryFamily;
    existingInMemory.noteCategory = normalized.noteCategory;
    existingInMemory.description = description;
    existingInMemory.bespokeSurcharge = normalized.bespokeSurcharge;
    existingInMemory.liquidColor = normalized.liquidColor;
    existingInMemory.isBespokeActive = normalized.isBespokeActive;

    if (oldName.toLowerCase() !== name.toLowerCase()) {
      for (const p of MOCK_PRODUCTS) {
        if (!p.notes) continue;
        p.notes.top = p.notes.top.map((n) => (n.toLowerCase() === oldName.toLowerCase() ? name : n));
        p.notes.middle = p.notes.middle.map((n) => (n.toLowerCase() === oldName.toLowerCase() ? name : n));
        p.notes.base = p.notes.base.map((n) => (n.toLowerCase() === oldName.toLowerCase() ? name : n));
      }
    }
    return { success: true, data: existingInMemory };
  }

  const newNote: FragranceNote = {
    id: `note-${Date.now()}`,
    name,
    olfactoryFamily,
    noteCategory: normalized.noteCategory,
    description,
    bespokeSurcharge: normalized.bespokeSurcharge,
    liquidColor: normalized.liquidColor,
    isBespokeActive: normalized.isBespokeActive,
  };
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
