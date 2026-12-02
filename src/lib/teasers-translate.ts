import type {
  EditorialTeaserBespokeLocaleCopy,
  EditorialTeaserJournalLocaleCopy,
  EditorialTeasersLocaleCopy,
  EditorialTeasersTranslateInput,
  EditorialTeasersTranslateResult,
} from '../types/index.ts';
import { translateSegmentWithMyMemory } from './mymemory-translate.ts';

const JOURNAL_KEYS: ReadonlyArray<keyof EditorialTeaserJournalLocaleCopy> = [
  'eyebrow',
  'fallbackTitle',
  'fallbackExcerpt',
  'ctaLabel',
];

const BESPOKE_KEYS: ReadonlyArray<keyof EditorialTeaserBespokeLocaleCopy> = [
  'eyebrow',
  'title',
  'body',
  'ctaLabel',
];

/** Translates all 8 Editorial Teasers fields (Journal + Bespoke cards) via MyMemory. */
export async function translateTeasersCopyWithMyMemory(
  input: EditorialTeasersTranslateInput,
  fetcher: typeof fetch = fetch
): Promise<EditorialTeasersTranslateResult> {
  const { from, to, copy } = input;
  if (from === to) {
    return { success: false, error: 'Source and target languages must differ.' };
  }

  const hasJournal = JOURNAL_KEYS.some((k) => Boolean(copy.journal[k]?.trim()));
  const hasBespoke = BESPOKE_KEYS.some((k) => Boolean(copy.bespoke[k]?.trim()));
  if (!hasJournal && !hasBespoke) {
    return { success: false, error: 'Enter source copy first before translating.' };
  }

  const journal: EditorialTeaserJournalLocaleCopy = { eyebrow: '', fallbackTitle: '', fallbackExcerpt: '', ctaLabel: '' };
  for (const key of JOURNAL_KEYS) {
    const res = await translateSegmentWithMyMemory(copy.journal[key] || '', from, to, fetcher);
    if (!res.ok) return { success: false, rateLimited: res.rateLimited, error: res.error };
    journal[key] = res.value;
  }

  const bespoke: EditorialTeaserBespokeLocaleCopy = { eyebrow: '', title: '', body: '', ctaLabel: '' };
  for (const key of BESPOKE_KEYS) {
    const res = await translateSegmentWithMyMemory(copy.bespoke[key] || '', from, to, fetcher);
    if (!res.ok) return { success: false, rateLimited: res.rateLimited, error: res.error };
    bespoke[key] = res.value;
  }

  const translated: EditorialTeasersLocaleCopy = { journal, bespoke };
  return { success: true, translated };
}
