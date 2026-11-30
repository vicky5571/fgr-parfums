# Execution Handover: Homepage Olfactory Guide Section Architecture

**Date:** 2026-11-25  
**Target:** Add `<OlfactoryGuideSection />` Directly Below `BrandManifesto` Above Untouched `EditorialTeasers`, Powered Live by `fetchLiveArticles()` & `selectGuideArticles()`  
**Spec:** `docs/superpowers/specs/2026-11-25-homepage-olfactory-guide-section-design.md`  
**Plan:** `docs/superpowers/plans/2026-11-25-homepage-olfactory-guide-section.md`  
**Refs:** ADR-0030

---

## 1. Exact File Paths & One-Line Purpose

| File Path | Action | Purpose |
| :--- | :--- | :--- |
| `src/lib/journal-utils.ts` | Modify | Adds `selectGuideArticles()` pure tier/date sorter for beginner guide slots `01–03`. |
| `src/lib/journal.ts` | Modify | Re-exports `selectGuideArticles` alongside existing pure helpers. |
| `src/lib/mock-journal.ts` | Modify | Adds starter `OLFACTIVE_GUIDE` essay `'memilih-edp-vs-extrait'` using verified JPEG asset. |
| `supabase/migrations/20261125000003_seed_edp_extrait_guide.sql` | Create | Idempotently inserts starter EDP vs Extrait essay into hosted Supabase if absent. |
| `tests/journal.test.ts` | Modify | Adds unit tests for `selectGuideArticles()` filtering, tier ordering, backfill, and empty guard. |
| `src/components/home/OlfactoryGuideSection.tsx` | Create | Pure SSR Dual-Canvas section directly below `BrandManifesto` and above `EditorialTeasers`. |
| `src/app/page.tsx` | Modify | Converts `HomePage` to `async` `fetchLiveArticles()`, renders `<OlfactoryGuideSection />` above `<EditorialTeasers />`. |

---

## 2. Explicit "Do Not Touch" List

1. **`src/components/home/EditorialTeasers.tsx`:** Chosen architecture (ADR-0030 Option 2) leaves `EditorialTeasers` structurally unmodified directly beneath the new section.
2. **`src/components/home/BrandManifesto.tsx` & `src/app/globals.css` (`manifesto-*`):** Preserve ADR-0023 scroll-driven compositor optimizations completely untouched.
3. **`src/actions/journal.ts`:** `revalidateAllJournalPaths()` already invokes `revalidatePath('/')` — no changes needed.
4. **`src/types/index.ts` & `/admin/journal/*`:** Reuse SSOT `JournalArticle` and existing Journal CMS cleanly without schema or admin route churn.

---

## 3. Exact Change Instructions (Steps 1–3 of 6)

### Step 1: Export `selectGuideArticles()` in `src/lib/journal-utils.ts` & `src/lib/journal.ts`

**Current `src/lib/journal-utils.ts` (lines 49–56):**
```typescript
/**
 * Formats an ISO date as editorial Indonesian copy, UTC-stable for SSR.
 */
export function formatArticleDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}
```

**Append to `src/lib/journal-utils.ts`:**
```typescript
const GUIDE_CATEGORY_PRIORITY: Record<JournalCategory, number> = {
  OLFACTIVE_GUIDE: 0,
  RITUAL: 1,
  CRAFT: 2,
  PROVENANCE: 3,
};

/**
 * Selects up to `limit` published articles prioritized for beginner olfactory education.
 */
export function selectGuideArticles(
  articles: JournalArticle[],
  limit: number = 3
): JournalArticle[] {
  if (limit <= 0) return [];
  const published = articles.filter((article) => article.isPublished !== false);
  return [...published]
    .sort((a, b) => {
      const tierDiff =
        (GUIDE_CATEGORY_PRIORITY[a.category] ?? 99) -
        (GUIDE_CATEGORY_PRIORITY[b.category] ?? 99);
      if (tierDiff !== 0) return tierDiff;
      return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
    })
    .slice(0, limit);
}
```

**Current `src/lib/journal.ts` (lines 5–11):**
```typescript
// Re-export pure helpers
export {
  parseArticleContent,
  formatArticleContentToRaw,
  mapSupabaseRowToJournalArticle,
  formatArticleDate,
} from './journal-utils.ts';
```

**Add `selectGuideArticles` to re-export:**
```typescript
// Re-export pure helpers
export {
  parseArticleContent,
  formatArticleContentToRaw,
  mapSupabaseRowToJournalArticle,
  formatArticleDate,
  selectGuideArticles,
} from './journal-utils.ts';
```

---

### Step 2: Add Starter Concentration Essay to `src/lib/mock-journal.ts` & Migration Seed

**Current `src/lib/mock-journal.ts` end (lines 54–61):**
```typescript
    coverImage: '/images/products/crimson-amber-01.jpeg',
    category: 'RITUAL',
    author: 'Atelier Fragrance Specialist',
    readingTime: '3 min baca',
    publishedAt: '2026-03-05',
    relatedProductSlugs: ['dharma-surya', 'akar-bumi'],
  },
];
```

**Append 4th entry inside `MOCK_JOURNAL_ARTICLES` (`publishedAt: '2026-03-02'`, verified cover asset `/images/products/dharma-surya-01.jpeg`):**
```typescript
  {
    id: 'art-konsentrasi-edp-extrait',
    slug: 'memilih-edp-vs-extrait',
    title: 'Eau de Parfum atau Extrait? Memahami Konsentrasi Aroma',
    subtitle: 'Panduan memilih kepadatan minyak esensial sesuai ritme keseharian Anda',
    excerpt:
      'Memahami perbedaan struktur Eau de Parfum (20%) dan Extrait de Parfum (35%) dalam proyeksi udara, daya tahan di kulit, dan karakter keintiman wewangian.',
    content: [
      'Saat memilih botol parfum pertama atau merancang formula privat di atelier FGR Parfums, istilah Eau de Parfum dan Extrait de Parfum sering menjadi pertanyaan paling awal. Perbedaan keduanya bukan semata soal harga atau intensitas semprotan, melainkan proporsi konsentrasi minyak esensial murni yang dilarutkan dalam pelarut berkelas tinggi.',
      'Eau de Parfum dengan kepadatan sekitar 20% menawarkan proyeksi udara yang lapang dan segar. Karakter volatilitasnya terasa seimbang untuk penggunaan sepanjang hari kerja maupun aktivitas di ruang terbuka, bertahan anggun sekitar 6 hingga 8 jam pada kulit lembap.',
      'Sementara itu, Extrait de Parfum berada pada puncak keahlian haute parfumerie dengan konsentrasi 35%. Kandungan minyak aromatik yang lebih pekat membuat aroma menempel lebih intim di kulit, bertransisi lebih perlahan dari top notes ke base notes, dan meninggalkan jejak keharuman melebihi 12 jam.',
    ],
    coverImage: '/images/products/dharma-surya-01.jpeg',
    category: 'OLFACTIVE_GUIDE',
    author: 'Dewan Kurator Aroma FGR',
    readingTime: '4 min baca',
    publishedAt: '2026-03-02',
    relatedProductSlugs: ['dharma-surya', 'noir-mystique'],
  },
];
```

Create idempotent migration `supabase/migrations/20261125000003_seed_edp_extrait_guide.sql`:
```sql
INSERT INTO public.journal_articles (
  slug, title, subtitle, excerpt, content, cover_image, category, author, reading_time, published_at, is_published, related_product_slugs
)
VALUES (
  'memilih-edp-vs-extrait',
  'Eau de Parfum atau Extrait? Memahami Konsentrasi Aroma',
  'Panduan memilih kepadatan minyak esensial sesuai ritme keseharian Anda',
  'Memahami perbedaan struktur Eau de Parfum (20%) dan Extrait de Parfum (35%) dalam proyeksi udara, daya tahan di kulit, dan karakter keintiman wewangian.',
  E'Saat memilih botol parfum pertama atau merancang formula privat di atelier FGR Parfums, istilah Eau de Parfum dan Extrait de Parfum sering menjadi pertanyaan paling awal. Perbedaan keduanya bukan semata soal harga atau intensitas semprotan, melainkan proporsi konsentrasi minyak esensial murni yang dilarutkan dalam pelarut berkelas tinggi.\n\nEau de Parfum dengan kepadatan sekitar 20% menawarkan proyeksi udara yang lapang dan segar. Karakter volatilitasnya terasa seimbang untuk penggunaan sepanjang hari kerja maupun aktivitas di ruang terbuka, bertahan anggun sekitar 6 hingga 8 jam pada kulit lembap.\n\nSementara itu, Extrait de Parfum berada pada puncak keahlian haute parfumerie dengan konsentrasi 35%. Kandungan minyak aromatik yang lebih pekat membuat aroma menempel lebih intim di kulit, bertransisi lebih perlahan dari top notes ke base notes, dan meninggalkan jejak keharuman melebihi 12 jam.',
  '/images/products/dharma-surya-01.jpeg',
  'OLFACTIVE_GUIDE',
  'Dewan Kurator Aroma FGR',
  '4 min baca',
  '2026-03-02',
  true,
  ARRAY['dharma-surya', 'noir-mystique']
)
ON CONFLICT (slug) DO NOTHING;
```

---

### Step 3: Add Unit Tests in `tests/journal.test.ts`

**Current `tests/journal.test.ts` (lines 3–13):**
```typescript
import {
  getAllArticles,
  getArticleBySlug,
  parseArticleContent,
  formatArticleContentToRaw,
  mapSupabaseRowToJournalArticle,
  saveArticleToDatabase,
  mutateArticlePublishedStatus,
  deleteArticleFromDatabase,
} from '../src/lib/journal.ts';
```

**Import `selectGuideArticles` and append tests at the bottom of `tests/journal.test.ts` (line 121):**
```typescript
test('selectGuideArticles: prioritizes OLFACTIVE_GUIDE and RITUAL, excludes drafts, backfills to limit', () => {
  const mixed = getAllArticles({ includeDrafts: true });
  const selected = selectGuideArticles(mixed, 3);
  assert.equal(selected.length, 3);
  assert.equal(selected[0].slug, 'memilih-edp-vs-extrait');
  assert.equal(selected[1].slug, 'arsitektur-piramida-wewangian');
  assert.equal(selected[2].slug, 'seni-ritual-aplikasi-parfum');

  const withoutGuides = mixed.map((a) =>
    a.category === 'PROVENANCE' ? a : { ...a, isPublished: false }
  );
  const fallbackOnly = selectGuideArticles(withoutGuides, 3);
  assert.equal(fallbackOnly.length, 1);
  assert.equal(fallbackOnly[0].category, 'PROVENANCE');

  assert.deepEqual(selectGuideArticles([], 3), []);
  assert.deepEqual(selectGuideArticles(mixed, 0), []);
});
```

---

### Step 4: Create `src/components/home/OlfactoryGuideSection.tsx`

Create `src/components/home/OlfactoryGuideSection.tsx` (~95 LOC, pure Server Component, zero emojis, Dual-Canvas CSS variables):
```tsx
import React from 'react';
import Link from 'next/link';
import type { JournalArticle } from '../../types/index.ts';

interface OlfactoryGuideSectionProps {
  articles: JournalArticle[];
}

function formatCategoryLabel(category: string): string {
  return category.replace(/_/g, ' ');
}

export function OlfactoryGuideSection({ articles }: OlfactoryGuideSectionProps) {
  if (articles.length === 0) return null;

  return (
    <section
      aria-labelledby="olfactory-guide-heading"
      className="pt-16 pb-4 sm:pt-20 sm:pb-6 [content-visibility:auto] [contain-intrinsic-block-size:auto_460px]"
    >
      <div className="page-container">
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-7 sm:p-12 lg:p-14 transition-colors">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Column: Arc Motif, Headline & Journal CTA */}
            <div className="lg:col-span-5">
              <svg
                viewBox="0 0 120 68"
                className="mb-5 h-14 w-24"
                fill="none"
                aria-hidden="true"
              >
                <circle cx="34" cy="18" r="1.2" fill="var(--accent)" opacity="0.45" />
                <circle cx="62" cy="10" r="1.4" fill="var(--accent)" opacity="0.55" />
                <circle cx="88" cy="20" r="1.2" fill="var(--accent)" opacity="0.4" />
                <path d="M 14 58 A 46 46 0 0 1 106 58" stroke="var(--accent)" strokeWidth="1.5" opacity="0.18" />
                <path d="M 24 58 A 36 36 0 0 1 96 58" stroke="var(--accent)" strokeWidth="4" strokeLinecap="round" opacity="0.34" />
                <path d="M 34 58 A 26 26 0 0 1 86 58" stroke="var(--accent)" strokeWidth="4.5" strokeLinecap="round" opacity="0.65" />
                <path d="M 44 58 A 16 16 0 0 1 76 58" stroke="var(--accent)" strokeWidth="4.5" strokeLinecap="round" />
                <path d="M 54 58 A 6 6 0 0 1 66 58" stroke="var(--accent)" strokeWidth="4.5" strokeLinecap="round" />
                <line x1="6" y1="60" x2="114" y2="60" stroke="var(--line)" strokeWidth="1.5" />
              </svg>

              <span className="block font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--accent)]">
                Panduan Olfaktori
              </span>

              <h2
                id="olfactory-guide-heading"
                className="mt-3 font-serif text-3xl font-normal leading-[1.1] tracking-tight text-[var(--ink)] sm:text-4xl lg:text-[42px]"
              >
                Baru mengenal dunia parfum?
              </h2>

              <p className="mt-4 font-sans text-xs font-light leading-relaxed text-[var(--muted)] sm:text-sm">
                Pelajari perbedaan Eau de Parfum &amp; Extrait, struktur piramida aroma, serta seni memilih wangi yang paling menyatu dengan kulitmu.
              </p>

              <div className="mt-7">
                <Link
                  href="/journal"
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--ink)] px-6 py-3 font-sans text-xs font-semibold tracking-wide text-[var(--bg)] transition-transform hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                >
                  Buka Panduan Parfum
                </Link>
              </div>
            </div>

            {/* Right Column: Indexed 01-03 Curriculum Links */}
            <div className="lg:col-span-7">
              <ol className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
                {articles.map((article, index) => {
                  const numberLabel = String(index + 1).padStart(2, '0');
                  return (
                    <li key={article.id}>
                      <Link
                        href={`/journal/${article.slug}`}
                        className="group flex items-center justify-between gap-4 px-2 py-5 transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--accent)]"
                      >
                        <div className="flex min-w-0 items-baseline gap-5">
                          <span className="shrink-0 font-mono text-xs tracking-wider text-[var(--accent)]">
                            {numberLabel}
                          </span>
                          <div className="min-w-0">
                            <span className="block font-serif text-lg leading-snug text-[var(--ink)] sm:text-xl">
                              {article.title}
                            </span>
                            <span className="mt-1 block font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                              {formatCategoryLabel(article.category)}
                            </span>
                          </div>
                        </div>
                        <span
                          className="shrink-0 font-mono text-sm text-[var(--accent)] opacity-45 transition-all group-hover:translate-x-0.5 group-hover:opacity-100"
                          aria-hidden="true"
                        >
                          &#8599;
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
```

---

### Step 5: Wire Async Live Fetch & Section into `src/app/page.tsx`

**Current `src/app/page.tsx` (lines 1–35):**
```tsx
import React from 'react';
import { getHighlightStories } from '../lib/catalog.ts';
import { getAllArticles } from '../lib/journal.ts';
import { Header } from '../components/common/Header.tsx';
import { ApothecaryTicker } from '../components/common/ApothecaryTicker.tsx';
import { VideoStoryHero } from '../components/home/VideoStoryHero.tsx';
import { ProductHighlightShowcase } from '../components/home/ProductHighlightShowcase.tsx';
import { BrandManifesto } from '../components/home/BrandManifesto.tsx';
import { EditorialTeasers } from '../components/home/EditorialTeasers.tsx';

export default function HomePage() {
  const highlightStories = getHighlightStories();
  const latestArticle = getAllArticles()[0];

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] transition-colors">
      <Header isFixed dynamicHero />

      <main className="w-full pb-24">
        {/* Full-Bleed Video Scrollytelling Hero */}
        <VideoStoryHero />

        {/* Text Ticker positioned below Hero */}
        <ApothecaryTicker />

        {/* Cinematic Product Highlight Showcase (Rhen Atelier Mirroring) */}
        <ProductHighlightShowcase stories={highlightStories} />

        {/* Parallax Brand Manifesto */}
        <BrandManifesto />

        {/* Editorial Teasers: Journal & Bespoke */}
        <EditorialTeasers latestArticle={latestArticle} />
      </main>
```

**Replace with async live fetching and `<OlfactoryGuideSection />` placement directly below `<BrandManifesto />`:**
```tsx
import React from 'react';
import { getHighlightStories } from '../lib/catalog.ts';
import { fetchLiveArticles, selectGuideArticles } from '../lib/journal.ts';
import { Header } from '../components/common/Header.tsx';
import { ApothecaryTicker } from '../components/common/ApothecaryTicker.tsx';
import { VideoStoryHero } from '../components/home/VideoStoryHero.tsx';
import { ProductHighlightShowcase } from '../components/home/ProductHighlightShowcase.tsx';
import { BrandManifesto } from '../components/home/BrandManifesto.tsx';
import { OlfactoryGuideSection } from '../components/home/OlfactoryGuideSection.tsx';
import { EditorialTeasers } from '../components/home/EditorialTeasers.tsx';

export default async function HomePage() {
  const highlightStories = getHighlightStories();
  const articles = await fetchLiveArticles();
  const guideArticles = selectGuideArticles(articles, 3);
  const latestArticle = articles[0];

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] transition-colors">
      <Header isFixed dynamicHero />

      <main className="w-full pb-24">
        {/* Full-Bleed Video Scrollytelling Hero */}
        <VideoStoryHero />

        {/* Text Ticker positioned below Hero */}
        <ApothecaryTicker />

        {/* Cinematic Product Highlight Showcase (Rhen Atelier Mirroring) */}
        <ProductHighlightShowcase stories={highlightStories} />

        {/* Parallax Brand Manifesto */}
        <BrandManifesto />

        {/* Beginner Olfactory Guide Section (Rhen-Inspired Dual-Canvas) */}
        <OlfactoryGuideSection articles={guideArticles} />

        {/* Editorial Teasers: Journal & Bespoke */}
        <EditorialTeasers latestArticle={latestArticle} />
      </main>
```

---

### Step 6: Update `docs/SESSION_STATE.md` & `CHANGELOG.md`

Record ADR-0030 completion, file LOC counts, and verification outputs inside `docs/SESSION_STATE.md` and `CHANGELOG.md`.

---

## 4. Numbered Execution Order

1. Add `selectGuideArticles()` in `src/lib/journal-utils.ts` and re-export in `src/lib/journal.ts`.
2. Add `'memilih-edp-vs-extrait'` starter essay to `src/lib/mock-journal.ts` and create `supabase/migrations/20261125000003_seed_edp_extrait_guide.sql`.
3. Add unit tests in `tests/journal.test.ts` and verify via `node --experimental-strip-types --test tests/journal.test.ts`.
4. Create `src/components/home/OlfactoryGuideSection.tsx`.
5. Update `src/app/page.tsx` to `async` `fetchLiveArticles()` and mount `<OlfactoryGuideSection />` directly below `<BrandManifesto />`.
6. Update `docs/SESSION_STATE.md` and `CHANGELOG.md`.
7. Run final gates: `npm run drift:check && npm test && npm run build:check`.

---

## 5. Acceptance Criteria Checklist

- [ ] `<OlfactoryGuideSection />` appears directly below `<BrandManifesto />` and directly above untouched `<EditorialTeasers />` on `/`.
- [ ] `selectGuideArticles()` prioritizes `OLFACTIVE_GUIDE` and `RITUAL` essays, filters out drafts, and backfills safely up to 3 rows.
- [ ] `HomePage` fetches live published essays via `await fetchLiveArticles()`, syncing with `/admin/journal` and existing `revalidatePath('/')`.
- [ ] All copy matches FGR's EDP/Extrait portfolio honestly (no EDT or hardcoded "8 artikel" claims) and styles seamlessly across Light Atelier and Dark Noir.
- [ ] Every source file remains strictly `< 250 LOC`, zero emojis, and `npm run drift:check && npm test && npm run build:check` pass 100%.
