import type {
  AppLanguage,
  HeroActId,
  HeroLocaleCopy,
  HeroPyramidRow,
  HeroTranslateInput,
  HeroTranslateResult,
} from '../types/index.ts';

const MYMEMORY_ENDPOINT = 'https://api.mymemory.translated.net/get';
const MYMEMORY_TIMEOUT_MS = 6000;

const ACTIVE_TEXT_KEYS: Record<HeroActId, ReadonlyArray<keyof Omit<HeroLocaleCopy, 'pyramidNotes'>>> = {
  1: ['title', 'body', 'primaryCtaLabel'],
  2: ['eyebrow', 'title', 'spec', 'body', 'primaryCtaLabel'],
  3: ['title', 'primaryCtaLabel', 'secondaryCtaLabel'],
};

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;|&#039;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

function isQuotaWarning(text: string, status: number, responseStatus?: number): boolean {
  if (status === 429 || responseStatus === 429) return true;
  return /MYMEMORY\s+WARNING/i.test(text);
}

async function translateSingleSegment(
  text: string,
  from: AppLanguage,
  to: AppLanguage,
  fetcher: typeof fetch
): Promise<{ ok: true; value: string } | { ok: false; rateLimited: boolean; error: string }> {
  const cleanSource = text.trim();
  if (!cleanSource) return { ok: true, value: '' };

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
        error: res.status === 429
          ? 'MyMemory free daily quota reached. Please edit fields manually or try again later.'
          : `Translation service unavailable (HTTP ${res.status}). Please edit manually.`,
      };
    }

    const json = (await res.json()) as {
      responseStatus?: number | string;
      responseData?: { translatedText?: string };
    };
    const rawTranslated = typeof json?.responseData?.translatedText === 'string'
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
    const res = await translateSingleSegment(copy[key] || '', from, to, fetcher);
    if (!res.ok) return { success: false, rateLimited: res.rateLimited, error: res.error };
    out[key] = res.value;
  }

  if (actId === 3) {
    const rows: HeroPyramidRow[] = [];
    for (const row of copy.pyramidNotes || []) {
      const levelRes = await translateSingleSegment(row.level || '', from, to, fetcher);
      if (!levelRes.ok) return { success: false, rateLimited: levelRes.rateLimited, error: levelRes.error };
      const notesRes = await translateSingleSegment(row.notes || '', from, to, fetcher);
      if (!notesRes.ok) return { success: false, rateLimited: notesRes.rateLimited, error: notesRes.error };
      rows.push({ level: levelRes.value, notes: notesRes.value });
    }
    out.pyramidNotes = rows;
  }

  return { success: true, translated: out };
}
