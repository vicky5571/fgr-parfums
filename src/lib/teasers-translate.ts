import type {
  AppLanguage,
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

async function translateSectionFields<T extends object>(
  source: T,
  keys: ReadonlyArray<keyof T>,
  from: AppLanguage,
  to: AppLanguage,
  fetcher: typeof fetch
): Promise<
  | { ok: true; data: T }
  | { ok: false; rateLimited: boolean; error: string }
> {
  const next = { ...source };
  for (const key of keys) {
    const res = await translateSegmentWithMyMemory(String(source[key] || ''), from, to, fetcher);
    if (!res.ok) return { ok: false, rateLimited: res.rateLimited, error: res.error };
    (next[key] as unknown as string) = res.value;
  }
  return { ok: true, data: next };
}

/** Translates Editorial Teasers copy via MyMemory, scoped to a single section or both cards. */
export async function translateTeasersCopyWithMyMemory(
  input: EditorialTeasersTranslateInput,
  fetcher: typeof fetch = fetch
): Promise<EditorialTeasersTranslateResult> {
  const { from, to, copy, section } = input;
  if (from === to) {
    return { success: false, error: 'Source and target languages must differ.' };
  }

  const doJournal = !section || section === 'journal';
  const doBespoke = !section || section === 'bespoke';
  const hasJournal = doJournal && JOURNAL_KEYS.some((k) => Boolean(copy.journal[k]?.trim()));
  const hasBespoke = doBespoke && BESPOKE_KEYS.some((k) => Boolean(copy.bespoke[k]?.trim()));

  if (!hasJournal && !hasBespoke) {
    return { success: false, error: 'Enter source copy first before translating.' };
  }

  let journal: EditorialTeaserJournalLocaleCopy = { ...copy.journal };
  if (doJournal) {
    const res = await translateSectionFields(copy.journal, JOURNAL_KEYS, from, to, fetcher);
    if (!res.ok) return { success: false, rateLimited: res.rateLimited, error: res.error };
    journal = res.data;
  }

  let bespoke: EditorialTeaserBespokeLocaleCopy = { ...copy.bespoke };
  if (doBespoke) {
    const res = await translateSectionFields(copy.bespoke, BESPOKE_KEYS, from, to, fetcher);
    if (!res.ok) return { success: false, rateLimited: res.rateLimited, error: res.error };
    bespoke = res.data;
  }

  const translated: EditorialTeasersLocaleCopy = { journal, bespoke };
  return { success: true, translated };
}
