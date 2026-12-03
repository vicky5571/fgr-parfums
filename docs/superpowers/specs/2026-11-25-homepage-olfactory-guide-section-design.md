# Technical Specification: Homepage Olfactory Guide Section Architecture

- **Status:** Approved
- **Date:** 2026-11-25
- **Author:** Antigravity AI
- **Related ADR:** [ADR-0030: Homepage Olfactory Guide Section Architecture](../../adr/0030-homepage-olfactory-guide-section.md)

---

## 1. Executive Summary

This specification introduces `<OlfactoryGuideSection />`, a compact, theme-adaptive beginner orientation block placed directly beneath `<BrandManifesto />` and immediately above an untouched `<EditorialTeasers />` inside [src/app/(storefront)/page.tsx](../../../src/app/(storefront)/page.tsx) *(originally `src/app/page.tsx` prior to `ADR-0051`)*.

Key contracts:
1. **Live CMS Synchronization:** Converts `HomePage` into an `async` Server Component calling `await fetchLiveArticles()` (closing the static mock-only read gap so `/admin/journal` updates reflect on `/`).
2. **Deterministic Guide Selection (`selectGuideArticles`):** Prioritizes `OLFACTIVE_GUIDE` then `RITUAL` published articles (`max 3`), backfilling safely from `CRAFT` / `PROVENANCE` when fewer guides exist.
3. **Zero Regression & Zero Client Overhead:** Renders pure static/SSG server markup using FGR Dual-Canvas CSS variables (`--surface`, `--line`, `--ink`, `--muted`, `--accent`) and preserves `<EditorialTeasers />` unchanged underneath.

---

## 2. Data Contracts, Seed Content & Pure Selection Logic

### 2.1 Guide Tier Priority (`src/lib/journal-utils.ts`)
Export pure helper `selectGuideArticles(articles: JournalArticle[], limit: number = 3): JournalArticle[]`, and re-export it from `src/lib/journal.ts`:

```typescript
const GUIDE_CATEGORY_PRIORITY: Record<JournalCategory, number> = {
  OLFACTIVE_GUIDE: 0,
  RITUAL: 1,
  CRAFT: 2,
  PROVENANCE: 3,
};

export function selectGuideArticles(
  articles: JournalArticle[],
  limit: number = 3
): JournalArticle[] {
  if (limit <= 0) return [];
  const published = articles.filter((a) => a.isPublished !== false);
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

### 2.2 Starter Concentration Guide (`src/lib/mock-journal.ts`)
Add one concise `OLFACTIVE_GUIDE` article alongside the existing 3 articles so newcomers immediately see all three core topics (`01`–`03`) even before Supabase seeding:
- **`slug`:** `'memilih-edp-vs-extrait'`
- **`title`:** `'Eau de Parfum atau Extrait? Memahami Konsentrasi Aroma'`
- **`category`:** `'OLFACTIVE_GUIDE'`
- **`coverImage`:** `'/images/products/dharma-surya-01.jpeg'` (verified existing asset in `public/images/products/`)
- **`publishedAt`:** `'2026-03-02'` (sorts neatly beneath `'2026-03-05'` for `EditorialTeasers` `latestArticle`, while `GUIDE_CATEGORY_PRIORITY` promotes it to Slot `01` alongside `'arsitektur-piramida-wewangian'` in Slot `02` and `'seni-ritual-aplikasi-parfum'` in Slot `03`).
- Optional migration (`supabase/migrations/20261125000003_seed_edp_extrait_guide.sql`) or idempotent `ON CONFLICT (slug) DO NOTHING` seed row for hosted Supabase databases.

---

## 3. UI Presentation & Styling Contracts (`src/components/home/OlfactoryGuideSection.tsx`)

### 3.1 Props Interface (Using SSOT `JournalArticle` — Zero Duplicate Interfaces)
```typescript
interface OlfactoryGuideSectionProps {
  articles: JournalArticle[];
}
```

### 3.2 Structural & Accessibility Invariants
1. **Empty State Guard:** If `articles.length === 0`, return `null` cleanly rather than rendering an empty broken list right above `<EditorialTeasers />`.
2. **Outer Section Wrapper:**
   - Uses `.page-container` inside `<section aria-labelledby="olfactory-guide-heading" className="pt-16 pb-4 sm:pt-20 sm:pb-6 [content-visibility:auto] [contain-intrinsic-block-size:auto_460px]">` (spacing balances seamlessly against `EditorialTeasers`'s own `py-20`).
   - Framed container: `rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-7 sm:p-12 lg:p-14 transition-colors`.
3. **Left Column (`lg:col-span-5`):**
   - Concentric semicircle horizon SVG (`aria-hidden="true"`, pure inline `<svg>` paths tinted with `stroke="var(--accent)"`, `fill="var(--accent)"`, and `stroke="var(--line)"`).
   - Eyebrow: `<span className="block font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--accent)] font-semibold">Panduan Olfaktori</span>`
   - Heading (`id="olfactory-guide-heading"`): `Baru mengenal dunia parfum?` (`font-serif text-3xl sm:text-4xl lg:text-[42px] font-normal leading-[1.1] tracking-tight text-[var(--ink)]`)
   - Non-numeric Copy: `"Pelajari perbedaan Eau de Parfum & Extrait, struktur piramida aroma, serta seni memilih wangi yang paling menyatu dengan kulitmu."` (`text-xs sm:text-sm font-light leading-relaxed text-[var(--muted)]`)
   - Pill CTA: `<Link href="/journal" className="inline-flex items-center gap-2 rounded-full bg-[var(--ink)] px-6 py-3 font-sans text-xs font-semibold tracking-wide text-[var(--bg)] transition-transform hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]">Buka Panduan Parfum</Link>`
4. **Right Column (`lg:col-span-7`):**
   - `<ol className="divide-y divide-[var(--line)] border-y border-[var(--line)]">`
   - Maps up to 3 `articles`, indexing `String(index + 1).padStart(2, '0')` (`01`, `02`, `03`):
     - Each row renders `<Link href={`/journal/${article.slug}`} className="group flex items-center justify-between gap-4 py-5 px-2 transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--accent)]">`.
     - Displays `01` (`font-mono text-xs tracking-wider text-[var(--accent)] shrink-0`), `article.title` (`font-serif text-lg sm:text-xl text-[var(--ink)]`), optional clean category label micro-line (`article.category.replace(/_/g, ' ')`), and subtle trailing `↗` (`aria-hidden="true"`).
     - Strictly **zero** hardcoded emojis or client JS listeners.

---

## 4. Routing, Revalidation & Homepage Wiring (`src/app/page.tsx`)

1. **Async Server Fetcher:**
   ```typescript
   export default async function HomePage() {
     const highlightStories = getHighlightStories();
     const articles = await fetchLiveArticles();
     const guideArticles = selectGuideArticles(articles, 3);
     const latestArticle = articles[0];
   ```
2. **Placement Sequence (Option 2):**
   - `<VideoStoryHero />`
   - `<ApothecaryTicker />`
   - `<ProductHighlightShowcase stories={highlightStories} />`
   - `<BrandManifesto />`
   - `<OlfactoryGuideSection articles={guideArticles} />` *(Added)*
   - `<EditorialTeasers latestArticle={latestArticle} />` *(Unmodified)*
3. **Cache Invalidation Parity:** `src/actions/journal.ts` (`revalidateAllJournalPaths()`) already calls `revalidatePath('/')` on `saveArticleAction`, `toggleArticlePublishedAction`, and `deleteArticleAction` — zero server-action changes required.

---

## 5. Failure & Recovery Modes

| Scenario / Failure Mode | Exact System Behavior |
| :--- | :--- |
| Supabase unconfigured or query fails during homepage render | `fetchLiveArticles()` catches the error cleanly and falls back to `getAllArticles()` (`MOCK_JOURNAL_ARTICLES`), rendering all 3 seeded guides without failing `/`. |
| Fewer than 3 `OLFACTIVE_GUIDE` / `RITUAL` articles published | `selectGuideArticles(articles, 3)` fills remaining rows deterministically from published `CRAFT` / `PROVENANCE` articles so there are no partial/broken placeholders. |
| Admin unpublishes all articles (`articles.length === 0`) | `<OlfactoryGuideSection />` returns `null`, cleanly collapsing the block without leaving an empty frame above `<EditorialTeasers />`. |
| Light Atelier vs Dark Noir switch (`ThemeSwitcher`) | Component consumes semantic tokens (`--surface`, `--line`, `--ink`, `--muted`, `--accent`, `--surface-hover`) natively across both themes. |
| Very long article headline in `01–03` list on mobile | Title wraps gracefully (`min-w-0 flex-1 leading-snug`) with `shrink-0` on index (`01`) and chevron (`↗`) so horizontal overflow never triggers. |

---

## 6. Strangler File Budget (`< 250 LOC`) & Acceptance Criteria

| File | Current LOC | Planned Change | Est. Final LOC |
| :--- | :--- | :--- | :--- |
| `src/lib/journal-utils.ts` | 56 LOC | Export `selectGuideArticles()` pure tier/date sorter | ~78 LOC |
| `src/lib/journal.ts` | 134 LOC | 1-line re-export of `selectGuideArticles` | ~135 LOC |
| `src/lib/mock-journal.ts` | 61 LOC | Add `memilih-edp-vs-extrait` (`OLFACTIVE_GUIDE`) starter article | ~92 LOC |
| `src/components/home/OlfactoryGuideSection.tsx` | *New* | Pure SSR Dual-Canvas guide showcase component | ~95 LOC |
| `src/app/page.tsx` | 43 LOC | Switch to `async` `fetchLiveArticles()`, mount `<OlfactoryGuideSection />` | ~47 LOC |
| `tests/journal.test.ts` | 121 LOC | Add unit tests for `selectGuideArticles()` edge cases | ~155 LOC |

### Acceptance Criteria
- [ ] `selectGuideArticles()` prioritizes `OLFACTIVE_GUIDE` then `RITUAL`, excludes drafts (`isPublished === false`), backfills from remaining published articles up to limit, and handles `[]` safely.
- [ ] `<OlfactoryGuideSection />` mounts cleanly inside `.page-container` directly below `<BrandManifesto />` and directly above untouched `<EditorialTeasers />`.
- [ ] Every row (`01`–`03`) navigates to `/journal/[slug]`, the CTA pill links to `/journal`, and intro copy avoids hardcoded article counts or EDT references.
- [ ] Styling uses `--surface`, `--line`, `--ink`, `--muted`, `--accent` across both Light Atelier and Dark Noir with zero emojis and zero external dependencies.
- [ ] `npm run drift:check`, `npm test`, and `npm run build:check` pass with 0 errors and all `src/` files `< 250 LOC`.
