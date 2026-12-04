import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  GUIDE_FIELD_LIMITS,
  mapDbRowToOlfactoryGuide,
  normalizeOlfactoryGuideInput,
} from '../src/lib/guide-validation.ts';
import { buildDefaultOlfactoryGuideConfig } from '../src/lib/guide-defaults.ts';
import {
  buildGuideSlotBadgeMap,
  remapFallbackGuideSlotsToEntities,
  resolveGuideCopy,
  resolveGuideShowcaseArticles,
} from '../src/lib/guide-resolver.ts';
import {
  isMissingGuideTableError,
  loadOlfactoryGuideWithMeta,
  resetMemoryOlfactoryGuide,
  saveOlfactoryGuideInDatabase,
} from '../src/lib/guide-data.ts';
import { translateGuideCopyWithMyMemory } from '../src/lib/guide-translate.ts';
import { MOCK_JOURNAL_ARTICLES } from '../src/lib/mock-journal.ts';
import type { JournalArticle, OlfactoryGuideConfig } from '../src/types/index.ts';

test('normalizeOlfactoryGuideInput: validates limits, CTA routes, uniqueness, and UUID slots', () => {
  const base = buildDefaultOlfactoryGuideConfig();

  const blankLocalesOk = normalizeOlfactoryGuideInput({
    locales: {
      en: { eyebrow: '', heading: '', body: '', ctaLabel: '' },
      id: { eyebrow: '', heading: '', body: '', ctaLabel: '' },
    },
    ctaHref: ' /journal ',
    slot1ArticleId: base.slot1ArticleId,
    slot2ArticleId: null,
    slot3ArticleId: null,
  });
  assert.equal(blankLocalesOk.valid, true);
  if (blankLocalesOk.valid) {
    assert.equal(blankLocalesOk.data.ctaHref, '/journal');
  }

  const tooLongHeading = normalizeOlfactoryGuideInput({
    ...base,
    locales: { ...base.locales, en: { ...base.locales.en, heading: 'H'.repeat(GUIDE_FIELD_LIMITS.heading + 1) } },
  });
  assert.equal(tooLongHeading.valid, false);

  for (const unsafeHref of ['', 'https://evil.com', '//evil.com', 'javascript:alert(1)']) {
    const badHref = normalizeOlfactoryGuideInput({ ...base, ctaHref: unsafeHref });
    assert.equal(badHref.valid, false);
  }

  const duplicateSlots = normalizeOlfactoryGuideInput({
    ...base,
    slot1ArticleId: 'art-1',
    slot2ArticleId: 'art-1',
    slot3ArticleId: null,
  });
  assert.equal(duplicateSlots.valid, false);

  const nonUuidRejected = normalizeOlfactoryGuideInput(base, { requireUuidSlots: true });
  assert.equal(nonUuidRejected.valid, false);

  const validUuid = normalizeOlfactoryGuideInput(
    {
      ...base,
      slot1ArticleId: '11111111-1111-4111-8111-111111111111',
      slot2ArticleId: null,
      slot3ArticleId: null,
    },
    { requireUuidSlots: true }
  );
  assert.equal(validUuid.valid, true);
});

test('mapDbRowToOlfactoryGuide & resolveGuideCopy: recover partial rows and fall back per blank field', () => {
  const mapped = mapDbRowToOlfactoryGuide({
    eyebrow_en: '  Curated Start  ',
    heading_en: '',
    cta_href: 'https://malicious.example',
    slot_1_article_id: '  uuid-1  ',
    slot_2_article_id: '   ',
  });
  assert.equal(mapped.ctaHref, '/journal');
  assert.equal(mapped.slot1ArticleId, 'uuid-1');
  assert.equal(mapped.slot2ArticleId, null);

  const enCopy = resolveGuideCopy(mapped, 'en');
  assert.equal(enCopy.eyebrow, 'Curated Start');
  assert.equal(enCopy.heading, 'New to fine perfumery?');
});

test('resolveGuideShowcaseArticles: implements Option A visibility across fallback, 1..3 slots, drafts, and 0 slots', () => {
  const config = buildDefaultOlfactoryGuideConfig();
  const articles: JournalArticle[] = MOCK_JOURNAL_ARTICLES.map((a) => ({ ...a, isPublished: true }));

  const fallbackRes = resolveGuideShowcaseArticles({ config, articles, fromFallback: true });
  assert.equal(fallbackRes.length, 3);
  assert.equal(fallbackRes[0].slug, 'memilih-edp-vs-extrait');

  const twoSlotsOnly: OlfactoryGuideConfig = {
    ...config,
    slot1ArticleId: articles[0].id,
    slot2ArticleId: articles[3].id,
    slot3ArticleId: null,
  };
  const twoRes = resolveGuideShowcaseArticles({ config: twoSlotsOnly, articles, fromFallback: false });
  assert.deepEqual(
    twoRes.map((a) => a.id),
    [articles[0].id, articles[3].id]
  );

  const withDraftSlot: OlfactoryGuideConfig = {
    ...config,
    slot1ArticleId: articles[0].id,
    slot2ArticleId: articles[1].id,
    slot3ArticleId: articles[2].id,
  };
  const draftAdjusted = articles.map((a, idx) => (idx === 1 ? { ...a, isPublished: false } : a));
  const draftRes = resolveGuideShowcaseArticles({ config: withDraftSlot, articles: draftAdjusted, fromFallback: false });
  assert.deepEqual(
    draftRes.map((a) => a.id),
    [articles[0].id, articles[2].id]
  );

  const allCleared: OlfactoryGuideConfig = { ...config, slot1ArticleId: null, slot2ArticleId: null, slot3ArticleId: null };
  assert.deepEqual(resolveGuideShowcaseArticles({ config: allCleared, articles, fromFallback: false }), []);
});

test('buildGuideSlotBadgeMap, remapFallbackGuideSlotsToEntities, & isMissingGuideTableError', () => {
  assert.equal(isMissingGuideTableError({ code: 'PGRST205', message: 'schema cache' }), true);
  assert.equal(isMissingGuideTableError({ code: '42P01', message: 'relation missing' }), true);
  assert.equal(isMissingGuideTableError({ code: '23505', message: 'duplicate' }), false);

  const liveArticles = MOCK_JOURNAL_ARTICLES.map((a, idx) => ({
    ...a,
    id: `uuid-${idx + 1}`,
    isPublished: true,
  }));
  const remapped = remapFallbackGuideSlotsToEntities(buildDefaultOlfactoryGuideConfig(), liveArticles);
  assert.equal(remapped.slot1ArticleId, 'uuid-4');
  assert.equal(remapped.slot2ArticleId, 'uuid-2');
  assert.equal(remapped.slot3ArticleId, 'uuid-3');

  const badgeMap = buildGuideSlotBadgeMap(remapped);
  assert.equal(badgeMap.get('uuid-4'), 1);
  assert.equal(badgeMap.get('uuid-2'), 2);
  assert.equal(badgeMap.get('uuid-3'), 3);
});

test('guide-data offline memory store: tracks fromFallback before and after saving', async () => {
  resetMemoryOlfactoryGuide();
  const initial = await loadOlfactoryGuideWithMeta();
  assert.equal(initial.fromFallback, true);
  assert.equal(initial.migrationMissing, false);

  const saved = await saveOlfactoryGuideInDatabase({
    ...initial.config,
    ctaHref: '/bespoke',
    slot2ArticleId: null,
    slot3ArticleId: null,
  });
  assert.equal(saved.success, true);

  const after = await loadOlfactoryGuideWithMeta();
  assert.equal(after.fromFallback, false);
  assert.equal(after.config.ctaHref, '/bespoke');
  assert.equal(after.config.slot2ArticleId, null);
  resetMemoryOlfactoryGuide();
});

test('translateGuideCopyWithMyMemory: translates intro fields, decodes entities, and guards quota/429', async () => {
  const mockFetch: typeof fetch = async (input) => {
    const q = new URL(String(input)).searchParams.get('q') || '';
    const map: Record<string, string> = {
      'Panduan Olfaktori': 'Olfactory Guide &amp; Intro',
      'Baru mengenal dunia parfum?': 'New to fine perfumery&#39;s craft?',
    };
    return new Response(
      JSON.stringify({ responseStatus: 200, responseData: { translatedText: map[q] ?? q } }),
      { status: 200 }
    );
  };

  const ok = await translateGuideCopyWithMyMemory(
    {
      from: 'id',
      to: 'en',
      copy: { eyebrow: 'Panduan Olfaktori', heading: 'Baru mengenal dunia parfum?', body: 'Ringkas', ctaLabel: 'Buka' },
    },
    mockFetch
  );
  assert.equal(ok.success, true);
  assert.equal(ok.translated?.eyebrow, 'Olfactory Guide & Intro');
  assert.equal(ok.translated?.heading, "New to fine perfumery's craft?");

  const sameLang = await translateGuideCopyWithMyMemory({
    from: 'en',
    to: 'en',
    copy: { eyebrow: 'A', heading: 'B', body: 'C', ctaLabel: 'D' },
  });
  assert.equal(sameLang.success, false);

  const err429: typeof fetch = async () => new Response('Rate limited', { status: 429 });
  const rateRes = await translateGuideCopyWithMyMemory(
    { from: 'id', to: 'en', copy: { eyebrow: 'Panduan', heading: '', body: '', ctaLabel: '' } },
    err429
  );
  assert.equal(rateRes.success, false);
  assert.equal(rateRes.rateLimited, true);
});

test('OlfactoryGuideSection & structural invariants: wires config copy, hides empty state, keeps / static, and preserves 7 tabs', () => {
  const customConfig: OlfactoryGuideConfig = {
    ...buildDefaultOlfactoryGuideConfig(),
    ctaHref: '/bespoke',
    locales: {
      en: {
        eyebrow: 'CURATED INTRO',
        heading: 'Custom Guide Headline',
        body: 'Custom editorial summary.',
        ctaLabel: 'Explore Bespoke',
      },
      id: {
        eyebrow: 'PENGANTAR PILIHAN',
        heading: 'Judul Kustom',
        body: 'Ringkasan kustom.',
        ctaLabel: 'Lihat Bespoke',
      },
    },
  };
  assert.deepEqual(resolveGuideCopy(customConfig, 'en'), customConfig.locales.en);
  assert.deepEqual(resolveGuideCopy(customConfig, 'id'), customConfig.locales.id);
  assert.deepEqual(resolveGuideShowcaseArticles({ config: customConfig, articles: [], fromFallback: false }), []);

  const sectionSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/home/OlfactoryGuideSection.tsx'), 'utf8');
  assert.match(sectionSrc, /if \(articles\.length === 0\) return null;/);
  assert.match(sectionSrc, /resolveGuideCopy\(config, lang\)/);
  assert.match(sectionSrc, /config\?\.ctaHref \|\| '\/journal'/);
  assert.match(sectionSrc, /!hideQuickEdit/);
  assert.match(sectionSrc, /<AdminQuickEditButton/);
  assert.match(sectionSrc, /href="\/admin\/guide"/);
  assert.match(sectionSrc, /variant="section"/);
  assert.match(sectionSrc, /import Image from 'next\/image';/);
  assert.match(sectionSrc, /src="\/images\/brand\/fgr-logo\.webp"/);
  assert.doesNotMatch(sectionSrc, /viewBox="0 0 120 68"/);

  const pageSrc = fs.readFileSync(path.join(process.cwd(), 'src/app/(storefront)/page.tsx'), 'utf8');
  assert.match(pageSrc, /getCachedOlfactoryGuideConfig/);
  assert.match(pageSrc, /resolveGuideShowcaseArticles/);

  const tabsSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/admin/AdminHeaderTabs.tsx'), 'utf8');
  const tabMatches = tabsSrc.match(/href:\s*'\/admin/g) || [];
  assert.equal(tabMatches.length, 7);
  assert.match(tabsSrc, /\/admin\/guide/);

  for (const rel of ['src/app/admin/hero/page.tsx', 'src/app/admin/highlights/page.tsx', 'src/app/admin/guide/page.tsx']) {
    const src = fs.readFileSync(path.join(process.cwd(), rel), 'utf8');
    assert.match(src, /<HomepageSubNav\s+active="/);
  }

  const legacyRedirectSrc = fs.readFileSync(path.join(process.cwd(), 'src/app/admin/journal/guide/page.tsx'), 'utf8');
  assert.match(legacyRedirectSrc, /redirect\('\/admin\/guide'\)/);
});
