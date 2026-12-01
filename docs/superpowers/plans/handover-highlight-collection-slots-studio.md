# Handover: Curated Highlight Collection Slots Schema & Backoffice Studio

- **Status:** Implemented & Verified (`5159f20` + `6db2a34`)
- **Date:** 2026-12-01
- **ADR:** `docs/adr/0055-highlight-collection-slots-studio.md`
- **Spec:** `docs/superpowers/specs/2026-12-01-highlight-collection-slots-studio-design.md`
- **Plan:** `docs/superpowers/plans/2026-12-01-highlight-collection-slots-studio.md`
- **Refs:** ADR-0006, ADR-0009, ADR-0040, ADR-0041, ADR-0042, ADR-0043, ADR-0047, ADR-0051, ADR-0055

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. File Paths, Purpose & Explicit Do-Not-Touch List

### Phase 1–4 Target Files
1. `supabase/migrations/20261201000001_create_highlight_slots.sql`, `supabase/dashboard-bootstrap.sql`, `supabase/seed.sql` — Create `public.highlight_slots`, indexes, trigger, RLS, seed.
2. `src/types/highlight.ts` *(Create)* & `src/types/index.ts` *(Modify, `243 -> ~229` LOC)* — Modular highlight SSOT contracts.
3. `src/lib/mymemory-translate.ts` *(Create)*, `src/lib/hero-translate.ts` *(Modify)*, `src/lib/highlight-translate.ts` *(Create)* — Shared MyMemory translation core.
4. `src/lib/highlight-validation.ts` *(Create)*, `src/lib/highlight-data.ts` *(Modify)*, `src/lib/catalog.ts` *(Modify: `fetchAdminProducts`)* — Slot validation, live join resolver (`resolveLiveHighlightStories`), dual-mode CRUD.
5. `src/lib/storefront-cache.ts`, `src/actions/highlights.ts` *(Create)*, `src/actions/catalog.ts`, `src/actions/journal.ts` — `'use cache'` showcase reader + `updateTag('highlights')` invalidation.
6. `src/app/(storefront)/page.tsx`, `src/components/home/ProductHighlightShowcase.tsx`, `src/components/home/HighlightSlideStage.tsx`, `src/components/home/HighlightControls.tsx` — Cached live hydration, dynamic `EN/ID`, empty live hiding, `AdminQuickEditButton` -> `?slot=N`.
7. `src/lib/i18n/admin-highlights.ts` *(Create)* + `admin-ops-types.ts`, `admin.ts`, `admin-types.ts`, `admin-catalog.ts`, `admin-forms.ts`, `home-highlights.ts`, `home.ts` — Localized UI & studio copy.
8. `src/app/admin/highlights/page.tsx` *(Create)* + `src/components/admin/highlights/{HighlightEditorClient,HighlightPickerCard,HighlightLocaleColumn,HighlightActionToolbar}.tsx` *(Create)* — Dedicated studio UI + Live Showcase Preview.
9. `src/components/admin/AdminHeaderTabs.tsx`, `src/components/admin/CatalogTable.tsx`, `src/app/admin/page.tsx`, `src/components/admin/form/BasicInfoFields.tsx` — Studio nav tab, catalog slot pills, & checkbox clarity replacement.
10. `tests/highlights.test.ts` *(Create)* & `tests/product-edit-button.test.ts` *(Modify)* — Automated verification.

### Explicit Do-Not-Touch List & Reasons
- **`public.products.is_featured` DB schema & `src/lib/catalog-mapper.ts` / `catalog-mutations.ts`:** Keep DB schema intact (zero destructive `DROP COLUMN` migration) and preserve `priority={product.isFeatured}` cleanly for catalog image preloading + `tests/admin-catalog.test.ts`.
- **`src/lib/highlight-data.ts` `HIGHLIGHT_STORIES` & `getHighlightStories()` synchronous export:** Keep backwards compatible so `tests/catalog.test.ts:233` keeps passing cleanly.
- **`src/app/(storefront)/page.tsx` static rendering (`○`):** NEVER call `cookies()` or `headers()` in `HomePage`; keep `getCachedHighlightStories()` cookie-less inside `<Suspense>`.
- **`ProductFormCoordinator.tsx` (`src/components/admin/form/ProductFormCoordinator.tsx`):** Keep `isFeatured` pass-through intact on edit save so existing `is_featured` values aren't silently wiped to `false` when editing other product fields!

## 2. Numbered Execution Order
1. Add SQL migration + sync `supabase/dashboard-bootstrap.sql` & `supabase/seed.sql`
2. Extract `src/types/highlight.ts` + thin re-export in `src/types/index.ts`
3. Extract shared `src/lib/mymemory-translate.ts`, add `highlight-validation.ts`, `highlight-translate.ts`, upgrade `highlight-data.ts`, and add `fetchAdminProducts()` in `catalog.ts`
4. Add `src/actions/highlights.ts`, update `storefront-cache.ts`, wire `updateTag('highlights')` in `catalog.ts` & `journal.ts`
5. Update `src/app/(storefront)/page.tsx`, `ProductHighlightShowcase.tsx`, and `HighlightSlideStage.tsx` (reusing shipped `AdminQuickEditButton` `tone="hero"`)
6. Add EN/ID dictionaries & build `/admin/highlights` route + modular components + update `AdminHeaderTabs.tsx`, `CatalogTable.tsx`, `src/app/admin/page.tsx`, and `BasicInfoFields.tsx`
7. Write `tests/highlights.test.ts` + expand `tests/product-edit-button.test.ts`, update `SESSION_STATE.md` & `CHANGELOG.md`, and run all mandatory verification gates (`drift:check`, `npm test`, `build:check`)

---

## 3. Exact Change Instructions (Steps 1–4)

### Step 1 — Create Migration & Sync `supabase/dashboard-bootstrap.sql` + `supabase/seed.sql`
Create `supabase/migrations/20261201000001_create_highlight_slots.sql` using schema/indexes/triggers/RLS from Spec §1 (`id SMALLINT PRIMARY KEY CHECK (id BETWEEN 1 AND 4)`, `product_id UUID REFERENCES public.products(id) ON DELETE SET NULL`, `journal_id UUID REFERENCES public.journal_articles(id) ON DELETE SET NULL`, `idx_highlight_slots_product_id`, `idx_highlight_slots_journal_id`, public `SELECT`, `'admin'|'superadmin'` `INSERT`/`UPDATE`, `REVOKE DELETE`, `GRANT ALL ... TO service_role`), plus idempotent seed rows looking up `product_id` & `journal_id` by seeded slug (`ON CONFLICT (id) DO NOTHING`). Sync identical DDL/grants/policies/seed cleanly into `supabase/dashboard-bootstrap.sql` (right after `hero_acts`) and `supabase/seed.sql`.

### Step 2 — Extract `src/types/highlight.ts` & Trim `src/types/index.ts`
1. Create `src/types/highlight.ts` moving `ProductHighlightStory` (`lines 183–199` of `src/types/index.ts`, adding optional `slotId?: HighlightSlotId` and `locales?: Record<AppLanguage, HighlightLocaleCopy>`) plus `HIGHLIGHT_SLOT_IDS`, `HighlightSlotId`, `HighlightLocaleCopy`, `HighlightSlotConfig`, `HighlightSlotUpdateInput`, `HighlightSaveResult`, `HighlightTranslateInput`, `HighlightTranslateResult`.
2. **In `src/types/index.ts` (`lines 183–199, 242–243`) — Current:**
   ```ts
   export interface ProductHighlightStory {
     id: string;
     slug: string;
     chapterNumber: string;
     chapterBadge: string;
     name: string;
     tagline: string;
     storyProse: string;
     accords: string;
     priceFormatted: string;
     volumeLabel: string;
     heroImage: string;
     thumbnailImage: string;
     ambientBg: string;
     ambientAccent: string;
     journalSlug?: string;
   }
   ```
   Replace inline interface with thin re-exports alongside `HERO_ACT_IDS`:
   ```ts
   export { HIGHLIGHT_SLOT_IDS } from './highlight.ts';
   export type { HighlightSlotId, HighlightLocaleCopy, HighlightSlotConfig, HighlightSlotUpdateInput, HighlightSaveResult, HighlightTranslateInput, HighlightTranslateResult, ProductHighlightStory } from './highlight.ts';
   ```

### Step 3 — Shared MyMemory Translator, Pure Highlight Helpers & Admin Product Fetcher
1. Extract `decodeHtmlEntities`, `isQuotaWarning`, and `translateSingleSegment` from `src/lib/hero-translate.ts` (`lines 10–80`) into `src/lib/mymemory-translate.ts` (`export async function translateSegmentWithMyMemory(...)`) and consume it from both `hero-translate.ts` and new `src/lib/highlight-translate.ts`.
2. Create `src/lib/highlight-validation.ts`:
   - `HIGHLIGHT_FIELD_LIMITS = { chapterBadge: 48, tagline: 120, storyProse: 360 }`
   - `parseHighlightSlotParam(raw?: string | string[]): HighlightSlotId`
   - `mapDbRowToHighlightSlot(row: RawHighlightSlotRow): HighlightSlotConfig`
   - `normalizeHighlightSlotUpdateInput(input: HighlightSlotUpdateInput)` (blocks `isEnabled && !productId`)
   - `deriveDarkCanvasFromAccent(hex: string): string` (maps product theme hex cleanly to dark vignette canvas `#0b0912` / `#140d08` etc., keeping WCAG legibility with `text-white`).
3. Upgrade `src/lib/highlight-data.ts`:
   - Keep exported `HIGHLIGHT_STORIES` and synchronous `getHighlightStories()` intact (`tests/catalog.test.ts:233`).
   - Add `memoryHighlightStore: HighlightSlotConfig[]` seeded from `HIGHLIGHT_STORIES`, `getHighlightSlotConfigs()`, `resolveLiveHighlightStories({ slots, products, articles })` (filters `isEnabled && product.isActive`, derives `priceFormatted`, `volumeLabel`, `heroImage`, `accords`, `ambientAccent = getProductThemeColor(product)`, only emits `journalSlug` if linked article `isPublished === true`, formats `01 / N` dynamically, includes bilingual `locales: { en, id }`), `fetchLiveHighlightStories()`, and `saveHighlightSlotInDatabase()`.
4. **Extract `fetchAdminProducts()` in `src/lib/catalog.ts`:** Move the admin Supabase query block from `src/app/admin/page.tsx` (`lines 11–30`) into exported `fetchAdminProducts(): Promise<Product[]>` inside `src/lib/catalog.ts` so both `/admin` (`page.tsx`) and `/admin/highlights` share one admin product loader without duplicating query logic.

### Step 4 — Cache Wrapper & Server Actions
1. **In `src/lib/storefront-cache.ts`:** Import `fetchLiveHighlightStories` and export:
   ```ts
   export async function getCachedHighlightStories() {
     'use cache';
     cacheTag('highlights', 'products', 'journal');
     return fetchLiveHighlightStories();
   }
   ```
2. **Create `src/actions/highlights.ts`:**
   - Guard both `saveHighlightSlotAction` and `translateHighlightCopyAction` using the exact server RBAC check used in `src/actions/hero.ts` (`isBackofficeRole` / actor role verification).
   - Call `updateTag('highlights')`, `revalidatePath('/')`, `revalidatePath('/admin/highlights')`, and `revalidatePath('/admin')` after successful save.
3. **Wire cross-invalidation:** Add `updateTag('highlights');` inside `revalidateAllCatalogPaths()` (`src/actions/catalog.ts:18`) and `revalidateAllJournalPaths()` (`src/actions/journal.ts:12`).

---

## 4. Exact Change Instructions (Steps 5–7) & Acceptance Checklist

### Step 5 — Storefront Showcase Integration (`/` Home)
1. **Update `src/app/(storefront)/page.tsx` (`lines 1-57`)**:
   - **Current (`lines 2, 12-16, 33-57`):**
     ```tsx
     import { getHighlightStories } from '../../lib/catalog.ts';
     ...
     import { getCachedHeroActs, getCachedLiveArticles } from '../../lib/storefront-cache.ts';
     ...
     export default function HomePage() {
       const highlightStories = getHighlightStories();

       return (
         <main className="w-full pb-24">
           ...
           <ProductHighlightShowcase stories={highlightStories} />
     ```
   - **Replace with:** Extract `async function HomeHighlightsSection()` calling `const stories = await getCachedHighlightStories(); return <ProductHighlightShowcase stories={stories} />;` wrapped in `<Suspense fallback={<div className="page-container py-10 sm:py-16"><div className="h-[560px] rounded-2xl bg-[var(--surface)]/30 animate-pulse" /></div>}>`, keeping `HomePage` completely cookie-less (`○` Static).
2. **Update `src/components/home/ProductHighlightShowcase.tsx` (`lines 13-28`):**
   - **Current (`lines 17-27`):**
     ```tsx
     export function ProductHighlightShowcase({
       stories: propStories,
     }: ProductHighlightShowcaseProps = {}) {
       const { t } = useLanguage();
       const stories = propStories && propStories.length > 0 ? propStories : HIGHLIGHT_STORIES;
       const [currentIndex, setCurrentIndex] = useState(0);
     ```
   - **Replace:** Use `const stories = propStories !== undefined ? propStories : HIGHLIGHT_STORIES;`. Immediately after state hooks, guard `if (stories.length === 0) return null;` and resolve `const safeIndex = currentIndex < stories.length ? currentIndex : 0;` / `const activeStory = stories[safeIndex];` so zero active live slots cleanly omit the carousel while direct unit usage without `propStories` keeps falling back to `HIGHLIGHT_STORIES`. Pass `currentIndex={safeIndex}` to `<HighlightControls />`.
3. **Update `src/components/home/HighlightSlideStage.tsx` (`lines 9-57` & image fallback `94-101`):**
   - Add `hideQuickEdit?: boolean;` to `HighlightSlideStageProps`.
   - Use `const localized = story.locales?.[lang] ?? hl.stories[story.id];` (`useLanguage()` returns `{ lang, t }`).
   - Wrap `<h3>` (`min-w-0 max-w-[9ch] ...`) + `{!hideQuickEdit && story.slotId && <AdminQuickEditButton href={`/admin/highlights?slot=${story.slotId}`} ariaLabel={hl.editHighlightAria(story.slotId)} variant="detail" tone="hero" />}` inside `<div className="flex items-start justify-between gap-4">`.
   - Guard image block (`lines 94-101`): render `<Image ... />` only when `story.heroImage` is non-empty, otherwise show minimal centered `"FGR"` serif monogram fallback inside the chromatic stage.

### Step 6 — Studio UI (`/admin/highlights`) & Catalog Sync
1. **i18n Setup:**
   - Create `src/lib/i18n/admin-highlights.ts` (`ADMIN_HIGHLIGHTS_DICTIONARY` in `en`/`id` mirroring `admin-hero.ts`), register `highlights` in `src/lib/i18n/admin-ops-types.ts` + `src/lib/i18n/admin.ts`, add `tabs.highlights` (`'Highlights'` / `'Sorotan Koleksi'`) & `pages.highlights` in `admin-types.ts` & `admin-catalog.ts`, plus concise `highlightSlotBadge: (slot: number) => string` & `basic.highlightManagedLink` in `admin-types.ts`, `admin-catalog.ts`, and `admin-forms.ts`, and `editHighlightAria: (slot: number) => string` in `home-highlights.ts` / `home.ts`.
2. **Add `HIGHLIGHTS` Tab (`src/components/admin/AdminHeaderTabs.tsx` `lines 18-29`):**
   - **Current (`lines 19, 27`):**
     ```tsx
       const isHero = pathname.startsWith('/admin/hero');
       const tabs = [
         ...
         { href: '/admin/hero', label: labels.hero, active: isHero },
       ];
     ```
   - Add `const isHighlights = pathname.startsWith('/admin/highlights');` and `{ href: '/admin/highlights', label: labels.highlights, active: isHighlights }` right after `hero`.
3. **Create `/admin/highlights` Studio:**
   - `src/app/admin/highlights/page.tsx` (`searchParams: Promise<{ slot?: string | string[] }>`, `<Suspense>` loading `Promise.all([getHighlightSlotConfigs(), fetchAdminProducts(), fetchLiveArticles({ includeDrafts: true })])` and `parseHighlightSlotParam`).
   - Modular `< 220` LOC components under `src/components/admin/highlights/`:
     - `HighlightEditorClient.tsx` (slot 1–4 selector pills with active/archived indicators, dirty tracker, save/translate handlers)
     - `HighlightPickerCard.tsx` (`isEnabled` toggle, `<Select>` active/archived fragrance selector with live warning badge if archived, `<Select>` optional published journal selector)
     - `HighlightLocaleColumn.tsx` (`chapterBadge`, `tagline`, `storyProse` inputs showing computed fallback from product when blank + char counts)
     - Preview pane wrapping `<HighlightSlideStage story={liveResolvedPreviewStory} hideQuickEdit />` with `EN | ID` preview pill.
4. **Update `src/app/admin/page.tsx`, `CatalogTable.tsx` & `BasicInfoFields.tsx`:**
   - In `src/app/admin/page.tsx`, call `Promise.all([fetchAdminProducts(), getHighlightSlotConfigs()])` and pass `highlightSlots` to `<CatalogTable products={products} highlightSlots={slots} />`.
   - In `CatalogTable.tsx`, map `productId -> slotIds` and show a compact clickable pill `<Link href={`/admin/highlights?slot=${slotId}`}>Slot 0{slotId}</Link>` beneath product tagline when linked & enabled.
   - **In `src/components/admin/form/BasicInfoFields.tsx` (`lines 164-170`) — Current:**
     ```tsx
             <Checkbox
               label={b.featuredCheckbox}
               checked={isFeatured}
               onChange={(e) => onChange({ isFeatured: e.target.checked })}
               accentColor="amber"
             />
     ```
     Replace with a non-misleading contextual action banner/link pointing directly to `/admin/highlights` (while keeping `isFeatured` untouched inside `ProductFormCoordinator.tsx:50` & DB).

### Step 7 — Tests & Mandatory Verification Gates
1. Create `tests/highlights.test.ts` testing:
   - `parseHighlightSlotParam`, `normalizeHighlightSlotUpdateInput` (blocks `isEnabled && !productId`, length caps), `deriveDarkCanvasFromAccent`
   - `resolveLiveHighlightStories`: live product pricing/variants/accords derivation, excludes `isActive = false` products, drops `isPublished = false` journalSlug, empty live array behavior, bilingual `locales` EN/ID resolution + fallback to `product.tagline`/`description`
   - `translateHighlightCopyWithMyMemory` (HTTP mock + `MYMEMORY WARNING` + 429 guard)
2. Expand `tests/product-edit-button.test.ts` checking `HighlightSlideStage.tsx` quick-edit link (`variant="detail"`, `tone="hero"`, `/admin/highlights?slot=`), `renderToString` SSR `false`, and static `src/app/(storefront)/page.tsx` (`next/headers`-free).
3. Run sequentially after final edit: `npm run drift:check`, `npm test`, and `npm run build:check`. Sync `docs/SESSION_STATE.md` & `CHANGELOG.md`.

---

## 5. Acceptance Criteria Checklist
- [x] Editing product price, title, tagline, description, or photo in `/admin` immediately syncs on Homepage `#highlight-showcase` (no stale hardcoded `Rp 189.000` mock data).
- [x] Choosing a fragrance in `/admin/highlights` auto-populates `Short Tagline` and `Full Description` from product detail with per-locale `Reset to Default` buttons.
- [x] Archiving a highlighted product (`is_active = false`) removes it from `/` with renumbered `01 / N` chapters and flags a warning in `/admin/highlights`.
- [x] `/admin/highlights` enforces `1–4` slots, lets curators reorder/assign products, link essays, translate EN/ID via zero-key MyMemory, surface `PGRST205` migration guidance cleanly, and inspect live `<HighlightSlideStage hideQuickEdit />` preview.
- [x] `CatalogTable.tsx` displays `Slot 01..04` pills linking cleanly into `/admin/highlights?slot=N`; `BasicInfoFields.tsx` no longer shows a broken placebo checkbox.
- [x] Homepage `/` stays `○` Static; all files stay `< 250` LOC (`src/types/index.ts` `236` LOC); zero emojis.
- [x] `npm run drift:check`, `npm test` (`142/142`), and `npm run build:check` (`41/41` routes) all pass cleanly. *(Operator must still execute `supabase/migrations/20261201000001_create_highlight_slots.sql` on live Supabase before live writes persist.)*
