import type { SupabaseClient } from '@supabase/supabase-js';
import type { NoteStory } from '../types/index.ts';

interface NotePyramid {
  top: string[];
  middle: string[];
  base: string[];
}

/**
 * Persists fragrance notes and their editorial story copy on the pivot table.
 * Called only when Supabase is configured; the mock path stores noteStories directly.
 */
export async function persistProductNotes(
  supabase: SupabaseClient,
  productId: string,
  notes: NotePyramid,
  noteStories: NoteStory[]
): Promise<void> {
  const allNotes = [
    ...notes.top.map((name) => ({ name, layer: 'TOP' as const })),
    ...notes.middle.map((name) => ({ name, layer: 'MIDDLE' as const })),
    ...notes.base.map((name) => ({ name, layer: 'BASE' as const })),
  ];

  await supabase.from('product_notes').delete().eq('product_id', productId);
  if (allNotes.length === 0) return;

  const { error: notesErr } = await supabase
    .from('fragrance_notes')
    .upsert(allNotes.map((n) => ({ name: n.name })), {
      onConflict: 'name',
      ignoreDuplicates: true,
    });
  if (notesErr) throw new Error(notesErr.message);

  const { data: noteRows, error: fetchErr } = await supabase
    .from('fragrance_notes')
    .select('id, name')
    .in('name', allNotes.map((n) => n.name));
  if (fetchErr) throw new Error(fetchErr.message);

  const idByName = new Map<string, string>(
    (noteRows ?? []).map((n: { id: string; name: string }) => [n.name, n.id])
  );
  const storyByKey = new Map(
    noteStories.map((s) => [`${s.note.toLowerCase()}|${s.layer}`, s])
  );

  const pivotRows = allNotes
    .map((n) => {
      const story = storyByKey.get(`${n.name.toLowerCase()}|${n.layer.toLowerCase()}`);
      return {
        product_id: productId,
        note_id: idByName.get(n.name),
        note_type: n.layer,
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
