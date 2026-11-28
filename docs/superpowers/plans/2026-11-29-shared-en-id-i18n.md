# Implementation Plan: Shared EN/ID Localization Dictionary, Client Context (`frg_lang`), and Pill Toggle

**Date:** 2026-11-29  
**Status:** Complete  
**Spec:** [2026-11-29-shared-en-id-i18n-design.md](../specs/2026-11-29-shared-en-id-i18n-design.md)  
**Refs:** ADR-0041

---

## 1. File Manifest & Complexity Budget (`< 250` LOC Guard)

### New Shared Infrastructure & Dictionary Slices
| File Path | Action | Est. LOC | Responsibility |
| :--- | :--- | :--- | :--- |
| `src/types/i18n.ts` | Create | ~20 LOC | SSOT `AppLanguage`, `SUPPORTED_LANGUAGES`, `DEFAULT_LANGUAGE`, `LANGUAGE_STORAGE_KEY` |
| `src/types/index.ts` | Modify | 237 -> 238 LOC | Re-export i18n SSOT types cleanly |
| `src/lib/i18n/common.ts` | Create | ~150 LOC | EN/ID strings for nav, ticker, footer, gender/status labels, recipient validation/form, language/theme ARIA |
| `src/lib/i18n/home.ts` | Create | ~195 LOC | EN/ID strings for 3-act `VideoStoryHero`, `HIGHLIGHT_TRANSLATIONS` (`hl-1..hl-4`), `HighlightControls`, `BrandManifesto`, `OlfactoryGuideSection`, `EditorialTeasers` |
| `src/lib/i18n/catalog.ts` | Create | ~185 LOC | EN/ID strings for `/catalog`, search/filters, `ProductCard`, PDP gallery/pyramid/variants/modals, `NoteStoryScrollytelling` + fallback prose |
| `src/lib/i18n/bespoke.ts` | Create | ~175 LOC | EN/ID strings for `/bespoke` hero, stepper, `VesselStep`, `PyramidStep`, `PyramidNoteCard`, `HarmonizationStep`, `ReviewStep`, `LiveBottleMockup` |
| `src/lib/i18n/journal-cart.ts` | Create | ~140 LOC | EN/ID strings for `/journal`, `/journal/[slug]`, `EN_MONTHS` / `ID_MONTHS`, reading-time formatter, `/cart` |
| `src/lib/i18n/admin.ts` | Create | ~235 LOC | EN/ID strings for `AdminLayout`, `AdminHeaderTabs`, `/admin/login`, `/admin/setup`, tables, modals, product & journal editors, confirm/alert copy |
| `src/lib/i18n/index.ts` | Create | ~45 LOC | Typed `I18nDictionary` combiner & `getDictionary(lang)` helper |
| `src/lib/i18n/context.tsx` | Create | ~85 LOC | `'use client'` `LanguageProvider` + `useLanguage()` (`frg_lang` + `<html lang>` + `storage` cross-tab sync) |
| `src/components/common/LanguageSwitcher.tsx` | Create | ~50 LOC | Compact rounded `EN` / `ID` pill toggle (no `Rp`, zero emojis, hydration placeholder) |
| `src/components/common/SiteFooter.tsx` | Create | ~25 LOC | Shared client footer consumed across public `page.tsx` routes |
| `src/components/admin/AdminHeaderControls.tsx` | Create | ~60 LOC | Shared `<LanguageSwitcher /> \| <ThemeSwitcher />` + Store link + Sign out controls for `AdminLayout` |
| `src/components/admin/AdminPageHeader.tsx` | Create | ~45 LOC | Reusable client header for `/admin` RSC pages (translated title, subtitle, CTA link) |

### Modified Layouts, Storefront, Admin & Pure Helpers (All Strictly `< 250` LOC)
| Subsystem | Target Files | LOC Guard |
| :--- | :--- | :--- |
| **Phase 1 (Core & Helpers)** | `src/app/layout.tsx` (50 -> ~60), `Header.tsx` (181 -> ~198), `ThemeSwitcher.tsx` (77 -> ~82), `AdminNavButton.tsx` (91 -> ~95), `ApothecaryTicker.tsx` (29 -> ~34), `RecipientDetailsForm.tsx` (127 -> ~135), `recipient-store.ts` (196 -> ~205), `note-story.ts` (59 -> ~68), `journal-utils.ts` (83 -> ~95) | Every file <= `205` LOC |
| **Phase 2 (Homepage)** | `VideoStoryHero.tsx` (242 -> ~230), `ProductHighlightShowcase.tsx` (94), `HighlightSlideStage.tsx` (131), `HighlightControls.tsx` (132), `BrandManifesto.tsx` (210 -> ~200), `OlfactoryGuideSection.tsx` (109), `EditorialTeasers.tsx` (81), `src/app/page.tsx` (49) | `VideoStoryHero` shrinks via `i18n/home.ts` |
| **Phase 3 (Public Routes)** | `/catalog` (`page.tsx` + client header leaf, `CatalogViewer`, `CatalogSearchBar`, `GenderFilter`, `FragranceNoteFilter`, `ProductCard`), `/products/[slug]` (`page.tsx` + client detail header leaf, `ProductGallery`, `ProductNotesTable`, `FragrancePyramidVisual`, `NoteStoryScrollytelling`, `NoteStoryStage`, `VariantSelector`, `ProductDetailClient`, `WhatsAppOrderButton`, `DirectOrderModal`), `/bespoke` (`page.tsx` + client hero leaf, `BespokeCoordinator` 236, `BespokeStepperHeader`, `VesselStep`, `PyramidStep` 236, `PyramidNoteCard`, `HarmonizationStep`, `ReviewStep` 235, `LiveBottleMockup`), `/journal` & `/journal/[slug]` (+ client archive/article views), `/cart` (`page.tsx`, `CartView`, `CartEmptyState`, `CartItemList`, `CartSummaryCard`) | `BespokeCoordinator`, `PyramidStep`, `ReviewStep` pull text from `i18n/bespoke.ts` (`<= 240` LOC) |
| **Phase 4 (Admin Backoffice)** | `src/app/admin/layout.tsx`, `AdminHeaderTabs.tsx`, `/admin/login` + `LoginForm.tsx`, `/admin/setup` + `SetupForm.tsx`, `/admin/page.tsx` + `CatalogTable` + `QuickStockToggle` + product form slices (`BasicInfoFields`, `FragrancePyramidFields` 243, `MasterNotePalette`, `MasterNoteChip`, `NoteStoryFields`, `ProductFormCoordinator` 234, `VariantManagerTable`, `ImageUploader`), `/admin/notes` + `FragranceNoteTable` + `FragranceNoteModal` + `NoteBespokeFields`, `/admin/vessels` + `BespokeVesselManager` + `VesselRenameModal`, `/admin/journal` + `JournalTable` + journal forms (`JournalFormCoordinator` 237, `JournalBasicInfoFields`, `JournalCoverImageField`, `JournalContentEditorFields`) | `FragrancePyramidFields` 243 & `JournalFormCoordinator` 237 replace hardcoded copy with `t.admin.*` (`<= 245` LOC) |
| **Phase 5 (Tests & Docs)** | `tests/i18n.test.ts` (New), `tests/note-story.test.ts`, `tests/recipient.test.ts`, `tests/journal.test.ts`, `docs/SESSION_STATE.md`, `CHANGELOG.md` | `0` failures, `npm run drift:check` clean |

---

## 2. Dependency-Ordered Engineering Phases

### Phase 1: Core i18n Infrastructure, Navbar Toggle & Pure Helpers
- [x] **1.1 SSOT Types (`src/types/i18n.ts`, `src/types/index.ts`):**
  - Export `SUPPORTED_LANGUAGES = ['en', 'id'] as const`, `AppLanguage`, `DEFAULT_LANGUAGE = 'en'`, `LANGUAGE_STORAGE_KEY = 'frg_lang'`.
- [x] **1.2 Dictionary Shell & Context (`src/lib/i18n/common.ts`, `language-context.ts`, `context.tsx`, `index.ts`):**
  - Implement `LanguageProvider`, `useLanguage()`, `frg_lang` `localStorage` persistence, `<html lang>` synchronization, and cross-tab `storage` listener (`window.addEventListener('storage', ...)`). Keep `language-context.ts` JSX-free so Node `--experimental-strip-types` unit tests execute cleanly.
- [x] **1.3 Navbar Pill Toggle, Root Layout & Shared Chrome:**
  - Create `LanguageSwitcher.tsx` (`EN` / `ID` pill, no `Rp`, zero emojis, SSR mount placeholder) and `SiteFooter.tsx`.
  - Update `src/app/layout.tsx` (`lang="en"`, English metadata, pre-paint `<script>`, `<LanguageProvider>`).
  - Mount `<LanguageSwitcher />` + vertical `|` divider + `<ThemeSwitcher />` inside `Header.tsx` (desktop bar & mobile drawer toggle) and localize `ThemeSwitcher.tsx`, `AdminNavButton.tsx`, `ApothecaryTicker.tsx`, `RecipientDetailsForm.tsx`.
- [x] **1.4 Pure Helper Locale Signatures & Test Alignment:**
  - Parameterize `getNoteStory(..., lang = 'en')` ([note-story.ts](../../src/lib/note-story.ts)), `formatArticleDate(iso, lang = 'en')` + `formatArticleReadingTime(raw, lang = 'en')` ([journal-utils.ts](../../src/lib/journal-utils.ts)), `formatPyramidUsageSummary(..., lang = 'en')` ([note-defaults.ts](../../src/lib/note-defaults.ts)), and `validateRecipientDetails(details, lang = 'en')` + `useRecipientValidation` ([recipient-store.ts](../../src/lib/recipient-store.ts)).
  - Add `tests/i18n.test.ts` and update `tests/note-story.test.ts`, `tests/recipient.test.ts`, `tests/journal.test.ts`, and `tests/notes.test.ts` for both `'en'` and `'id'`.
  - **Verification Gate 1:** `npx tsc --noEmit && node --experimental-strip-types --test tests/i18n.test.ts tests/note-story.test.ts tests/recipient.test.ts tests/journal.test.ts tests/whatsapp.test.ts` (`0` errors / `0` fail).

### Phase 2: Storefront Homepage & Storytelling Canvas (`/`)
- [x] **2.1 Homepage Dictionary Slice (`src/lib/i18n/home-highlights.ts`, `src/lib/i18n/home.ts`):**
  - Define EN & ID maps for `VideoStoryHero` (Acts 1–3, controls), `HIGHLIGHT_STORY_TRANSLATIONS` (`hl-1..hl-4`), `HighlightControls`, `BrandManifesto`, `OlfactoryGuideSection`, and `EditorialTeasers`.
- [x] **2.2 Component Migration (`/`, `src/components/home/*`):**
  - Connect all 7 interactive/presentation homepage modules to `useLanguage()` and swap `src/app/page.tsx` footer to `<SiteFooter />` (keeping async `fetchLiveArticles()` RSC in `src/app/page.tsx`).
  - **Verification Gate 2:** `npm run drift:check && npx tsc --noEmit`.

### Phase 3: Catalog, Product Detail, Bespoke, Journal & Cart Storefront Routes
- [x] **3.1 Domain Dictionary Slices (`src/lib/i18n/catalog.ts`, `product.ts`, `bespoke-types.ts`, `bespoke.ts`, `journal-cart.ts`):**
- [x] **3.2 Catalog & PDP (`/catalog`, `/products/[slug]`):**
  - Update `CatalogPage` + `CatalogHeroHeader`, `CatalogViewer`, `CatalogSearchBar`, `GenderFilter`, `FragranceNoteFilter`, `ProductCard`, PDP RSC metadata + `ProductDetailHeader`, `ProductGallery`, `ProductNotesTable`, `FragrancePyramidVisual`, `NoteStoryScrollytelling`, `NoteStoryStage`, `VariantSelector`, `ProductDetailClient`, `WhatsAppOrderButton`, `DirectOrderModal`.
- [x] **3.3 Bespoke, Journal & Cart (`/bespoke`, `/journal`, `/journal/[slug]`, `/cart`):**
  - Update `BespokePage` + `BespokeHeroHeader`, all 8 components in `src/components/bespoke/*` (keeping `BespokeCoordinator` `239`, `ReviewStep` `238` `<= 240` LOC), `JournalFeedPage` + `JournalFeedClient` & `JournalArticlePage` + `JournalArticleClient` (client wrappers around server-fetched articles using browser-safe `journal-utils.ts`), and `CartPage`, `CartView`, `CartEmptyState`, `CartItemList`, `CartSummaryCard`.
  - **Verification Gate 3:** `npm run drift:check && npx tsc --noEmit`.

### Phase 4: Admin Backoffice Parity (`/admin/*`)
- [x] **4.1 Admin Dictionary & Shared Controls (`src/lib/i18n/admin-types.ts`, `admin-ops-types.ts`, `admin-catalog.ts`, `admin-forms.ts`, `admin-ops.ts`, `admin-journal.ts`, `admin.ts`, `AdminHeaderControls.tsx`, `AdminFooter.tsx`, `AdminPageHeader.tsx`):**
  - Replace hardcoded links/toggles in `src/app/admin/layout.tsx` with `AdminHeaderControls` (`<LanguageSwitcher /> | <ThemeSwitcher />` + Store link + Sign out) and `AdminFooter`, sharing `frg_lang` cleanly across Storefront & Admin.
- [x] **4.2 Auth, Tables, Modals & Form Coordinators:**
  - Localize `AdminHeaderTabs.tsx`, `/admin/login` + `LoginForm`, `/admin/setup` + `SetupForm`, `CatalogTable`, `QuickStockToggle`, all `src/components/admin/form/*` (`FragrancePyramidFields` `243` LOC `< 250`), `src/components/admin/notes/*`, `src/components/admin/vessels/*`, and `src/components/admin/journal/*` (`JournalFormCoordinator` `240` LOC `< 250`).
  - Keep `src/lib/whatsapp.ts` and Postgres schemas untouched.
  - **Verification Gate 4:** `npm run drift:check && npm test && npm run build:check`.

### Phase 5: Automated Parity QA, Doc Sync & Handoff
- [x] **5.1 End-to-End Bilingual & Build Verification:**
  - Verified `EN` default on cold load (`<html lang="en">`), pill switcher contrast & `|` divider across `Header.tsx` and `AdminLayout`, multi-tab `frg_lang` sync, deep EN/ID dictionary parity across all 7 slices in `tests/i18n.test.ts`, untouched `src/lib/whatsapp.ts`, zero lingering Indonesian chrome strings across `src/app` & `src/components`, and full `tsc --noEmit && next build`.
- [x] **5.2 Documentation Sync:**
  - Updated `docs/SESSION_STATE.md`, `CHANGELOG.md`, and Spec/Plan header status to Implemented / Complete.

---

## 3. Risks & Mitigations

| Risk | Mitigation |
| :--- | :--- |
| Phase 1 test breakages from switching `getNoteStory` & `validateRecipientDetails` defaults to `'en'` | Update `tests/note-story.test.ts`, `tests/recipient.test.ts`, and `tests/journal.test.ts` immediately inside Phase 1 (before Phase 2), explicitly testing both `'en'` and `'id'`. |
| Tight `< 250` LOC files (`FragrancePyramidFields` `243`, `VideoStoryHero` `242`, `JournalFormCoordinator` `237`, `BespokeCoordinator` `236`, `PyramidStep` `236`, `ReviewStep` `235`) exceeding limit | Externalize all text tables into modular `src/lib/i18n/*` slices and extract `AdminPageHeader` / `SiteFooter` / `AdminHeaderControls` first so components shrink or hold steady. |
| Server Components under `cacheComponents: true` losing static/PPR caching or throwing cookie errors | Never call `cookies()` in layouts/pages; keep async Supabase reads in RSC wrappers and move translatable headings/chrome into light `'use client'` leaf components. |
| Dictionary bloat causing `src/lib/i18n/admin.ts` (`~235` LOC) to breach `250` LOC during execution | If `admin.ts` approaches `240` LOC, split immediately into `src/lib/i18n/admin-catalog.ts` and `src/lib/i18n/admin-ops.ts` (`< 250` LOC each). |
| Returning `ID` visitors seeing brief SSR-to-client English flash on hard reload | Documented and accepted under `ADR-0041` Option 1 (`EN` default loads cleanly with zero flash; `frg_lang` swaps immediately on mount). |
