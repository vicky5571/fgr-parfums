# Specification: Unified Backoffice `HOMEPAGE` Tab Navigation (`/admin/hero`, `/admin/highlights`, `/admin/guide`)

- **Date:** 2026-12-02
- **Status:** Implemented & Verified
- **ADR:** [ADR-0057](../../adr/0057-unified-backoffice-homepage-navigation.md)
- **Supersedes Navigation Of:** [2026-12-02-olfactory-guide-admin-curation-design.md](2026-12-02-olfactory-guide-admin-curation-design.md)
- **Specs Directory:** [README.md](README.md)

---

## 1. Executive Summary, Scope & Information Architecture

### 1.1 Executive Summary
Consolidate the backoffice top navigation bar (`AdminHeaderTabs.tsx`) from **7 tabs to 6 tabs** by unifying `HOMEPAGE HERO`, `HIGHLIGHTS`, and the `Olfactory Guide` studio under one **`HOMEPAGE`** top-level menu (`Hero Narrative`, `Highlights`, `Olfactory Guide`). Relocate the active Guide curation page from `/admin/journal/guide` to `/admin/guide`, leave a Next.js redirect at `/admin/journal/guide`, retire `JournalSubNav` from `/admin/journal`, and preserve clickable cross-domain dependency badges (`Slot 01..04` in `CatalogTable` and `Guide 01..03` / `Draft` in `JournalTable`).

### 1.2 In Scope
1. **Top-Level Navigation (`AdminHeaderTabs.tsx`, `admin-types.ts`, `admin-catalog.ts`):**
   - Consolidate `tabs.hero` and `tabs.highlights` into `tabs.homepage` (`EN: 'Homepage'` | `ID: 'Beranda'`) + add `homepageSubNav` labels (`EN: { hero: 'Hero Narrative', highlights: 'Highlights', guide: 'Olfactory Guide' }` | `ID: { hero: 'Narasi Hero', highlights: 'Sorotan Koleksi', guide: 'Panduan Olfaktori' }`).
   - Total top-level tabs in `AdminHeaderTabs.tsx`: **6** (`catalog` -> `/admin`, `notes` -> `/admin/notes`, `vessels` -> `/admin/vessels`, `journal` -> `/admin/journal`, `homepage` -> `/admin/hero`, `users` -> `/admin/users`).
   - `isHomepage = pathname.startsWith('/admin/hero') || pathname.startsWith('/admin/highlights') || pathname.startsWith('/admin/guide')`.
2. **Shared Section Sub-Navigation (`src/components/admin/HomepageSubNav.tsx`):**
   - Accepts `{ active: 'hero' | 'highlights' | 'guide' }`.
   - Rendered on `src/app/admin/hero/page.tsx`, `src/app/admin/highlights/page.tsx`, and `src/app/admin/guide/page.tsx` **directly beneath `<AdminHeaderTabs />` and above `<AdminPageHeader />`** using a compact bordered underline/pill strip visually distinct from the inner `Act 01..03` and `Slot 01..04` step pills.
3. **Guide Route Relocation & Legacy Redirect:**
   - Move `AdminOlfactoryGuideContent` / `AdminGuidePage` into `src/app/admin/guide/page.tsx`.
   - Replace `src/app/admin/journal/guide/page.tsx` with a 5-line Next.js server redirect (`redirect('/admin/guide')` from `next/navigation`) so old links/bookmarks never 404.
4. **Journal Cleanup & Cross-Link Sync:**
   - Remove `<JournalSubNav />` from `src/app/admin/journal/page.tsx`, delete `src/components/admin/journal/JournalSubNav.tsx`, and remove unused `subNavAll`/`subNavGuide` keys from `src/lib/i18n/admin-journal.ts` & `src/lib/i18n/admin-ops-types.ts`.
   - Update `href` -> `/admin/guide` in `OlfactoryGuideSection.tsx` and `JournalTable.tsx`.
   - Update `revalidatePath` calls in `src/actions/guide.ts` and `src/actions/journal.ts` from `/admin/journal/guide` -> `/admin/guide`.
5. **Automated Verification Alignment:**
   - Update `tests/i18n.test.ts` and `tests/guide.test.ts` to assert the 6-tab structure, `HOMEPAGE` EN/ID labels, `homepageSubNav` EN/ID labels, `OlfactoryGuideSection` quick-edit `href="/admin/guide"`, and `/admin/journal/guide` redirect contract.

### 1.3 Explicit Non-Goals
- **No Database / SQL / RLS / Seed Changes:** `public.olfactory_guide_settings`, `public.highlight_slots`, `public.hero_acts`, and all Supabase migrations stay untouched.
- **No Route Changes for Hero or Highlights:** `/admin/hero` (`?act=1..3`) and `/admin/highlights` (`?slot=1..4`) URLs stay unchanged.
- **No File Move Churn for Inner Guide Components:** `OlfactoryGuideEditorClient.tsx`, `GuideIntroFieldsPanel.tsx`, and `GuideSlotsPanel.tsx` remain in `src/components/admin/journal/`.

---

## 2. Navigation State Machine, Contracts & Component Topology

### 2.1 Active Route Matrix (`AdminHeaderTabs` + `HomepageSubNav`)

| Active Route Pattern | Active Top Tab (`AdminHeaderTabs`, 6 Total) | `HomepageSubNav` Rendered? | Active Sub-Tab (`HomepageSubNav`) |
| :--- | :--- | :--- | :--- |
| `/admin`, `/admin/products/*` | `catalog` (`Fragrance Catalog` / `Katalog Wewangian`) | No | — |
| `/admin/notes` | `notes` (`Fragrance Notes` / `Catatan Aroma`) | No | — |
| `/admin/vessels` | `vessels` (`Bespoke Vessels` / `Bejana Bespoke`) | No | — |
| `/admin/journal`, `/admin/journal/new`, `/admin/journal/[id]/edit` | `journal` (`Journal` / `Jurnal`) | No (`JournalSubNav` removed) | — |
| `/admin/hero` (`?act=1..3`) | `homepage` (`Homepage` / `Beranda`) | Yes (above `<AdminPageHeader />`) | `hero` (`Hero Narrative` / `Narasi Hero`) |
| `/admin/highlights` (`?slot=1..4`) | `homepage` (`Homepage` / `Beranda`) | Yes (above `<AdminPageHeader />`) | `highlights` (`Highlights` / `Sorotan Koleksi`) |
| `/admin/guide` | `homepage` (`Homepage` / `Beranda`) | Yes (above `<AdminPageHeader />`) | `guide` (`Olfactory Guide` / `Panduan Olfaktori`) |
| `/admin/journal/guide` | Server `redirect('/admin/guide')` | Immediate redirect to `/admin/guide` | `guide` |
| `/admin/users` | `users` (`Users` / `Pengguna`) | No | — |

### 2.2 Component & Type Contracts

1. **`src/lib/i18n/admin-types.ts` (`AdminMessages['header']`):**
   - Replace `tabs: { ..., hero: string; highlights: string; }` with:
     ```ts
     tabs: {
       catalog: string;
       notes: string;
       vessels: string;
       journal: string;
       homepage: string;
       users: string;
     };
     homepageSubNav: {
       hero: string;
       highlights: string;
       guide: string;
     };
     ```
   - Retain `pages.journalGuide` unchanged in `AdminPageSection` & `admin-pages.ts` so its page heading (`Homepage Olfactory Guide` / `Panduan Olfaktori Beranda`) and existing i18n contracts remain intact without unnecessary symbol rename churn.
   - Remove deprecated `subNavAll` and `subNavGuide` from `AdminOpsMessages['journal']` (`admin-ops-types.ts`) and `ADMIN_JOURNAL_DICTIONARY` (`admin-journal.ts`).
2. **`src/components/admin/AdminHeaderTabs.tsx` (`<= 55` LOC):**
   - Exact 6-item `tabs` array:
     - `catalog` -> `/admin` (`isCatalog`)
     - `notes` -> `/admin/notes` (`isNotes`)
     - `vessels` -> `/admin/vessels` (`isVessels`)
     - `journal` -> `/admin/journal` (`isJournal`)
     - `homepage` -> `/admin/hero` (`isHomepage = pathname.startsWith('/admin/hero') || pathname.startsWith('/admin/highlights') || pathname.startsWith('/admin/guide')`)
     - `users` -> `/admin/users` (`isUsers`)
3. **`src/components/admin/HomepageSubNav.tsx` (New, `<= 45` LOC):**
   - `'use client'` component accepting `{ active: 'hero' | 'highlights' | 'guide' }`.
   - Reads `t.admin.header.homepageSubNav` from `useLanguage()`.
   - Uses a sleek horizontal bottom-border tab bar (`border-b border-[var(--line)] flex flex-wrap gap-6`) matching FGR atelier aesthetics, placing `aria-current="page"` and an active accent underline on the active section (`Hero Narrative` -> `/admin/hero`, `Highlights` -> `/admin/highlights`, `Olfactory Guide` -> `/admin/guide`).
   - Distinct visually from the rounded-full pill controls (`Act 01..03`, `Slot 01..04`) rendered inside editor panels below `<AdminPageHeader />`.
4. **Layout Order Inside `/admin/{hero,highlights,guide}/page.tsx`:**
   ```tsx
   <div className="flex flex-col gap-6">
     <AdminHeaderTabs />
     <HomepageSubNav active="hero" /> {/* or "highlights" | "guide" */}
     <AdminPageHeader section="hero" />
     <Suspense fallback={...}>...</Suspense>
   </div>
   ```

---

## 3. Redirects, Cross-Domain Links & Cache Sync

1. **Legacy URL Continuity (`src/app/admin/journal/guide/page.tsx`):**
   - Replace full page implementation with:
     ```tsx
     import { redirect } from 'next/navigation';

     export default function LegacyJournalGuideRedirectPage() {
       redirect('/admin/guide');
     }
     ```
2. **Cross-Domain Quick-Edit & Dependency Badges:**
   - `src/components/home/OlfactoryGuideSection.tsx` line 78: update `<AdminQuickEditButton href="/admin/guide" ... />`.
   - `src/components/admin/journal/JournalTable.tsx` line 107: update badge `<Link href="/admin/guide">` so `Guide 01..03` / `Guide 0X · Hidden (Draft)` pills jump directly to `/admin/guide`.
   - Keep `CatalogTable.tsx` (`Slot 01..04` -> `/admin/highlights?slot=N`), `BasicInfoFields.tsx` (`/admin/highlights`), `HighlightSlideStage.tsx`, and `HeroStoryActs.tsx` (`?act=1..3`) completely unchanged.
3. **Cache Revalidation:**
   - `src/actions/guide.ts`: keep `updateTag('olfactory-guide')`, `revalidatePath('/')`, `revalidatePath('/admin/journal')`, and update `/admin/journal/guide` -> `revalidatePath('/admin/guide')`.
   - `src/actions/journal.ts`: update `revalidatePath('/admin/journal/guide')` -> `revalidatePath('/admin/guide')` inside `revalidateAllJournalPaths()`.

---

## 4. Acceptance Criteria & Verification Matrix

- [x] `AdminHeaderTabs.tsx` renders exactly **6** top-level tabs (`FRAGRANCE CATALOG`, `FRAGRANCE NOTES`, `BESPOKE VESSELS`, `JOURNAL`, `HOMEPAGE`, `USERS`); active highlight on `HOMEPAGE` works cleanly on `/admin/hero`, `/admin/highlights`, and `/admin/guide`.
- [x] `HomepageSubNav.tsx` renders above `<AdminPageHeader />` on `/admin/hero`, `/admin/highlights`, and `/admin/guide` with distinct underline styling and full EN/ID localization.
- [x] `/admin/guide` loads and saves `public.olfactory_guide_settings` identically to prior `/admin/journal/guide`; `/admin/journal/guide` redirects seamlessly to `/admin/guide`.
- [x] `/admin/journal` renders without `JournalSubNav`, while `JournalTable.tsx` retains `Guide 01..03` / `Draft` warning badges linking to `/admin/guide` and delete confirmations warn about pinned slots.
- [x] Storefront `OlfactoryGuideSection` quick-edit pencil links to `/admin/guide`; Hero & Highlights quick-edit buttons and `tests/product-edit-button.test.ts` remain 100% green.
- [x] `tests/guide.test.ts` and `tests/i18n.test.ts` updated cleanly; `npm run drift:check`, `npm test`, and `npm run build:check` pass with 0 failures and all files `<= 250` LOC.
