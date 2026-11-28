import type { NoteStory } from '../types/index.ts';

type StoryRow = [note: string, layer: NoteStory['layer'], tagline: string, paragraph: string];

function build(rows: StoryRow[]): NoteStory[] {
  return rows.map(([note, layer, tagline, paragraph]) => ({ note, layer, tagline, paragraph }));
}

export const MOCK_NOTE_STORIES: Record<string, NoteStory[]> = {};
