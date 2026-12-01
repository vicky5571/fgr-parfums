# ADR-0057: Unified Backoffice `HOMEPAGE` Tab Navigation (`/admin/hero`, `/admin/highlights`, `/admin/guide`)

- **Status:** Accepted & Implemented
- **Date:** 2026-12-02
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0047, ADR-0052, ADR-0054, ADR-0055, ADR-0056

---

## 1. Context & Business Problem

Following implementation of `ADR-0047` (`/admin/hero`), `ADR-0055` (`/admin/highlights`), and `ADR-0056` (`/admin/journal/guide` in `d2cce6b`), the FGR Parfums backoffice (`src/components/admin/AdminHeaderTabs.tsx`) currently exposes **7 top-level navigation tabs** across a horizontal header bar:

1. `FRAGRANCE CATALOG` (`/admin`)
2. `FRAGRANCE NOTES` (`/admin/notes`)
3. `BESPOKE VESSELS` (`/admin/vessels`)
4. `JOURNAL` (`/admin/journal` + sub-route `/admin/journal/guide`)
5. `HOMEPAGE HERO` (`/admin/hero`)
6. `HIGHLIGHTS` (`/admin/highlights`)
7. `USERS` (`/admin/users`)

This split creates two concrete UX & architectural friction points:
- **Domain Mismatch for Homepage Curation:** Operators editing public storefront landing page `/` sections have to look across **three separate places**: `HOMEPAGE HERO`, `HIGHLIGHTS`, and inside the `JOURNAL` tab (`Homepage Guide 01–03`). Meanwhile `JOURNAL` mixes master article CRUD (`/admin/journal`, `/admin/journal/new`, `/admin/journal/[id]/edit`) with homepage slot layout.
- **Unnecessary Header Crowding:** Putting both `HOMEPAGE HERO` and `HIGHLIGHTS` at top level consumes two slots out of seven when both literally manage sequential sections on `/`, alongside the third homepage section (`Olfactory Guide`).

---

## 2. Options Considered

### Option 1 (Selected): Unified 6-Tab Architecture (`HOMEPAGE` = Hero + Highlights + Olfactory Guide) with Zero-Churn Hero/Highlights Routes (`/admin/hero`, `/admin/highlights`, `/admin/guide`)
- Consolidate top-level `AdminHeaderTabs.tsx` from 7 tabs down to **6 tabs**: `FRAGRANCE CATALOG` · `FRAGRANCE NOTES` · `BESPOKE VESSELS` · `JOURNAL` · **`HOMEPAGE`** · `USERS`.
- Highlight **`HOMEPAGE`** whenever `pathname` starts with `/admin/hero`, `/admin/highlights`, or `/admin/guide`.
- Render a shared contextual sub-navigation bar (`HomepageSubNav`) on `/admin/hero`, `/admin/highlights`, and `/admin/guide` switching between **Hero Narrative**, **Highlight Collection**, and **Olfactory Guide**, placed clearly above `<AdminPageHeader />` so it stays visually distinct from inner `Act 01..03` and `Slot 01..04` workspace pills.
- Relocate the Guide studio from `/admin/journal/guide` to `/admin/guide` (with an explicit Next.js `redirect('/admin/guide')` or retired route decision finalized in Spec), remove `JournalSubNav` from `/admin/journal`, and preserve clickable `Guide 01..03` / `Hidden (Draft)` badges in `JournalTable.tsx` linking directly to `/admin/guide`.

### Option 2: Partial 2-Section Grouping (`HOMEPAGE` = Hero + Olfactory Guide Only; Keep `HIGHLIGHTS` Separate Top Tab)
- Rename `HOMEPAGE HERO` to `HOMEPAGE`, group `Hero` + `Olfactory Guide` under it, and leave `HIGHLIGHTS` as an isolated top-level tab.
- **Rejected:** Leaves `HIGHLIGHTS` (*"Homepage Highlight Collection"*) arbitrarily separated from `HOMEPAGE` while preserving 7 crowded top-level tabs.

### Option 3: Full Nested Route Consolidation (`/admin/homepage/{hero,highlights,guide}` + Redirects)
- Same 6-tab `HOMEPAGE` UX as Option 1, plus moving `/admin/hero` -> `/admin/homepage/hero`, `/admin/highlights` -> `/admin/homepage/highlights`, and `/admin/journal/guide` -> `/admin/homepage/guide`.
- **Rejected:** Introduces widespread churn across quick-edit links (`HeroStoryActs`, `HighlightSlideStage`, `CatalogTable`, `BasicInfoFields`), server action `revalidatePath` calls, bookmarks, and existing tests without user-facing benefit over flat `/admin/{hero,highlights,guide}` URLs.

---

## 3. Deep Trade-Off Matrix

| Evaluation Dimension | Option 1: Unified `HOMEPAGE` Tab + `/admin/{hero,highlights,guide}` **(Selected)** | Option 2: Partial (`Hero` + `Guide`) / Orphaned `Highlights` | Option 3: Nested `/admin/homepage/*` Routes |
| :--- | :--- | :--- | :--- |
| **UX & Mental Model Coherence** | **High.** Every curated `/` section sits inside one `HOMEPAGE` parent (`Hero` -> `Highlights` -> `Olfactory Guide`); top bar trims to 6 clear tabs. | **Medium.** Solves Guide discovery but leaves `Highlights` orphaned next to `HOMEPAGE`. | **High.** Identical UI clarity, slightly cleaner browser URL strings. |
| **Cross-Domain Safeguards** | **High.** `CatalogTable` `Slot 01..04` -> `/admin/highlights` and `JournalTable` `Guide 01..03` -> `/admin/guide` preserve dependency warnings. | **High.** Same table links work. | **Medium.** Requires updating all catalog, highlight, hero, and journal quick-edit URLs. |
| **Engineering Churn & Migration Risk** | **Low.** Zero DB/SQL changes; `/admin/hero?act=N` and `/admin/highlights?slot=N` stay intact; minimal delta centered on `AdminHeaderTabs`, `HomepageSubNav`, & `/admin/guide`. | **Low.** Small delta, leaves technical UX inconsistency. | **High.** Modifies 15+ existing `href`, `revalidatePath`, and test regexes across Hero, Highlights, Catalog, and Journal. |

---

## 4. Decision & Architectural Contracts

We adopt **Option 1**: consolidate top-level backoffice homepage navigation into a single **`HOMEPAGE`** tab (`6` tabs total in `AdminHeaderTabs.tsx`) governing `/admin/hero`, `/admin/highlights`, and `/admin/guide`, paired with a shared `HomepageSubNav` switcher.

1. **Top-Level Backoffice Tabs (`AdminHeaderTabs.tsx` — 6 Tabs Total):**
   - Replace `hero` (`Homepage Hero`) and `highlights` (`Highlights`) top-level tabs with one unified **`homepage`** tab (`'Homepage'` / `'Beranda'`), yielding:
     - `Fragrance Catalog` (`/admin`)
     - `Fragrance Notes` (`/admin/notes`)
     - `Bespoke Vessels` (`/admin/vessels`)
     - `Journal` (`/admin/journal`)
     - `Homepage` (`/admin/hero`, active when `pathname` starts with `/admin/hero`, `/admin/highlights`, or `/admin/guide`)
     - `Users` (`/admin/users`)
2. **Contextual Sub-Navigation (`HomepageSubNav.tsx`):**
   - Create a lightweight `<HomepageSubNav active="hero" | "highlights" | "guide" />` component linking:
     - `Hero Narrative` -> `/admin/hero`
     - `Highlight Collection` -> `/admin/highlights`
     - `Olfactory Guide` -> `/admin/guide`
   - Position `<HomepageSubNav />` directly below `<AdminHeaderTabs />` (above `<AdminPageHeader />`) so section navigation visually dominates over page-local step selectors (`Act 01..03` on `/admin/hero` and `Slot 01..04` on `/admin/highlights`) rather than stacking two pill bars side by side inside the page body.
3. **Guide Studio Route Relocation (`/admin/journal/guide` -> `/admin/guide`) & `JOURNAL` Simplification:**
   - Move `AdminJournalGuidePage` to `src/app/admin/guide/page.tsx` and retire the nested `JournalSubNav` from `/admin/journal` (`AdminJournalPage`).
   - Update all forward links & cache path revalidations (`OlfactoryGuideSection.tsx` `AdminQuickEditButton`, `JournalTable.tsx` slot badge links, `src/actions/guide.ts`, `src/actions/journal.ts`, `tests/guide.test.ts`).
   - Keep `CatalogTable.tsx` `Slot 01..04` -> `/admin/highlights?slot=N` and `JournalTable.tsx` `Guide 01..03` / `Hidden (Draft)` -> `/admin/guide` cross-reference badges active so catalog/journal curators maintain full visibility into homepage dependencies.
   - Defer final decision on `/admin/journal/guide` legacy bookmark redirect (`redirect('/admin/guide')` vs full removal) and `/admin/guide` component folder placement to `Checkpoint 2`.

---

## 5. Consequences & Accepted Technical Debt

### Positive Consequences
- Single intuitive `HOMEPAGE` entry point for all storefront landing page management (`Hero`, `Highlights`, `Olfactory Guide`).
- Cleaner 6-tab top navigation header across tablet & desktop viewports with zero schema or caching changes.
- Zero disruption to `/admin/hero?act=N` or `/admin/highlights?slot=N` deep links and `tests/product-edit-button.test.ts`.

### Negative Consequences & Accepted Debt
- **Flat Top-Level Routes Shared Under One Tab:** `/admin/hero`, `/admin/highlights`, and `/admin/guide` share the `HOMEPAGE` parent indicator via pathname prefix matching in `AdminHeaderTabs.tsx` instead of sharing `/admin/homepage/*`. Any 4th homepage section added later must be registered in `AdminHeaderTabs.tsx` (`isHomepage`) as well as `HomepageSubNav.tsx`.
- **i18n & Structural Test Updates Needed:** Existing key checks in `tests/i18n.test.ts` (`tabs.hero`, `tabs.highlights`) and regex checks in `tests/guide.test.ts` (`/admin/journal/guide`, `7` tab count) must be migrated cleanly during implementation.
