# ADR-0041: Shared EN/ID Localization Dictionary, Client Context (`fgr_lang`), and Pill Toggle Architecture

- **Status:** Accepted
- **Date:** 2026-11-29
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0002, ADR-0003, ADR-0014, ADR-0016, ADR-0019, ADR-0024, ADR-0025, ADR-0027, ADR-0034, ADR-0036, ADR-0037, ADR-0038, ADR-0040

---

## 1. Context & Business Problem

Across FGR Parfums, customer-facing and backoffice UI copy is currently hardcoded in an inconsistent mix of English, Indonesian, and French perfumery terms—often inside the same component or screen:
1. **Navigation & Storefront Copy Drift:** [Header.tsx](../../src/components/common/Header.tsx) places English `"Home"` beside Indonesian `"Katalog"`, `"Jurnal"`, and `"Keranjang Belanja"`; [VideoStoryHero.tsx](../../src/components/home/VideoStoryHero.tsx) (`242` LOC) and [BrandManifesto.tsx](../../src/components/home/BrandManifesto.tsx) (`210` LOC) mix `"Memory Line 01"`, `"Top/Heart/Base"`, `"BOTANICAL ORIGIN"`, and `"72-Hour Aging"` directly with Indonesian narrative prose; [ProductCard.tsx](../../src/components/catalog/ProductCard.tsx) mixes `"Eau de Parfum · MEN"` with `"Mulai Rp..."` and `"Lihat produk"`.
2. **Backoffice Copy Drift (`/admin/*`):** [AdminLayout](../../src/app/admin/layout.tsx) (`57` LOC) renders `"FGR Parfums Backoffice Management System © 2026"` alongside `"Katalog & Stok"`, `"Lihat Etalase Publik ↗"`, and `"Keluar"`, while tables and modals mix `"Ready"`/`"PO"` with `"Habis"` and Indonesian form labels.
3. **Hardcoded Pure Helper Output:** [journal-utils.ts](../../src/lib/journal-utils.ts) (`formatArticleDate()` with hardcoded `MONTHS`) and [note-story.ts](../../src/lib/note-story.ts) (`FALLBACK_PARAGRAPH`) return strictly Indonesian strings, and metadata exports default globally to Indonesian.

### Business Requirements & Operational Constraints
- **Language Options & Default:** Support exact 2-option localization (`EN` = English as **default**, `ID` = Bahasa Indonesia), eliminating unplanned language mixing.
- **Navbar Switcher Design:** Display the active language (`EN` or `ID`, with **no currency suffix** like `Rp`) inside a simple rounded pill, separated by a simple vertical `|` divider cleanly beside `<ThemeSwitcher />`—shared identically between public Storefront (`Header.tsx`) and Backoffice (`src/app/admin/layout.tsx`, echoing `ADR-0036`).
- **Scope A — Zero Database Schema Changes:** Avoid adding `_en` translation columns or dual-language form tabs across `products`, `product_notes`, `journal_articles`, `fragrance_notes`, and `bespoke_vessels`. Static chrome, built-in editorial copy, mock fixtures (`MOCK_PRODUCTS`, `MOCK_JOURNAL_ARTICLES`, `HIGHLIGHT_STORIES`), date/unit labels, and fallback prose switch `EN` ↔ `ID`; live Supabase CMS rows display as authored.
- **WhatsApp CS Order Template Integrity ([whatsapp.ts](../../src/lib/whatsapp.ts)):** Keep existing WhatsApp order formatting uniform for Operations/CS (`business-context.md`, `architecture-system-invariants.md` §2.4) and preserve buyer-typed `RecipientDetails` (`customerName`, `shippingAddress`, `notes`) verbatim without automatic translation or alteration.
- **Technical Invariants:** Must respect `Next.js 16.4.6` (`cacheComponents: true` & `partialPrefetching: true` in [next.config.ts](../../next.config.ts)), `ADR-0019` static storefront shell preservation, zero external runtime npm packages (`package.json`), zero emojis (`ADR-0014`), and the strict **`< 250 LOC` per file limit** (`scripts/drift-check.ts`; critical files sit at `234`–`243` LOC).

---

## 2. Options Considered

### Option 1: Zero-Dependency Modular Dictionary (`src/lib/i18n/`) + React `LanguageProvider` (`fgr_lang` in `localStorage`) (Chosen)
- **Mechanism:** Keep all routes unprefixed (`/`, `/catalog`, `/products/[slug]`, `/bespoke`, `/journal`, `/cart`, `/admin/*`). Author strictly typed `EN`/`ID` dictionaries split into domain modules under `src/lib/i18n/` (`< 250 LOC` each) paired with a React Context `LanguageProvider` mounted in root [src/app/layout.tsx](../../src/app/layout.tsx), persisting `'en' | 'id'` (default `'en'`) under `localStorage` key `fgr_lang` alongside an inline `<head>` pre-paint script updating `document.documentElement.lang`.
- **Navbar Toggle UI:** Mount `<LanguageSwitcher />` (a simple rounded pill showing active `"EN"` or `"ID"` without currency, switching `EN` $\leftrightarrow$ `ID` in 1 click) + vertical `|` separator directly beside `<ThemeSwitcher />` inside both [Header.tsx](../../src/components/common/Header.tsx) and [src/app/admin/layout.tsx](../../src/app/admin/layout.tsx).
- **Pros:** Zero external npm packages; zero disruption to `next.config.ts` (`cacheComponents: true`, `partialPrefetching: true`) and `ADR-0019` static storefront shells; instant in-session toggle without losing `/bespoke` wizard progress, `/catalog` filters, or open modal state; keeps complex coordinators strictly `< 250 LOC`.
- **Cons:** SSR emits default English (`en`) HTML before client hydration switches copy for returning Indonesian (`id`) visitors (brief ~1-frame initial swap on hard load); static `<Metadata>` HTML stays English-default at build time; Server Components containing translatable UI copy must delegate display text to compact client text/view leaves.

### Option 2: URL Locale Path-Prefix Routing (`/[locale]/...` via `src/middleware.ts`)
- **Mechanism:** Prefix all storefront (and optionally admin) routes under `src/app/[locale]/...` (`/en/catalog`, `/id/catalog`) with `middleware.ts` redirect/rewrite based on cookie/`Accept-Language` and `generateStaticParams` for `'en'` and `'id'`.
- **Pros:** Zero initial swap on reload for both languages, distinct URLs, and localized server `generateMetadata` `<title>` / `<meta description>` per locale while keeping static generation.
- **Cons:** High blast radius across every route directory, every `<Link href>`, active-tab checks (`pathname.startsWith`), Server Action `revalidatePath()` calls (`catalog.ts`, `journal.ts`, `notes.ts`, `bespoke-vessels.ts`), and `src/middleware.ts` admin auth matcher; toggling language triggers navigation that interrupts active client form/wizard state.

### Option 3: External `next-intl` Runtime + Dynamic `cookies()` Server Locale Resolution
- **Mechanism:** Install `next-intl` and read `fgr_lang` cookies inside Server Layouts/Pages under `<Suspense>`.
- **Pros:** Built-in ICU message formatting helpers and cookie-driven SSR parity without URL prefixes.
- **Cons:** Adds third-party npm dependencies (breaking the repo's zero-dep discipline across `ADR-0013`–`ADR-0022`) and forces request-time `cookies()` lookups inside public storefront trees, degrading edge static/PPR caching under `Next.js 16 cacheComponents: true` (`ADR-0019` violation).

---

## 3. Deep Trade-Off Matrix

| Evaluation Dimension | Option 1: Zero-Dep Modular Dict + `LanguageProvider` (Chosen) | Option 2: `/[locale]/...` URL Routing | Option 3: `next-intl` + Server `cookies()` |
| :--- | :--- | :--- | :--- |
| **Business & Operational Continuity** | **Highest** — Existing shared links, QR codes, WA checkout flow, and active `/bespoke` form state never reset on switch; Scope A needs 0 SQL changes | High UX if bookmarked by locale, high migration blast radius across routes/auth middleware | Moderate UX; breaks static/PPR edge caching per visitor request |
| **Engineering Cost & `< 250 LOC` Compliance** | **Lowest bloat** — Domain-sliced `src/lib/i18n/*` offloads inline strings out of `234`–`243` LOC coordinators | Highest refactor surface (`app/**`, all `<Link>`, `middleware.ts`, `revalidatePath`) | Moderate refactor + external dependency maintenance |
| **Data Integrity, Caching & Performance** | **Strong** — Full `cacheComponents: true` / PPR static preservation (`ADR-0019`); zero React hydration mismatches via default `'en'` SSR | Strong static caching across 2x route builds; requires keeping every action link locale-aware | Loses anonymous static edge caching due to per-request `cookies()` reads |

---

## 4. Decision & Architectural Contracts

We adopt **Option 1: Zero-Dependency Modular Dictionary (`src/lib/i18n/`) + React `LanguageProvider` (`fgr_lang` in `localStorage`)**.

1. **SSOT Types, Default & Pre-Paint Hydration Guard (`src/types/i18n.ts`, `src/app/layout.tsx`):**
   - Define `export const SUPPORTED_LANGUAGES = ['en', 'id'] as const; export type AppLanguage = (typeof SUPPORTED_LANGUAGES)[number];` in a dedicated types slice (`src/types/i18n.ts`) re-exported from [src/types/index.ts](../../src/types/index.ts), keeping `src/types/index.ts` strictly `< 250 LOC` (`237 -> 238`).
   - Root [src/app/layout.tsx](../../src/app/layout.tsx) defaults `<html lang="en">` cleanly for zero-mismatch English SSR, mounts a pre-paint `<script>` syncing `document.documentElement.lang` from `localStorage.getItem('fgr_lang')` (`'en' | 'id'`, default `'en'`), and wraps `{children}` inside `<LanguageProvider>`.
2. **Unified Toggle UI (`src/components/common/LanguageSwitcher.tsx`):**
   - Renders a compact rounded pill button showing active **`EN`** or **`ID`** cleanly without currency labels (zero emojis per `ADR-0014` & `drift-check.ts`), toggling between `'en'` and `'id'` in one click (matching `ThemeSwitcher` interaction simplicity) alongside an SSR `mounted` geometry placeholder (`opacity-0`) to eliminate hydration drift.
   - Mounted directly beside `<ThemeSwitcher />` separated by an explicit hairline vertical `|` separator inside **both** [Header.tsx](../../src/components/common/Header.tsx) (desktop utility cluster + clean row inside mobile drawer) and [src/app/admin/layout.tsx](../../src/app/admin/layout.tsx) — sharing the single `fgr_lang` preference cleanly across Storefront and Backoffice (`ADR-0036` symmetry).
3. **Domain-Sliced Dictionary Structure (`src/lib/i18n/`):**
   - Organize translation strings and resolvers cleanly under `src/lib/i18n/` per domain slice (`common.ts`, `home.ts`, `catalog.ts`, `bespoke.ts`, `journal-cart.ts`, `admin.ts`, `index.ts`) so **every single module remains comfortably `< 250 LOC`**, reusable inside React client components (`useTranslation()`) and pure helper functions (`locale: AppLanguage = 'en'`).
4. **Scope A Boundaries (Zero DB Schema Migration & WhatsApp CS Protection):**
   - **Database Untouched:** No `_en` columns or dual-language form fields are added to `products`, `product_notes`, `journal_articles`, `fragrance_notes`, or `bespoke_vessels`. Admin-authored database copy displays verbatim as saved; **seed/mock data fixtures (`MOCK_PRODUCTS`, `MOCK_JOURNAL_ARTICLES`, `HIGHLIGHT_STORIES`)**, pure helper units (`formatArticleDate(iso, lang)` in [journal-utils.ts](../../src/lib/journal-utils.ts), fallback `getNoteStory()` in [note-story.ts](../../src/lib/note-story.ts), status/gender badges), and all UI chrome localize cleanly across `EN` / `ID`.
   - **WhatsApp Order Template Untouched ([whatsapp.ts](../../src/lib/whatsapp.ts)):** Retain existing standardized WhatsApp message formatting and leave customer-typed inputs (`customerName`, `shippingAddress`, `notes`) completely unaltered.

---

## 5. Consequences & Accepted Technical Debt

### Positive
- Eliminates inconsistent mixed-language labels across all storefront pages, pure helpers, and the admin dashboard under one consistent **`EN` (default) / `ID`** switcher.
- Zero external npm dependencies, zero database schema changes, zero `cacheComponents` / PPR caching degradation (`next.config.ts`), and uninterrupted `/bespoke` wizard & `/catalog` filter continuity when toggling.
- Keeps existing tight components (`VideoStoryHero.tsx` `242` LOC, `FragrancePyramidFields.tsx` `243` LOC, `ProductFormCoordinator.tsx` `234` LOC, `JournalFormCoordinator.tsx` `237` LOC, `BespokeCoordinator.tsx` `236` LOC, `ReviewStep.tsx` `235` LOC) strictly `< 250 LOC` by moving bilingual string maps into external `src/lib/i18n/*` files.

### Accepted Negative Consequences / Technical Debt
- Returning visitors whose saved `fgr_lang` is `'id'` render default English (`en`) HTML during initial SSR paint and switch cleanly to Indonesian immediately upon React client mount (~1 frame swap on hard page reloads).
- Server-rendered SEO `<Metadata>` (`title`, `description`) uses the default English strings rather than dynamic per-request localized HTML tags.
- Under Scope A, live database rows already saved in Postgres in Indonesian (such as custom product descriptions, custom note stories, or admin journal posts) continue displaying in their authored language regardless of toggle until edited by admins or a future bilingual DB migration (Scope B) is commissioned.
