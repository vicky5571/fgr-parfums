# Specification: Homepage Olfactory Guide Curation & Bilingual Settings (`/admin/journal/guide`)

- **Date:** 2026-12-02
- **Status:** Implemented & Verified
- **ADR:** [ADR-0056](../../adr/0056-olfactory-guide-admin-curation-and-settings.md)
- **Specs Directory:** [README.md](README.md)

---

## 1. Executive Summary, Scope & SQL Schema

### 1.1 Executive Summary
Replace the currently hardcoded Homepage **Olfactory Guide** left intro (`t.home.guide` + `/journal`) and purely algorithmic 3-article selection (`selectGuideArticles`) with human-curated editorial control managed at `/admin/journal/guide`, while preserving static storefront caching (`'use cache'`), zero `AdminHeaderTabs` bloat (remaining at 7 top-level tabs), and seamless pre-migration fallback.

### 1.2 In Scope
1. **Singleton Database Table (`public.olfactory_guide_settings`):** Single-row configuration (`id = 1`) holding bilingual EN/ID intro copy (`eyebrow`, `heading`, `body`, `cta_label`), validated internal CTA destination (`cta_href`), and 3 indexed nullable FK references (`slot_1_article_id`, `slot_2_article_id`, `slot_3_article_id` -> `public.journal_articles(id) ON DELETE SET NULL`). Added via a new idempotent Supabase migration and synced into `supabase/dashboard-bootstrap.sql`.
2. **Modular SSOT Types (`src/types/guide.ts` + thin `src/types/index.ts` re-export):** Strict TypeScript contracts keeping `src/types/index.ts` `< 250` LOC.
3. **Resilient Data Loader & Cache Architecture (`src/lib/guide-data.ts`, `storefront-cache.ts`, `src/actions/guide.ts`, `src/actions/journal.ts`):** Pre-migration `PGRST205` / `42P01` handling, pure slot resolution (`guide-validation.ts`, `guide-resolver.ts`), `'use cache'` tagged `('olfactory-guide', 'journal')`, and dual invalidation on both guide updates and journal article publish/edit/delete mutations.
4. **Storefront Rendering & Quick-Edit (`OlfactoryGuideSection.tsx`, `HomeEditorialSections` in `src/app/(storefront)/page.tsx`):** Dynamic bilingual intro resolution on client with `t.home.guide` dictionary fallback per blank field, `01`–`03` curated article list honoring Checkpoint 2 visibility rules, and `AdminQuickEditButton` -> `/admin/journal/guide`.
5. **Backoffice Sub-Route & Journal Table Awareness (`/admin/journal/guide`, `JournalSubNav`, `JournalTable.tsx`, `admin-journal.ts`):** Sub-navigation shared across `/admin/journal` and `/admin/journal/guide`, EN/ID intro editor with shared MyMemory `Auto-Translate`, 3-slot `Published`-article selector with position swap & uniqueness guard, live preview card matching homepage visual aesthetic, and `Guide 01..03` badges (plus Draft/Delete warnings) in `JournalTable.tsx`.

### 1.3 Explicit Non-Goals
- No manual `Show / Hide Section` toggle (`is_enabled` omitted per Checkpoint 2: clearing all 3 slots automatically hides the section).
- No 8th top-level tab in `AdminHeaderTabs.tsx`.
- No support for `> 3` homepage slots or external third-party URLs in `cta_href`.
- No modification to `/journal` public archive sorting or visual typography/layout of `OlfactoryGuideSection.tsx`.

### 1.4 SQL Schema (`supabase/migrations/20261202000001_create_olfactory_guide_settings.sql` & `supabase/dashboard-bootstrap.sql`)
```sql
BEGIN;

CREATE TABLE IF NOT EXISTS public.olfactory_guide_settings (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  eyebrow_en TEXT NOT NULL DEFAULT '',
  eyebrow_id TEXT NOT NULL DEFAULT '',
  heading_en TEXT NOT NULL DEFAULT '',
  heading_id TEXT NOT NULL DEFAULT '',
  body_en TEXT NOT NULL DEFAULT '',
  body_id TEXT NOT NULL DEFAULT '',
  cta_label_en TEXT NOT NULL DEFAULT '',
  cta_label_id TEXT NOT NULL DEFAULT '',
  cta_href TEXT NOT NULL DEFAULT '/journal',
  slot_1_article_id UUID REFERENCES public.journal_articles(id) ON DELETE SET NULL,
  slot_2_article_id UUID REFERENCES public.journal_articles(id) ON DELETE SET NULL,
  slot_3_article_id UUID REFERENCES public.journal_articles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_olfactory_guide_settings_slot_1 ON public.olfactory_guide_settings(slot_1_article_id);
CREATE INDEX IF NOT EXISTS idx_olfactory_guide_settings_slot_2 ON public.olfactory_guide_settings(slot_2_article_id);
CREATE INDEX IF NOT EXISTS idx_olfactory_guide_settings_slot_3 ON public.olfactory_guide_settings(slot_3_article_id);

DROP TRIGGER IF EXISTS trg_olfactory_guide_settings_updated_at ON public.olfactory_guide_settings;
CREATE TRIGGER trg_olfactory_guide_settings_updated_at
  BEFORE UPDATE ON public.olfactory_guide_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.olfactory_guide_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public olfactory guide settings readable by everyone" ON public.olfactory_guide_settings;
CREATE POLICY "Public olfactory guide settings readable by everyone"
  ON public.olfactory_guide_settings FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Backoffice inserts olfactory guide settings" ON public.olfactory_guide_settings;
CREATE POLICY "Backoffice inserts olfactory guide settings"
  ON public.olfactory_guide_settings FOR INSERT
  TO authenticated
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

DROP POLICY IF EXISTS "Backoffice updates olfactory guide settings" ON public.olfactory_guide_settings;
CREATE POLICY "Backoffice updates olfactory guide settings"
  ON public.olfactory_guide_settings FOR UPDATE
  TO authenticated
  USING (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'))
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

REVOKE ALL ON TABLE public.olfactory_guide_settings FROM anon, authenticated;
GRANT SELECT ON TABLE public.olfactory_guide_settings TO anon, authenticated;
GRANT INSERT, UPDATE ON TABLE public.olfactory_guide_settings TO authenticated;
GRANT ALL ON TABLE public.olfactory_guide_settings TO service_role;

INSERT INTO public.olfactory_guide_settings (
  id,
  eyebrow_en,
  eyebrow_id,
  heading_en,
  heading_id,
  body_en,
  body_id,
  cta_label_en,
  cta_label_id,
  cta_href,
  slot_1_article_id,
  slot_2_article_id,
  slot_3_article_id
)
SELECT
  1,
  -- Seeded with exact defaults matching HOME_DICTIONARY.en.guide & HOME_DICTIONARY.id.guide
  '...', '...', '...', '...', '...', '...', '...', '...',
  '/journal',
  (SELECT id FROM public.journal_articles WHERE slug = 'memilih-edp-vs-extrait' LIMIT 1),
  (SELECT id FROM public.journal_articles WHERE slug = 'arsitektur-piramida-wewangian' LIMIT 1),
  (SELECT id FROM public.journal_articles WHERE slug = 'seni-ritual-aplikasi-parfum' LIMIT 1)
ON CONFLICT (id) DO NOTHING;

COMMIT;
```
> **Migration Safety Note:** During Phase 1 implementation, literal `'...'` seed values above are populated verbatim from `HOME_DICTIONARY.en.guide` and `HOME_DICTIONARY.id.guide` (`src/lib/i18n/home.ts`). If seeded journal articles do not exist in a blank DB, each slug subquery cleanly resolves to `NULL`.

---

## 2. SSOT Types, State Machine, Pure Logic & Server Actions

### 2.1 SSOT Contracts (`src/types/guide.ts` + Re-Export in `src/types/index.ts`)
To keep `src/types/index.ts` strictly below `250` LOC (`drift:check` limit; currently `236` LOC), define guide contracts in `src/types/guide.ts` and add a 1–2 line `export type { ... } from './guide.ts'` in `src/types/index.ts`:

```ts
import type { AppLanguage } from './index.ts';

export const OLFACTORY_GUIDE_SLOT_NUMBERS = [1, 2, 3] as const;
export type OlfactoryGuideSlotNumber = (typeof OLFACTORY_GUIDE_SLOT_NUMBERS)[number];

export interface OlfactoryGuideLocaleCopy {
  eyebrow: string;
  heading: string;
  body: string;
  ctaLabel: string;
}

export interface OlfactoryGuideSlotIds {
  slot1ArticleId: string | null;
  slot2ArticleId: string | null;
  slot3ArticleId: string | null;
}

export interface OlfactoryGuideConfig extends OlfactoryGuideSlotIds {
  locales: Record<AppLanguage, OlfactoryGuideLocaleCopy>;
  ctaHref: string;
  updatedAt?: string;
}

export interface OlfactoryGuideUpdateInput extends OlfactoryGuideSlotIds {
  locales: Record<AppLanguage, OlfactoryGuideLocaleCopy>;
  ctaHref: string;
}

export interface OlfactoryGuideSaveResult {
  success: boolean;
  data?: OlfactoryGuideConfig;
  error?: string;
}

export interface OlfactoryGuideTranslateInput {
  from: AppLanguage;
  to: AppLanguage;
  copy: OlfactoryGuideLocaleCopy;
}

export interface OlfactoryGuideTranslateResult {
  success: boolean;
  translated?: OlfactoryGuideLocaleCopy;
  rateLimited?: boolean;
  error?: string;
}

export interface OlfactoryGuideLoadResult {
  config: OlfactoryGuideConfig;
  fromFallback: boolean;
  migrationMissing: boolean;
}
```

### 2.2 State Machine & Visibility Transitions (`OlfactoryGuideSection`)

| State | Entry Condition | Storefront Output on `/` | Backoffice Appearance |
| :--- | :--- | :--- | :--- |
| **`unmigrated_fallback`** | `fromFallback === true` (table `PGRST205`/`42P01` missing, or Supabase disabled before offline admin edits) | Left intro uses `HOME_DICTIONARY[lang].guide` + `/journal`; right list falls back to `selectGuideArticles(articles, 3)` (`01`–`03`). | Amber SQL migration banner shown at top of `/admin/journal/guide`; editor pre-populates slug-matched seed suggestions safely. |
| **`configured_visible`** | `fromFallback === false` AND resolved published count is `1`, `2`, or `3` | Renders section using `config.locales[lang]` (per-field fallback to `HOME_DICTIONARY[lang].guide` when trimmed value is empty), validated `config.ctaHref`, and **only** the populated `Published` slot articles numbered sequentially `01..N` (no algorithmic backfill). | `/admin/journal/guide` shows live preview & selected slots; `JournalTable` shows `Guide 01`–`Guide 03` badges. |
| **`configured_hidden`** | `fromFallback === false` AND resolved published count is `0` (all 3 slots `NULL`, OR every pinned article is deleted/`Draft`) | `OlfactoryGuideSection` returns `null` cleanly (section omitted from DOM without spacing glitches). | `/admin/journal/guide` displays an explicit info notice explaining why the section is currently hidden on `/` (0 published slots). If a slot still holds a `Draft` ID, selector & `JournalTable` display `Guide 0X · Hidden (Draft)`. |

### 2.3 Validation Rules, Data Layer & Pure Signatures
1. **Field Constraints (`GUIDE_FIELD_LIMITS` in `src/lib/guide-validation.ts`):**
   - `eyebrow`: `<= 40` chars
   - `heading`: `<= 90` chars
   - `body`: `<= 280` chars
   - `ctaLabel`: `<= 40` chars
   - `ctaHref`: validated by reusing `sanitizeHeroHref(rawHref)` from `src/lib/hero-utils.ts` (must start cleanly with `/`, no `//`, no whitespace/control chars, `<= 120` chars).
   - **Blank Field Policy:** Admin may leave an optional locale field blank or override only one language; at render time, empty trimmed values fall back to `HOME_DICTIONARY[lang].guide`. At save time, strings exceeding `GUIDE_FIELD_LIMITS` fail fast with explicit field error.
2. **Slot Integrity & Uniqueness Guards (`normalizeOlfactoryGuideInput`):**
   - Each non-null `slot1ArticleId`, `slot2ArticleId`, `slot3ArticleId` is trimmed and coerced (`'' -> null`).
   - **No Duplicates:** Non-null slot IDs across slots `1..3` must be strictly distinct (`new Set(nonNullIds).size === nonNullIds.length`); duplicates return validation error cleanly.
   - **UUID Check (Supabase configured):** Each non-null slot ID must satisfy `isValidUuid(id)`.
   - **Published-Only Assignment Guard (Save Action):** In `saveOlfactoryGuideAction`, when Supabase/mock articles are checked, reject any non-null slot pointing to a missing or `Draft` (`isPublished === false`) article cleanly (`"Only published articles can be assigned to the homepage guide."`), preventing accidental broken curation. (Pre-existing slot IDs later toggled to `Draft` remain stored safely in DB without error and are simply hidden on `/`.)
3. **Pure Slot & Table Badge Helpers (`src/lib/guide-resolver.ts`):**
   - `resolveGuideShowcaseArticles({ config, articles, fromFallback }): JournalArticle[]` — if `fromFallback`, delegates to `selectGuideArticles(articles, 3)`; otherwise iterates `[config.slot1ArticleId, config.slot2ArticleId, config.slot3ArticleId]`, looks up matching articles, keeps only `article.isPublished !== false`, and deduplicates cleanly in exact slot order (`0..3` items).
   - `resolveGuideCopy(config: OlfactoryGuideConfig, language: AppLanguage): OlfactoryGuideLocaleCopy` — resolves each field `config.locales[language][field].trim() || HOME_DICTIONARY[language].guide[field]`.
   - `buildGuideSlotBadgeMap(config: OlfactoryGuideConfig): Map<string, OlfactoryGuideSlotNumber>` — builds O(1) articleId -> `1 | 2 | 3` lookup for `JournalTable.tsx`.
   - `remapFallbackGuideSlotsToEntities(config, articles): OlfactoryGuideConfig` — matches seed slugs (`'memilih-edp-vs-extrait'`, `'arsitektur-piramida-wewangian'`, `'seni-ritual-aplikasi-parfum'`) to live DB UUIDs when `migrationMissing === true` so `/admin/journal/guide` shows accurate initial slot selections before SQL execution.
4. **MyMemory Translation (`src/lib/guide-translate.ts`):**
   - Reuses `translateSegmentWithMyMemory` (`src/lib/mymemory-translate.ts`) for `eyebrow`, `heading`, `body`, `ctaLabel` (`translateGuideCopyWithMyMemory(input, fetcher)`). Same quota/429 & timeout handling; existing target inputs remain untouched on failure.
5. **Data Access (`src/lib/guide-data.ts`):**
   - `loadOlfactoryGuideWithMeta(): Promise<OlfactoryGuideLoadResult>`: queries `public.olfactory_guide_settings` where `id = 1` (`maybeSingle()`). Detects missing table errors (`PGRST205` / `42P01`) cleanly -> sets `{ fromFallback: true, migrationMissing: true }`. If Supabase is disabled and memory store has never been saved by admin -> `{ fromFallback: true, migrationMissing: false }`; once saved in offline memory store -> `{ fromFallback: false, migrationMissing: false }`.
   - `saveOlfactoryGuideInDatabase(input): Promise<OlfactoryGuideSaveResult>`: validates via `normalizeOlfactoryGuideInput`, performs atomic single-row `UPSERT` (`id: 1`, `onConflict: 'id'`), updates `memoryGuideStore`, returns clear SQL-run prompt on `PGRST205`/`42P01`.

### 2.4 Cache Tags & Server Actions
- **`src/lib/storefront-cache.ts`:** Add `getCachedOlfactoryGuideConfig()` (`'use cache'`, `cacheTag('olfactory-guide')`) returning `loadOlfactoryGuideWithMeta()`. Keep `getCachedLiveArticles()` tagged under `'journal'` and wire `HomeEditorialSections` (`src/app/(storefront)/page.tsx`) to await both in parallel via `Promise.all` (zero duplicate query to `journal_articles`).
- **`src/actions/guide.ts`:**
  - `saveOlfactoryGuideAction(input: OlfactoryGuideUpdateInput): Promise<OlfactoryGuideSaveResult>` — enforces `resolveBackofficeActor()`, checks referenced non-null IDs resolve to published articles, persists settings, calls `updateTag('olfactory-guide')`, `revalidatePath('/')`, `revalidatePath('/admin/journal')`, and `revalidatePath('/admin/journal/guide')`.
  - `translateGuideCopyAction(input: OlfactoryGuideTranslateInput): Promise<OlfactoryGuideTranslateResult>` — enforces `resolveBackofficeActor()`, invokes `translateGuideCopyWithMyMemory`.
- **`src/actions/journal.ts`:** Add `updateTag('olfactory-guide')` and `revalidatePath('/admin/journal/guide')` to `revalidateAllJournalPaths()` so publishing/unpublishing/editing/deleting any article immediately refreshes both the storefront guide and admin guide selector.

---

## 3. UX Flow, Storefront Quick-Edit & Backoffice Modular Architecture

### 3.1 Storefront Rendering (`OlfactoryGuideSection.tsx` & `HomeEditorialSections`)
- `HomeEditorialSections` (`src/app/(storefront)/page.tsx`) awaits `[articles, guideMeta] = await Promise.all([getCachedLiveArticles(), getCachedOlfactoryGuideConfig()])`, computes `guideArticles = resolveGuideShowcaseArticles({ config: guideMeta.config, articles, fromFallback: guideMeta.fromFallback })`, and renders:
  ```tsx
  <OlfactoryGuideSection articles={guideArticles} config={guideMeta.config} />
  ```
- Inside `OlfactoryGuideSection.tsx`:
  - If `articles.length === 0`, return `null` (preserving the Checkpoint 2 automatic-hide rule when all 3 slots are empty or unpublished).
  - Resolve copy via `const guideCopy = config ? resolveGuideCopy(config, language) : t.home.guide` and CTA route `const ctaHref = config?.ctaHref || '/journal'`.
  - Render `<AdminQuickEditButton href="/admin/journal/guide" ariaLabel={t.home.guide.editSectionAria} variant="section" tone="surface" />` inline in the left intro header row next to `eyebrow` / `heading` when `!hideQuickEdit` (hidden cleanly for unauthenticated visitors and inside backoffice live preview).
  - Preserve the exact Dual-Canvas visual structure, `ScallopEmblem` motif, `InteractiveHoverButton`, sequential numbering (`01`..`0N`), and `<Link href={/journal/${article.slug}}>`.

### 3.2 Shared Journal Sub-Navigation (`JournalSubNav.tsx`) & Journal Table Badges (`JournalTable.tsx`)
- **`AdminHeaderTabs.tsx` unchanged:** Keeps 7 top-level tabs (`isJournal = pathname.startsWith('/admin/journal')` automatically highlights `JOURNAL` on both `/admin/journal` and `/admin/journal/guide`).
- **Contextual Sub-Navigation (`src/components/admin/journal/JournalSubNav.tsx`):** Rendered cleanly beneath `<AdminPageHeader />` on both `/admin/journal/page.tsx` and `/admin/journal/guide/page.tsx`, switching between:
  - `All Articles` (`/admin/journal`)
  - `Homepage Guide 01–03` (`/admin/journal/guide`)
- **Pinned Status Badges in `JournalTable.tsx`:**
  - `/admin/journal/page.tsx` loads `[articles, { config, fromFallback }]` in parallel, resolves `fallbackRemapped` if needed, computes `guideSlotMap = buildGuideSlotBadgeMap(effectiveConfig)`, and passes `guideSlots?: Map<string, OlfactoryGuideSlotNumber>` to `JournalTable`.
  - Inside `JournalTable.tsx`, any matching row renders a compact clickable pill linking to `/admin/journal/guide`:
    - When `isPub === true`: amber gold pill `Guide 01` / `Guide 02` / `Guide 03`.
    - When `isPub === false`: muted warning pill `Guide 0X · Hidden (Draft)` so editors clearly understand why toggling Draft hides it from `/`.
  - On Delete click inside `JournalTable.tsx`, if `guideSlot` exists on the row, append an explicit warning note to the confirm message alerting that deleting will also clear `Guide 0X` on the homepage (`ON DELETE SET NULL`).

### 3.3 Backoffice Curation Studio (`/admin/journal/guide`) — Strangler Pattern (`< 250` LOC per file)
Mirroring `/admin/highlights` modularity:
- **`src/app/admin/journal/guide/page.tsx` (~55 LOC):** Server Component rendering `<AdminHeaderTabs />`, `<AdminPageHeader section="journalGuide" />`, `<JournalSubNav active="guide" />`, and `<Suspense>` loading `[getOlfactoryGuideWithStatus(), fetchLiveArticles({ includeDrafts: true })]` -> passing initial config (with `remapFallbackGuideSlotsToEntities` when `fromFallback` is true) + article catalog into `<OlfactoryGuideEditorClient />`.
- **`src/components/admin/journal/OlfactoryGuideEditorClient.tsx` (~190 LOC):** Coordinates form state, EN/ID intro copy edits, `ctaHref` input, `slot1..slot3` changes (with swap up/down & duplicate prevention), `undo` snapshot before MyMemory `Auto-Translate`, `Reset to Default`, missing-table SQL banner (`migrationMissing`), 0-slot hidden info banner, dirty-state indicator, and `saveOlfactoryGuideAction`.
- **`src/components/admin/journal/GuideIntroFieldsPanel.tsx` (~140 LOC):** Paired EN | ID inputs for `eyebrow`, `heading`, `body`, `ctaLabel` with live character limit counters + `Auto-Translate EN->ID` / `ID->EN` buttons + `ctaHref` route field (`sanitizeHeroHref` validation hint + `/journal` shortcut pill).
- **`src/components/admin/journal/GuideSlotsPanel.tsx` (~135 LOC):** Displays Slots `01`, `02`, `03`. Each slot card includes:
  - Published-article `<select>` (`None — Leave Slot Empty` + all `isPublished !== false` articles; already-picked articles in sibling slots marked `(In Slot 0Y — Swap)` cleanly or auto-swapped when chosen, plus explicit `(Draft — Hidden on Homepage)` warning row if an existing DB slot article was later unpublished).
  - Quick controls: `Move Up`, `Move Down`, `Clear`, and thumbnail/category/read-time preview chip linking to `/admin/journal/[id]/edit`.
- **`OlfactoryGuideSection.tsx` Live Preview Reuse:** Instead of duplicating Dual-Canvas markup, `OlfactoryGuideEditorClient` passes draft `config` + resolved draft `articles` into `<OlfactoryGuideSection articles={previewArticles} config={draftConfig} hideQuickEdit />` inside a framed "Live Homepage Preview" container (or subtle "Hidden on Homepage — assign at least 1 published article above" notice when `previewArticles.length === 0`).

### 3.4 i18n Modularity Safeguard (`< 250` LOC)
- `src/lib/i18n/admin-catalog.ts` is currently `233` LOC (`max 250` enforced by `drift:check`). Adding `pages.journalGuide` directly into `admin-catalog.ts` would exceed `250` LOC.
- **Contract:** Extract `pages` dictionary slice out of `src/lib/i18n/admin-catalog.ts` into `src/lib/i18n/admin-pages.ts` (spread back into `ADMIN_CORE_DICTIONARY`), add `journalGuide` to `AdminPageSection` (`src/lib/i18n/admin-types.ts`) and `admin-pages.ts`, and add `guideEditor` + `journalSubNav` + `guideBadge` keys to `src/lib/i18n/admin-journal.ts` (or a dedicated `admin-guide.ts` if `admin-journal.ts` approaches 200 LOC). Also add `editSectionAria` inside `t.home.guide` (`src/lib/i18n/home.ts`).

---

## 4. Failure & Recovery Modes, Acceptance Criteria & Verification

### 4.1 Failure & Recovery Modes

| Failure Scenario | System Behavior | Operator Recovery Path |
| :--- | :--- | :--- |
| **`public.olfactory_guide_settings` not yet migrated (`PGRST205` / `42P01`)** | `loadOlfactoryGuideWithMeta()` returns `fromFallback: true, migrationMissing: true`. Storefront seamlessly renders `HOME_DICTIONARY` defaults + `selectGuideArticles(..., 3)`. Save calls return explicit SQL path instructions without clearing form inputs. | Run `supabase/migrations/20261202000001_create_olfactory_guide_settings.sql` in Supabase SQL Editor, then click Save again. |
| **Pinned article deleted from DB** | PostgreSQL `ON DELETE SET NULL` sets only that `slot_N_article_id = NULL` automatically. Storefront hides the cleared slot (`01..N` remaining slots); other slots stay intact. | Open `/admin/journal/guide` to pick a replacement published article for the cleared slot. |
| **Pinned article toggled to `Draft`** | Slot FK stays preserved in `olfactory_guide_settings`; `resolveGuideShowcaseArticles` excludes `isPublished === false`. `JournalTable` & `/admin/journal/guide` display explicit `Hidden (Draft)` indicator. | Republish the article in `/admin/journal` or choose another `Published` article in `/admin/journal/guide`. |
| **All 3 slots cleared / unpublished** | Storefront `OlfactoryGuideSection` returns `null` (section hidden automatically). `/admin/journal/guide` displays info notice explaining homepage visibility state. | Assign >= 1 `Published` article to re-display the section on `/`. |
| **MyMemory HTTP 429 / Quota Warning / Timeout (6s)** | `translateGuideCopyWithMyMemory` preserves existing target-locale inputs untouched and renders a calm inline warning (`rateLimited: true` or timeout notice). | Admin edits EN/ID copy manually or retries later without losing unsaved slot changes. |
| **Unauthorized Session / Direct Server Action Call** | `resolveBackofficeActor()` returns `null`; action rejects with `{ success: false, error: 'Unauthorized backoffice session.' }`; PostgreSQL RLS denies non-admin writes even outside Next.js. | Sign in with an `admin` or `superadmin` account at `/login`. |

### 4.2 Acceptance Criteria Checklist
- [x] `public.olfactory_guide_settings` exists with `id = 1` check, 3 indexed nullable FK columns (`ON DELETE SET NULL`), `updated_at` trigger, public read RLS + `admin`/`superadmin` write RLS, and idempotent slug-based seed, mirrored in `supabase/dashboard-bootstrap.sql`.
- [x] Storefront `/` remains `○` Static (`getCachedLiveArticles` + `getCachedOlfactoryGuideConfig`), and switching EN/ID language updates left intro copy dynamically without reload.
- [x] Storefront renders 1–3 curated published articles in exact slot order (`01`..`N`), omits Draft/deleted items cleanly without algorithmic backfill when configured, and hides the section completely when 0 published slots resolve.
- [x] Authenticated admins see `AdminQuickEditButton` -> `/admin/journal/guide` on `/` Olfactory Guide section (public shoppers & admin Live Preview do not).
- [x] `/admin/journal` retains 7 top-level tabs (`AdminHeaderTabs.tsx`), renders `JournalSubNav`, displays `Guide 01..03` badges (plus Draft warnings & delete confirmation warnings) on `JournalTable.tsx`, and links smoothly to `/admin/journal/guide`.
- [x] `/admin/journal/guide` supports bilingual EN/ID intro editing, MyMemory Auto-Translate + 1-step Undo, internal `ctaHref` validation (`sanitizeHeroHref`), `Published`-only slot selection with reorder/swap/clear, live preview, and immediate `updateTag('olfactory-guide')` storefront refresh.
- [x] Pure Node tests validate config normalization, CTA route sanitization, duplicate-slot & draft guards, sequential/hidden visibility rules (`Option A`), MyMemory entity decoding/quota handling, `src/types/guide.ts` + SSOT re-exports, and SSR/component contracts.
- [x] `npm run drift:check`, `npm test`, and `npm run build:check` all pass with 0 errors and all `src/` files `<= 250` LOC.
