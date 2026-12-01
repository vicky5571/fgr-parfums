import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HIGHLIGHT_FIELD_LIMITS,
  applyProductCopyToSlot,
  deriveDarkCanvasFromAccent,
  deriveProductDefaultCopy,
  mapDbRowToHighlightSlot,
  normalizeHighlightSlotUpdateInput,
  parseHighlightSlotParam,
} from '../src/lib/highlight-validation.ts';
import {
  buildSeedHighlightSlots,
  getHighlightSlotConfigs,
  isMissingHighlightTableError,
  remapFallbackSlotsToEntities,
  resetMemoryHighlightSlots,
  resolveLiveHighlightStories,
  saveHighlightSlotInDatabase,
} from '../src/lib/highlight-data.ts';
import { translateHighlightCopyWithMyMemory } from '../src/lib/highlight-translate.ts';
import { getDictionary } from '../src/lib/i18n/index.ts';
import { MOCK_PRODUCTS } from '../src/lib/mock-data.ts';
import { MOCK_JOURNAL_ARTICLES } from '../src/lib/mock-journal.ts';
import type { HighlightSlotConfig, HighlightSlotId, Product } from '../src/types/index.ts';

test('parseHighlightSlotParam: parses ?slot=1..4 safely and defaults to 1', () => {
  assert.equal(parseHighlightSlotParam('1'), 1);
  assert.equal(parseHighlightSlotParam('2'), 2);
  assert.equal(parseHighlightSlotParam('3'), 3);
  assert.equal(parseHighlightSlotParam('4'), 4);
  assert.equal(parseHighlightSlotParam(['4', '2']), 4);

  for (const invalid of [undefined, '', '0', '5', '99', '2.5', 'bad']) {
    assert.equal(parseHighlightSlotParam(invalid), 1);
  }
});

test('deriveDarkCanvasFromAccent: returns mapped presets and safe dark hex for arbitrary colors', () => {
  assert.equal(deriveDarkCanvasFromAccent('#C57A24'), '#100d08');
  assert.equal(deriveDarkCanvasFromAccent('#6e44b8'), '#0b0814');
  assert.match(deriveDarkCanvasFromAccent('#AABBCC'), /^#[0-9a-f]{6}$/);
  assert.equal(deriveDarkCanvasFromAccent('invalid'), '#0d0c10');
});

test('normalizeHighlightSlotUpdateInput: blocks enabled slot without product, enforces length caps, and trims cleanly', () => {
  const seed = buildSeedHighlightSlots()[0];

  const missingProduct = normalizeHighlightSlotUpdateInput({
    id: 1,
    productId: null,
    journalId: null,
    isEnabled: true,
    locales: seed.locales,
  });
  assert.equal(missingProduct.valid, false);

  const disabledEmpty = normalizeHighlightSlotUpdateInput({
    id: 2,
    productId: '   ',
    journalId: '',
    isEnabled: false,
    locales: seed.locales,
  });
  assert.equal(disabledEmpty.valid, true);
  if (disabledEmpty.valid) {
    assert.equal(disabledEmpty.data.productId, null);
    assert.equal(disabledEmpty.data.journalId, null);
  }

  const tooLongProse = normalizeHighlightSlotUpdateInput({
    id: 1,
    productId: 'prod-1',
    journalId: null,
    isEnabled: true,
    locales: {
      ...seed.locales,
      en: { ...seed.locales.en, storyProse: 'X'.repeat(HIGHLIGHT_FIELD_LIMITS.storyProse + 1) },
    },
  });
  assert.equal(tooLongProse.valid, false);

  const badId = normalizeHighlightSlotUpdateInput({
    id: 5 as unknown as HighlightSlotId,
    productId: 'prod-1',
    journalId: null,
    isEnabled: true,
    locales: seed.locales,
  });
  assert.equal(badId.valid, false);
});

test('mapDbRowToHighlightSlot: safely maps partial database rows', () => {
  const mapped = mapDbRowToHighlightSlot({
    id: 3,
    product_id: '  uuid-prod-3  ',
    journal_id: '  ',
    is_enabled: false,
    chapter_badge_en: ' CHAPTER THREE ',
  });
  assert.equal(mapped.id, 3);
  assert.equal(mapped.productId, 'uuid-prod-3');
  assert.equal(mapped.journalId, null);
  assert.equal(mapped.isEnabled, false);
  assert.equal(mapped.locales.en.chapterBadge, 'CHAPTER THREE');
  assert.equal(mapped.locales.id.tagline, '');
});

test('resolveLiveHighlightStories: derives live pricing/accords, drops archived products & draft journals, and renumbers dynamically', () => {
  const activeProduct: Product = {
    ...MOCK_PRODUCTS[0],
    id: 'live-p1',
    slug: 'live-cendana',
    name: 'Live Cendana',
    tagline: 'Fallback tagline copy',
    description: 'Fallback full description',
    isActive: true,
    notes: { top: ['Bergamot'], middle: ['Rose', 'Bergamot'], base: ['Sandalwood', 'Musk'] },
    variants: [
      { id: 'v1', productId: 'live-p1', name: '50ml', sizeMl: 50, price: 310000, status: 'IN_STOCK', displayOrder: 2 },
      { id: 'v2', productId: 'live-p1', name: '30ml', sizeMl: 30, price: 195000, status: 'IN_STOCK', displayOrder: 1 },
    ],
  };
  const archivedProduct: Product = {
    ...MOCK_PRODUCTS[1],
    id: 'live-p2',
    isActive: false,
  };
  const imagelessProduct: Product = {
    ...MOCK_PRODUCTS[2],
    id: 'live-p3',
    isActive: true,
    images: [],
  };

  const draftArticle = { ...MOCK_JOURNAL_ARTICLES[0], id: 'art-draft', isPublished: false };
  const pubArticle = { ...MOCK_JOURNAL_ARTICLES[1], id: 'art-pub', isPublished: true };

  const slots: HighlightSlotConfig[] = [
    {
      id: 2,
      productId: archivedProduct.id,
      journalId: pubArticle.id,
      isEnabled: true,
      locales: {
        en: { chapterBadge: 'CH 2', tagline: 'Hidden archived', storyProse: 'Should not show' },
        id: { chapterBadge: 'BABAK 2', tagline: 'Arsip', storyProse: 'Tersembunyi' },
      },
    },
    {
      id: 1,
      productId: activeProduct.id,
      journalId: draftArticle.id,
      isEnabled: true,
      locales: {
        en: { chapterBadge: '', tagline: '', storyProse: '' },
        id: { chapterBadge: 'BABAK 01', tagline: 'Tagline ID', storyProse: 'Narasi ID' },
      },
    },
    {
      id: 4,
      productId: imagelessProduct.id,
      journalId: pubArticle.id,
      isEnabled: true,
      locales: {
        en: { chapterBadge: 'CH 4', tagline: 'No image test', storyProse: 'Works cleanly' },
        id: { chapterBadge: 'BABAK 4', tagline: 'Tanpa foto', storyProse: 'Aman' },
      },
    },
  ];

  const stories = resolveLiveHighlightStories({
    slots,
    products: [activeProduct, archivedProduct, imagelessProduct],
    articles: [draftArticle, pubArticle],
  });

  assert.equal(stories.length, 2);
  assert.equal(stories[0].slotId, 1);
  assert.equal(stories[0].chapterNumber, '01 / 02');
  assert.match(stories[0].priceFormatted, /195\.000/);
  assert.equal(stories[0].volumeLabel, 'EAU DE PARFUM · 30 ML');
  assert.equal(stories[0].accords, 'Bergamot · Rose · Sandalwood');
  assert.equal(stories[0].journalSlug, undefined);
  assert.equal(stories[0].locales?.en.chapterBadge, 'CHAPTER ONE · MEMORY 01');
  assert.equal(stories[0].locales?.en.tagline, 'Fallback tagline copy');
  assert.equal(stories[0].locales?.en.storyProse, 'Fallback full description');
  assert.equal(stories[0].locales?.id.tagline, 'Tagline ID');

  assert.equal(stories[1].slotId, 4);
  assert.equal(stories[1].chapterNumber, '02 / 02');
  assert.equal(stories[1].heroImage, '');
  assert.equal(stories[1].journalSlug, pubArticle.slug);

  const emptyResult = resolveLiveHighlightStories({
    slots: slots.map((s) => ({ ...s, isEnabled: false })),
    products: [activeProduct],
    articles: [pubArticle],
  });
  assert.deepEqual(emptyResult, []);
});

test('highlight-data offline memory store: reads defaults and persists slot updates', async () => {
  resetMemoryHighlightSlots();
  const initial = await getHighlightSlotConfigs();
  assert.equal(initial.length, 4);

  const saved = await saveHighlightSlotInDatabase({
    id: 1,
    productId: MOCK_PRODUCTS[2].id,
    journalId: null,
    isEnabled: true,
    locales: {
      en: { chapterBadge: 'CUSTOM ONE', tagline: 'Custom tagline', storyProse: 'Custom story prose' },
      id: { chapterBadge: 'BABAK KUSTOM', tagline: 'Tagline kustom', storyProse: 'Narasi kustom' },
    },
  });
  assert.equal(saved.success, true);

  const after = await getHighlightSlotConfigs();
  assert.equal(after[0].productId, MOCK_PRODUCTS[2].id);
  assert.equal(after[0].locales.en.chapterBadge, 'CUSTOM ONE');
  resetMemoryHighlightSlots();
});

test('translateHighlightCopyWithMyMemory: translates fields, decodes entities, and guards quota/429/errors', async () => {
  const mockFetch: typeof fetch = async (input) => {
    const q = new URL(String(input)).searchParams.get('q') || '';
    const map: Record<string, string> = {
      'BABAK SATU': 'CHAPTER ONE',
      'Ketenangan &amp; cendana': 'Calm &amp; sandalwood',
      'Aroma pagi&#39;s mist': 'Morning&#39;s mist scent',
    };
    return new Response(
      JSON.stringify({ responseStatus: 200, responseData: { translatedText: map[q] ?? q } }),
      { status: 200 }
    );
  };

  const okRes = await translateHighlightCopyWithMyMemory(
    {
      slotId: 1,
      from: 'id',
      to: 'en',
      copy: {
        chapterBadge: 'BABAK SATU',
        tagline: 'Ketenangan &amp; cendana',
        storyProse: "Aroma pagi's mist",
      },
    },
    mockFetch
  );
  assert.equal(okRes.success, true);
  assert.equal(okRes.translated?.chapterBadge, 'CHAPTER ONE');
  assert.equal(okRes.translated?.tagline, 'Calm & sandalwood');

  const sameLang = await translateHighlightCopyWithMyMemory({
    slotId: 1,
    from: 'en',
    to: 'en',
    copy: { chapterBadge: 'Test', tagline: '', storyProse: '' },
  });
  assert.equal(sameLang.success, false);

  const emptyCopy = await translateHighlightCopyWithMyMemory({
    slotId: 1,
    from: 'id',
    to: 'en',
    copy: { chapterBadge: ' ', tagline: '', storyProse: '' },
  });
  assert.equal(emptyCopy.success, false);

  const warningFetch: typeof fetch = async () =>
    new Response(
      JSON.stringify({
        responseStatus: 200,
        responseData: { translatedText: 'MYMEMORY WARNING: QUOTA EXCEEDED' },
      }),
      { status: 200 }
    );
  const warningRes = await translateHighlightCopyWithMyMemory(
    { slotId: 1, from: 'id', to: 'en', copy: { chapterBadge: 'Satu', tagline: '', storyProse: '' } },
    warningFetch
  );
  assert.equal(warningRes.success, false);
  assert.equal(warningRes.rateLimited, true);

  const err429Fetch: typeof fetch = async () => new Response('Rate limited', { status: 429 });
  const res429 = await translateHighlightCopyWithMyMemory(
    { slotId: 1, from: 'id', to: 'en', copy: { chapterBadge: 'Satu', tagline: '', storyProse: '' } },
    err429Fetch
  );
  assert.equal(res429.success, false);
  assert.equal(res429.rateLimited, true);
});

test('highlight i18n ARIA & studio labels: localizes slot quick-edit and product-synced fields', () => {
  assert.equal(getDictionary('en').home.highlights.editHighlightAria(3), 'Edit Highlight Slot 3 in backoffice');
  assert.equal(getDictionary('id').home.highlights.editHighlightAria(3), 'Edit Highlight Slot 3 di backoffice');
  assert.equal(getDictionary('en').admin.ops.highlights.fields.tagline, 'Short Tagline');
  assert.equal(getDictionary('en').admin.ops.highlights.fields.storyProse, 'Full Description');
  assert.equal(getDictionary('id').admin.ops.highlights.fields.tagline, 'Tagline Singkat');
  assert.equal(getDictionary('id').admin.ops.highlights.fields.storyProse, 'Deskripsi Lengkap');
  assert.equal(getDictionary('en').admin.ops.highlights.resetToProductDefaultBtn, 'Reset to Default');
});

test('deriveProductDefaultCopy & applyProductCopyToSlot: auto-populates Short Tagline & Full Description while keeping chapter badge', () => {
  const seedSlot = buildSeedHighlightSlots()[0];
  const targetProd = MOCK_PRODUCTS[5];

  const synced = applyProductCopyToSlot(seedSlot, targetProd);
  assert.equal(synced.productId, targetProd.id);
  assert.equal(synced.locales.en.chapterBadge, seedSlot.locales.en.chapterBadge);
  assert.equal(synced.locales.id.chapterBadge, seedSlot.locales.id.chapterBadge);
  assert.equal(synced.locales.en.tagline, targetProd.tagline);
  assert.equal(synced.locales.id.tagline, targetProd.tagline);
  assert.equal(synced.locales.en.storyProse, targetProd.description);
  assert.equal(synced.locales.id.storyProse, targetProd.description);

  const oversized = deriveProductDefaultCopy({
    tagline: 'T'.repeat(HIGHLIGHT_FIELD_LIMITS.tagline + 25),
    description: 'D'.repeat(HIGHLIGHT_FIELD_LIMITS.storyProse + 50),
  });
  assert.equal(oversized.tagline.length, HIGHLIGHT_FIELD_LIMITS.tagline);
  assert.equal(oversized.storyProse.length, HIGHLIGHT_FIELD_LIMITS.storyProse);

  const cleared = applyProductCopyToSlot(synced, null);
  assert.equal(cleared.productId, null);
  assert.equal(cleared.locales.en.tagline, '');
  assert.equal(cleared.locales.id.storyProse, '');
});

test('isMissingHighlightTableError & remapFallbackSlotsToEntities: detect PGRST205/42P01 and avoid stale mock IDs', () => {
  assert.equal(isMissingHighlightTableError({ code: 'PGRST205', message: 'schema cache' }), true);
  assert.equal(isMissingHighlightTableError({ code: '42P01', message: 'relation does not exist' }), true);
  assert.equal(isMissingHighlightTableError({ code: '23505', message: 'duplicate key' }), false);

  const seedSlots = buildSeedHighlightSlots();
  const liveProductOnly: Product = { ...MOCK_PRODUCTS[0], id: 'uuid-live-only', slug: 'solo-imperial-wedding' };
  const liveArticle = { ...MOCK_JOURNAL_ARTICLES[2], id: 'uuid-ritual-article' };

  const remapped = remapFallbackSlotsToEntities(seedSlots, [liveProductOnly], [liveArticle]);
  assert.equal(remapped[0].productId, null);
  assert.equal(remapped[0].isEnabled, false);
  assert.equal(remapped[2].journalId, 'uuid-ritual-article');
});
