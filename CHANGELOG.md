# Changelog

All notable architectural and feature updates to FRG Parfume are documented here with Spec/Plan/ADR traceability.

## [2026-11-28]
### Changed
- **Gender-Only Catalog Taxonomy & Product Category Purge (`/catalog`, `/admin/*`, SQL):**
  - Added idempotent migration `supabase/migrations/20261128000002_drop_legacy_product_categories.sql` dropping `public.product_categories` and `public.categories` (`ADR-0021` superseded in part, leaving Master Notes & Journal taxonomies intact).
  - Removed `Category` and `Product.categories` from `src/types/index.ts` (`233` LOC), cleaned `src/lib/catalog.ts` (`filterProducts(gender?, note?)`) and `src/lib/catalog-mutations.ts` (`225` LOC), and deleted the `/admin/categories` route, `CategoryTable.tsx`, `CategoryModal.tsx`, `src/actions/categories.ts`, `src/lib/categories.ts`, and `tests/categories.test.ts`.
  - Switched `/catalog` (`CatalogPage` `56` LOC, `CatalogViewer.tsx` `132` LOC, `GenderFilter.tsx` `94` LOC replacing `CategoryFilter.tsx`) to `Semua Gender | Unisex | Pria | Wanita`, removed the duplicate `Kategori Koleksi` pills from `BasicInfoFields.tsx` (`177` LOC) / `ProductFormCoordinator.tsx` (`234` LOC), removed the `Kategori` tab from `AdminHeaderTabs.tsx` (`40` LOC), and renamed `CatalogTable.tsx` (`167` LOC) to display `Gender`.
  - Spec: `docs/superpowers/specs/2026-11-28-gender-only-taxonomy-and-category-purge-design.md`, Plan: `docs/superpowers/plans/2026-11-28-gender-only-taxonomy-and-category-purge.md`, Refs: `ADR-0037`.

- **Homepage Navbar Theme Parity (`src/app/page.tsx`, `Header.tsx`, `AdminNavButton.tsx`):**
  - Removed `dynamicHero` and the dark-over-hero scroll override (`bg-black/60 text-white`) so the fixed homepage header uses theme variables uniformly (`bg-[var(--bg)]/85 backdrop-blur-md text-[var(--ink)] border-b border-[var(--line)]`), displaying frosted warm ivory over `VideoStoryHero` in Light Atelier and frosted black in Dark Noir (`ADR-0018` superseded in part).

### Added
- **Shared Admin Light/Dark Theme & Semantic Status Tokens (`/admin/*`, `Checkbox.tsx`, `Select.tsx`):**
  - Added dual-theme semantic status CSS variables (`--ok-bg/text/border/solid/dot`, `--danger-bg/text/border/dot`, `--info-bg/text/border`) to `:root` (Light Atelier) and `[data-theme="dark"]` (Dark Noir) in `src/app/globals.css`.
  - Mounted `<ThemeSwitcher />` inside `src/app/admin/layout.tsx` (`57` LOC) sharing `frg_theme` and `data-theme` preference with the storefront without enabling `.storefront-aurora*` backdrops on admin workspaces.
  - Migrated shared interactive primitives (`Checkbox.tsx` `79` LOC, `Select.tsx` `193` LOC), all `9` admin route pages, `2` auth forms, header navigation (`AdminHeaderTabs.tsx` `42` LOC), quick status controls (`QuickStockToggle.tsx` `70` LOC), tables/modals (`CatalogTable`, `CategoryTable/Modal`, `FragranceNoteTable/Modal`, `NoteBespokeFields`, `JournalTable`, `BespokeVesselManager` `225` LOC), and all `12` product & journal editor form components (`ProductFormCoordinator` `242` LOC, `JournalFormCoordinator` `237` LOC, `FragrancePyramidFields` `236` LOC) onto semantic CSS tokens with zero unintended dark-literal classes.
  - Spec: `docs/superpowers/specs/2026-11-28-admin-light-dark-theme-design.md`, Plan: `docs/superpowers/plans/2026-11-28-admin-light-dark-theme.md`, Refs: `ADR-0036`.

- **Bespoke Light Atelier WCAG Contrast & Interactive Control Legibility (`/bespoke`, `/cart`, `/products/[slug]`):**
  - Added theme-scoped `--control-line` (`#8F877C` Light / `#63636B` Dark, WCAG 1.4.11 `>= 3.0:1`) and `--panel-shadow` in `src/app/globals.css` while preserving subtle `--line` editorial hairlines.
  - Hardened text & control legibility across `BespokeStepperHeader.tsx` (dropped `/55` fade on locked steps to `--muted`), `BespokeCoordinator.tsx` (`[box-shadow:var(--panel-shadow)]`), `VesselStep.tsx` (replaced whole-card `opacity-55` out-of-stock dimming and applied `--gold-strong` on selected pricing/Extrait), `PyramidStep.tsx` (active tier count pill), `PyramidNoteCard.tsx` (nested surcharge pill), `HarmonizationStep.tsx` (`--gold-strong` ratio pills & `bg-[var(--control-line)]` slider rails), `ReviewStep.tsx` (Mahogany surcharge & Cold Maceration header), and both `'atelier'` & `'bespoke'` variants in `RecipientDetailsForm.tsx` (`border-[var(--control-line)]`, `placeholder:text-[var(--muted)]`).
  - Spec: `docs/superpowers/specs/2026-11-28-bespoke-light-atelier-wcag-contrast-design.md`, Plan: `docs/superpowers/plans/2026-11-28-bespoke-light-atelier-wcag-contrast.md`, Refs: `ADR-0035`.

- **Storefront Light Atelier Theme Parity & Warm Canvas Calibration (`/`, `/bespoke`, `/catalog`, Storefront Chrome & Tokens):**
  - Added `<meta name="color-scheme" content="light dark" />` (`src/app/layout.tsx`) and `color-scheme` bindings in `src/app/globals.css`, calibrated Light Mode paper (`--bg: #FAF8F5`, `--surface: #F2EFE9`, `--ink: #141210`, `--muted: #5C5954`, `--line: #E2DACF`) alongside WCAG-verified dual-theme `--gold*` tokens (`#9A5B13` / `#FFFFFF` Light, `#FBBF24` / `#141210` Dark), `--pcard-glow-opacity` light attenuation (`0.42`), and `.storefront-aurora-bespoke`.
  - Converted `/bespoke` (`src/app/bespoke/page.tsx`, all 8 bespoke components in `src/components/bespoke/`, and `VARIANT_STYLES.bespoke` in `RecipientDetailsForm.tsx`) from dark-only literals to semantic dual-theme tokens using `.storefront-aurora storefront-aurora-bespoke`.
  - Adapted `BrandManifesto.tsx` to theme variables while preserving `ADR-0023` scroll keyframes/refs intact; replaced OS-bound `dark:` pause class in `HighlightControls.tsx`, bound post-hero active nav accent in `Header.tsx` to `var(--gold)`, and softened `ProductCard.tsx` empty spotlight fallback for ivory surfaces.
  - Spec: `docs/superpowers/specs/2026-11-28-maximize-light-atelier-theme-design.md`, Plan: `docs/superpowers/plans/2026-11-28-maximize-light-atelier-theme.md`, Refs: `ADR-0034`.

- **Brand Logo Radial Aurora Storefront Background Architecture (`/`, `/catalog`, `/products/[slug]`, `/journal`, `/journal/[slug]`, `/cart`, `/bespoke`):**
  - Defined pure-CSS multi-stop radial brand tokens (`--brand-vermilion: #F02400`, `--brand-ember: #F76031`, `--brand-coral: #FF9C5A`) and theme-adaptive `--aura-alpha-1..3` (`9%/7%/6%` light, `24%/18%/15%` dark) in `src/app/globals.css`, rendered via GPU-composited `position: fixed` `.storefront-aurora::before` / `.storefront-aurora-noir::before` layers with `@media (forced-colors: active)` fallback.
  - Applied `.storefront-aurora` with dedicated per-route coordinate and ellipse presets across the 6 theme-adaptive public storefront routes (`storefront-aurora`, `-catalog`, `-product`, `-journal`, `-article`, `-cart`) and `.storefront-aurora-noir` on fixed-dark `/bespoke` (with transparent hero section).
  - Harmonized localized glow halos in `src/app/bespoke/page.tsx` and `EditorialTeasers.tsx` with the warm vermilion/ember/coral brand gradient while preserving `BrandManifesto.tsx` original `--accent` (`20%`) halo unchanged.
  - Optimized homepage & `/bespoke` runtime performance: replaced `.pcard-glow` `filter: blur(28px)` with a multi-stop radial gradient, moved `VideoStoryHero.tsx` scroll updates to direct DOM refs with memoized `HeroVideoCanvas.tsx` off-screen pause, removed `backdrop-blur-md` / `blur-3xl` / SVG `drop-shadow` filters in `BespokeCoordinator.tsx`, `BespokeStepperHeader.tsx`, and `LiveBottleMockup.tsx`, and memoized step pricing/handlers/`PyramidNoteCard.tsx`.
  - Spec: `docs/superpowers/specs/2026-11-28-brand-logo-radial-aurora-design.md`, Plan: `docs/superpowers/plans/2026-11-28-brand-logo-radial-aurora.md`, Refs: `ADR-0033`.

### Changed
- **Curated Master Fragrance Notes Reseed (`/admin/notes`, `/bespoke`, `/catalog`, Database Seeds & Migrations):**
  - Replaced legacy fragrance notes across offline store (`src/lib/note-defaults.ts`), Supabase reset seed (`supabase/seed.sql`), and a new idempotent PostgreSQL migration (`supabase/migrations/20261128000001_reseed_master_notes.sql`) with the curated 10-note tiered catalog: `TOP` (`Bergamont`, `Melon`, `Eucalyptus`, `Green`), `HEART` (`Jasmine`, `Tuberose Absolut`), and `BASE` (`Guaiacwood`, `Patcholi Sumatra Vanila`, `Skin Scent`, `Animalik`).
  - Added bespoke color and olfactory family mappings (`src/lib/bespoke-colors.ts`, `src/lib/note-defaults.ts`), detached legacy retail pyramids from `src/lib/mock-data.ts`, `src/lib/mock-note-stories.ts`, and `supabase/seed.sql`, guarded empty catalog filter rendering (`src/components/catalog/FragranceNoteFilter.tsx`), and aligned `tests/notes.test.ts` and `tests/catalog.test.ts`.

## [2026-11-27]
### Added
- **Normalized Note Categories Lookup & Tier-Scoped Note Filtering (`/admin/notes`, `/admin/products/*`, `/bespoke`):**
  - Added `public.note_categories` lookup table (`ALL`, `TOP`, `HEART`, `BASE`) with read-only RLS, foreign key `fragrance_notes.note_category_code DEFAULT 'ALL'`, and B-tree index `idx_fragrance_notes_note_category_code` (`supabase/migrations/20261127000001_create_note_categories.sql`, mirrored in `supabase/seed.sql`).
  - Added SSOT contracts (`src/types/note-categories.ts` re-exported from `src/types/index.ts`), dual loader (`src/lib/note-categories.ts`), pure tier helpers (`mapTierToCategoryCode`, `isNoteAllowedInTier`, `filterNotesByTier`, `formatNoteCategoryLabel`, `formatPyramidUsageSummary` in `src/lib/note-defaults.ts`), and `note_category_code` mapping in `src/lib/notes-data.ts`.
  - Added `"Kategori Posisi Aroma"` selector (`FragranceNoteModal.tsx`), tier badge + category-conditioned `"Penggunaan di Piramida"` stats (`(T:X · H:Y · B:Z)` for `All` or single tier `T`/`H`/`B` via `FragranceNoteTable.tsx`), tier-filtered picker + cross-tier duplicate guard across `/admin/products` (`FragrancePyramidFields.tsx`, `MasterNotePalette.tsx`, `ProductFormCoordinator.tsx`), and tier-filtered `/bespoke` selection (`PyramidStep.tsx`), backed by unit tests (`tests/notes.test.ts`, `tests/bespoke.test.ts`).
  - Spec: `docs/superpowers/specs/2026-11-27-note-categories-and-tier-filtering-design.md` | Plan: `docs/superpowers/plans/2026-11-27-note-categories-and-tier-filtering.md` | Refs: `ADR-0032`
- **Master-Backed Fragrance Pyramid Picker (`/admin/products/new`, `/admin/products/[id]/edit`, `/admin/notes`):**
  - Replaced hardcoded `POPULAR_SUGGESTIONS` in `FragrancePyramidFields.tsx` with decomposed `MasterNotePalette.tsx` and `MasterNoteChip.tsx` driven by `getAllNotesWithUsage()` (unfiltered by `isBespokeActive` per `ADR-0028`), supporting live substring search, `"Famili Olfaktori"` filter pills (`ADR-0024`), swatch indicators (`getIngredientColor`), usage counts, cross-layer tags, Damerau-Levenshtein typo suggestions (`"Mungkin Anda maksud:"`), selected chips partitioned below unselected candidates, a subtle 50%-reduced active highlight + inline Enter keycap badge strictly on the Enter-target pill (other recommendations neutral), strict non-creating `Enter` resolution, and explicit click-only net-new note creation opening the shared `FragranceNoteModal` (`initialName` pre-filled + instant local picker & layer sync via `saveNoteAction`).
  - Added pure canonicalization, layer, and fuzzy typo helpers (`src/lib/note-pyramid-helpers.ts` + `tests/note-pyramid-helpers.test.ts`) enforcing case-insensitive matching, IME-safe `Enter` handling, and `totalUsage`-first palette ordering.
  - Upgraded `persistProductNotes()` (`src/lib/note-persistence.ts`), `ensureMemoryNotesExist()` (`src/lib/notes-data.ts`), and `saveProductToDatabase()` (`src/lib/catalog-mutations.ts`) to resolve existing master notes case-insensitively and keep offline memory synced.
  - Fixed `story_tagline` / `story_paragraph` select parity in `src/app/admin/products/[id]/edit/page.tsx` and extended `revalidateAllCatalogPaths()` (`src/actions/catalog.ts`) with `/admin/notes` and `/catalog`.
  - Spec: `docs/superpowers/specs/2026-11-27-master-backed-fragrance-pyramid-design.md` | Plan: `docs/superpowers/plans/2026-11-27-master-backed-fragrance-pyramid.md` | Refs: `ADR-0031`

## [2026-11-25]
### Added
- **Homepage Olfactory Guide Section (`/`, `/journal`):**
  - Added pure category-priority selector `selectGuideArticles()` (`src/lib/journal-utils.ts`, re-exported from `src/lib/journal.ts`) prioritizing `OLFACTIVE_GUIDE` and `RITUAL` essays with draft exclusion and deterministic backfill.
  - Added starter concentration guide `'memilih-edp-vs-extrait'` (`src/lib/mock-journal.ts`) and idempotent PostgreSQL seed (`supabase/migrations/20261125000003_seed_edp_extrait_guide.sql`) plus unit tests (`tests/journal.test.ts`).
  - Added pure SSR Dual-Canvas component `OlfactoryGuideSection` (`src/components/home/OlfactoryGuideSection.tsx`) and upgraded `HomePage` (`src/app/page.tsx`) to `async` `await fetchLiveArticles()` directly below `BrandManifesto` and above untouched `EditorialTeasers`.
  - Spec: `docs/superpowers/specs/2026-11-25-homepage-olfactory-guide-section-design.md` | Plan: `docs/superpowers/plans/2026-11-25-homepage-olfactory-guide-section.md` | Refs: `ADR-0030`
- **Bespoke Vessel Readiness & Admin Management (`/admin/vessels`, `/bespoke`):**
  - Added PostgreSQL schema `public.bespoke_vessels` (`supabase/migrations/20261125000002_create_bespoke_vessels.sql`) and matching idempotent seed in `supabase/seed.sql` for `30ml` (`Travel Flacon`) and `50ml` (`Standard Atelier`) with RLS policies.
  - Added SSOT contracts (`src/types/bespoke-vessels.ts` re-exported from `src/types/index.ts`), dual Supabase/offline memory persistence (`src/lib/bespoke-vessels.ts`), Server Action cache revalidation (`src/actions/bespoke-vessels.ts`), and fifth Admin navigation tab `"Bejana Bespoke"` (`BespokeVesselManager.tsx`).
  - Added dynamic pricing catalog support in `calculateBespokePrice()` (`src/lib/bespoke.ts`), smart initial vessel selection in `createInitialBespokeState()` (`src/lib/bespoke-reducer.ts`), `"Sedang Habis"` disabled card state, and all-out-of-stock WhatsApp restock consultation guard in `VesselStep.tsx`.
  - Spec: `docs/superpowers/specs/2026-11-25-bespoke-vessel-readiness-design.md` | Plan: `docs/superpowers/plans/2026-11-25-bespoke-vessel-readiness.md` | Refs: `ADR-0029`
- **Admin-Managed Bespoke Surcharges, Custom Liquid Colors & Visibility (`/admin/notes`, `/bespoke`):**
  - Extended `public.fragrance_notes` (`20261125000001_extend_fragrance_notes_bespoke_fields.sql`) and `FragranceNote` SSOT with `bespokeSurcharge`, `liquidColor`, and `isBespokeActive`, backed by dynamic card pricing/color rendering and `/bespoke` cache invalidation.
  - Spec: `docs/superpowers/specs/2026-11-25-admin-managed-bespoke-surcharges-and-liquid-colors-design.md` | Refs: `ADR-0028`
- **Unified Recipient & Shipping Capture Across WhatsApp Flows (`/cart`, `/products/[slug]`, `/bespoke`):**
  - Unified validated buyer name, shipping address, and optional notes across direct PDP order modal (`DirectOrderModal.tsx`), cart summary, and bespoke review checkout backed by `sessionStorage` draft sync (`src/lib/recipient-store.ts`).
  - Spec: `docs/superpowers/specs/2026-11-25-unified-recipient-shipping-capture-design.md` | Refs: `ADR-0027`
