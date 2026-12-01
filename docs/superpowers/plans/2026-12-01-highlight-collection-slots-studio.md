# Implementation Plan: Curated Highlight Collection Slots Schema & Backoffice Studio

- **Date:** 2026-12-01
- **Status:** Implemented & Verified (`5159f20` + `6db2a34`)
- **ADR:** [ADR-0055](../../adr/0055-highlight-collection-slots-studio.md)
- **Spec:** [2026-12-01-highlight-collection-slots-studio-design.md](../specs/2026-12-01-highlight-collection-slots-studio-design.md)
- **Handover:** [handover-highlight-collection-slots-studio.md](handover-highlight-collection-slots-studio.md)
- **Plans Directory:** [README.md](README.md)

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. Exact File & Module Manifest (< 250 LOC Invariant)

| File Path | Action | Responsibility | Current -> Target LOC |
| :--- | :--- | :--- | :--- |
| `supabase/migrations/20261201000001_create_highlight_slots.sql` | Create | Create `public.highlight_slots`, FK indexes, trigger, hardened RLS, slug-resolved seed | `New SQL` |
| [supabase/dashboard-bootstrap.sql](../../../supabase/dashboard-bootstrap.sql) & [supabase/seed.sql](../../../supabase/seed.sql) | Modify | Sync idempotent `public.highlight_slots` DDL, grants, policies, & seed rows | `Sync SQL` |
| `src/types/highlight.ts` | Create | Move `ProductHighlightStory` (+ `slotId`, `locales`) + add `HighlightSlotId`, `HighlightSlotConfig`, `HighlightSaveResult` | `New -> ~55 LOC` |
| [src/types/index.ts](../../../src/types/index.ts) | Modify | Replace inline `ProductHighlightStory` (`lines 183–199`) with thin re-exports from `./highlight.ts` | `243 -> ~229 LOC` |
| `src/lib/mymemory-translate.ts` & [src/lib/hero-translate.ts](../../../src/lib/hero-translate.ts) | Create & Refactor | Extract shared MyMemory HTTP/quota/HTML-entity translator for reuse across Hero & Highlights | `144 -> ~75 & ~95 LOC` |
| `src/lib/highlight-validation.ts` & `src/lib/highlight-translate.ts` | Create | Parse `?slot=`, normalize/validate slot updates (`160`/`600` caps), derive/apply product defaults, map DB rows, translate `HighlightLocaleCopy` | `204 & 44 LOC` |
| `src/lib/highlight-defaults.ts`, `src/lib/highlight-resolver.ts`, [src/lib/highlight-data.ts](../../../src/lib/highlight-data.ts), & [src/lib/mock-data.ts](../../../src/lib/mock-data.ts) | Create & Modify | Client-safe seeded defaults (`highlight-defaults.ts`), pure live join resolver (`highlight-resolver.ts`), DB/memory slot CRUD + `PGRST205` detection & fallback UUID remapping (`highlight-data.ts`) | `109, 77 & 167 LOC` |
| [src/lib/catalog.ts](../../../src/lib/catalog.ts) & [src/app/admin/page.tsx](../../../src/app/admin/page.tsx) | Modify | Extract shared `fetchAdminProducts()` (active + archived) for both `/admin` and `/admin/highlights` | `144 & 27 LOC` |
| `src/actions/highlights.ts`, [src/actions/catalog.ts](../../../src/actions/catalog.ts), [src/actions/journal.ts](../../../src/actions/journal.ts), [src/lib/storefront-cache.ts](../../../src/lib/storefront-cache.ts) | Create & Modify | Server actions (`saveHighlightSlotAction`, `translateHighlightCopyAction`), `'use cache'` wrapper `getCachedHighlightStories()`, `updateTag('highlights')` | `< 95 LOC each` |
| [src/app/(storefront)/page.tsx](../../../src/app/(storefront)/page.tsx), [ProductHighlightShowcase.tsx](../../../src/components/home/ProductHighlightShowcase.tsx), [HighlightSlideStage.tsx](../../../src/components/home/HighlightSlideStage.tsx), [HighlightControls.tsx](../../../src/components/home/HighlightControls.tsx) | Modify | Async cached highlights on `/`, hide `#highlight-showcase` when `stories` empty, client `EN/ID` resolution, `AdminQuickEditButton` -> `?slot=N`, broken-image safe fallback | `<= 160 LOC each` |
| `src/lib/i18n/{admin-highlights.ts,admin-ops-types.ts,admin.ts,admin-types.ts,admin-catalog.ts,admin-forms.ts,home-highlights.ts,home.ts}` | Create & Modify | Highlight studio copy (`Short Tagline`, `Full Description`, `Reset to Default`, `PGRST205` warning), tab/page labels, catalog badge copy, edit link ARIA, & form notice copy | `Keep <= 235 LOC` |
| `src/app/admin/highlights/page.tsx` & `src/components/admin/highlights/{HighlightEditorClient,HighlightSlotSelector,HighlightActionToolbar,HighlightPickerCard,HighlightLocaleColumn,HighlightPreviewPane}.tsx` | Create | Dedicated `/admin/highlights` route (`<Suspense>` `?slot=1..4`) + modular Studio UI with product copy auto-sync, per-locale reset, & full-width Live Preview | `<= 209 LOC each` |
| [AdminHeaderTabs.tsx](../../../src/components/admin/AdminHeaderTabs.tsx), [CatalogTable.tsx](../../../src/components/admin/CatalogTable.tsx), [BasicInfoFields.tsx](../../../src/components/admin/form/BasicInfoFields.tsx) | Modify | 7th tab `HIGHLIGHTS`, `Slot 01..04` indicator pill in `CatalogTable`, contextual status + link replacing placebo checkbox | `< 190 LOC each` |
| `tests/highlights.test.ts`, [tests/product-edit-button.test.ts](../../../tests/product-edit-button.test.ts) & [tests/i18n.test.ts](../../../tests/i18n.test.ts) | Create & Modify | Comprehensive unit tests (`resolveLiveHighlightStories`, product copy auto-sync, `PGRST205`/fallback remap, validation, MyMemory guard, slot parsing) & static `/` / SSR / quick-edit contract tests | `~340 LOC` |

## 2. Dependency-Ordered Phases & Verification Gates

### Phase 1 — Schema, SSOT Types & Core Pure Logic
- [x] **Step 1.1:** Author `supabase/migrations/20261201000001_create_highlight_slots.sql` and sync DDL, FK indexes (`product_id`, `journal_id`), RLS, grants, & conditional `EXISTS(...)` slug-resolved seed into `supabase/dashboard-bootstrap.sql` and `supabase/seed.sql`.
- [x] **Step 1.2:** Move `ProductHighlightStory` into `src/types/highlight.ts` alongside `HighlightSlotId`, `HighlightLocaleCopy`, `HighlightSlotConfig`, `HighlightSlotUpdateInput`, `HighlightSaveResult`, and re-export thinly from `src/types/index.ts`.
- [x] **Step 1.3:** Extract `translateSegmentWithMyMemory` into `src/lib/mymemory-translate.ts` (`hero-translate.ts` refactored cleanly), add `src/lib/highlight-validation.ts` (`HIGHLIGHT_FIELD_LIMITS`, `parseHighlightSlotParam`, `deriveProductDefaultCopy`, `applyProductCopyToSlot`, `normalizeHighlightSlotUpdateInput`, `deriveDarkCanvasFromAccent`), and `src/lib/highlight-translate.ts`.
- [x] **Step 1.4:** Split client-safe `src/lib/highlight-defaults.ts` and pure `src/lib/highlight-resolver.ts` from `src/lib/highlight-data.ts` (`getHighlightSlotConfigsWithStatus`, `isMissingHighlightTableError`, `remapFallbackSlotsToEntities`, `fetchLiveHighlightStories`, `saveHighlightSlotInDatabase`), preserving `HIGHLIGHT_STORIES` / `getHighlightStories()`; extract `fetchAdminProducts()` in `src/lib/catalog.ts`.
- **Phase 1 Gate:** Run `node --experimental-strip-types --test tests/hero.test.ts tests/catalog.test.ts` and `wc -l src/types/index.ts src/types/highlight.ts src/lib/highlight-data.ts` (`< 250` LOC).

### Phase 2 — Server Actions, Cache Tags & Live Homepage Integration
- [x] **Step 2.1:** Create `src/actions/highlights.ts` (`saveHighlightSlotAction`, `translateHighlightCopyAction` with `resolveBackofficeActor` server auth guards); add `getCachedHighlightStories()` in `src/lib/storefront-cache.ts`; add `updateTag('highlights')` to `src/actions/catalog.ts` & `src/actions/journal.ts`.
- [x] **Step 2.2:** Reuse shipped [`AdminQuickEditButton.tsx`](../../../src/components/common/AdminQuickEditButton.tsx) (`tone="hero"`, `variant="detail"`, `ADR-0054`) cleanly in `HighlightSlideStage.tsx`.
- [x] **Step 2.3:** Update `src/app/(storefront)/page.tsx` (`HomeHighlightsSection` inside `<Suspense>`), `ProductHighlightShowcase.tsx` (hide showcase on empty live array, clamp `currentIndex`), and `HighlightSlideStage.tsx` (client bilingual `story.locales?.[lang]`, optional quick-edit pencil linking `/admin/highlights?slot=${slotId}` unless `hideQuickEdit`, empty-image safe block).
- **Phase 2 Gate:** Run `npx tsc --noEmit` and confirm `HomePage` stays `next/headers`-free.

### Phase 3 — Backoffice Studio `/admin/highlights` & Catalog Status De-Duplication
- [x] **Step 3.1:** Add bilingual copy in `src/lib/i18n/admin-highlights.ts` (`Short Tagline` / `Full Description`, `Reset to Default`, `migrationMissingWarning`), wire `'highlights'` section/tab into `admin-ops-types.ts`, `admin.ts`, `admin-types.ts`, `admin-catalog.ts`, `admin-forms.ts`, `home-highlights.ts`, and `home.ts`.
- [x] **Step 3.2:** Add `HIGHLIGHTS` tab in `AdminHeaderTabs.tsx`; create `src/app/admin/highlights/page.tsx` + modular `< 220` LOC components (`HighlightEditorClient`, `HighlightSlotSelector`, `HighlightActionToolbar`, `HighlightPickerCard`, `HighlightLocaleColumn`, `HighlightPreviewPane`) reusing `<HighlightSlideStage hideQuickEdit />` in a full-width preview panel with `LanguageContext.Provider` override, product copy auto-sync, per-locale reset, & `PGRST205` notice.
- [x] **Step 3.3:** Pass `highlightSlots` from `src/app/admin/page.tsx` -> `CatalogTable.tsx` showing clickable `Slot 01..04` pills per featured item; replace misleading `"Feature in Highlight Collection"` checkbox in `BasicInfoFields.tsx` with clear `"Manage Highlights Studio ->"` link (retaining `isFeatured` pass-through in `ProductFormCoordinator.tsx`).
- **Phase 3 Gate:** Run `npx tsc --noEmit` and verify `wc -l src/components/admin/**/*.tsx src/lib/i18n/*.ts` (`< 250` LOC each).

### Phase 4 — Tests, Mandatory Verification Gates & Docs Sync
- [x] **Step 4.1:** Write `tests/highlights.test.ts` (resolver filtering archived products & draft journals, `0`-slot live hiding vs mock fallback, `deriveProductDefaultCopy`/`applyProductCopyToSlot`, `PGRST205` & fallback UUID remap, validation/UUID checks, `parseHighlightSlotParam`, MyMemory translation mocks) + extend `tests/product-edit-button.test.ts` & `tests/i18n.test.ts`.
- [x] **Step 4.2 (Non-Negotiable Verification Gates):** Run `npm run drift:check`, `npm test` (`142/142`), and `npm run build:check` (`0` errors, `/` remains `○` Static, `/admin/highlights` builds as `◐`).
- [x] **Step 4.3:** Sync `docs/SESSION_STATE.md`, `CHANGELOG.md`, `ADR-0055`, Spec, Plan, & Handover, and remind operator to run SQL migration on live Supabase before expecting live slot edits in production.

## 3. Risks & Mitigations
- **Live DB Table Absence Before SQL Execution:** Until operator executes `20261201000001_create_highlight_slots.sql` in Supabase Dashboard, `from('highlight_slots')` returns Postgres relation error `42P01`. *Mitigation:* Catch table/transport error cleanly in `getHighlightSlotConfigs` with warning + seed fallback, and surface clear error notice if `saveHighlightSlotInDatabase` hits missing relation.
- **Line Ceiling on `src/types/index.ts` (`243` LOC) & `src/lib/i18n/admin-catalog.ts` (`221` LOC):** Inline additions would hit `drift:check` limit. *Mitigation:* Extract highlight domain types to `src/types/highlight.ts` and studio i18n copy to `src/lib/i18n/admin-highlights.ts`.
- **Silent Reset of `products.is_featured`:** Removing `isFeatured` state from `ProductFormCoordinator.tsx` would overwrite `is_featured` back to `false` on save. *Mitigation:* Keep `isFeatured` state untouched in `ProductFormCoordinator.tsx` and only replace UI control in `BasicInfoFields.tsx`.
