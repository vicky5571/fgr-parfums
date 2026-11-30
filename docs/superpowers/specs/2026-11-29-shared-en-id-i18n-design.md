# Technical Specification: Shared EN/ID Localization Dictionary, Client Context (`fgr_lang`), and Pill Toggle Architecture

- **Status:** Implemented
- **Date:** 2026-11-29
- **Author:** Antigravity AI
- **Related ADR:** [ADR-0041: Shared EN/ID Localization Dictionary, Client Context (`fgr_lang`), and Pill Toggle Architecture](../../adr/0041-shared-en-id-i18n-dictionary-and-navbar-toggle.md)

---

## 1. Executive Summary

Under [ADR-0041](../../adr/0041-shared-en-id-i18n-dictionary-and-navbar-toggle.md), FGR Parfums replaces its mixed English/Indonesian/French copy with a unified, zero-dependency **`EN` (English, default) / `ID` (Bahasa Indonesia)** localization architecture shared seamlessly between the public Storefront (`/`, `/catalog`, `/products/[slug]`, `/bespoke`, `/journal`, `/cart`) and the Backoffice (`/admin/*`, including `/admin/login` and `/admin/setup`):

1. **SSOT Locale Contract & Client Context (`src/types/i18n.ts`, `src/lib/i18n/context.tsx`, `src/app/layout.tsx`):**
   - Defines `AppLanguage = 'en' | 'id'` (`DEFAULT_LANGUAGE = 'en'`, `LANGUAGE_STORAGE_KEY = 'fgr_lang'`).
   - Root layout defaults `<html lang="en">`, injects a tiny pre-paint inline `<script>` that sets `document.documentElement.lang` from `localStorage.getItem('fgr_lang')`, and mounts `<LanguageProvider>` cleanly around both public and `/admin/*` subtrees without reading dynamic `cookies()` in server layouts (preserving Next.js 16 `cacheComponents: true` & `partialPrefetching: true` per `ADR-0019`).
2. **Navbar Toggle Pill & Divider ([LanguageSwitcher.tsx](../../../src/components/common/LanguageSwitcher.tsx), [Header.tsx](../../../src/components/common/Header.tsx), [admin/layout.tsx](../../../src/app/admin/layout.tsx)):**
   - Renders a compact rounded pill displaying **`EN`** or **`ID`** cleanly (no `Rp` currency suffix, zero emojis) that toggles `'en' <-> 'id'` in one click, separated by an explicit vertical hairline divider (`|`) directly to the left of `<ThemeSwitcher />` on desktop headers (and a matching accessible language toggle row inside `Header.tsx`'s mobile drawer).
3. **Domain-Sliced Typed Dictionaries (`src/lib/i18n/`):**
   - Splits `EN` and `ID` message maps by domain slice (`common.ts`, `home.ts`, `catalog.ts`, `bespoke.ts`, `journal-cart.ts`, `admin.ts`, `index.ts`) so **every source file stays well below `250` LOC** (`scripts/drift-check.ts`).
4. **Scope A Boundaries & Pure Helper Compatibility:**
   - Zero Postgres schema migrations (`products`, `product_notes`, `journal_articles`, `fragrance_notes`, `bespoke_vessels` stay single-column as saved by admins).
   - Non-editable editorial constants (`HIGHLIGHT_STORIES`, `VesselStep` capacity descriptions), generic fallback stories (`getNoteStory`), date/reading-time formatters (`formatArticleDate`), status/gender badges, validation messages, and all UI chrome switch dynamically between `EN` and `ID`, while [whatsapp.ts](../../../src/lib/whatsapp.ts) retains its existing standardized template and verbatim buyer inputs untouched.

---

## 2. State Machine, Data Contracts & Architectural Invariants

### 2.1 SSOT Locale Contract (`src/types/i18n.ts` -> re-exported from `src/types/index.ts`)
```typescript
export const SUPPORTED_LANGUAGES = ['en', 'id'] as const;
export type AppLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export const DEFAULT_LANGUAGE: AppLanguage = 'en';
export const LANGUAGE_STORAGE_KEY = 'fgr_lang';
```
- `src/types/index.ts` stays strictly `< 250 LOC` (`237 -> 238` LOC via clean `export * from './i18n.ts'`).

### 2.2 State Machine & Synchronization (`src/lib/i18n/context.tsx`)
- **Valid States:** `'en'` (default) and `'id'`. Any corrupt, legacy, or unsupported value found in `localStorage` resets cleanly to `'en'`.
- **Initialization Lifecycle (Zero React 19 Hydration Mismatch under `cacheComponents: true`):**
  1. Server HTML always renders `'en'` (`<html lang="en">`) with `LanguageProvider` initial React state `'en'`.
  2. In `src/app/layout.tsx` `<head>`, an inline pre-paint script mirrors theme initialization (`fgr_theme`):
     ```js
     (function(){try{var l=localStorage.getItem('fgr_lang');if(l==='id'||l==='en'){document.documentElement.lang=l;}}catch(e){}})();
     ```
  3. Inside `LanguageProvider` `useEffect` on mount, read `localStorage.getItem('fgr_lang')`, normalize (`value === 'id' ? 'id' : 'en'`), set `mounted = true`, and apply `lang` state cleanly (`document.documentElement.lang = lang`).
  4. **Same-Origin Cross-Tab & Storefront/Admin Sync:** Register a `window.addEventListener('storage', ...)` listener for `key === 'fgr_lang'` so switching language in Storefront `/` updates an open `/admin/*` tab (and vice versa) immediately without reload.
- **Transitions:**
  - `setLanguage(next: AppLanguage)`: validates against `SUPPORTED_LANGUAGES`, updates React state immediately, updates `document.documentElement.lang = next`, writes `localStorage.setItem('fgr_lang', next)` inside `try/catch` (private/restricted browsing safe).
  - `toggleLanguage()`: transitions `'en' -> 'id'` and `'id' -> 'en'`.
- **Context Hook Contract:**
  - Export `LanguageProvider` and `useLanguage()` returning `{ lang: AppLanguage; mounted: boolean; setLanguage; toggleLanguage; t: I18nDictionary }` (falling back cleanly to default `'en'` dictionary if invoked in isolated unit tests or outside provider).

### 2.3 Modular Dictionary Layout (`src/lib/i18n/` — Every File `< 250` LOC)
To protect the non-negotiable `< 250 LOC` architectural gate (`scripts/drift-check.ts`), translations MUST live in typed domain modules rather than inline component ternaries or a single monolithic dictionary:
- `src/lib/i18n/common.ts` — Shared nav (`Home`, `Catalog`/`Katalog`, `Journal`/`Jurnal`, `Bespoke`), `AdminNavButton`, `ApothecaryTicker`, footer copyright, `ThemeSwitcher` & `LanguageSwitcher` ARIA/title labels, recipient validation/form strings (`RecipientDetailsForm`, `validateRecipientDetails`), `gender` labels (`Unisex / Men / Women` vs `Unisex / Pria / Wanita`), availability badges (`In Stock`, `Pre-Order`, `Out of Stock` vs `Ready`, `PO`, `Habis`).
- `src/lib/i18n/home.ts` — `VideoStoryHero` (all 3 acts, pyramid sample labels, scroll/play/pause controls), `HIGHLIGHT_TRANSLATIONS` keyed by `hl-1..hl-4` (`chapterBadge`, `tagline`, `storyProse`, `volumeLabel` prefix / action CTAs), `BrandManifesto`, `OlfactoryGuideSection`, `EditorialTeasers`.
- `src/lib/i18n/catalog.ts` — `/catalog` header, `CatalogSearchBar`, `GenderFilter`, `FragranceNoteFilter`, `ProductCard`, `/products/[slug]` header/breadcrumb/skeleton/botanical metadata labels, `ProductNotesTable`, `FragrancePyramidVisual`, `NoteStoryScrollytelling`, `NoteStoryStage`, `VariantSelector`, `ProductDetailClient`, `WhatsAppOrderButton`, `DirectOrderModal`, `getNoteStory()` fallback sentences.
- `src/lib/i18n/bespoke.ts` — `/bespoke` hero, `BespokeStepperHeader`, `VesselStep` (vessel descriptions keyed by `id: 1 | 2`), `PyramidStep`, `PyramidNoteCard`, `HarmonizationStep`, `ReviewStep`, `LiveBottleMockup` captions/ARIA labels.
- `src/lib/i18n/journal-cart.ts` — `/journal` archive & `/journal/[slug]` reader labels, journal categories (`PROVENANCE`, `OLFACTIVE_GUIDE`, `RITUAL`, `CRAFT`), `readingTime` formatter helper (`"4 min read"` vs `"4 menit baca"`), `MONTHS` in `en`/`id` for `formatArticleDate()`, `/cart` (`CartView`, `CartEmptyState`, `CartItemList`, `CartSummaryCard`).
- `src/lib/i18n/admin.ts` — `AdminLayout` header/footer, `AdminHeaderTabs`, `/admin/login` + `LoginForm`, `/admin/setup` + `SetupForm`, `/admin` product catalog table/stock toggle/product form slices, `/admin/notes` table & modals, `/admin/vessels` manager & rename modal, `/admin/journal` table & editor, client confirmation prompts & bilingual error code lookup.
- `src/lib/i18n/context.tsx` + `src/lib/i18n/index.ts` — Assembles `getDictionary(lang)` and provides React context cleanly (`< 120` LOC each).

---

## 3. UI Switcher, Server/Client Integration & Scope A Rules

### 3.1 Navbar Toggle Pill & Divider ([LanguageSwitcher.tsx](../../../src/components/common/LanguageSwitcher.tsx))
- **Visual Spec:**
  - Compact button matching `<ThemeSwitcher />` height (`h-8`), rounded pill (`rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 font-mono text-[11px] font-semibold tracking-wider text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer`), displaying strictly **`{lang.toUpperCase()}`** (`EN` or `ID`) — **no `Rp` suffix, no flag emojis**.
  - Accessible attributes: `aria-label` (switching hint in opposite or active copy), `title`.
  - Mount guard (`!mounted`): renders `<div className="h-8 w-[42px] rounded-full border border-[var(--line)] opacity-0" aria-hidden="true" />` matching `<ThemeSwitcher />` so header layout never shifts cleanly across SSR -> client mount.
- **Placement & `|` Separator:**
  - **Storefront ([Header.tsx](../../../src/components/common/Header.tsx)):** Inside desktop utility cluster right beside `<ThemeSwitcher />`:
    `<LanguageSwitcher />` $\rightarrow$ `<span aria-hidden="true" className="h-4 w-px bg-[var(--line)] select-none" />` (or exact `|` hairline separator styled visibly with `text-[var(--line)]` / `text-[var(--muted)]/50`) $\rightarrow$ `<ThemeSwitcher />` $\rightarrow$ `<AdminNavButton />` $\rightarrow$ `<Cart />`. Inside mobile drawer, render a crisp row showing `"Language"` / `"Bahasa"` with clickable `EN | ID` toggle state alongside drawer nav items.
  - **Backoffice ([src/app/admin/layout.tsx](../../../src/app/admin/layout.tsx)):** Mount a compact client header controls cluster wrapping `<LanguageSwitcher />` + `|` separator + `<ThemeSwitcher />`, translated `"View Public Store ↗"` / `"Lihat Etalase Publik ↗"` and `"Sign Out"` / `"Keluar"` inside the existing `<form action={logoutAdminAction}>`.

### 3.2 Handling Server Components Under `cacheComponents: true`
- Public `page.tsx` files (`/`, `/catalog`, `/products/[slug]`, `/journal`, `/journal/[slug]`, `/bespoke`, `/cart`) and admin `page.tsx` files remain Server Components for data fetching (`fetchLiveProducts()`, `fetchLiveArticles()`, `getAllBespokeVessels()`, `getAllNotesWithUsage()`).
- Rather than reading dynamic cookies in Server Components (which breaks `cacheComponents: true` static PPR guarantees):
  - Presentation subcomponents (`ApothecaryTicker`, `OlfactoryGuideSection`, `EditorialTeasers`, `ProductNotesTable`, `NoteStoryStage`, `CartEmptyState`, `AdminHeaderTabs`, plus compact client header/footer wrappers such as `SiteFooter` and `LocalizedPageHeader` / slice view wrappers) consume `useLanguage()` directly as thin `'use client'` leaves.
  - Next.js `metadata` / `generateMetadata()` in `src/app/layout.tsx` and route `page.tsx` files standardizes cleanly to **English (`en`)** static defaults (`FGR Parfums — Official Store`, `"Browse our artisanal fragrance catalog..."`), keeping metadata pure and cache-safe.

### 3.3 Pure Functions, Scope A Data Boundaries & WhatsApp Protection
- **`getNoteStory(product, note, layer, lang = 'en')` ([note-story.ts](../../../src/lib/note-story.ts)):** Resolves layer label and fallback `paragraph` in `lang` (`'en'` | `'id'`), preserving existing `tagline`/`paragraph` & `displayName` untouched if entered by admins.
- **`formatArticleDate(iso, lang = 'en')` ([journal-utils.ts](../../../src/lib/journal-utils.ts)):** Formats UTC date with `EN_MONTHS` (`February`, `March`, ...) or `ID_MONTHS` (`Februari`, `Maret`, ...).
- **`validateRecipientDetails(details, lang = 'en')` ([recipient-store.ts](../../../src/lib/recipient-store.ts)):** Validates name (`>= 2` chars) and address (`>= 10` chars) with localized `EN`/`ID` messages; `useRecipientValidation(recipient)` injects active `lang` from `useLanguage()` automatically.
- **`HIGHLIGHT_STORIES` vs. Dynamic DB Content (Scope A):**
  - `HIGHLIGHT_STORIES` (code constant in [highlight-data.ts](../../../src/lib/highlight-data.ts)) translates `chapterBadge`, `tagline`, `storyProse`, and volume label per `id` (`hl-1..hl-4`) cleanly via `i18n/home.ts`.
  - Dynamic Supabase CMS fields (`products.tagline/description`, `products.longevity/sillage`, `product_notes.story_tagline/story_paragraph/display_name`, `journal_articles` title/subtitle/excerpt/content/readingTime/author, `fragrance_notes.description`, `bespoke_vessels.subtitle`) render verbatim from Postgres/mock store — zero DB schema columns added (`ADR-0041` Scope A). Fixed code-level descriptions like `VesselStep`'s `VESSEL_DESCRIPTIONS[1 | 2]` switch via `i18n/bespoke.ts`.
- **WhatsApp Payload Untouched ([whatsapp.ts](../../../src/lib/whatsapp.ts)):** Zero edits to `generateWhatsAppOrderText`, `generateMultiItemWhatsAppOrderText`, `generateBespokeOrderText`, or `tests/whatsapp.test.ts`; WhatsApp checkout strings and buyer-typed inputs remain uniform and unchanged.

---

## 4. Failure & Recovery Modes

| Failure / Edge Scenario | Exact System & Operational Behavior |
| :--- | :--- |
| **`localStorage` blocked or corrupt `fgr_lang` value** | Pre-paint `<script>` and `LanguageProvider` catch exceptions / invalid values safely (`value !== 'id'`), falling back strictly to `'en'` (`DEFAULT_LANGUAGE`) with `<html lang="en">` intact. |
| **React 19 SSR Hydration & Next.js 16 `cacheComponents: true`** | SSR renders `'en'` HTML uniformly; `<LanguageSwitcher />` renders an invisible fixed-width placeholder (`opacity-0`) until `mounted` becomes `true`, guaranteeing zero hydration mismatch warnings and zero dynamic `cookies()` server bailout (`ADR-0019` invariant). |
| **Language toggled mid-Bespoke / Catalog / Cart flow** | Changing `lang` updates context state in-memory without calling `router.push` or reloading; active `/bespoke` formula state, `/catalog` URL `?q=` search & filters, recipient form drafts, and open modals remain uninterrupted. |
| **Storefront <-> Admin switch or multi-tab open** | Shared `fgr_lang` in `localStorage` + `window` `'storage'` listener keep `/` and `/admin/*` tabs synchronized automatically in both directions. |
| **Narrow mobile viewport wrapping in Storefront Header** | Tight utility spacing (`gap-2 sm:gap-3`) keeps `[ EN ] \| [ Theme ]` beside Cart & Menu icons on `>= 360px` screens without overlapping the brand mark; the mobile drawer also exposes an accessible `EN / ID` toggle control. |
| **Component / dictionary approaching `250` LOC cap** | Domain-sliced dictionaries (`src/lib/i18n/*.ts`) offload bilingual string tables cleanly from `VideoStoryHero` (`242`), `FragrancePyramidFields` (`243`), `ProductFormCoordinator` (`234`), `JournalFormCoordinator` (`237`), `BespokeCoordinator` (`236`), `PyramidStep` (`236`), and `ReviewStep` (`235`). |
| **Custom Supabase DB copy vs. toggled language (Scope A)** | Product descriptions, note stories, bespoke vessel subtitles, and journal essays rendered from Postgres remain readable in their authored text while all surrounding UI labels, status pills, units, and fallback sentences switch `EN` $\leftrightarrow$ `ID`. |

---

## 5. Acceptance Criteria & Verification Checklist

- [x] **Default & Persistence:** First visit loads **English (`en`)** (`<html lang="en">`), pill renders `EN`, and all storefront & admin screens read consistently in English (zero lingering mixed Indonesian UI chrome).
- [x] **Toggle Pill & Visual Spec:** `<LanguageSwitcher />` renders a simple `EN` / `ID` pill (no `Rp`, zero emojis) beside a crisp vertical `|` separator next to `<ThemeSwitcher />` inside both [Header.tsx](../../../src/components/common/Header.tsx) and [admin/layout.tsx](../../../src/app/admin/layout.tsx).
- [x] **Full Storefront Parity:** Switching `EN` $\leftrightarrow$ `ID` cleanly updates `/`, `/catalog`, `/products/[slug]`, `/journal`, `/journal/[slug]`, `/bespoke`, `/cart`, modals (`DirectOrderModal`), recipient validation errors (`useRecipientValidation`), `formatArticleDate()`, and `getNoteStory()` fallback copy without resetting in-page state.
- [x] **Full Admin Parity:** Switching `EN` $\leftrightarrow$ `ID` cleanly updates `AdminLayout`, `AdminHeaderTabs`, `/admin/login`, `/admin/setup`, tables/badges (`In Stock` / `Ready`, `Pre-Order` / `PO`, `Out of Stock` / `Habis`), modals (`FragranceNoteModal`, `VesselRenameModal`), and product/journal/note form labels, and stays synced with Storefront tabs via `fgr_lang`.
- [x] **WhatsApp Order Template Intact:** [whatsapp.ts](../../../src/lib/whatsapp.ts) and all `tests/whatsapp.test.ts` assertions remain unmodified; customer-entered recipient fields pass verbatim.
- [x] **Architecture & Verification Gates:**
  - Zero files under `src/` exceed `250` LOC and zero emojis exist (`npm run drift:check` -> `✅ No drift detected`).
  - `npm test` (`0` failures, including explicit `'en'` & `'id'` unit tests for `i18n`, `note-story`, `journal`, and `recipient`).
  - `npm run build:check` (`tsc --noEmit && next build`, `0` errors with Next.js 16 `cacheComponents: true` & `partialPrefetching: true`).
