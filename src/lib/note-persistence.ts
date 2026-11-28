import type { SupabaseClient } from '@supabase/supabase-js';
import type { NoteStory } from '../types/index.ts';
import { normalizeNoteKey } from './note-pyramid-helpers.ts';

interface NotePyramid {
  top: string[];
  middle: string[];
  base: string[];
}

/**
 * Persists fragrance notes and their editorial story copy on the pivot table.
 * Resolves existing master records case-insensitively before inserting unseen note names.
 */
export async function persistProductNotes(
  supabase: SupabaseClient,
  productId: string,
  notes: NotePyramid,
  noteStories: NoteStory[]
): Promise<void> {
  const seenLayerKeys = new Set<string>();
  const allNotes = [
    ...notes.top.map((name) => ({ name: name.trim(), layer: 'TOP' as const })),
    ...notes.middle.map((name) => ({ name: name.trim(), layer: 'MIDDLE' as const })),
    ...notes.base.map((name) => ({ name: name.trim(), layer: 'BASE' as const })),
  ].filter((item) => {
    const key = normalizeNoteKey(item.name);
    if (!key) return false;
    const layerKey = `${item.layer}|${key}`;
    if (seenLayerKeys.has(layerKey)) return false;
    seenLayerKeys.add(layerKey);
    return true;
  });

  await supabase.from('product_notes').delete().eq('product_id', productId);
  if (allNotes.length === 0) return;

  const { data: existingRows, error: existingErr } = await supabase
    .from('fragrance_notes')
    .select('id, name');
  if (existingErr) throw new Error(existingErr.message);

  const idByLower = new Map<string, string>(
    (existingRows ?? []).map((n: { id: string; name: string }) => [normalizeNoteKey(n.name), n.id])
  );

  const missingNames: string[] = [];
  const queuedMissing = new Set<string>();
  for (const n of allNotes) {
    const key = normalizeNoteKey(n.name);
    if (!idByLower.has(key) && !queuedMissing.has(key)) {
      queuedMissing.add(key);
      missingNames.push(n.name);
    }
  }

  if (missingNames.length > 0) {
    const { error: notesErr } = await supabase
      .from('fragrance_notes')
      .upsert(missingNames.map((name) => ({ name })), {
        onConflict: 'name',
        ignoreDuplicates: true,
      });
    if (notesErr) throw new Error(notesErr.message);

    const { data: insertedRows, error: fetchErr } = await supabase
      .from('fragrance_notes')
      .select('id, name')
      .in('name', missingNames);
    if (fetchErr) throw new Error(fetchErr.message);

    for (const row of insertedRows ?? []) {
      idByLower.set(normalizeNoteKey(row.name), row.id);
    }
  }

  const storyByKey = new Map(
    noteStories.map((s) => [`${normalizeNoteKey(s.note)}|${s.layer}`, s])
  );

  const pivotRows = allNotes
    .map((n) => {
      const key = normalizeNoteKey(n.name);
      const story = storyByKey.get(`${key}|${n.layer.toLowerCase()}`);
      return {
        product_id: productId,
        note_id: idByLower.get(key),
        note_type: n.layer,
        display_name: story?.displayName?.trim() || null,
        story_tagline: story?.tagline?.trim() || null,
        story_paragraph: story?.paragraph?.trim() || null,
      };
    })
    .filter((row) => Boolean(row.note_id));

  if (pivotRows.length > 0) {
    const { error: pivotErr } = await supabase.from('product_notes').insert(pivotRows);
    if (pivotErr) throw new Error(pivotErr.message);
  }
}
