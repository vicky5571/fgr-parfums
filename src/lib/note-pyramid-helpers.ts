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
      const { displayName, ...rest } = story;
      const trimmedDisplay = displayName?.trim();
      storyByKey.set(key, {
        ...rest,
        note: canonical,
        ...(trimmedDisplay ? { displayName: trimmedDisplay } : {}),
      });
    }
  }

  return { notes: canonicalNotes, noteStories: Array.from(storyByKey.values()) };
}

function maxFuzzyDistance(length: number): number {
  if (length < 4) return 0;
  return length >= 7 ? 2 : 1;
}

/**
 * Computes Restricted Damerau-Levenshtein edit distance for single-character typo matching.
 */
export function damerauLevenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[][] = Array.from({ length: m + 1 }, () => Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, dp[i - 2][j - 2] + 1);
      }
      dp[i][j] = val;
    }
  }
  return dp[m][n];
}

function getNoteTypoDistance(queryKey: string, noteName: string): number | null {
  const maxDist = maxFuzzyDistance(queryKey.length);
  if (maxDist === 0) return null;

  const fullKey = normalizeNoteKey(noteName);
  let best = damerauLevenshteinDistance(queryKey, fullKey);
  for (const token of fullKey.split(/[\s/()-]+/)) {
    if (token.length < 3) continue;
    const tokenDist = damerauLevenshteinDistance(queryKey, token);
    if (tokenDist < best) best = tokenDist;
  }
  return best <= maxDist ? best : null;
}

/**
 * Finds closest master notes for typo queries not covered by direct substring filtering.
 */
export function findFuzzyMasterMatches(
  catalog: FragranceNoteWithStats[],
  searchQuery: string,
  selectedFamily: string,
  excludeIds: Set<string> = new Set()
): FragranceNoteWithStats[] {
  const q = normalizeNoteKey(searchQuery);
  if (q.length < 4) return [];

  const scored: Array<{ note: FragranceNoteWithStats; dist: number }> = [];
  for (const item of catalog) {
    if (excludeIds.has(item.id)) continue;
    const family = item.olfactoryFamily?.trim() || 'Aromatic';
    if (selectedFamily !== 'ALL' && family !== selectedFamily) continue;
    const dist = getNoteTypoDistance(q, item.name);
    if (dist !== null) scored.push({ note: item, dist });
  }

  return scored
    .sort((a, b) => {
      if (a.dist !== b.dist) return a.dist - b.dist;
      const usageDiff = (b.note.totalUsage ?? 0) - (a.note.totalUsage ?? 0);
      if (usageDiff !== 0) return usageDiff;
      return a.note.name.localeCompare(b.note.name);
    })
    .map((entry) => entry.note);
}

/**
 * Resolves Enter / confirm action strictly to an existing unselected master note; never creates net-new notes.
 */
export function resolveEnterMasterMatch(
  catalog: FragranceNoteWithStats[],
  searchQuery: string,
  selectedFamily: string,
  activeLayerNotes: string[] = []
): FragranceNoteWithStats | undefined {
  const q = normalizeNoteKey(searchQuery);
  if (!q) return undefined;

  const isEligible = (item: FragranceNoteWithStats) => !hasNoteInLayer(activeLayerNotes, item.name);
  const exact = findExactMasterMatch(q, catalog);
  if (exact) {
    return isEligible(exact) ? exact : undefined;
  }

  const direct = filterAndSortMasterNotes(catalog, q, selectedFamily).find(isEligible);
  if (direct) return direct;

  return findFuzzyMasterMatches(catalog, q, selectedFamily).find(isEligible);
}
