# Specification: Editorial Teasers Curation & Bilingual Settings (`/admin/teasers`)

- **Date:** 2026-12-02
- **Status:** Implemented & Verified
- **ADR:** [ADR-0058](../../adr/0058-editorial-teasers-admin-curation-and-settings.md)
- **Specs Directory:** [README.md](README.md)

---

## 1. Executive Summary, Scope & SQL Schema

### 1.1 Executive Summary
Make the Homepage bottom **Editorial Teasers** split block (`Olfactory Journal` left column + `Private Atelier / Bespoke Perfumery` right column in [src/components/home/EditorialTeasers.tsx](../../../src/components/home/EditorialTeasers.tsx)) configurable from backoffice at `/admin/teasers` under the unified **`HOMEPAGE`** tab (`ADR-0057`), backed by isolated singleton table `public.editorial_teasers_settings`, while preserving `OlfactoryGuideSection`, `/admin/guide`, and existing `AdminQuickEditButton` chrome across all other pages completely unchanged.

### 1.2 In Scope
1. **Isolated Singleton Database Table (`public.editorial_teasers_settings`):**
   - Single row (`id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1)`) storing EN/ID copy + validated internal CTA routes (`journal_cta_href`, `bespoke_cta_href`) for both teaser columns and optional pinned article FK `featured_article_id UUID REFERENCES public.journal_articles(id) ON DELETE SET NULL` (`NULL` = *"Auto: Latest Published Article"*).
   - Dedicated B-tree index (`idx_editorial_teasers_settings_article_id`), `update_updated_at_column()` trigger, hardened RLS (`SELECT` public; `INSERT`/`UPDATE` `app_metadata.role IN ('admin', 'superadmin')`), grants/revokes, and initial seed matching `HOME_DICTIONARY.{en,id}.teasers`, synced into `supabase/dashboard-bootstrap.sql` & `supabase/seed.sql`.
2. **Modular SSOT Types (`src/types/teasers.ts` + compact `src/types/index.ts` re-exports):**
   - Author teaser contracts in `src/types/teasers.ts` and compact multi-line `highlight.ts`/`guide.ts` re-exports in `src/types/index.ts` (`248 -> ~234` LOC) so `index.ts` remains safely `< 250` LOC.
3. **Pure Logic, MyMemory Translation, Data Loader & Cache Tags:**
   - `src/lib/teasers-validation.ts` (`TEASER_FIELD_LIMITS`, `sanitizeHeroHref` reuse for both CTA routes, `isValidUuid` check, DB row mapper), `src/lib/teasers-translate.ts` (`translateSegmentWithMyMemory` reuse), `src/lib/teasers-defaults.ts`, `src/lib/teasers-resolver.ts`, and `src/lib/teasers-data.ts` (`PGRST205`/`42P01` missing-table handling + memory store).
   - Cached reader `getCachedEditorialTeasersConfig()` in `src/lib/storefront-cache.ts` (`cacheTag('editorial-teasers')`), server actions in `src/actions/teasers.ts` (`saveEditorialTeasersAction` with `Published`-only check on explicit pin + `updateTag('editorial-teasers')`, `translateTeasersCopyAction`), plus `updateTag('editorial-teasers')` & `revalidatePath('/admin/teasers')` inside `src/actions/journal.ts`.
4. **Storefront Rendering & Scoped Quick-Edit (`EditorialTeasers.tsx`, `HomeEditorialSections`):**
   - `HomeEditorialSections` (`src/app/(storefront)/page.tsx`) loads `getCachedEditorialTeasersConfig()` in parallel with `getCachedLiveArticles()` & `getCachedOlfactoryGuideConfig()`.
   - Resolves left card article (pinned `Published` article if valid, otherwise `articles[0]`; fallback title/excerpt when 0 published articles exist), bilingual EN/ID text, dynamic CTA routes, `hideQuickEdit` flag, and subtle `<AdminQuickEditButton href="/admin/teasers" variant="section" tone="surface" />` placed above the top-right outer corner of the 2-column frame (`right-0 bottom-full mb-3`).
5. **Backoffice `/admin/teasers` Studio & `JournalTable` Teaser Badge:**
   - Register `/admin/teasers` inside `AdminHeaderTabs.tsx` (`isHomepage`) and as the 4th tab inside `HomepageSubNav.tsx` (`hero` · `highlights` · `guide` · `teasers`).
   - Build `src/app/admin/teasers/page.tsx` and modular `< 250` LOC components (`EditorialTeasersEditorClient`, `TeasersColumnsForm`, `TeasersSectionFields`) arranged in a section-first Left (`Journal`) / Right (`Bespoke`) split where each card displays `ID` fields first followed by `EN` fields, per-card MyMemory `Auto-Translate` + 1-step Undo, `Auto Latest` vs `Published`-only article dropdown, internal CTA route editors, Reset Defaults, and Live Storefront Preview (`<EditorialTeasers ... hideQuickEdit />`).
   - Pass `pinnedTeaserArticleId` from `/admin/journal/page.tsx` to `JournalTable.tsx` to render a read-only clickable `Teaser` / `Teaser · Hidden (Draft)` pill linking to `/admin/teasers` alongside any `Guide 01..03` badge without touching guide logic.

### 1.3 Explicit Non-Goals (`Strict Isolation from Olfactory Guide & Quick-Edit Chrome`)
- **Zero changes to `OlfactoryGuideSection.tsx`, `src/app/admin/guide/page.tsx`, `src/lib/guide-*.ts`, `public.olfactory_guide_settings`, or `'olfactory-guide'` caching.**
- **Zero visual or behavioral changes to `AdminQuickEditButton.tsx`, `HeroStoryActs.tsx`, `HighlightSlideStage.tsx`, `ProductDetailHeader.tsx`, `ProductCard.tsx`, or `BrandManifesto.tsx`.**

### 1.4 SQL Schema (`supabase/migrations/20261202000002_create_editorial_teasers_settings.sql`)
```sql
BEGIN;

CREATE TABLE IF NOT EXISTS public.editorial_teasers_settings (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  featured_article_id UUID REFERENCES public.journal_articles(id) ON DELETE SET NULL,
  journal_eyebrow_en TEXT NOT NULL DEFAULT '',
  journal_eyebrow_id TEXT NOT NULL DEFAULT '',
  journal_fallback_title_en TEXT NOT NULL DEFAULT '',
  journal_fallback_title_id TEXT NOT NULL DEFAULT '',
  journal_fallback_excerpt_en TEXT NOT NULL DEFAULT '',
  journal_fallback_excerpt_id TEXT NOT NULL DEFAULT '',
  journal_cta_label_en TEXT NOT NULL DEFAULT '',
  journal_cta_label_id TEXT NOT NULL DEFAULT '',
  journal_cta_href TEXT NOT NULL DEFAULT '/journal',
  bespoke_eyebrow_en TEXT NOT NULL DEFAULT '',
  bespoke_eyebrow_id TEXT NOT NULL DEFAULT '',
  bespoke_title_en TEXT NOT NULL DEFAULT '',
  bespoke_title_id TEXT NOT NULL DEFAULT '',
  bespoke_body_en TEXT NOT NULL DEFAULT '',
  bespoke_body_id TEXT NOT NULL DEFAULT '',
  bespoke_cta_label_en TEXT NOT NULL DEFAULT '',
  bespoke_cta_label_id TEXT NOT NULL DEFAULT '',
  bespoke_cta_href TEXT NOT NULL DEFAULT '/bespoke',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_editorial_teasers_settings_article_id
  ON public.editorial_teasers_settings(featured_article_id);

DROP TRIGGER IF EXISTS trg_editorial_teasers_settings_updated_at ON public.editorial_teasers_settings;
CREATE TRIGGER trg_editorial_teasers_settings_updated_at
  BEFORE UPDATE ON public.editorial_teasers_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.editorial_teasers_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public editorial teasers settings readable by everyone" ON public.editorial_teasers_settings;
CREATE POLICY "Public editorial teasers settings readable by everyone"
  ON public.editorial_teasers_settings FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Backoffice inserts editorial teasers settings" ON public.editorial_teasers_settings;
CREATE POLICY "Backoffice inserts editorial teasers settings"
  ON public.editorial_teasers_settings FOR INSERT
  TO authenticated
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

DROP POLICY IF EXISTS "Backoffice updates editorial teasers settings" ON public.editorial_teasers_settings;
CREATE POLICY "Backoffice updates editorial teasers settings"
  ON public.editorial_teasers_settings FOR UPDATE
  TO authenticated
  USING (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'))
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

REVOKE ALL ON TABLE public.editorial_teasers_settings FROM anon, authenticated;
GRANT SELECT ON TABLE public.editorial_teasers_settings TO anon, authenticated;
GRANT INSERT, UPDATE ON TABLE public.editorial_teasers_settings TO authenticated;
GRANT ALL ON TABLE public.editorial_teasers_settings TO service_role;

INSERT INTO public.editorial_teasers_settings (
  id, featured_article_id,
  journal_eyebrow_en, journal_eyebrow_id,
  journal_fallback_title_en, journal_fallback_title_id,
  journal_fallback_excerpt_en, journal_fallback_excerpt_id,
  journal_cta_label_en, journal_cta_label_id, journal_cta_href,
  bespoke_eyebrow_en, bespoke_eyebrow_id,
  bespoke_title_en, bespoke_title_id,
  bespoke_body_en, bespoke_body_id,
  bespoke_cta_label_en, bespoke_cta_label_id, bespoke_cta_href
)
SELECT
  1, NULL,
  -- Seeded verbatim during implementation from HOME_DICTIONARY.{en,id}.teasers
  '...', '...', '...', '...', '...', '...', '...', '...', '/journal',
  '...', '...', '...', '...', '...', '...', '...', '...', '/bespoke'
ON CONFLICT (id) DO NOTHING;

COMMIT;
```

---

## 2. SSOT Types, Resolution Rules, Pure Logic & Server Actions

### 2.1 SSOT Contracts (`src/types/teasers.ts` + Compact Re-Export in `src/types/index.ts`)
Compact `src/types/index.ts` lines 226–248 onto single-line re-exports (`~234` LOC total), then define teaser contracts inside `src/types/teasers.ts` and re-export cleanly from `src/types/index.ts`:

```ts
import type { AppLanguage } from './index.ts';

export interface EditorialTeaserJournalLocaleCopy {
  eyebrow: string;
  fallbackTitle: string;
  fallbackExcerpt: string;
  ctaLabel: string;
}

export interface EditorialTeaserBespokeLocaleCopy {
  eyebrow: string;
  title: string;
  body: string;
  ctaLabel: string;
}

export interface EditorialTeasersLocaleCopy {
  journal: EditorialTeaserJournalLocaleCopy;
  bespoke: EditorialTeaserBespokeLocaleCopy;
}

export interface EditorialTeasersConfig {
  featuredArticleId: string | null;
  journalCtaHref: string;
  bespokeCtaHref: string;
  locales: Record<AppLanguage, EditorialTeasersLocaleCopy>;
  updatedAt?: string;
}

export type EditorialTeasersUpdateInput = Omit<EditorialTeasersConfig, 'updatedAt'>;

export interface EditorialTeasersSaveResult {
  success: boolean;
  data?: EditorialTeasersConfig;
  error?: string;
}

export type EditorialTeaserSectionSide = 'journal' | 'bespoke';

export interface EditorialTeasersTranslateInput {
  from: AppLanguage;
  to: AppLanguage;
  copy: EditorialTeasersLocaleCopy;
  section?: EditorialTeaserSectionSide;
}

export interface EditorialTeasersTranslateResult {
  success: boolean;
  translated?: EditorialTeasersLocaleCopy;
  rateLimited?: boolean;
  error?: string;
}

export interface EditorialTeasersLoadResult {
  config: EditorialTeasersConfig;
  fromFallback: boolean;
  migrationMissing: boolean;
}
```

### 2.2 Journal Article Resolution State Machine (`resolveTeaserJournalArticle`)

| State | Input Condition | Rendered Left Card Content | Backoffice / Table Status |
| :--- | :--- | :--- | :--- |
| **`auto_latest`** | `featuredArticleId === null` OR `fromFallback === true` | Shows newest `Published` article (`articles[0]`); if `0` published articles exist, renders `journal.fallbackTitle` & `journal.fallbackExcerpt`. | Selector displays *"Auto — Latest Published Article"* (`''`). |
| **`pinned_published`** | `featuredArticleId !== null` AND matching article has `isPublished !== false` | Shows that exact pinned article (`coverImage`, `title`, `excerpt`). | Selector highlights pinned article; `JournalTable` shows clickable `Teaser` pill (`#` link -> `/admin/teasers`). |
| **`pinned_draft_or_deleted`** | `featuredArticleId !== null` AND article is `Draft` (`isPublished === false`) or absent from live feed | Gracefully falls back on `/` to `articles[0]` (never exposes a Draft article cleanly). | Selector preserves `featuredArticleId` and shows *"Pinned Article is Draft (Auto-Latest Active on /)"*; `JournalTable` shows `Teaser · Hidden (Draft)`. |

### 2.3 Validation, Pure Resolver & Data Access Signatures
1. **Field Limits (`TEASER_FIELD_LIMITS` in `src/lib/teasers-validation.ts`):**
   - `eyebrow`: `<= 40` chars (both columns)
   - `title`: `<= 90` chars (`journal.fallbackTitle` & `bespoke.title`)
   - `body`: `<= 280` chars (`journal.fallbackExcerpt` & `bespoke.body`)
   - `ctaLabel`: `<= 40` chars (both columns)
   - `journalCtaHref` & `bespokeCtaHref`: validated independently via existing `sanitizeHeroHref` (`hero-utils.ts`).
2. **Input Normalization & FK Guards (`normalizeEditorialTeasersInput`):**
   - Trims & coerces blank `featuredArticleId` to `null`.
   - When non-null and Supabase configured (`requireUuid`), validates UUID syntax via `isValidUuid`.
   - Rejects length overflows or invalid CTA paths with explicit messages cleanly.
3. **Bilingual Field Resolution (`resolveTeasersCopy` in `src/lib/teasers-resolver.ts`):**
   - Resolves each EN/ID field per language with empty-trimmed fallback to `HOME_DICTIONARY[lang].teasers`, guaranteeing no blank card if an editor only filled one language before running Auto-Translate.
4. **MyMemory Translation (`src/lib/teasers-translate.ts`):**
   - Translates via shared `translateSegmentWithMyMemory` (`src/lib/mymemory-translate.ts`) using `section?: 'journal' | 'bespoke'` (when `section` is supplied, fires 4 requests strictly for that card and preserves the opposite card's copy untouched; omitting `section` translates all 8 segments cleanly). Halts cleanly with `{ success: false, rateLimited }` if quota `429` or `MYMEMORY WARNING` occurs.
5. **Data Loader & Save (`src/lib/teasers-data.ts`):**
   - `loadEditorialTeasersWithMeta()` & `getEditorialTeasersWithStatus()`: queries `public.editorial_teasers_settings` (`id = 1`, `maybeSingle()`), handling `PGRST205` / `42P01` cleanly -> `{ fromFallback: true, migrationMissing: true }`.
   - `saveEditorialTeasersInDatabase()`: atomic `UPSERT` (`id: 1`), updates `memoryTeasersStore`, surfaces SQL migration path if `PGRST205`/`42P01`.

### 2.4 Cache Tags & Server Actions
- **`src/lib/storefront-cache.ts`:** Add `getCachedEditorialTeasersConfig()` (`'use cache'`, `cacheTag('editorial-teasers')`).
- **`src/actions/teasers.ts`:**
  - `saveEditorialTeasersAction(input)`: checks `resolveBackofficeActor()`, checks explicit non-null `featuredArticleId` resolves to a `Published` article (`isPublished !== false`), persists config, calls `updateTag('editorial-teasers')`, `revalidatePath('/')`, `revalidatePath('/admin/teasers')`, `revalidatePath('/admin/journal')`.
  - `translateTeasersCopyAction(input)`: checks `resolveBackofficeActor()`, invokes `translateTeasersCopyWithMyMemory(input)`.
- **`src/actions/journal.ts`:** Add `updateTag('editorial-teasers')` and `revalidatePath('/admin/teasers')` inside `revalidateAllJournalPaths()` (`updateTag('olfactory-guide')` and `/admin/guide` remain completely untouched!).

---

## 3. UX Flow, Scoped Quick-Edit & Backoffice `/admin/teasers` Studio

### 3.1 Storefront Rendering (`EditorialTeasers.tsx` & `HomeEditorialSections`)
- In `src/app/(storefront)/page.tsx`, extend `HomeEditorialSections`:
  - Await `[articles, guideMeta, teasersMeta] = await Promise.all([getCachedLiveArticles(), getCachedOlfactoryGuideConfig(), getCachedEditorialTeasersConfig()])`.
  - Keep `<OlfactoryGuideSection articles={guideArticles} config={guideMeta.config} />` 100% untouched.
  - Resolve `featuredTeaserArticle = resolveTeaserJournalArticle({ config: teasersMeta.config, articles, fromFallback: teasersMeta.fromFallback })`.
  - Render `<EditorialTeasers latestArticle={featuredTeaserArticle} config={teasersMeta.config} />`.
- Inside `src/components/home/EditorialTeasers.tsx`:
  - Accept optional `config?: EditorialTeasersConfig` and `hideQuickEdit?: boolean` (`= false`).
  - Resolve localized copy via `resolveTeasersCopy(config, lang)` (falling back to `t.home.teasers` cleanly when `config` omitted) and bind `journalHref = config?.journalCtaHref || '/journal'` and `bespokeHref = config?.bespokeCtaHref || '/bespoke'`.
  - Mount the **existing** quick-edit trigger outside and directly above the top-right edge of the 2-column `border-y` frame without modifying `AdminQuickEditButton.tsx`:
    ```tsx
    <div className="relative">
      {!hideQuickEdit && (
        <div className="absolute right-0 bottom-full mb-3">
          <AdminQuickEditButton
            href="/admin/teasers"
            ariaLabel={teasers.editSectionAria}
            variant="section"
            tone="surface"
          />
        </div>
      )}
      <div className="grid ... border-y ...">
    ```
  - Preserve all visual typography, `line-clamp-3`, gradient backdrop on the `Private Atelier` card, and arrow indicators (`&#8599;`).

### 3.2 Backoffice Navigation (`HOMEPAGE` 4th Tab) & `JournalTable` Awareness
- **`AdminHeaderTabs.tsx`:** Keep 6 top tabs (`isHomepage = pathname.startsWith('/admin/hero') || pathname.startsWith('/admin/highlights') || pathname.startsWith('/admin/guide') || pathname.startsWith('/admin/teasers')`).
- **`HomepageSubNav.tsx`:** Extend `active: 'hero' | 'highlights' | 'guide' | 'teasers'` and add `{ key: 'teasers', href: '/admin/teasers', label: labels.teasers }` cleanly (`EN: 'Editorial Teasers'` | `ID: 'Sorotan Editorial'`).
- **`/admin/journal/page.tsx` & `JournalTable.tsx`:**
  - Load `teasersMeta` alongside `[articles, guideMeta]` (`Promise.all`), compute `pinnedTeaserId = teasersMeta.fromFallback ? null : teasersMeta.config.featuredArticleId`, and pass optional `pinnedTeaserArticleId={pinnedTeaserId}` to `<JournalTable />`.
  - Leave `guideSlots` (`Guide 01..03`) logic 100% untouched; alongside any `Guide` badge, when `article.id === pinnedTeaserArticleId`, render a subtle clickable pill linking to `/admin/teasers` (`t.admin.ops.journal.teaserBadge` or `teaserDraftBadge` if `!isPub`), and include teaser notice in `handleDelete` prompt if pinned as Teaser.

### 3.3 Backoffice Curation Studio (`/admin/teasers` — Strangler Pattern `< 250` LOC each)
- **`src/app/admin/teasers/page.tsx` (~45 LOC):** Renders `<AdminHeaderTabs />`, `<HomepageSubNav active="teasers" />`, `<AdminPageHeader section="editorialTeasers" />`, and `<Suspense>` loading `[getEditorialTeasersWithStatus(), fetchLiveArticles({ includeDrafts: true })]` -> `<EditorialTeasersEditorClient />`.
- **`src/components/admin/teasers/EditorialTeasersEditorClient.tsx` (~247 LOC):** Coordinates form state across Left & Right cards, `translatingSection: EditorialTeaserSectionSide | null`, per-card `draftTranslated` & 1-step `undoSnapshots`, Restore Defaults, `migrationMissing` SQL banner, `Draft` pinned-article warning banner, `saveEditorialTeasersAction`, and wrapped Live Preview (`<EditorialTeasers latestArticle={previewArticle} config={draftConfig} hideQuickEdit />` with `LanguageContext.Provider` EN/ID switcher).
- **`src/components/admin/teasers/TeasersColumnsForm.tsx` (~228 LOC) & `TeasersSectionFields.tsx` (~184 LOC):** Arranges the workspace side-by-side (`lg:grid-cols-2`) by **Left Card (`Olfactory Journal`: Pin selector + per-card Auto-Translate/Undo + `ID` group then `EN` group + Journal CTA route)** and **Right Card (`Bespoke Perfumery`: per-card Auto-Translate/Undo + `ID` group then `EN` group + Bespoke CTA route)**, backed by shared primitives (`SectionTranslateToolbar`, `SectionLanguageCard`, `CtaRouteField`).
- **i18n (`src/lib/i18n/admin-teasers.ts` + updates in `admin-types.ts`, `admin-catalog.ts`, `admin-pages.ts`, `admin-ops-types.ts`, `admin-journal.ts`, `admin.ts`, `home.ts`):** Every i18n module remains `<= 220` LOC.

---

## 4. Failure & Recovery Modes, Acceptance Criteria & Verification

### 4.1 Failure & Recovery Modes

| Failure Scenario | System Behavior | Operator Recovery |
| :--- | :--- | :--- |
| **`editorial_teasers_settings` table missing (`PGRST205`/`42P01`)** | `loadEditorialTeasersWithMeta()` sets `fromFallback: true, migrationMissing: true`; `/` renders `articles[0]` + `HOME_DICTIONARY` defaults. | Run `supabase/migrations/20261202000002_create_editorial_teasers_settings.sql` in Supabase SQL Editor. |
| **Pinned article deleted or changed to `Draft`** | `ON DELETE SET NULL` or `resolveTeaserJournalArticle` falls back seamlessly to latest published `articles[0]` (`fallbackTitle`/`Excerpt` if 0 articles). | Open `/admin/teasers` to pick another article or revert to `Auto Latest`. |
| **MyMemory HTTP 429 / Quota / Timeout** | Preserves existing target inputs untouched; shows non-destructive inline warning. | Edit EN/ID copy manually or retry later. |
| **Non-admin caller / Direct mutation** | `resolveBackofficeActor()` returns `null`; PostgreSQL RLS denies non-admin writes. | Sign in as `admin` or `superadmin`. |

### 4.2 Acceptance Criteria Checklist
- [x] `public.editorial_teasers_settings` created with FK `ON DELETE SET NULL`, index, trigger, RLS, seed (`featured_article_id = NULL`), synced in `dashboard-bootstrap.sql` & `seed.sql`.
- [x] `OlfactoryGuideSection.tsx`, `src/app/admin/guide/page.tsx`, `src/lib/guide-*.ts`, `public.olfactory_guide_settings`, and `AdminQuickEditButton.tsx` remain **100% untouched** (`Option 3` isolation verified).
- [x] `EditorialTeasers.tsx` reads bilingual copy, dynamic routes, `Auto Latest` vs pinned `Published` article, and renders `<AdminQuickEditButton href="/admin/teasers" variant="section" tone="surface" />` cleanly when `!hideQuickEdit`.
- [x] `HomepageSubNav.tsx` exposes `Editorial Teasers` (`/admin/teasers`) as the 4th tab under `HOMEPAGE`, with Live EN/ID Preview, MyMemory translate, Undo, Reset Defaults, and `JournalTable.tsx` `Teaser` awareness badge.
- [x] `npm run drift:check` (all `src/` `<= 250` LOC including compacted `src/types/index.ts`), `npm test`, and `npm run build:check` (`○` `/` Static preserved) pass with `0` errors.
