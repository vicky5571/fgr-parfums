# ADR-0058: Editorial Teasers Curation & Bilingual Settings (`/admin/teasers`)

- **Status:** Accepted & Implemented
- **Date:** 2026-12-02
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0016, ADR-0041, ADR-0042, ADR-0043, ADR-0047, ADR-0051, ADR-0053, ADR-0055, ADR-0056, ADR-0057

---

## 1. Context & Business Problem

The Homepage bottom editorial split block ([EditorialTeasers.tsx](../../src/components/home/EditorialTeasers.tsx), labeled `Editorial Teasers: Journal & Bespoke` in `src/app/(storefront)/page.tsx`) currently has two limitations:

1. **Zero Backoffice Curation or Bilingual Copy Control:**
   - **Left Column (`Olfactory Journal`):** Always picks `articles[0]` (most recent published article) from `getCachedLiveArticles()`, with eyebrow (`Olfactory Journal`), fallback copy (`journalFallbackTitle`, `journalFallbackExcerpt`), CTA label (`Open journal archive`), and `/journal` target hardcoded in `t.home.teasers` ([src/lib/i18n/home.ts](../../src/lib/i18n/home.ts)). Staff cannot pin a highlighted seasonal story independently of publish date or change link destinations without editing code.
   - **Right Column (`Private Atelier` / `Bespoke Perfumery`):** Eyebrow, heading, description, CTA label, and `/bespoke` link are 100% static in `t.home.teasers` and `EditorialTeasers.tsx`.
2. **No Storefront Quick-Edit Discovery:** Unlike `VideoStoryHero`, `ProductHighlightShowcase`, and `OlfactoryGuideSection`, `EditorialTeasers` renders no `<AdminQuickEditButton />` and has no entry inside `/admin`, leaving administrators unable to manage or even identify it as editable.

### Constraints
- **Isolation from `Olfactory Guide` (`ADR-0056`):** The user explicitly constrained this decision (`Checkpoint 1`): **must NOT alter `OlfactoryGuideSection.tsx`, `/admin/guide`, `public.olfactory_guide_settings`, or existing `AdminQuickEditButton` styling across `Hero` / `Highlights` / `Olfactory Guide`**.
- **SSOT Ceiling (`src/types/index.ts`):** Currently `248/250` LOC; new types belong in `src/types/teasers.ts` with compact SSOT re-exports in `src/types/index.ts`.
- **Unified `HOMEPAGE` Tab (`ADR-0057`):** Must integrate cleanly as the 4th sub-tab inside `HomepageSubNav.tsx` (`/admin/teasers`).
- **Pre-Migration Resilience & Static `/`:** Keep `src/app/(storefront)/page.tsx` `○` Static via `'use cache'` and `PGRST205` / `42P01` fallback matching `hero_acts`, `highlight_slots`, and `olfactory_guide_settings`.

---

## 2. Options Considered

### Option 1 (Declined by User): Promoted Amber `"Edit ..."` Quick-Edit Pills Sitewide + Singleton `public.editorial_teasers_settings` (`/admin/teasers`)
- Upgrades `AdminQuickEditButton.tsx` globally to high-contrast amber-gold pills with visible `"Edit ..."` text cues across `Hero`, `Highlights`, `Olfactory Guide`, `Editorial Teasers`, and detail pages.
- **Declined:** Changes visual chrome on already-settled sections (`OlfactoryGuideSection`, `HeroStoryActs`, `HighlightSlideStage`).

### Option 2 (Rejected): Generic JSONB Key-Value `site_settings` Store
- Stores teaser text and optional article reference in an untyped JSONB row.
- **Rejected:** Loses PostgreSQL FK `ON DELETE SET NULL` referential integrity on pinned journal articles and breaks repository schema conventions.

### Option 3 (Selected): Typed Singleton `public.editorial_teasers_settings` + `/admin/teasers` Studio + Unchanged Subtle `<AdminQuickEditButton />` on `EditorialTeasers` Only
- Add isolated singleton table `public.editorial_teasers_settings` (`id SMALLINT PRIMARY KEY CHECK (id = 1)`) storing bilingual EN/ID fields for both columns (`journal_eyebrow`, `journal_fallback_title`, `journal_fallback_excerpt`, `journal_cta_label`, `journal_cta_href`, nullable `featured_article_id` FK `REFERENCES public.journal_articles(id) ON DELETE SET NULL`, `bespoke_eyebrow`, `bespoke_title`, `bespoke_body`, `bespoke_cta_label`, `bespoke_cta_href`).
- Keep `featured_article_id = NULL` as **"Auto: Latest Published Article"**, resolving `articles[0]` automatically while allowing optional manual article pinning.
- Mount `<AdminQuickEditButton href="/admin/teasers" ... variant="section" tone="surface" />` **only on `EditorialTeasers.tsx`**, preserving `OlfactoryGuideSection.tsx`, `AdminQuickEditButton.tsx` styling, `HeroStoryActs.tsx`, and `HighlightSlideStage.tsx` completely unchanged.
- Expose `/admin/teasers` as the 4th tab inside `HomepageSubNav.tsx` (`Hero Narrative` · `Highlights` · `Olfactory Guide` · `Editorial Teasers`).

---

## 3. Deep Trade-Off Matrix

| Dimension | Option 1 (Global Amber Pills + DB) | Option 2 (JSONB Bundle) | Option 3 (Scoped `EditorialTeasers` DB + Unchanged Icon Styling) **(Selected)** |
| :--- | :--- | :--- | :--- |
| **Impact on `Olfactory Guide` & Existing Sections** | Alters quick-edit button styling on `OlfactoryGuideSection`, `Hero`, & `Highlights`. | Same schema trade-off. | **Zero impact** on `OlfactoryGuideSection`, `/admin/guide`, `public.olfactory_guide_settings`, or `AdminQuickEditButton.tsx`. |
| **Data Integrity & Automation Balance** | High (`ON DELETE SET NULL` FK + `NULL` = auto latest). | Low (no relational FK cleanup if article deleted). | **High** (`ON DELETE SET NULL` FK on `featured_article_id`, preserves zero-touch auto-latest default when `NULL`). |
| **Editorial Control & Continuity** | High (adds `"Edit"` pills + `/admin/teasers`). | Moderate. | **High** for `/admin/teasers` copy, links, & pin; conservative quick-edit visual footprint matching `ADR-0053`/`0056`. |

---

## 4. Decision & Architectural Contracts

We adopt **Option 3**: isolated singleton table **`public.editorial_teasers_settings`** paired with studio route **`/admin/teasers`** (4th tab in `HomepageSubNav.tsx`) and an unchanged `<AdminQuickEditButton variant="section" tone="surface" />` on `EditorialTeasers.tsx` only.

1. **Isolated Singleton Table (`public.editorial_teasers_settings`):**
   - `id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1)`
   - Nullable `featured_article_id UUID NULL REFERENCES public.journal_articles(id) ON DELETE SET NULL` with dedicated B-tree index (`idx_editorial_teasers_settings_article_id`).
     - When `featured_article_id IS NULL`: automatically displays the most recent published article (`articles[0]`).
     - When set to a valid `UUID` matching a published article: displays that pinned article; if later marked `Draft`, falls back seamlessly to `articles[0]` (or fallback copy when 0 articles exist).
   - Bilingual EN/ID copy columns for both columns (`journal_eyebrow_*`, `journal_fallback_title_*`, `journal_fallback_excerpt_*`, `journal_cta_label_*`, `bespoke_eyebrow_*`, `bespoke_title_*`, `bespoke_body_*`, `bespoke_cta_label_*`) plus validated internal routes (`journal_cta_href DEFAULT '/journal'`, `bespoke_cta_href DEFAULT '/bespoke'`) and `updated_at` trigger.
   - Public `SELECT` RLS + `admin`/`superadmin` `INSERT`/`UPDATE` RLS matching `olfactory_guide_settings`.
2. **Modular SSOT Types (`src/types/teasers.ts` + compact `src/types/index.ts` re-exports):**
   - Put teaser interfaces in `src/types/teasers.ts` and compact multi-line re-exports in `src/types/index.ts` (`<= 250` LOC invariant preserved).
3. **Caching, Pre-Migration Fallback & Route Wiring:**
   - Dedicated loader `src/lib/teasers-data.ts` (`PGRST205` / `42P01` fallback) + pure resolver `src/lib/teasers-resolver.ts` + validation `src/lib/teasers-validation.ts` (`sanitizeHeroHref` reuse) + MyMemory translate `src/lib/teasers-translate.ts`.
   - Cached reader `getCachedEditorialTeasersConfig()` in `src/lib/storefront-cache.ts` (`cacheTag('editorial-teasers')`); server actions `src/actions/teasers.ts` (`updateTag('editorial-teasers')`); `src/actions/journal.ts` adds `updateTag('editorial-teasers')` & `revalidatePath('/admin/teasers')`.
4. **Strict Non-Interference Guarantee with `Olfactory Guide` (`ADR-0056`):**
   - Zero changes to `OlfactoryGuideSection.tsx`, `src/app/admin/guide/page.tsx`, `src/lib/guide-*.ts`, `public.olfactory_guide_settings`, or `AdminQuickEditButton.tsx`.
5. **Backoffice Discoverability (`/admin/teasers` & `HomepageSubNav.tsx`):**
   - `AdminHeaderTabs.tsx` includes `pathname.startsWith('/admin/teasers')` inside `isHomepage`.
   - `HomepageSubNav.tsx` adds `'teasers'` -> `/admin/teasers` as 4th item (`Hero Narrative` · `Highlights` · `Olfactory Guide` · `Editorial Teasers`).
   - `EditorialTeasersEditorClient` + `TeasersColumnsForm` organize the editor side-by-side by **Left Card (`Olfactory Journal`)** and **Right Card (`Bespoke Perfumery`)** (`lg:grid-cols-2`), stacking **Bahasa Indonesia (`ID`)** fields first followed by **English (`EN`)** inside each card, with independent per-card `Auto-Translate` + `Undo` (`section: 'journal' | 'bespoke'`), Reset Defaults, `Auto Latest` vs Pinned Article selector, CTA route editors, and Live Preview (`hideQuickEdit`).
   - `JournalTable.tsx` displays a read-only `Teaser` / `Teaser · Hidden (Draft)` pill linking to `/admin/teasers` alongside `Guide 01..03` badges.

---

## 5. Consequences & Accepted Technical Debt

### Positive Consequences
- Both cards of `EditorialTeasers` (`Olfactory Journal` and `Private Atelier / Bespoke Perfumery`) become fully editable from `/admin` under `HOMEPAGE`, with optional hands-free `Auto Latest` journal automation.
- Zero disturbance to `OlfactoryGuideSection.tsx`, `/admin/guide`, or existing `AdminQuickEditButton.tsx` styling on other sections.

### Negative Consequences & Accepted Debt
- **Subtle Quick-Edit Discovery Retained Elsewhere:** Keeping existing `AdminQuickEditButton.tsx` styling means quick-edit icons across `/` remain visually quiet (`tone="surface"` / `tone="hero"`) until hovered/spotted; editors discover `/admin/teasers` primarily inside `HOMEPAGE` sub-navigation + the new pencil trigger on `EditorialTeasers.tsx`.
- **Two Separate Journal-Related `HOMEPAGE` Tabs (`/admin/guide` vs `/admin/teasers`):** Necessary to honor strict isolation from `Olfactory Guide`; `JournalTable.tsx` surfaces read-only `Teaser` awareness badges linking to `/admin/teasers` without touching `Guide 01..03` slots.
