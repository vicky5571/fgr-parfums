import type { NoteLayer, NoteStory } from '../types/index.ts';
import type { FragranceNoteWithStats } from './notes-data.ts';

/**
 * Normalizes a fragrance note name for case-insensitive lookup keys.
 */
export function normalizeNoteKey(name: string): string {
  return name.trim().toLowerCase();
}

/**
 * Finds an exact case-insensitive match inside the master fragrance notes catalog.
 */
export function findExactMasterMatch(
  input: string,
  catalog: FragranceNoteWithStats[]
): FragranceNoteWithStats | undefined {
  const key = normalizeNoteKey(input);
  if (!key) return undefined;
  return catalog.find((n) => normalizeNoteKey(n.name) === key);
}

/**
 * Resolves raw user note input to its canonical master spelling if present, else returns trimmed text.
 */
export function resolveCanonicalNoteName(
  input: string,
  catalog: Array<{ name: string }>
): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  const key = trimmed.toLowerCase();
  const match = catalog.find((n) => normalizeNoteKey(n.name) === key);
  return match ? match.name : trimmed;
}

/**
 * Checks case-insensitively whether a target note already exists in a single pyramid layer.
 */
export function hasNoteInLayer(layerNotes: string[], targetName: string): boolean {
  const key = normalizeNoteKey(targetName);
  if (!key) return false;
  return layerNotes.some((n) => normalizeNoteKey(n) === key);
}

/**
 * Returns other pyramid layers (excluding activeLayer) that currently include the given note.
 */
export function getCrossLayerUsage(
  noteName: string,
  activeLayer: NoteLayer,
  pyramid: { top: string[]; middle: string[]; base: string[] }
): NoteLayer[] {
  const layers: NoteLayer[] = ['top', 'middle', 'base'];
  return layers.filter(
    (layer) => layer !== activeLayer && hasNoteInLayer(pyramid[layer], noteName)
  );
}

/**
 * Extracts distinct sorted "Famili Olfaktori" labels from the master catalog.
 */
export function extractOlfactoryFamilies(catalog: FragranceNoteWithStats[]): string[] {
  const set = new Set<string>();
  for (const item of catalog) {
    set.add(item.olfactoryFamily?.trim() || 'Aromatic');
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

/**
 * Filters master notes by search query and family, sorting by usage descending then A-Z.
 */
export function filterAndSortMasterNotes(
  catalog: FragranceNoteWithStats[],
  searchQuery: string,
  selectedFamily: string
): FragranceNoteWithStats[] {
  const q = normalizeNoteKey(searchQuery);
  return [...catalog]
    .filter((item) => {
      const family = item.olfactoryFamily?.trim() || 'Aromatic';
      if (selectedFamily !== 'ALL' && family !== selectedFamily) return false;
      if (!q) return true;
      return item.name.toLowerCase().includes(q) || family.toLowerCase().includes(q);
    })
    .sort((a, b) => {
      const usageDiff = (b.totalUsage ?? 0) - (a.totalUsage ?? 0);
      if (usageDiff !== 0) return usageDiff;
      return a.name.localeCompare(b.name);
    });
}

function dedupeLayer(names: string[], catalog: Array<{ name: string }>): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of names) {
    const canonical = resolveCanonicalNoteName(raw, catalog);
    const key = normalizeNoteKey(canonical);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push(canonical);
  }
  return result;
}

/**
 * Canonicalizes all pyramid note names against the master catalog and aligns note stories.
 */
export function canonicalizePyramidPayload(
  notes: { top: string[]; middle: string[]; base: string[] },
  stories: NoteStory[],
  catalog: Array<{ name: string }>
): {
  notes: { top: string[]; middle: string[]; base: string[] };
  noteStories: NoteStory[];
} {
  const canonicalNotes = {
    top: dedupeLayer(notes.top, catalog),
    middle: dedupeLayer(notes.middle, catalog),
    base: dedupeLayer(notes.base, catalog),
  };

  const storyByKey = new Map<string, NoteStory>();
  for (const story of stories) {
    const canonical = resolveCanonicalNoteName(story.note, catalog);
    const noteKey = normalizeNoteKey(canonical);
    if (!noteKey) continue;
    const key = `${noteKey}|${story.layer}`;
    if (!storyByKey.has(key)) {
      storyByKey.set(key, { ...story, note: canonical });
    }
  }

  return { notes: canonicalNotes, noteStories: Array.from(storyByKey.values()) };
}
