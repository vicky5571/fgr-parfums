import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  HERO_FIELD_LIMITS,
  buildDefaultHeroActs,
  canCrossfadeToVideo,
  parseHeroActParam,
  resolveHeroActCopy,
  resolveHeroClipAdvance,
  sanitizeHeroHref,
} from '../src/lib/hero-utils.ts';
import { getDictionary } from '../src/lib/i18n/index.ts';
import { mapDbRowToHeroAct, normalizeHeroActUpdateInput } from '../src/lib/hero-validation.ts';
import { translateHeroCopyWithMyMemory } from '../src/lib/hero-translate.ts';
import { getHeroActs, resetMemoryHeroActs, saveHeroActInDatabase } from '../src/lib/hero-data.ts';
import type { HeroActId, HeroLocaleCopy } from '../src/types/index.ts';

test('buildDefaultHeroActs: derives 3 bilingual acts matching HOME_DICTIONARY defaults', () => {
  const acts = buildDefaultHeroActs();
  assert.equal(acts.length, 3);
  assert.deepEqual(
    acts.map((a) => a.id),
    [1, 2, 3]
  );
  assert.equal(acts[0].locales.en.title, 'Scents that hold memory.');
  assert.equal(acts[0].locales.id.title, 'Wangi yang menyimpan ingatan.');
  assert.equal(acts[1].locales.en.title, 'After Sunrise');
  assert.equal(acts[2].locales.en.pyramidNotes.length, 3);
  assert.equal(acts[2].locales.id.pyramidNotes[0].level, 'Top');
  assert.equal(acts[2].primaryCtaHref, '/catalog');
  assert.equal(acts[2].secondaryCtaHref, '/journal');
});

test('sanitizeHeroHref: allows safe internal paths and rejects open redirects or scripts', () => {
  assert.deepEqual(sanitizeHeroHref('  /catalog  '), { valid: true, value: '/catalog' });
  assert.deepEqual(sanitizeHeroHref('/journal?tab=edp'), { valid: true, value: '/journal?tab=edp' });

  for (const unsafe of ['', 'catalog', '//evil.com', 'https://evil.com', 'javascript:alert(1)', '/bad path']) {
    assert.equal(sanitizeHeroHref(unsafe).valid, false, `Expected invalid href for "${unsafe}"`);
  }
});

test('normalizeHeroActUpdateInput: rejects out-of-range lengths, bad routes, or invalid Act 3 rows', () => {
  assert.equal(HERO_FIELD_LIMITS.body, 800);
  const defaults = buildDefaultHeroActs();
  const tooLongTitle = 'A'.repeat(HERO_FIELD_LIMITS.title + 1);
  const validLongBody = 'B'.repeat(800);
  const tooLongBody = 'B'.repeat(801);

  const okLongBody = normalizeHeroActUpdateInput({
    id: 1,
    locales: { ...defaults[0].locales, en: { ...defaults[0].locales.en, body: validLongBody } },
    primaryCtaHref: '/catalog',
    secondaryCtaHref: '',
  });
  assert.equal(okLongBody.valid, true);

  const badBody = normalizeHeroActUpdateInput({
    id: 1,
    locales: { ...defaults[0].locales, en: { ...defaults[0].locales.en, body: tooLongBody } },
    primaryCtaHref: '/catalog',
    secondaryCtaHref: '',
  });
  assert.equal(badBody.valid, false);

  const badTitle = normalizeHeroActUpdateInput({
    id: 1,
    locales: { ...defaults[0].locales, en: { ...defaults[0].locales.en, title: tooLongTitle } },
    primaryCtaHref: '/catalog',
    secondaryCtaHref: '',
  });
  assert.equal(badTitle.valid, false);

  const badHref = normalizeHeroActUpdateInput({
    id: 1,
    locales: defaults[0].locales,
    primaryCtaHref: 'https://google.com',
    secondaryCtaHref: '',
  });
  assert.equal(badHref.valid, false);

  const badActId = normalizeHeroActUpdateInput({
    id: 4 as unknown as HeroActId,
    locales: defaults[0].locales,
    primaryCtaHref: '/catalog',
    secondaryCtaHref: '',
  });
  assert.equal(badActId.valid, false);

  const missingRowAct3 = normalizeHeroActUpdateInput({
    id: 3,
    locales: {
      ...defaults[2].locales,
      en: { ...defaults[2].locales.en, pyramidNotes: defaults[2].locales.en.pyramidNotes.slice(0, 2) },
    },
    primaryCtaHref: '/catalog',
    secondaryCtaHref: '/journal',
  });
  assert.equal(missingRowAct3.valid, false);

  const validAct2 = normalizeHeroActUpdateInput({
    id: 2,
    locales: {
      en: { ...defaults[1].locales.en, title: '  Dusk in Java  ', secondaryCtaLabel: 'Should strip' },
      id: { ...defaults[1].locales.id, title: '  Senja di Jawa  ' },
    },
    primaryCtaHref: ' /bespoke ',
    secondaryCtaHref: 'https://ignored-on-act2.com',
  });
  assert.equal(validAct2.valid, true);
  if (validAct2.valid) {
    assert.equal(validAct2.data.locales.en.title, 'Dusk in Java');
    assert.equal(validAct2.data.locales.en.secondaryCtaLabel, '');
    assert.equal(validAct2.data.secondaryCtaHref, '');
    assert.equal(validAct2.data.primaryCtaHref, '/bespoke');
  }
});

test('mapDbRowToHeroAct & resolveHeroActCopy: safely recover partial rows', () => {
  const mapped = mapDbRowToHeroAct({
    id: 3,
    title_en: 'Custom Citrus Title',
    pyramid_rows_en: 'corrupt-json',
  });
  assert.equal(mapped.id, 3);
  assert.equal(mapped.locales.en.title, 'Custom Citrus Title');
  assert.equal(mapped.locales.en.pyramidNotes.length, 3);

  const resolved = resolveHeroActCopy([mapped], 3, 'en');
  assert.equal(resolved.title, 'Custom Citrus Title');
});

test('translateHeroCopyWithMyMemory: translates active Act fields, decodes entities, and skips empty values', async () => {
  const calls: string[] = [];
  const fakeFetch: typeof fetch = async (input) => {
    const url = String(input);
    calls.push(url);
    const q = new URL(url).searchParams.get('q') || '';
    const mockMap: Record<string, string> = {
      'Kehangatan senja': 'Evening warmth &amp; glow',
      "Diracik dari cendana's heart.": 'Crafted from sandalwood&#39;s heart.',
      'Jelajahi Koleksi': 'Explore Collection',
    };
    const translated = mockMap[q] ?? `EN(${q})`;
    return new Response(
      JSON.stringify({ responseStatus: 200, responseData: { translatedText: translated } }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  };

  const source: HeroLocaleCopy = {
    eyebrow: 'Should be skipped on Act 1',
    title: 'Kehangatan senja',
    spec: 'Should be skipped on Act 1',
    body: "Diracik dari cendana's heart.",
    primaryCtaLabel: 'Jelajahi Koleksi',
    secondaryCtaLabel: '',
    pyramidNotes: [],
  };

  const res = await translateHeroCopyWithMyMemory(
    { actId: 1, from: 'id', to: 'en', copy: source },
    fakeFetch
  );
  assert.equal(res.success, true);
  assert.equal(calls.length, 3);
  assert.equal(res.translated?.title, 'Evening warmth & glow');
  assert.equal(res.translated?.body, "Crafted from sandalwood's heart.");
  assert.equal(res.translated?.eyebrow, '');

  const longParagraph = `${'Aroma cendana klasik dari Solo yang diracik perlahan. '.repeat(8)}Setiap tetesnya merangkum warisan botani Nusantara.`.trim();
  const chunkQueries: string[] = [];
  const chunkFetch: typeof fetch = async (input) => {
    const q = new URL(String(input)).searchParams.get('q') || '';
    chunkQueries.push(q);
    return new Response(
      JSON.stringify({ responseStatus: 200, responseData: { translatedText: `TR(${q})` } }),
      { status: 200 }
    );
  };
  const chunkRes = await translateHeroCopyWithMyMemory(
    {
      actId: 1,
      from: 'id',
      to: 'en',
      copy: { ...source, title: '', primaryCtaLabel: '', body: longParagraph },
    },
    chunkFetch
  );
  assert.equal(chunkRes.success, true);
  assert.ok(chunkQueries.length >= 2, 'Long >450-char narrative body must split into multiple MyMemory queries');
  assert.ok(chunkQueries.every((q) => q.length <= 450), 'Each MyMemory query chunk must stay <= 450 chars');
});

test('translateHeroCopyWithMyMemory: fails cleanly on MYMEMORY WARNING quota strings, 429, and timeouts', async () => {
  const baseCopy = buildDefaultHeroActs()[0].locales.id;

  const warningFetch: typeof fetch = async () =>
    new Response(
      JSON.stringify({
        responseStatus: 200,
        responseData: {
          translatedText: 'MYMEMORY WARNING: YOU USED ALL AVAILABLE FREE TRANSLATIONS FOR TODAY.',
        },
      }),
      { status: 200 }
    );
  const warningRes = await translateHeroCopyWithMyMemory(
    { actId: 1, from: 'id', to: 'en', copy: baseCopy },
    warningFetch
  );
  assert.equal(warningRes.success, false);
  assert.equal(warningRes.rateLimited, true);

  const error429Fetch: typeof fetch = async () => new Response('Too many requests', { status: 429 });
  const rateRes = await translateHeroCopyWithMyMemory(
    { actId: 1, from: 'id', to: 'en', copy: baseCopy },
    error429Fetch
  );
  assert.equal(rateRes.success, false);
  assert.equal(rateRes.rateLimited, true);

  const networkFailFetch: typeof fetch = async () => {
    throw new DOMException('Timed out', 'TimeoutError');
  };
  const netRes = await translateHeroCopyWithMyMemory(
    { actId: 1, from: 'id', to: 'en', copy: baseCopy },
    networkFailFetch
  );
  assert.equal(netRes.success, false);
});

test('hero-data offline memory store: reads defaults and saves validated Act updates', async () => {
  resetMemoryHeroActs();
  const initial = await getHeroActs();
  assert.equal(initial.length, 3);

  const saved = await saveHeroActInDatabase({
    id: 1,
    locales: {
      en: { ...initial[0].locales.en, title: 'Timor Twilight.' },
      id: { ...initial[0].locales.id, title: 'Senja di Timor.' },
    },
    primaryCtaHref: '/bespoke',
    secondaryCtaHref: '',
  });
  assert.equal(saved.success, true);

  const updated = await getHeroActs();
  assert.equal(updated[0].locales.en.title, 'Timor Twilight.');
  assert.equal(updated[0].primaryCtaHref, '/bespoke');
  resetMemoryHeroActs();
});

test('translateHeroCopyWithMyMemory: translates Act 3 pyramid rows and rejects same-language pairs', async () => {
  const act3Id = buildDefaultHeroActs()[2].locales.id;
  const sameLang = await translateHeroCopyWithMyMemory({
    actId: 3,
    from: 'en',
    to: 'en',
    copy: buildDefaultHeroActs()[2].locales.en,
  });
  assert.equal(sameLang.success, false);

  const mockFetch: typeof fetch = async (input) => {
    const q = new URL(String(input)).searchParams.get('q') || '';
    return new Response(
      JSON.stringify({ responseStatus: 200, responseData: { translatedText: `EN:${q}` } }),
      { status: 200 }
    );
  };
  const act3Res = await translateHeroCopyWithMyMemory(
    { actId: 3, from: 'id', to: 'en', copy: act3Id },
    mockFetch
  );
  assert.equal(act3Res.success, true);
  assert.equal(act3Res.translated?.pyramidNotes.length, 3);
  assert.equal(act3Res.translated?.pyramidNotes[0].level, 'EN:Top');
});

test('parseHeroActParam & editHeroActAria: parse ?act= deep-links safely and localize ARIA copy', () => {
  assert.equal(parseHeroActParam('1'), 1);
  assert.equal(parseHeroActParam('2'), 2);
  assert.equal(parseHeroActParam('3'), 3);
  assert.equal(parseHeroActParam(['3', '1']), 3);

  for (const invalid of [undefined, '', '0', '99', 'invalid', '2.5']) {
    assert.equal(parseHeroActParam(invalid), 1);
  }

  assert.equal(getDictionary('en').home.hero.editHeroActAria(2), 'Edit Hero Act 2 in backoffice');
  assert.equal(getDictionary('id').home.hero.editHeroActAria(2), 'Edit Hero Act 2 di backoffice');
});

test('canCrossfadeToVideo & resolveHeroClipAdvance: gate crossfades on readyState >= 3 and self-loop otherwise', () => {
  for (const notReady of [undefined, 0, 1, 2]) {
    assert.equal(canCrossfadeToVideo(notReady), false);
  }
  for (const ready of [3, 4]) {
    assert.equal(canCrossfadeToVideo(ready), true);
  }

  assert.equal(
    resolveHeroClipAdvance({
      isPlaying: false,
      isTransitioning: false,
      isActive: true,
      ended: true,
      currentTime: 10,
      duration: 10,
      standbyReadyState: 4,
    }),
    'none'
  );
  assert.equal(
    resolveHeroClipAdvance({
      isPlaying: true,
      isTransitioning: true,
      isActive: true,
      ended: true,
      currentTime: 10,
      duration: 10,
      standbyReadyState: 4,
    }),
    'none'
  );
  assert.equal(
    resolveHeroClipAdvance({
      isPlaying: true,
      isTransitioning: false,
      isActive: false,
      ended: true,
      currentTime: 10,
      duration: 10,
      standbyReadyState: 4,
    }),
    'none'
  );
  assert.equal(
    resolveHeroClipAdvance({
      isPlaying: true,
      isTransitioning: false,
      isActive: true,
      ended: false,
      currentTime: 1.5,
      duration: 2,
      standbyReadyState: 4,
    }),
    'none'
  );

  // Standby not ready: wait past 0.9s lead until 0.12s self-loop window or ended
  assert.equal(
    resolveHeroClipAdvance({
      isPlaying: true,
      isTransitioning: false,
      isActive: true,
      ended: false,
      currentTime: 9.5,
      duration: 10,
      standbyReadyState: 2,
    }),
    'none'
  );
  assert.equal(
    resolveHeroClipAdvance({
      isPlaying: true,
      isTransitioning: false,
      isActive: true,
      ended: false,
      currentTime: 9.9,
      duration: 10,
      standbyReadyState: 1,
    }),
    'self-loop'
  );
  assert.equal(
    resolveHeroClipAdvance({
      isPlaying: true,
      isTransitioning: false,
      isActive: true,
      ended: true,
      currentTime: 10,
      duration: 10,
      standbyReadyState: 0,
    }),
    'self-loop'
  );

  // Standby ready (>= 3): crossfade at <= 0.9s remaining or ended
  assert.equal(
    resolveHeroClipAdvance({
      isPlaying: true,
      isTransitioning: false,
      isActive: true,
      ended: false,
      currentTime: 9.2,
      duration: 10,
      standbyReadyState: 3,
    }),
    'crossfade'
  );
  assert.equal(
    resolveHeroClipAdvance({
      isPlaying: true,
      isTransitioning: false,
      isActive: true,
      ended: true,
      currentTime: 10,
      duration: 10,
      standbyReadyState: 4,
    }),
    'crossfade'
  );
});

test('ADR-0063 HeroVideoCanvas & globals.css: priority ambient poster, onPlaying reveal, and reduced-motion guard', () => {
  const canvasSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/home/HeroVideoCanvas.tsx'), 'utf8');
  const globalsSrc = fs.readFileSync(path.join(process.cwd(), 'src/app/globals.css'), 'utf8');

  assert.ok(canvasSrc.split('\n').length < 250, 'HeroVideoCanvas.tsx must stay < 250 LOC');
  assert.match(canvasSrc, /<Image[\s\S]*src="\/images\/hero\/hero-poster\.webp"[\s\S]*priority/);
  assert.match(canvasSrc, /hasStartedPlayback/);
  assert.match(canvasSrc, /resolveHeroClipAdvance/);
  assert.doesNotMatch(canvasSrc, /type="video\/webm"/);

  assert.match(globalsSrc, /@keyframes hero-poster-drift/);
  assert.match(globalsSrc, /@media \(prefers-reduced-motion: no-preference\)[\s\S]*\.hero-ambient-poster/);
  assert.match(globalsSrc, /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.hero-ambient-poster[\s\S]*animation:\s*none\s*!important/);
});
