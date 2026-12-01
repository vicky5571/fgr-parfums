import type {
  OlfactoryGuideLocaleCopy,
  OlfactoryGuideTranslateInput,
  OlfactoryGuideTranslateResult,
} from '../types/index.ts';
import { translateSegmentWithMyMemory } from './mymemory-translate.ts';

const GUIDE_COPY_KEYS: ReadonlyArray<keyof OlfactoryGuideLocaleCopy> = [
  'eyebrow',
  'heading',
  'body',
  'ctaLabel',
];

/** Translates Olfactory Guide intro copy (eyebrow, heading, body, ctaLabel) via MyMemory. */
export async function translateGuideCopyWithMyMemory(
  input: OlfactoryGuideTranslateInput,
  fetcher: typeof fetch = fetch
): Promise<OlfactoryGuideTranslateResult> {
  const { from, to, copy } = input;
  if (from === to) {
    return { success: false, error: 'Source and target languages must differ.' };
  }

  const hasAnyText = GUIDE_COPY_KEYS.some((key) => Boolean(copy[key]?.trim()));
  if (!hasAnyText) {
    return { success: false, error: 'Enter source copy first before translating.' };
  }

  const translated: OlfactoryGuideLocaleCopy = {
    eyebrow: '',
    heading: '',
    body: '',
    ctaLabel: '',
  };

  for (const key of GUIDE_COPY_KEYS) {
    const res = await translateSegmentWithMyMemory(copy[key] || '', from, to, fetcher);
    if (!res.ok) {
      return { success: false, rateLimited: res.rateLimited, error: res.error };
    }
    translated[key] = res.value;
  }

  return { success: true, translated };
}
