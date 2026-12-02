import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  TEASER_FIELD_LIMITS,
  mapDbRowToEditorialTeasers,
  normalizeEditorialTeasersInput,
} from '../src/lib/teasers-validation.ts';
import { buildDefaultEditorialTeasersConfig } from '../src/lib/teasers-defaults.ts';
import {
  resolveTeaserJournalArticle,
  resolveTeasersCopy,
} from '../src/lib/teasers-resolver.ts';
import {
  isMissingTeasersTableError,
  loadEditorialTeasersWithMeta,
  resetMemoryEditorialTeasers,
  saveEditorialTeasersInDatabase,
} from '../src/lib/teasers-data.ts';
import { translateTeasersCopyWithMyMemory } from '../src/lib/teasers-translate.ts';
import { MOCK_JOURNAL_ARTICLES } from '../src/lib/mock-journal.ts';
import type { EditorialTeasersConfig, JournalArticle } from '../src/types/index.ts';

test('normalizeEditorialTeasersInput: validates field caps, CTA paths, and UUID pin', () => {
  const base = buildDefaultEditorialTeasersConfig();

  const blankOk = normalizeEditorialTeasersInput({
    featuredArticleId: '  ',
    journalCtaHref: ' /journal ',
    bespokeCtaHref: ' /bespoke ',
    locales: {
      en: {
        journal: { eyebrow: '', fallbackTitle: '', fallbackExcerpt: '', ctaLabel: '' },
        bespoke: { eyebrow: '', title: '', body: '', ctaLabel: '' },
      },
      id: {
        journal: { eyebrow: '', fallbackTitle: '', fallbackExcerpt: '', ctaLabel: '' },
        bespoke: { eyebrow: '', title: '', body: '', ctaLabel: '' },
      },
    },
  });
  assert.equal(blankOk.valid, true);
  if (blankOk.valid) {
    assert.equal(blankOk.data.featuredArticleId, null);
    assert.equal(blankOk.data.journalCtaHref, '/journal');
    assert.equal(blankOk.data.bespokeCtaHref, '/bespoke');
  }

  const tooLongBody = normalizeEditorialTeasersInput({
    ...base,
    locales: {
      ...base.locales,
      en: { ...base.locales.en, bespoke: { ...base.locales.en.bespoke, body: 'B'.repeat(TEASER_FIELD_LIMITS.body + 1) } },
    },
  });
  assert.equal(tooLongBody.valid, false);

  for (const unsafeHref of ['', 'https://evil.com', '//evil.com', 'javascript:alert(1)']) {
    assert.equal(normalizeEditorialTeasersInput({ ...base, journalCtaHref: unsafeHref }).valid, false);
    assert.equal(normalizeEditorialTeasersInput({ ...base, bespokeCtaHref: unsafeHref }).valid, false);
  }

  const badUuid = normalizeEditorialTeasersInput({ ...base, featuredArticleId: 'art-slug-1' }, { requireUuid: true });
  assert.equal(badUuid.valid, false);

  const validUuid = normalizeEditorialTeasersInput(
    { ...base, featuredArticleId: '11111111-1111-4111-8111-111111111111' },
    { requireUuid: true }
  );
  assert.equal(validUuid.valid, true);
});

test('mapDbRowToEditorialTeasers & resolveTeasersCopy: sanitize routes and fall back per blank field', () => {
  const mapped = mapDbRowToEditorialTeasers({
    featured_article_id: '   ',
    journal_eyebrow_en: '  Dispatch  ',
    journal_cta_href: 'https://malicious.example',
    bespoke_title_en: '',
    bespoke_cta_href: '/catalog',
  });
  assert.equal(mapped.featuredArticleId, null);
  assert.equal(mapped.journalCtaHref, '/journal');
  assert.equal(mapped.bespokeCtaHref, '/catalog');

  const copy = resolveTeasersCopy(mapped, 'en');
  assert.equal(copy.journal.eyebrow, 'Dispatch');
  assert.equal(copy.bespoke.title, 'Bespoke Perfumery');
});

test('resolveTeaserJournalArticle: resolves Auto Latest, pinned Published, and Draft/0-article fallbacks', () => {
  const base = buildDefaultEditorialTeasersConfig();
  const sample: JournalArticle[] = MOCK_JOURNAL_ARTICLES.slice(0, 3).map((a, idx) => ({
    ...a,
    id: `art-${idx + 1}`,
    isPublished: true,
  }));

  assert.equal(resolveTeaserJournalArticle({ config: base, articles: sample, fromFallback: false })?.id, 'art-1');
  assert.equal(resolveTeaserJournalArticle({ config: { ...base, featuredArticleId: 'art-3' }, articles: sample, fromFallback: true })?.id, 'art-1');
  assert.equal(resolveTeaserJournalArticle({ config: { ...base, featuredArticleId: 'art-3' }, articles: sample, fromFallback: false })?.id, 'art-3');

  const withDraftPin = sample.map((a) => (a.id === 'art-3' ? { ...a, isPublished: false } : a));
  assert.equal(resolveTeaserJournalArticle({ config: { ...base, featuredArticleId: 'art-3' }, articles: withDraftPin, fromFallback: false })?.id, 'art-1');
  assert.equal(resolveTeaserJournalArticle({ config: base, articles: [], fromFallback: false }), undefined);
});

test('teasers-data & translateTeasersCopyWithMyMemory: detect PGRST205/42P01, persist memory state, and handle 429', async () => {
  assert.equal(isMissingTeasersTableError({ code: 'PGRST205', message: '' }), true);
  assert.equal(isMissingTeasersTableError({ code: '42P01', message: '' }), true);

  resetMemoryEditorialTeasers();
  const prevUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const prevAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  try {
    const initial = await loadEditorialTeasersWithMeta();
    assert.equal(initial.fromFallback, true);

    const saved = await saveEditorialTeasersInDatabase({
      ...buildDefaultEditorialTeasersConfig(),
      featuredArticleId: 'art-2',
      bespokeCtaHref: '/catalog',
    });
    assert.equal(saved.success, true);

    const reloaded = await loadEditorialTeasersWithMeta();
    assert.equal(reloaded.fromFallback, false);
    assert.equal(reloaded.config.featuredArticleId, 'art-2');
    assert.equal(reloaded.config.bespokeCtaHref, '/catalog');
  } finally {
    resetMemoryEditorialTeasers();
    if (prevUrl !== undefined) process.env.NEXT_PUBLIC_SUPABASE_URL = prevUrl;
    if (prevAnon !== undefined) process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = prevAnon;
  }

  const mockFetch: typeof fetch = async (url) => {
    const rawQ = new URL(String(url)).searchParams.get('q') || '';
    const translatedText = rawQ.includes('Jurnal') ? 'Olfactory Journal &amp; Notes' : `EN:${rawQ}`;
    return new Response(JSON.stringify({ responseStatus: 200, responseData: { translatedText } }), { status: 200 });
  };
  const ok = await translateTeasersCopyWithMyMemory(
    {
      from: 'id',
      to: 'en',
      copy: {
        journal: { eyebrow: 'Jurnal', fallbackTitle: 'Judul', fallbackExcerpt: 'Ringkas', ctaLabel: 'Buka' },
        bespoke: { eyebrow: 'Privat', title: 'Bespoke', body: 'Narasi', ctaLabel: 'Lihat' },
      },
    },
    mockFetch
  );
  assert.equal(ok.success, true);
  assert.equal(ok.translated?.journal.eyebrow, 'Olfactory Journal & Notes');

  const err429: typeof fetch = async () => new Response('Rate limited', { status: 429 });
  const rateRes = await translateTeasersCopyWithMyMemory(
    {
      from: 'id',
      to: 'en',
      copy: {
        journal: { eyebrow: 'Jurnal', fallbackTitle: '', fallbackExcerpt: '', ctaLabel: '' },
        bespoke: { eyebrow: '', title: '', body: '', ctaLabel: '' },
      },
    },
    err429
  );
  assert.equal(rateRes.success, false);
  assert.equal(rateRes.rateLimited, true);

  let journalOnlyCalls = 0;
  const scopedFetch: typeof fetch = async (url) => {
    journalOnlyCalls += 1;
    const rawQ = new URL(String(url)).searchParams.get('q') || '';
    return new Response(JSON.stringify({ responseStatus: 200, responseData: { translatedText: `EN:${rawQ}` } }), { status: 200 });
  };
  const scopedRes = await translateTeasersCopyWithMyMemory(
    {
      from: 'id',
      to: 'en',
      section: 'journal',
      copy: {
        journal: { eyebrow: 'Jurnal', fallbackTitle: 'Judul', fallbackExcerpt: 'Ringkas', ctaLabel: 'Buka' },
        bespoke: { eyebrow: 'Privat', title: 'Bespoke', body: 'Narasi', ctaLabel: 'Lihat' },
      },
    },
    scopedFetch
  );
  assert.equal(scopedRes.success, true);
  assert.equal(journalOnlyCalls, 4);
  assert.equal(scopedRes.translated?.journal.eyebrow, 'EN:Jurnal');
  assert.equal(scopedRes.translated?.bespoke.eyebrow, 'Privat');
});

test('EditorialTeasers structural invariants & Option 3 strict isolation from Olfactory Guide', () => {
  const custom: EditorialTeasersConfig = {
    ...buildDefaultEditorialTeasersConfig(),
    journalCtaHref: '/catalog',
    bespokeCtaHref: '/journal',
  };
  assert.equal(custom.journalCtaHref, '/catalog');

  const teasersSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/home/EditorialTeasers.tsx'), 'utf8');
  assert.match(teasersSrc, /resolveTeasersCopy\(config, lang\)/);
  assert.match(teasersSrc, /!hideQuickEdit[\s\S]*right-0 bottom-full[\s\S]*<AdminQuickEditButton[\s\S]*border-y/);
  assert.match(teasersSrc, /href="\/admin\/teasers"/);
  assert.match(teasersSrc, /variant="section"/);
  assert.match(teasersSrc, /tone="surface"/);

  const pageSrc = fs.readFileSync(path.join(process.cwd(), 'src/app/(storefront)/page.tsx'), 'utf8');
  assert.match(pageSrc, /getCachedEditorialTeasersConfig/);
  assert.match(pageSrc, /resolveTeaserJournalArticle/);

  const tabsSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/admin/AdminHeaderTabs.tsx'), 'utf8');
  const tabMatches = tabsSrc.match(/href:\s*'\/admin/g) || [];
  assert.equal(tabMatches.length, 6);
  assert.match(tabsSrc, /\/admin\/teasers/);

  const subNavSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/admin/HomepageSubNav.tsx'), 'utf8');
  const subMatches = subNavSrc.match(/href:\s*'\/admin/g) || [];
  assert.equal(subMatches.length, 4);
  assert.match(subNavSrc, /\/admin\/teasers/);

  const guideSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/home/OlfactoryGuideSection.tsx'), 'utf8');
  const quickBtnSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/common/AdminQuickEditButton.tsx'), 'utf8');
  assert.doesNotMatch(guideSrc, /teasers/i);
  assert.doesNotMatch(quickBtnSrc, /teasers/i);

  const formSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/admin/teasers/TeasersColumnsForm.tsx'), 'utf8');
  assert.match(formSrc, /grid-cols-1 lg:grid-cols-2/);
  assert.match(formSrc, /labels\.leftCardHeading[\s\S]*SectionTranslateToolbar[\s\S]*onTranslate\('journal',[\s\S]*\['id', 'en'\][\s\S]*labels\.journalCtaHrefLabel[\s\S]*labels\.rightCardHeading[\s\S]*SectionTranslateToolbar[\s\S]*onTranslate\('bespoke',[\s\S]*\['id', 'en'\][\s\S]*labels\.bespokeCtaHrefLabel/);
});
