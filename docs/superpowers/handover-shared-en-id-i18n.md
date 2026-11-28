# Execution Handover: Shared EN/ID Localization Dictionary, Client Context (`frg_lang`), and Pill Toggle

**Date:** 2026-11-29  
**Target:** Implement unified `EN` (default) / `ID` localization via `src/lib/i18n/` + `LanguageProvider` (`frg_lang`), shared `[ EN ] | [ Theme ]` pill toggle on Storefront & Admin headers, pure helper localization, and full UI parity under Scope A (`0` SQL changes, `whatsapp.ts` untouched)  
**Spec:** `docs/superpowers/specs/2026-11-29-shared-en-id-i18n-design.md`  
**Plan:** `docs/superpowers/plans/2026-11-29-shared-en-id-i18n.md`  
**Refs:** ADR-0041

---

## 1. Exact File Paths & One-Line Purpose

### New Files (`src/types/`, `src/lib/i18n/`, `src/components/`)
| File Path | Action | Purpose |
| :--- | :--- | :--- |
| `src/types/i18n.ts` | Create | SSOT `AppLanguage = 'en' \| 'id'`, `DEFAULT_LANGUAGE = 'en'`, `LANGUAGE_STORAGE_KEY = 'frg_lang'`. |
| `src/lib/i18n/common.ts` | Create | Shared nav, ticker, footer, gender/status labels, recipient validation copy, toggle labels (`< 250` LOC). |
| `src/lib/i18n/home.ts` | Create | Homepage hero, `HIGHLIGHT_TRANSLATIONS` (`hl-1..hl-4`), manifesto, olfactory guide, teasers copy (`< 250` LOC). |
| `src/lib/i18n/catalog.ts` | Create | Catalog filter/search, product cards, PDP, scrollytelling, fallback note-story paragraphs (`< 250` LOC). |
| `src/lib/i18n/bespoke.ts` | Create | Bespoke hero, stepper, vessel descriptions (`1 \| 2`), pyramid step, harmonization, review copy (`< 250` LOC). |
| `src/lib/i18n/journal-cart.ts` | Create | Journal feed/article chrome, `MONTHS` (`EN`/`ID`), reading-time formatter, cart views (`< 250` LOC). |
| `src/lib/i18n/admin.ts` | Create | Admin chrome, tabs, auth forms, catalog/notes/vessels/journal tables, modals & forms copy (`< 250` LOC). |
| `src/lib/i18n/index.ts` | Create | Assembles `I18nDictionary` (`en` / `id`) and exports `getDictionary(lang)`. |
| `src/lib/i18n/context.tsx` | Create | `'use client'` `LanguageProvider` + `useLanguage()` (`frg_lang` persistence + `storage` cross-tab sync). |
| `src/components/common/LanguageSwitcher.tsx` | Create | Simple rounded `EN` / `ID` pill toggle button with zero emojis and hydration mount guard. |
| `src/components/common/SiteFooter.tsx` | Create | Shared client storefront footer reading `t.common.footer`. |
| `src/components/admin/AdminHeaderControls.tsx` | Create | Client utility strip inside `AdminLayout` rendering `<LanguageSwitcher /> \| <ThemeSwitcher />` + Store/Sign out links. |
| `src/components/admin/AdminPageHeader.tsx` | Create | Client heading/subtitle/action wrapper for `/admin` RSC pages so SSR data queries stay server-only. |
| `tests/i18n.test.ts` | Create | Verifies `'en'`/`'id'` dictionary key parity, `getDictionary()` fallback, `formatArticleDate()`, and `HIGHLIGHT_TRANSLATIONS`. |

### Existing Files Modified
- **Core / Helpers / Root:** `src/types/index.ts`, `src/app/layout.tsx`, `src/components/common/Header.tsx`, `src/components/common/ThemeSwitcher.tsx`, `src/components/common/AdminNavButton.tsx`, `src/components/common/ApothecaryTicker.tsx`, `src/components/common/RecipientDetailsForm.tsx`, `src/lib/recipient-store.ts`, `src/lib/note-story.ts`, `src/lib/journal-utils.ts`
- **Homepage (`/`):** `src/app/page.tsx`, `VideoStoryHero.tsx`, `ProductHighlightShowcase.tsx`, `HighlightSlideStage.tsx`, `HighlightControls.tsx`, `BrandManifesto.tsx`, `OlfactoryGuideSection.tsx`, `EditorialTeasers.tsx`
- **Catalog & PDP:** `src/app/catalog/page.tsx`, `src/components/catalog/*` (`CatalogViewer`, `CatalogSearchBar`, `GenderFilter`, `FragranceNoteFilter`, `ProductCard`, thin header leaf), `src/app/products/[slug]/page.tsx`, `src/components/product/*` (`ProductGallery`, `ProductNotesTable`, `FragrancePyramidVisual`, `NoteStoryScrollytelling`, `NoteStoryStage`, `VariantSelector`, `ProductDetailClient`, `WhatsAppOrderButton`, `DirectOrderModal`)
- **Bespoke / Journal / Cart:** `src/app/bespoke/page.tsx`, `src/components/bespoke/*` (all 8 components), `src/app/journal/page.tsx`, `src/app/journal/[slug]/page.tsx` (+ thin client article/feed views), `src/app/cart/page.tsx`, `src/components/cart/*` (`CartView`, `CartEmptyState`, `CartItemList`, `CartSummaryCard`)
- **Admin (`/admin/*`):** `src/app/admin/layout.tsx`, `AdminHeaderTabs.tsx`, `/admin/login` + `LoginForm.tsx`, `/admin/setup` + `SetupForm.tsx`, `/admin/page.tsx` + `CatalogTable.tsx` + `QuickStockToggle.tsx`, `/admin/products/[new|id/edit]` + all `src/components/admin/form/*`, `/admin/notes` + `src/components/admin/notes/*`, `/admin/vessels` + `src/components/admin/vessels/*`, `/admin/journal/**` + `src/components/admin/journal/*`
- **Unit Tests:** `tests/note-story.test.ts`, `tests/recipient.test.ts`, `tests/journal.test.ts`

---

## 2. Explicit "Do Not Touch" List

1. **`src/lib/whatsapp.ts` & `tests/whatsapp.test.ts`:** Keep standardized WhatsApp message structure and buyer-typed inputs verbatim per stakeholder decision & `architecture-system-invariants.md` §2.4.
2. **`supabase/migrations/*` & `supabase/seed.sql`:** Scope A forbids adding `_en` Postgres translation columns; live DB records stay single-column.
3. **`next.config.ts` & `src/middleware.ts`:** Keep `cacheComponents: true` / `partialPrefetching: true` and unprefixed route auth guards untouched (`Option 1` avoids reading dynamic `cookies()` in root layouts per `ADR-0019`).
4. **Master Notes Canonical Strings & Currency (`formatRupiah`):** Never translate canonical master ingredient keys (`Bergamont`, `Tuberose Absolut`) used in `product_notes` joins or `/catalog` filter keys, and keep IDR `Rp` formatting unchanged (no `Rp` suffix inside the `EN`/`ID` navbar pill).

---

## 3. Phase 1 — Exact Current Snippets & Changes (Core Infrastructure, Pill Toggle & Pure Helpers)

### Step 3.1 — Create `src/types/i18n.ts` & Export from `src/types/index.ts` (Lines 234–237)
Create `src/types/i18n.ts`:
```ts
export const SUPPORTED_LANGUAGES = ['en', 'id'] as const;
export type AppLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export const DEFAULT_LANGUAGE: AppLanguage = 'en';
export const LANGUAGE_STORAGE_KEY = 'frg_lang';
```
**Current `src/types/index.ts` (Lines 234–237):**
```ts
export type { RecipientDetails, RecipientValidationErrors, RecipientValidationResult } from './checkout.ts';
export type { BespokeVesselConfig, BespokeVesselUpdateInput } from './bespoke-vessels.ts';
export { NOTE_CATEGORY_CODES, DEFAULT_NOTE_CATEGORIES } from './note-categories.ts';
export type { NoteCategoryCode, NoteCategory } from './note-categories.ts';
```
**Replace with:**
```ts
export type { RecipientDetails, RecipientValidationErrors, RecipientValidationResult } from './checkout.ts';
export type { BespokeVesselConfig, BespokeVesselUpdateInput } from './bespoke-vessels.ts';
export { NOTE_CATEGORY_CODES, DEFAULT_NOTE_CATEGORIES } from './note-categories.ts';
export type { NoteCategoryCode, NoteCategory } from './note-categories.ts';
export { SUPPORTED_LANGUAGES, DEFAULT_LANGUAGE, LANGUAGE_STORAGE_KEY } from './i18n.ts';
export type { AppLanguage } from './i18n.ts';
```

### Step 3.2 — Create Domain Dictionary Shell & Context (`src/lib/i18n/*`)
Create domain modules strictly `< 250` LOC each:
- `src/lib/i18n/common.ts` (`COMMON_DICTIONARY: Record<AppLanguage, ...>`)
- Domain slices added/populated in Phases 2–4: `home.ts`, `catalog.ts`, `bespoke.ts`, `journal-cart.ts`, `admin.ts` (split `admin.ts` into `admin-catalog.ts` / `admin-ops.ts` if > `240` LOC!).
- `src/lib/i18n/index.ts`:
  ```ts
  import { DEFAULT_LANGUAGE, type AppLanguage } from '../../types/index.ts';
  import { COMMON_DICTIONARY } from './common.ts';
  // Import home, catalog, bespoke, journalCart, admin slices cleanly

  export function normalizeLanguage(raw?: string | null): AppLanguage {
    return raw === 'id' ? 'id' : DEFAULT_LANGUAGE;
  }

  export function getDictionary(lang: AppLanguage = DEFAULT_LANGUAGE) {
    return DICTIONARIES[normalizeLanguage(lang)];
  }
  ```
- `src/lib/i18n/context.tsx`:
  - `'use client'` context `LanguageProvider` holding `lang` (`useState<AppLanguage>(DEFAULT_LANGUAGE)`), `mounted` (`useState(false)`), reading `localStorage.getItem(LANGUAGE_STORAGE_KEY)` in `useEffect`, setting `document.documentElement.lang = normalized`, and subscribing to `window.addEventListener('storage', ...)` on key `LANGUAGE_STORAGE_KEY` so Storefront and `/admin/*` tabs sync live.
  - Exposes `setLanguage`, `toggleLanguage` (`lang === 'en' ? 'id' : 'en'`), and `t = getDictionary(lang)`.
  - `useLanguage()` safely returns default `'en'` dictionary if rendered without provider in unit test helpers.

### Step 3.3 — Create `src/components/common/LanguageSwitcher.tsx` & `SiteFooter.tsx`
- **`LanguageSwitcher.tsx`:** Mirrors `ThemeSwitcher.tsx` geometry & hydration guard:
  - `!mounted`: renders `<div className="h-8 w-[42px] rounded-full border border-[var(--line)] opacity-0" aria-hidden="true" />`.
  - Mounted: renders a simple rounded pill button (`h-8 min-w-[42px] px-3 rounded-full border border-[var(--line)] bg-[var(--surface)] font-mono text-[11px] font-semibold tracking-wider text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer`) showing strictly **`{lang.toUpperCase()}`** (`EN` or `ID`, zero emojis, no `Rp`), calling `toggleLanguage()`, with localized `aria-label` & `title` (`t.common.switchToId` / `t.common.switchToEn`).
- **`SiteFooter.tsx` (`'use client'`):** Shared storefront footer replacing duplicate `<footer ...>` blocks across public pages cleanly using `t.common.footerRights`.

### Step 3.4 — Update `src/app/layout.tsx` (Lines 21–49)
**Current:**
```tsx
export const metadata: Metadata = {
  title: "FRG Parfume — Official Store",
  description: "Koleksi wewangian elegan dan berkarakter dari FRG Parfume",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${playfairDisplay.variable} ${atkinsonHyperlegible.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <meta name="color-scheme" content="light dark" />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('frg_theme')||(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col font-sans bg-[var(--bg)] text-[var(--ink)]">
        {children}
      </body>
    </html>
  );
}
```
**Replace with:**
- Change English default description (`"Artisanal Haute Parfumerie fragrance collection from FRG Parfume"`).
- Change `<html lang="en" ...>`.
- Update inline `<script>` to also read `frg_lang` pre-paint: `var l=localStorage.getItem('frg_lang');if(l==='id'||l==='en'){document.documentElement.lang=l;}`.
- Wrap `{children}` in `<LanguageProvider>{children}</LanguageProvider>`.

### Step 3.5 — Update `src/components/common/Header.tsx` (Lines 21–26, 85–139, 143–178)
**Current (lines 21–26 & 85–104):**
```tsx
  const navLinks = [
    { label: 'Home', href: '/', active: pathname === '/' },
    { label: 'Katalog', href: '/catalog', active: pathname.startsWith('/catalog') },
    { label: 'Jurnal', href: '/journal', active: pathname.startsWith('/journal') },
    { label: 'Bespoke', href: '/bespoke', active: pathname.startsWith('/bespoke') },
  ];
```
```tsx
        <div className="flex items-center gap-3 sm:gap-4">
          {showBackLink && (
            <Link
              href="/catalog"
              className="text-[var(--muted)] hover:text-[var(--ink)] transition-colors font-medium text-xs hidden sm:inline-block"
            >
              ← Katalog
            </Link>
          )}

          <ThemeSwitcher />

          <AdminNavButton />
```
**Replace with:**
- Import `useLanguage` (`t.common.nav`) and `LanguageSwitcher`.
- Read nav labels dynamically from `t.common.nav` (`Home / Beranda`, `Catalog / Katalog`, `Journal / Jurnal`, `Bespoke`), `← {t.common.nav.catalog}`, cart `aria-label` (`t.common.cartAria(total)`), mobile drawer strings (`t.common.nav.mobileMenuAria`, `t.common.cartLabel`, `t.common.itemsCount`, `← ${t.common.backToCatalog}`).
- Mount `<LanguageSwitcher />` + simple vertical separator + `<ThemeSwitcher />`:
  ```tsx
  <div className="flex items-center gap-2 sm:gap-2.5">
    <LanguageSwitcher />
    <span aria-hidden="true" className="h-4 w-px bg-[var(--line)] select-none" />
    <ThemeSwitcher />
  </div>
  ```
- Inside Mobile Drawer (lines 143–178): add a compact `<div className="flex items-center justify-between border-t border-[var(--line)] pt-3">` exposing `{t.common.languageLabel}` + `<LanguageSwitcher />`.

### Step 3.6 — Update `ThemeSwitcher.tsx`, `AdminNavButton.tsx`, `ApothecaryTicker.tsx`, `RecipientDetailsForm.tsx`
- **`ThemeSwitcher.tsx` (lines 36–38):** Replace hardcoded `"Beralih ke mode ..."` `aria-label` & `title` with `t.common.switchThemeTo(theme === 'light' ? 'Dark Noir' : 'Light Atelier')`.
- **`AdminNavButton.tsx` (lines 73–88):** Localize drawer `"FRG Backoffice"`, `"Admin ↗"`, and button `title` (`t.common.adminAccessTitle`).
- **`ApothecaryTicker.tsx` (lines 3–12):** Switch `'use client'`, localize `aria-label` (`t.common.tickerAria`) and ticker phrase (`t.common.tickerText` — English/Indonesian boutique announcement).
- **`RecipientDetailsForm.tsx` (lines 56–124):** Use `t.common.recipient` for `"Orderer Name" / "Nama Pemesan"`, `"Shipping Address" / "Alamat Pengiriman"`, `"Additional Notes (Optional)" / "Catatan Tambahan (Opsional)"` and localized placeholders.

### Step 3.7 — Update Pure Helpers (`note-story.ts`, `journal-utils.ts`, `recipient-store.ts`) & Unit Tests
- **`src/lib/note-story.ts` (lines 3–59):** Add `lang: AppLanguage = DEFAULT_LANGUAGE` to `getNoteStory(product, note, layer, lang = DEFAULT_LANGUAGE)`, with `FALLBACK_PARAGRAPHS: Record<AppLanguage, Record<NoteLayer, string>>` in `i18n/catalog.ts` (keeping `'en'` and `'id'` copy and omitting `displayName` key when absent so `assert.deepEqual` passes!).
- **`src/lib/journal-utils.ts` (lines 44–56):** Export `formatArticleDate(iso: string, lang: AppLanguage = DEFAULT_LANGUAGE): string` using `EN_MONTHS` (`'January'..'December'`) vs `ID_MONTHS` (`'Januari'..'Desember'`). Note also `readingTime` display helper `formatReadingTimeLabel(raw, lang)` cleanly mapping `"X min baca"` / `"X min"` for `'en'` (`"X min read"`) vs `'id'` (`"X min baca"`).
- **`src/lib/recipient-store.ts` (lines 40–59 & 164–170):** Add `lang: AppLanguage = DEFAULT_LANGUAGE` to `validateRecipientDetails(details, lang = DEFAULT_LANGUAGE)` pulling localized messages from `COMMON_DICTIONARY[lang].recipientErrors`; inside `useRecipientValidation(recipient)` call `const { lang } = useLanguage(); validateRecipientDetails(recipient, lang)`.
- **Phase 1 Unit Tests:** Create `tests/i18n.test.ts`, and update `tests/note-story.test.ts` (test default `'en'` + explicit `'id'` fallback prose), `tests/recipient.test.ts` (test default `'en'` + explicit `'id'` error strings), and `tests/journal.test.ts` (`formatArticleDate` `'en'` & `'id'`).

---

## 4. Phase 2–4 — Anchor Snippets & Implementation Contracts

### Phase 2 — Homepage & Storytelling (`src/lib/i18n/home.ts`, `/`, `src/components/home/*`)
1. **`VideoStoryHero.tsx` (currently `242` LOC — replace literals so file stays `< 235` LOC):**
   - Replace `PYRAMID_NOTES` (lines 8–12), Acts 1–3 copy (lines 147–215), `"Gulir untuk melanjutkan"` (line 225), `"Jeda video"` / `"Putar video"` (lines 232–234) cleanly with `const { t } = useLanguage();` (`t.home.hero.*`).
2. **`HighlightSlideStage.tsx` & `HighlightControls.tsx` (`ProductHighlightShowcase.tsx`):**
   - Keep `HIGHLIGHT_STORIES` (`src/lib/highlight-data.ts`) untouched as canonical structural metadata (`hl-1..hl-4`); inside `HighlightSlideStage.tsx` & `HighlightControls.tsx`, look up `t.home.highlights.stories[story.id]` for `chapterBadge`, `tagline`, `storyProse`, tab prefix (`Babak 0{n}` vs `Chapter 0{n}`), CTA (`Lihat produk` vs `View product`), and controls ARIA/titles (`Play` / `Pause`, `Previous` / `Next`).
3. **`BrandManifesto.tsx`, `OlfactoryGuideSection.tsx`, `EditorialTeasers.tsx`, `src/app/page.tsx`:**
   - Replace card labels & quotes inside `BrandManifesto.tsx` (lines 129–200) cleanly with `t.home.manifesto.*`.
   - Convert `OlfactoryGuideSection.tsx` & `EditorialTeasers.tsx` to `'use client'` using `useLanguage()` (keeping `await fetchLiveArticles()` RSC inside `src/app/page.tsx`!), translating section headings, fallback journal card (`OlfactoryGuideSection` / `EditorialTeasers`), category labels, and CTAs.
   - Replace `src/app/page.tsx` footer (lines 42–46) with `<SiteFooter />`.

### Phase 3 — Storefront Routes (`catalog.ts`, `bespoke.ts`, `journal-cart.ts`)
1. **`src/app/catalog/page.tsx` & `src/components/catalog/*`:**
   - Update `metadata` (`src/app/catalog/page.tsx` lines 8–11) to English (`Fragrance Catalog — FRG Parfume`), extract hero header (lines 28–43) to light client `<CatalogHeroHeader />` (`t.catalog.hero`) + `<SiteFooter />`, leaving `<Suspense><CatalogContent /></Suspense>` server-side.
   - Localize `CatalogViewer` (`lines 76–127`), `CatalogSearchBar` (`lines 17, 34, 42`), `GenderFilter` (`GENDER_TABS` lines 11–16 -> read labels from `t.common.genderFilter`), `FragranceNoteFilter` (`lines 35, 43, 50, 70–72`), and `ProductCard` (`lines 76–95`: localized gender, `[PO]` / `[Out of Stock]`, `From ` / `Mulai `, `View product` / `Lihat produk`).
2. **`src/app/products/[slug]/page.tsx` & `src/components/product/*`:**
   - Update `generateMetadata` fallback (lines 20–24 -> `'Fragrance Not Found — FRG Parfume'`); move localized breadcrumb (`Catalog / ...`, lines 67–75) + botanical eyebrow formatting into client `ProductDetailHeader` wrapper, and swap footer to `<SiteFooter />`.
   - Localize `ProductGallery` (`line 56`), `ProductNotesTable` (`line 48`: `"What are top, heart, and base?"` / `"Apa itu top, heart, and base?"`), `FragrancePyramidVisual`, `NoteStoryScrollytelling` (`lines 120–124, 169, 180` + pass `lang` to `getNoteStory(product, note, layer, lang)`), `NoteStoryStage` (`lines 8–12`: `Top notes` / `Heart notes` / `Base notes` vs ID), `VariantSelector` (`lines 22, 44, 49`), `ProductDetailClient` (`lines 60, 76, 84, 96, 124, 135, 148`), `WhatsAppOrderButton` (`lines 51, 77`), and `DirectOrderModal` (`lines 81, 84, 90, 107, 132, 148`).
3. **`src/app/bespoke/page.tsx` & `src/components/bespoke/*`:**
   - Update `metadata` (lines 9–13) to English; move hero lines 38–48 to thin client header (`t.bespoke.hero`) + `<SiteFooter />` while keeping async `getAllNotesWithUsage()` + `getAllBespokeVessels()` RSC intact.
   - Localize `BespokeStepperHeader` (`STEPS` lines 11–16 via `t.bespoke.steps`), `BespokeCoordinator` (lines 164–166 mobile toggle + preview caption; keep `<= 240` LOC), `VesselStep` (`VESSEL_DESCRIPTIONS` via `t.bespoke.vessel.descriptions[vessel.id]`, concentration labels, `"Out of Stock"` / `"Sedang Habis"`), `PyramidStep` (`TIER_CONFIG` lines 20–36 & dynamic CTA strings lines 61–95 via `t.bespoke.pyramid`; keep `<= 240` LOC), `PyramidNoteCard`, `HarmonizationStep` (`ACCORD_PRESET_OPTIONS` lines 15–39 + slider hints), `ReviewStep` (lines 42–100 packaging cards & receipt summary labels; keep `<= 240` LOC), and `LiveBottleMockup` (line 48 SVG `aria-label`).
4. **`src/app/journal/page.tsx`, `src/app/journal/[slug]/page.tsx`, `src/app/cart/page.tsx`, & `src/components/cart/*`:**
   - Standardize route `metadata` to English (`Olfactory Journal — FRG Parfume`, `Shopping Bag — FRG Parfume`); wrap `/journal` and `/journal/[slug]` visual markup in light `'use client'` view components so `formatArticleDate(article.publishedAt, lang)`, `formatReadingTimeLabel(article.readingTime, lang)`, categories, and navigation links react to `useLanguage()` while keeping server Supabase queries clean.
   - Localize `CartView`, `CartEmptyState`, `CartItemList`, and `CartSummaryCard` (`Bottle Count`, `Shipping Cost` -> `Confirmed via WA`, `Order All via WhatsApp`, `Empty Bag`).

### Phase 4 — Admin Backoffice Parity (`src/lib/i18n/admin.ts`, `/admin/*`, `src/components/admin/*`)
1. **`src/app/admin/layout.tsx` (Lines 19–44 & 52–54):**
   **Current:**
   ```tsx
            <span className="hidden sm:inline-block rounded-full bg-[var(--surface)] px-2.5 py-0.5 text-[11px] font-medium border border-[var(--line)] text-[var(--muted)]">
              Katalog &amp; Stok
            </span>
          </div>

          <div className="flex items-center gap-3 sm:gap-5 text-xs sm:text-sm">
            <ThemeSwitcher />

            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--muted)] hover:text-[var(--gold)] transition"
            >
              Lihat Etalase Publik ↗
            </Link>

            <form action={logoutAdminAction}>
              <button
                type="submit"
                className="rounded-lg border border-[var(--control-line)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink)]/85 transition hover:border-[var(--danger-border)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)] cursor-pointer"
              >
                Keluar
              </button>
            </form>
          </div>
   ```
   **Replace with:** Delegate header badge, `[ LanguageSwitcher ] | [ ThemeSwitcher ]`, `"View Public Store ↗"` / `"Lihat Etalase Publik ↗"`, `"Sign Out"` / `"Keluar"` form button (receiving `logoutAdminAction`), and footer (`lines 52–54`) cleanly to `<AdminHeaderControls logoutAction={logoutAdminAction} />` & `<AdminBadge />` / `<AdminFooter />` so `/admin/*` shares exact `frg_lang` state with Storefront!

2. **Admin Auth & Management Screens:**
   - Replace repeated `<h1>/<p>/Link` headers inside `/admin/page.tsx` (lines 44–60), `/admin/notes/page.tsx`, `/admin/vessels/page.tsx`, `/admin/journal/page.tsx`, `/admin/products/new|edit/page.tsx`, `/admin/journal/new|edit/page.tsx`, `/admin/login/page.tsx`, and `/admin/setup/page.tsx` cleanly using client `<AdminPageHeader />` / client auth header card reading `t.admin.*` while keeping Supabase server fetches & auth checks RSC.
   - Localize `AdminHeaderTabs.tsx` (`Fragrance Catalog`, `Fragrance Notes`, `Bespoke Vessels`, `Journal & Essays`), `LoginForm.tsx`, `SetupForm.tsx`, `CatalogTable.tsx` (gender map, delete confirm prompt, column titles), `QuickStockToggle.tsx` (`Ready`/`In Stock`, `PO`, `Habis`/`Out of Stock`, error alert), `ProductFormCoordinator.tsx` (`← Cancel & Back`, `Update Fragrance` / `Save New Fragrance`), `BasicInfoFields`, `FragrancePyramidFields.tsx` (replacing `LAYER_LABELS`, search placeholder, empty layer notice with `t.admin.productForm`, keeping `<= 245` LOC), `MasterNotePalette`, `MasterNoteChip`, `NoteStoryFields.tsx` (`Cerita aroma` -> `t.admin.noteStory.heading`, `Nama Tampilan Khusus (Opsional)` -> `t.admin.noteStory.customDisplayLabel`, `"Default: ${note}"` -> `${t.admin.noteStory.defaultPrefix}: ${note}`), `VariantManagerTable`, `ImageUploader`, `FragranceNoteTable`, `FragranceNoteModal`, `NoteBespokeFields`, `BespokeVesselManager`, `VesselRenameModal`, `JournalTable`, `JournalFormCoordinator.tsx` (`Save Changes` / `Publish Article`, keeping `<= 240` LOC), `JournalBasicInfoFields`, `JournalCoverImageField`, and `JournalContentEditorFields`.

---

## 5. Numbered Execution Order

Execute strictly in dependency order across all 5 phases:

1. **SSOT Locale Types:** Create `src/types/i18n.ts` (`AppLanguage = 'en' | 'id'`, `DEFAULT_LANGUAGE = 'en'`, `LANGUAGE_STORAGE_KEY = 'frg_lang'`) and re-export in `src/types/index.ts`.
2. **Modular Dictionaries & Context (`src/lib/i18n/*`):**
   - Create `src/lib/i18n/common.ts`, `home.ts`, `catalog.ts`, `bespoke.ts`, `journal-cart.ts`, and `admin.ts` (each `< 250` LOC; split `admin.ts` cleanly into `admin-catalog.ts` & `admin-ops.ts` if approaching `240` LOC).
   - Create `src/lib/i18n/index.ts` (`getDictionary`, `normalizeLanguage`) and `src/lib/i18n/context.tsx` (`LanguageProvider`, `useLanguage`, `storage` listener).
3. **Navbar Pill, Shared Chrome & Root Layout:**
   - Create `src/components/common/LanguageSwitcher.tsx` (`EN` / `ID` simple pill, no `Rp`, zero emojis) and `src/components/common/SiteFooter.tsx`.
   - Update `src/app/layout.tsx` (`lang="en"`, English default metadata, inline `frg_lang` `<script>`, `<LanguageProvider>`).
   - Update `Header.tsx` (`<LanguageSwitcher /> | <ThemeSwitcher />` + mobile drawer toggle), `ThemeSwitcher.tsx`, `AdminNavButton.tsx`, `ApothecaryTicker.tsx`, and `RecipientDetailsForm.tsx`.
4. **Pure Helpers & Phase 1 Unit Tests:**
   - Update `note-story.ts` (`getNoteStory(..., lang = DEFAULT_LANGUAGE)`), `journal-utils.ts` (`formatArticleDate(iso, lang = DEFAULT_LANGUAGE)` + `formatReadingTimeLabel`), and `recipient-store.ts` (`validateRecipientDetails(details, lang = DEFAULT_LANGUAGE)` + `useRecipientValidation`).
   - Add `tests/i18n.test.ts`; update `tests/note-story.test.ts`, `tests/recipient.test.ts`, and `tests/journal.test.ts` for both `'en'` and `'id'`.
   - **Gate 1:** `npx tsc --noEmit && node --experimental-strip-types --test tests/i18n.test.ts tests/note-story.test.ts tests/recipient.test.ts tests/journal.test.ts tests/whatsapp.test.ts`.
5. **Phase 2 — Homepage (`/`):**
   - Connect `VideoStoryHero.tsx`, `ProductHighlightShowcase.tsx`, `HighlightSlideStage.tsx`, `HighlightControls.tsx`, `BrandManifesto.tsx`, `OlfactoryGuideSection.tsx`, `EditorialTeasers.tsx`, and `src/app/page.tsx` (`<SiteFooter />`).
   - **Gate 2:** `npm run drift:check && npx tsc --noEmit`.
6. **Phase 3 — Catalog, PDP, Bespoke, Journal & Cart:**
   - Update `src/app/catalog/page.tsx` + `src/components/catalog/*`.
   - Update `src/app/products/[slug]/page.tsx` + `src/components/product/*`.
   - Update `src/app/bespoke/page.tsx` + `src/components/bespoke/*` (confirm `BespokeCoordinator`, `PyramidStep`, `ReviewStep <= 240` LOC).
   - Update `src/app/journal/page.tsx`, `src/app/journal/[slug]/page.tsx`, `src/app/cart/page.tsx`, and `src/components/cart/*`.
   - **Gate 3:** `npm run drift:check && npx tsc --noEmit`.
7. **Phase 4 — Admin Backoffice (`/admin/*`):**
   - Create `AdminHeaderControls.tsx` & `AdminPageHeader.tsx`; wire into `src/app/admin/layout.tsx` (`<LanguageSwitcher /> | <ThemeSwitcher />`), `AdminHeaderTabs.tsx`, and all `/admin/**/page.tsx` routes.
   - Localize `/admin/login` + `LoginForm`, `/admin/setup` + `SetupForm`, `CatalogTable`, `QuickStockToggle`, `src/components/admin/form/*` (`FragrancePyramidFields <= 245` LOC), `src/components/admin/notes/*`, `src/components/admin/vessels/*`, and `src/components/admin/journal/*` (`JournalFormCoordinator <= 240` LOC).
   - **Gate 4 (Full Verification):** `npm run drift:check && npm test && npm run build:check`.
8. **Phase 5 — Browser QA & Doc Sync:**
   - Visually inspect Storefront `/` & `/admin` (`[ EN ] | [ Theme ]` pill spacing in Light & Dark modes, mobile drawer, `EN` <-> `ID` switch preserving `/bespoke` & `/catalog` filter state, multi-tab `frg_lang` sync, unchanged WhatsApp order payload).
   - Update `docs/SESSION_STATE.md`, `CHANGELOG.md`, and mark Spec/Plan status complete.

---

## 6. Acceptance Criteria Checklist

- [ ] Default language on initial load is **English (`EN`)** with `<html lang="en">` and zero mixed Indonesian labels on storefront or admin UI chrome.
- [ ] Navbar pill renders strictly `EN` or `ID` (no `Rp` currency, zero emojis) separated by a crisp vertical `|` divider next to `<ThemeSwitcher />` inside both [Header.tsx](../../src/components/common/Header.tsx) and [src/app/admin/layout.tsx](../../src/app/admin/layout.tsx).
- [ ] Language state (`frg_lang` in `localStorage`) is shared live between public Storefront and Admin Backoffice tabs without page reload or breaking `/bespoke` / `/catalog` state.
- [ ] Scope A honored: **zero** SQL migrations or Postgres schema changes; live DB copy renders as authored, while built-in UI chrome, `HIGHLIGHT_STORIES`, `VesselStep` descriptions, fallback note prose, dates, and validation copy switch cleanly `EN` $\leftrightarrow$ `ID`.
- [ ] `src/lib/whatsapp.ts` and `tests/whatsapp.test.ts` remain untouched; buyer-typed checkout details pass verbatim.
- [ ] All files under `src/` stay `< 250` LOC and contain zero emojis (`npm run drift:check` -> `✅ No drift detected`).
- [ ] Full `npm test` (`0` fail) and `npm run build:check` (`0` errors with Next.js 16 `cacheComponents: true`) pass after final edits.
