import type {
  HighlightLocaleCopy,
  HighlightTranslateInput,
  HighlightTranslateResult,
} from '../types/index.ts';
import { translateSegmentWithMyMemory } from './mymemory-translate.ts';

const HIGHLIGHT_COPY_KEYS: ReadonlyArray<keyof HighlightLocaleCopy> = [
  'chapterBadge',
  'tagline',
  'storyProse',
];

/** Translates highlight slot narrative copy (chapterBadge, tagline, storyProse) via MyMemory. */
export async function translateHighlightCopyWithMyMemory(
  input: HighlightTranslateInput,
  fetcher: typeof fetch = fetch
): Promise<HighlightTranslateResult> {
  const { from, to, copy } = input;
  if (from === to) {
    return { success: false, error: 'Source and target languages must differ.' };
  }

  const hasAnyText = HIGHLIGHT_COPY_KEYS.some((key) => Boolean(copy[key]?.trim()));
  if (!hasAnyText) {
    return { success: false, error: 'Enter source copy first before translating.' };
  }

  const translated: HighlightLocaleCopy = {
    chapterBadge: '',
    tagline: '',
    storyProse: '',
  };

  for (const key of HIGHLIGHT_COPY_KEYS) {
    const res = await translateSegmentWithMyMemory(copy[key] || '', from, to, fetcher);
    if (!res.ok) {
      return { success: false, rateLimited: res.rateLimited, error: res.error };
    }
    translated[key] = res.value;
  }

  return { success: true, translated };
}
