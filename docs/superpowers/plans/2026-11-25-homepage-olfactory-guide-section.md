# Implementation Plan: Homepage Olfactory Guide Section Architecture

**Date:** 2026-11-25  
**Status:** Complete  
**Spec:** `docs/superpowers/specs/2026-11-25-homepage-olfactory-guide-section-design.md`  
**Refs:** ADR-0030

---

## 1. File Manifest & Complexity Budget (< 250 LOC Guard)

| File Path | Action | Est. LOC | Responsibility |
| :--- | :--- | :--- | :--- |
| `src/lib/journal-utils.ts` | Modify | ~78 LOC | Export pure `selectGuideArticles()` helper prioritizing beginner guide categories |
| `src/lib/journal.ts` | Modify | ~135 LOC | Re-export `selectGuideArticles` alongside existing journal helpers |
| `src/lib/mock-journal.ts` | Modify | ~92 LOC | Add `'memilih-edp-vs-extrait'` (`OLFACTIVE_GUIDE`) starter article |
| `supabase/migrations/20261125000003_seed_edp_extrait_guide.sql` | Create | ~22 LOC | Idempotent `ON CONFLICT (slug) DO NOTHING` seed for hosted Postgres |
| `tests/journal.test.ts` | Modify | ~155 LOC | Test `selectGuideArticles()` priority ordering, backfill, drafts, and empty edge cases |
| `src/components/home/OlfactoryGuideSection.tsx` | Create | ~95 LOC | Pure SSR Dual-Canvas section directly below `BrandManifesto` |
| `src/app/page.tsx` | Modify | ~47 LOC | Convert `HomePage` to `async` `fetchLiveArticles()`, mount `<OlfactoryGuideSection />` |

---

## 2. Dependency-Ordered Engineering Phases

### Phase 1: Pure Guide Selection Logic, Starter Essay & Unit Tests (Test-First)
- [x] **1.1 Pure Tier Sorter (`src/lib/journal-utils.ts` & `src/lib/journal.ts`):**
  - Export `selectGuideArticles(articles: JournalArticle[], limit = 3)` sorting published essays (`isPublished !== false`) by `GUIDE_CATEGORY_PRIORITY` (`OLFACTIVE_GUIDE` = 0, `RITUAL` = 1, `CRAFT` = 2, `PROVENANCE` = 3) and `publishedAt DESC`.
  - Re-export `selectGuideArticles` in `src/lib/journal.ts`.
- [x] **1.2 Starter EDP vs Extrait Essay (`src/lib/mock-journal.ts` & `supabase/migrations/20261125000003_seed_edp_extrait_guide.sql`):**
  - Add `'memilih-edp-vs-extrait'` (`category: 'OLFACTIVE_GUIDE'`, `publishedAt: '2026-03-02'`, `coverImage: '/images/products/dharma-surya-01.jpeg'`) to `MOCK_JOURNAL_ARTICLES` and mirror idempotently in Postgres migration.
- [x] **1.3 Unit Tests (`tests/journal.test.ts`):**
  - Verify `selectGuideArticles()` excludes `isPublished === false`, promotes `OLFACTIVE_GUIDE` then `RITUAL` ahead of `PROVENANCE`/`CRAFT`, fills up to 3 items cleanly, and returns `[]` on empty inputs or `limit <= 0`.
  - **Verification Gate 1:** `node --experimental-strip-types --test tests/journal.test.ts && npm run drift:check`.

### Phase 2: UI Presentation, Live Homepage Wiring & Full Verification Gates
- [x] **2.1 Presentation Component (`src/components/home/OlfactoryGuideSection.tsx`):**
  - Build pure SSR component (`null` when `articles.length === 0`), inline concentric horizon arc SVG (`var(--accent)`), `"Panduan Olfaktori"` eyebrow, `"Baru mengenal dunia parfum?"` serif heading, non-numeric intro copy, `"Buka Panduan Parfum"` CTA (`/journal`), and indexed `01–03` `<Link href="/journal/[slug]">` rows.
- [x] **2.2 Homepage Live Sync (`src/app/page.tsx`):**
  - Switch `HomePage` to `async` calling `await fetchLiveArticles()`, compute `guideArticles = selectGuideArticles(articles, 3)` and `latestArticle = articles[0]`, and render `<OlfactoryGuideSection articles={guideArticles} />` between `<BrandManifesto />` and untouched `<EditorialTeasers />`.
- [x] **2.3 Docs Sync (`docs/SESSION_STATE.md`, `CHANGELOG.md`):**
  - Document ADR-0030 completion and gate outputs.
  - **Verification Gate 2:** `npm run drift:check && npm test && npm run build:check`.

---

## 3. Risks & Mitigations

| Risk | Mitigation |
| :--- | :--- |
| Fewer than 3 `OLFACTIVE_GUIDE` / `RITUAL` articles exist in live Supabase DB | `selectGuideArticles()` smoothly backfills remaining slots up to 3 from `CRAFT` / `PROVENANCE` so the UI never displays broken placeholders. |
| Hosted Postgres already seeded with 3 older articles omits `'memilih-edp-vs-extrait'` | Idempotent migration `ON CONFLICT (slug) DO NOTHING` seeds the new guide cleanly without overwriting existing Admin edits. |
| Homepage reads stale mock data instead of `/admin/journal` updates | Switching `src/app/page.tsx` to `await fetchLiveArticles()` aligns `/` with `revalidatePath('/')` already present in `src/actions/journal.ts`. |
| Light vs Dark mode clash beneath dark `BrandManifesto` | Bind all section surfaces, hairlines, ink, and accents strictly to `var(--surface)`, `var(--line)`, `var(--ink)`, `var(--muted)`, and `var(--accent)`. |
