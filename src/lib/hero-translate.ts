import type {
  HeroActId,
  HeroLocaleCopy,
  HeroPyramidRow,
  HeroTranslateInput,
  HeroTranslateResult,
} from '../types/index.ts';
import { translateSegmentWithMyMemory } from './mymemory-translate.ts';

const ACTIVE_TEXT_KEYS: Record<HeroActId, ReadonlyArray<keyof Omit<HeroLocaleCopy, 'pyramidNotes'>>> = {
  1: ['title', 'body', 'primaryCtaLabel'],
  2: ['eyebrow', 'title', 'spec', 'body', 'primaryCtaLabel'],
  3: ['title', 'primaryCtaLabel', 'secondaryCtaLabel'],
};

export async function translateHeroCopyWithMyMemory(
  input: HeroTranslateInput,
  fetcher: typeof fetch = fetch
): Promise<HeroTranslateResult> {
  const { actId, from, to, copy } = input;
  if (from === to) {
    return { success: false, error: 'Source and target languages must differ.' };
  }

  const keys = ACTIVE_TEXT_KEYS[actId];
  const hasAnyText =
    keys.some((k) => Boolean(copy[k]?.trim())) ||
    (actId === 3 && (copy.pyramidNotes || []).some((r) => Boolean(r.level?.trim() || r.notes?.trim())));

  if (!hasAnyText) {
    return { success: false, error: 'Enter source copy first before translating.' };
  }

  const out: HeroLocaleCopy = {
    eyebrow: '',
    title: '',
    spec: '',
    body: '',
    primaryCtaLabel: '',
    secondaryCtaLabel: '',
    pyramidNotes: [],
  };

  for (const key of keys) {
    const res = await translateSegmentWithMyMemory(copy[key] || '', from, to, fetcher);
    if (!res.ok) return { success: false, rateLimited: res.rateLimited, error: res.error };
    out[key] = res.value;
  }

  if (actId === 3) {
    const rows: HeroPyramidRow[] = [];
    for (const row of copy.pyramidNotes || []) {
      const levelRes = await translateSegmentWithMyMemory(row.level || '', from, to, fetcher);
      if (!levelRes.ok) return { success: false, rateLimited: levelRes.rateLimited, error: levelRes.error };
      const notesRes = await translateSegmentWithMyMemory(row.notes || '', from, to, fetcher);
      if (!notesRes.ok) return { success: false, rateLimited: notesRes.rateLimited, error: notesRes.error };
      rows.push({ level: levelRes.value, notes: notesRes.value });
    }
    out.pyramidNotes = rows;
  }

  return { success: true, translated: out };
}
