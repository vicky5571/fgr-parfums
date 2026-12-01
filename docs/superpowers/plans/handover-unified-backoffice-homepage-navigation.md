# Handover: Unified Backoffice `HOMEPAGE` Tab Navigation (`/admin/hero`, `/admin/highlights`, `/admin/guide`)

- **Status:** Executed & Verified (`ADR-0057` Complete)
- **Date:** 2026-12-02
- **ADR:** [docs/adr/0057-unified-backoffice-homepage-navigation.md](../../adr/0057-unified-backoffice-homepage-navigation.md)
- **Spec:** [docs/superpowers/specs/2026-12-02-unified-backoffice-homepage-navigation-design.md](../specs/2026-12-02-unified-backoffice-homepage-navigation-design.md)
- **Plan:** [docs/superpowers/plans/2026-12-02-unified-backoffice-homepage-navigation.md](2026-12-02-unified-backoffice-homepage-navigation.md)
- **Refs:** ADR-0047, ADR-0052, ADR-0054, ADR-0055, ADR-0056, ADR-0057

---

## 1. File Paths, Purpose & Explicit Do-Not-Touch List

### Target Files by Execution Order
1. `src/lib/i18n/admin-types.ts` *(Modify)* — Consolidate `AdminMessages['header']['tabs']` to 6 keys + add `homepageSubNav` type.
2. `src/lib/i18n/admin-catalog.ts` *(Modify)* — Add EN/ID `tabs.homepage` (`'Homepage'` / `'Beranda'`) & `homepageSubNav` labels.
3. `src/lib/i18n/admin-ops-types.ts` & `src/lib/i18n/admin-journal.ts` *(Modify)* — Remove deprecated `subNavAll` & `subNavGuide` keys.
4. `src/components/admin/AdminHeaderTabs.tsx` *(Modify)* — Render 6 tabs (`isHomepage` matching `/admin/hero`, `/admin/highlights`, `/admin/guide`).
5. `src/components/admin/HomepageSubNav.tsx` *(Create)* — Underline-styled homepage section switcher (`Hero Narrative` | `Highlights` | `Olfactory Guide`).
6. `src/app/admin/guide/page.tsx` *(Create)* & `src/app/admin/journal/guide/page.tsx` *(Replace)* — Host Guide studio at `/admin/guide`; keep legacy `redirect('/admin/guide')` at `/admin/journal/guide`.
7. `src/app/admin/hero/page.tsx` & `src/app/admin/highlights/page.tsx` *(Modify)* — Insert `<HomepageSubNav active="hero" />` and `<HomepageSubNav active="highlights" />`.
8. `src/app/admin/journal/page.tsx` *(Modify)* & `src/components/admin/journal/JournalSubNav.tsx` *(Delete)* — Remove nested sub-nav from `JOURNAL` while keeping `guideSlots` badge data loading.
9. `src/components/home/OlfactoryGuideSection.tsx`, `src/components/admin/journal/JournalTable.tsx`, `src/actions/guide.ts`, `src/actions/journal.ts` *(Modify)* — Switch `/admin/journal/guide` URLs/revalidations -> `/admin/guide`.
10. `tests/i18n.test.ts` & `tests/guide.test.ts` *(Modify)* — Update assertions for 6 tabs, `tabs.homepage`, `homepageSubNav`, `/admin/guide`, and redirect contract.

### Explicit Do-Not-Touch List & Reasons
- **All SQL Migrations (`supabase/migrations/*`, `dashboard-bootstrap.sql`, `seed.sql`):** Navigation/routing refactor has zero schema impact.
- **`src/components/home/HeroStoryActs.tsx`, `HighlightSlideStage.tsx`, `CatalogTable.tsx`, `BasicInfoFields.tsx`, `tests/product-edit-button.test.ts`:** `/admin/hero` and `/admin/highlights` paths stay identical by design (`ADR-0057` Option 1).
- **`OlfactoryGuideEditorClient.tsx`, `GuideIntroFieldsPanel.tsx`, `GuideSlotsPanel.tsx`:** Keep existing files cleanly in `src/components/admin/journal/` (zero file relocation churn needed).
- **`src/lib/i18n/admin-pages.ts` (`pages.journalGuide` key):** Keep key name `journalGuide` intact so heading copy (`Homepage Olfactory Guide` / `Panduan Olfaktori Beranda`) and existing assertions stay stable without churn.
- **`JournalTable.tsx` dependency warnings:** Keep `Guide 01..03`, `Hidden (Draft)`, and `deleteConfirmWithGuide` logic 100% intact—only update its badge link `href` to `/admin/guide`.

## 2. Numbered Execution Order
1. Update i18n types & dictionaries (`admin-types.ts`, `admin-catalog.ts`, `admin-ops-types.ts`, `admin-journal.ts`) — Phase 1
2. Update `AdminHeaderTabs.tsx` (6 tabs) & create `HomepageSubNav.tsx` — Phase 1
3. Create `src/app/admin/guide/page.tsx` & replace `src/app/admin/journal/guide/page.tsx` with `redirect('/admin/guide')` — Phase 2
4. Wire `<HomepageSubNav />` into `admin/hero/page.tsx` & `admin/highlights/page.tsx` — Phase 2
5. Unwire `<JournalSubNav />` from `admin/journal/page.tsx` & delete `JournalSubNav.tsx` — Phase 2
6. Switch `/admin/journal/guide` -> `/admin/guide` in `OlfactoryGuideSection.tsx`, `JournalTable.tsx`, `actions/guide.ts`, `actions/journal.ts` — Phase 2
7. Update `tests/i18n.test.ts` & `tests/guide.test.ts`, run `npm run drift:check && npm test && npm run build:check`, and sync `SESSION_STATE.md` & `CHANGELOG.md` — Phase 3

---

## 3. Exact Change Instructions (Steps 1–7)

### Step 1 — Update Header i18n Types & Dictionaries
1. **In `src/lib/i18n/admin-types.ts` (`lines 153–168`) — Current:**
   ```ts
   export interface AdminMessages {
     header: {
       badge: string;
       viewPublicStore: string;
       signOut: string;
       footer: string;
       tabs: {
         catalog: string;
         notes: string;
         vessels: string;
         journal: string;
         users: string;
         hero: string;
         highlights: string;
       };
     };
   ```
   **Replace `header.tabs` + add `header.homepageSubNav`:**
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
2. **In `src/lib/i18n/admin-catalog.ts` (`lines 14–23` & `67–76`):**
   Replace `hero`/`highlights` in `tabs` and add `homepageSubNav`:
   ```ts
   // en
         tabs: {
           catalog: 'Fragrance Catalog',
           notes: 'Fragrance Notes',
           vessels: 'Bespoke Vessels',
           journal: 'Journal',
           homepage: 'Homepage',
           users: 'Users',
         },
         homepageSubNav: {
           hero: 'Hero Narrative',
           highlights: 'Highlights',
           guide: 'Olfactory Guide',
         },
   // id
         tabs: {
           catalog: 'Katalog Wewangian',
           notes: 'Catatan Aroma',
           vessels: 'Bejana Bespoke',
           journal: 'Jurnal',
           homepage: 'Beranda',
           users: 'Pengguna',
         },
         homepageSubNav: {
           hero: 'Narasi Hero',
           highlights: 'Sorotan Koleksi',
           guide: 'Panduan Olfaktori',
         },
   ```
3. **In `src/lib/i18n/admin-ops-types.ts` (`lines 141–142`) & `src/lib/i18n/admin-journal.ts` (`lines 56–57` & `120–121`):**
   Delete `subNavAll` and `subNavGuide` lines completely (keep `guideBadge`, `guideDraftBadge`, and `deleteConfirmWithGuide`).

### Step 2 — Consolidate `AdminHeaderTabs.tsx` & Create `HomepageSubNav.tsx`
1. **In `src/components/admin/AdminHeaderTabs.tsx` (`lines 13–30`) — Current:**
   ```tsx
     const isCatalog =
       pathname === '/admin' || pathname.startsWith('/admin/products');
     const isNotes = pathname.startsWith('/admin/notes');
     const isVessels = pathname.startsWith('/admin/vessels');
     const isJournal = pathname.startsWith('/admin/journal');
     const isUsers = pathname.startsWith('/admin/users');
     const isHero = pathname.startsWith('/admin/hero');
     const isHighlights = pathname.startsWith('/admin/highlights');

     const tabs = [
       { href: '/admin', label: labels.catalog, active: isCatalog },
       { href: '/admin/notes', label: labels.notes, active: isNotes },
       { href: '/admin/vessels', label: labels.vessels, active: isVessels },
       { href: '/admin/journal', label: labels.journal, active: isJournal },
       { href: '/admin/hero', label: labels.hero, active: isHero },
       { href: '/admin/highlights', label: labels.highlights, active: isHighlights },
       { href: '/admin/users', label: labels.users, active: isUsers },
     ];
   ```
   **Replace with 6 tabs:**
   ```tsx
     const isCatalog =
       pathname === '/admin' || pathname.startsWith('/admin/products');
     const isNotes = pathname.startsWith('/admin/notes');
     const isVessels = pathname.startsWith('/admin/vessels');
     const isJournal = pathname.startsWith('/admin/journal');
     const isHomepage =
       pathname.startsWith('/admin/hero') ||
       pathname.startsWith('/admin/highlights') ||
       pathname.startsWith('/admin/guide');
     const isUsers = pathname.startsWith('/admin/users');

     const tabs = [
       { href: '/admin', label: labels.catalog, active: isCatalog },
       { href: '/admin/notes', label: labels.notes, active: isNotes },
       { href: '/admin/vessels', label: labels.vessels, active: isVessels },
       { href: '/admin/journal', label: labels.journal, active: isJournal },
       { href: '/admin/hero', label: labels.homepage, active: isHomepage },
       { href: '/admin/users', label: labels.users, active: isUsers },
     ];
   ```
2. **Create `src/components/admin/HomepageSubNav.tsx`:**
   ```tsx
   'use client';

   import React from 'react';
   import Link from 'next/link';
   import { useLanguage } from '../../lib/i18n/language-context.ts';

   interface HomepageSubNavProps {
     active: 'hero' | 'highlights' | 'guide';
   }

   export function HomepageSubNav({ active }: HomepageSubNavProps) {
     const { t } = useLanguage();
     const labels = t.admin.header.homepageSubNav;

     const items = [
       { key: 'hero' as const, href: '/admin/hero', label: labels.hero },
       { key: 'highlights' as const, href: '/admin/highlights', label: labels.highlights },
       { key: 'guide' as const, href: '/admin/guide', label: labels.guide },
     ];

     return (
       <nav
         aria-label={t.admin.header.tabs.homepage}
         className="flex flex-wrap items-center gap-6 border-b border-[var(--line)] font-mono text-xs"
       >
         {items.map((item) => {
           const isActive = item.key === active;
           return (
             <Link
               key={item.key}
               href={item.href}
               aria-current={isActive ? 'page' : undefined}
               className={`-mb-px border-b-2 pb-2.5 transition-colors ${
                 isActive
                   ? 'border-[var(--gold-strong)] text-[var(--gold-strong)] font-semibold'
                   : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)]'
               }`}
             >
               {item.label}
             </Link>
           );
         })}
       </nav>
     );
   }
   ```

### Step 3 — Move Guide Page to `/admin/guide` & Redirect `/admin/journal/guide`
1. **Create `src/app/admin/guide/page.tsx`** copying `src/app/admin/journal/guide/page.tsx` (`lines 1–45`), updating relative imports `../../../../` -> `../../../`, importing `HomepageSubNav` from `'../../../components/admin/HomepageSubNav.tsx'`, and rendering `<HomepageSubNav active="guide" />` between `<AdminHeaderTabs />` and `<AdminPageHeader section="journalGuide" />`.
2. **Replace `src/app/admin/journal/guide/page.tsx` completely:**
   ```tsx
   import { redirect } from 'next/navigation';

   export default function LegacyJournalGuideRedirectPage() {
     redirect('/admin/guide');
   }
   ```

### Step 4 — Mount `HomepageSubNav` on Hero & Highlights
1. **In `src/app/admin/hero/page.tsx` (`lines 5–29`):** Import `HomepageSubNav` from `'../../../components/admin/HomepageSubNav.tsx'` and insert `<HomepageSubNav active="hero" />` right below `<AdminHeaderTabs />` (before `<AdminPageHeader section="hero" />`).
2. **In `src/app/admin/highlights/page.tsx` (`lines 10–48`):** Import `HomepageSubNav` from `'../../../components/admin/HomepageSubNav.tsx'` and insert `<HomepageSubNav active="highlights" />` right below `<AdminHeaderTabs />` (before `<AdminPageHeader section="highlights" />`).

### Step 5 — Simplify `JOURNAL` Page & Remove `JournalSubNav`
1. **In `src/app/admin/journal/page.tsx` (`lines 7, 25–28`):** Delete `import { JournalSubNav } ...` and `<JournalSubNav active="articles" />`. Keep `AdminJournalContent` loading `guideSlots` cleanly for `<JournalTable />`.
2. **Delete `src/components/admin/journal/JournalSubNav.tsx`.**

### Step 6 — Update `/admin/guide` Cross-Links & Cache Revalidations
1. **`src/components/home/OlfactoryGuideSection.tsx` (`line 78`):** Change `href="/admin/journal/guide"` -> `href="/admin/guide"`.
2. **`src/components/admin/journal/JournalTable.tsx` (`line 107`):** Change `href="/admin/journal/guide"` -> `href="/admin/guide"`.
3. **`src/actions/guide.ts` (`line 47`):** Change `revalidatePath('/admin/journal/guide')` -> `revalidatePath('/admin/guide')`.
4. **`src/actions/journal.ts` (`line 16`):** Change `revalidatePath('/admin/journal/guide')` -> `revalidatePath('/admin/guide')`.

### Step 7 — Update Tests & Verify
1. **In `tests/i18n.test.ts` (`lines 78–83`):** Replace `tabs.hero` & `tabs.highlights` assertions with `tabs.homepage` (`'Homepage'` / `'Beranda'`) and add checks for `homepageSubNav.{hero,highlights,guide}` in both `enDict` and `idDict`.
2. **In `tests/guide.test.ts` (`lines 245, 254`):**
   - Update `assert.match(sectionSrc, /href="\/admin\/guide"/);`.
   - Update `assert.equal(tabMatches.length, 6);`.
   - Assert `admin/hero/page.tsx`, `admin/highlights/page.tsx`, and `admin/guide/page.tsx` all render `<HomepageSubNav`, and `src/app/admin/journal/guide/page.tsx` calls `redirect('/admin/guide')`.

---

## 4. Verification Gates & Acceptance Criteria Checklist

```bash
npm run drift:check
npm test
npm run build:check
```

- [x] `AdminHeaderTabs.tsx` renders 6 top-level tabs (`tabs.homepage` active across `/admin/hero`, `/admin/highlights`, `/admin/guide`).
- [x] `HomepageSubNav.tsx` renders cleanly above `<AdminPageHeader />` on all 3 homepage section pages without clashing with inner `Act` or `Slot` pills.
- [x] `/admin/guide` serves the Olfactory Guide curation studio; `/admin/journal/guide` redirects cleanly to `/admin/guide`.
- [x] `/admin/journal` renders without `JournalSubNav` (`JournalSubNav.tsx` deleted), while `JournalTable.tsx` preserves `Guide 01..03` / `Hidden (Draft)` badge links -> `/admin/guide` and delete confirmations.
- [x] Storefront `OlfactoryGuideSection` quick-edit pencil links to `/admin/guide`; `actions/guide.ts` & `actions/journal.ts` revalidate `/admin/guide`.
- [x] `npm run drift:check` (`0` errors, all `<= 250` LOC), `npm test` (`0` failures), and `npm run build:check` (`0` errors) verified.
