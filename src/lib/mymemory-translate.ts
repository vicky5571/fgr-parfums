import type { AppLanguage } from '../types/index.ts';

const MYMEMORY_ENDPOINT = 'https://api.mymemory.translated.net/get';
const MYMEMORY_TIMEOUT_MS = 6000;
const MYMEMORY_SAFE_CHUNK_CHARS = 450;

/**
 * Splits long prose cleanly on sentence or word boundaries so every MyMemory GET
 * request stays safely below its 500-character query limit.
 */
export function splitTranslationChunks(text: string, maxChars = MYMEMORY_SAFE_CHUNK_CHARS): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  if (trimmed.length <= maxChars) return [trimmed];

  const chunks: string[] = [];
  let rest = trimmed;
  while (rest.length > maxChars) {
    const windowSlice = rest.slice(0, maxChars);
    const sentenceCut = Math.max(windowSlice.lastIndexOf('. '), windowSlice.lastIndexOf('! '), windowSlice.lastIndexOf('? '), windowSlice.lastIndexOf('\n'));
    const spaceCut = windowSlice.lastIndexOf(' ');
    const cutAt = sentenceCut > Math.floor(maxChars * 0.4) ? sentenceCut + 1 : spaceCut > 0 ? spaceCut : maxChars;
    chunks.push(rest.slice(0, cutAt).trim());
    rest = rest.slice(cutAt).trim();
  }
  if (rest) chunks.push(rest);
  return chunks.filter(Boolean);
}

export type SegmentTranslateResult =
  | { ok: true; value: string }
  | { ok: false; rateLimited: boolean; error: string };

export function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;|&#039;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

export function isQuotaWarning(text: string, status: number, responseStatus?: number): boolean {
  if (status === 429 || responseStatus === 429) return true;
  return /MYMEMORY\s+WARNING/i.test(text);
}

async function translateSingleChunkWithMyMemory(
  cleanSource: string,
  from: AppLanguage,
  to: AppLanguage,
  fetcher: typeof fetch
): Promise<SegmentTranslateResult> {
  const url = `${MYMEMORY_ENDPOINT}?q=${encodeURIComponent(cleanSource)}&langpair=${from}|${to}`;
  try {
    const res = await fetcher(url, {
      method: 'GET',
      cache: 'no-store',
      signal: AbortSignal.timeout(MYMEMORY_TIMEOUT_MS),
    });

    if (!res.ok) {
      return {
        ok: false,
        rateLimited: res.status === 429,
        error:
          res.status === 429
            ? 'MyMemory free daily quota reached. Please edit fields manually or try again later.'
            : `Translation service unavailable (HTTP ${res.status}). Please edit manually.`,
      };
    }

    const json = (await res.json()) as {
      responseStatus?: number | string;
      responseData?: { translatedText?: string };
    };
    const rawTranslated =
      typeof json?.responseData?.translatedText === 'string'
        ? json.responseData.translatedText.trim()
        : '';
    const bodyStatus = json?.responseStatus !== undefined ? Number(json.responseStatus) : 200;

    if (isQuotaWarning(rawTranslated, res.status, bodyStatus)) {
      return {
        ok: false,
        rateLimited: true,
        error: 'MyMemory free daily quota reached. Your text was preserved — please edit manually.',
      };
    }

    if (bodyStatus !== 200 || !rawTranslated) {
      return {
        ok: false,
        rateLimited: false,
        error: 'Translation provider did not return usable text. Please edit fields manually.',
      };
    }

    return { ok: true, value: decodeHtmlEntities(rawTranslated) };
  } catch {
    return {
      ok: false,
      rateLimited: false,
      error: 'Translation request timed out or could not reach MyMemory. Your text was kept safely.',
    };
  }
}

/**
 * Translates text (automatically chunking prose > 450 chars) via MyMemory's
 * key-less public endpoint with entity decoding, 6s timeout, and quota guards.
 */
export async function translateSegmentWithMyMemory(
  text: string,
  from: AppLanguage,
  to: AppLanguage,
  fetcher: typeof fetch = fetch
): Promise<SegmentTranslateResult> {
  const chunks = splitTranslationChunks(text);
  if (chunks.length === 0) return { ok: true, value: '' };

  const translatedParts: string[] = [];
  for (const chunk of chunks) {
    const res = await translateSingleChunkWithMyMemory(chunk, from, to, fetcher);
    if (!res.ok) return res;
    translatedParts.push(res.value);
  }
  return { ok: true, value: translatedParts.join(' ') };
}
