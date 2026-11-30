# ADR-0036: Shared Admin Light/Dark Theme Toggle & Semantic Status Tokens

- **Status:** Accepted
- **Date:** 2026-11-28
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0016, ADR-0017, ADR-0021, ADR-0022, ADR-0029, ADR-0031, ADR-0032, ADR-0034, ADR-0035

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. Context & Business Problem

With `ADR-0034` and `ADR-0035`, FGR Parfums established full Light Atelier (`#FAF8F5` / `#F2EFE9`) and Dark Noir (`#000000` / `#111113`) parity across every public storefront route using a single shared `fgr_theme` state (`data-theme="light" | "dark"`), root `<head>` anti-FOUC initialization (`src/app/layout.tsx`), synced `color-scheme`, and CSS variables (`src/app/globals.css`). Meanwhile, `ADR-0034` intentionally deferred the administrative backoffice (`src/app/admin/**`, `src/components/admin/**`) and shared UI primitives (`src/components/ui/Checkbox.tsx`, `src/components/ui/Select.tsx`) as Dark Console-only.

Auditing the full backoffice (`36` admin files + `2` shared UI primitives = `38` files, `4,498` lines) reveals four operational and architectural constraints for enabling a shared Light/Dark toggle across `/admin/*`:

1. **Unpaired Backoffice Experience & Daylight Usability:** Store administrators and CS staff managing stock toggles (`Ready`/`PO`/`Habis`), bespoke vessel readiness (`/admin/vessels`), notes, or editorial essays during daylight hours are trapped in hardcoded `bg-neutral-950` / `bg-neutral-900` screens with no theme toggle in [src/app/admin/layout.tsx](../../src/app/admin/layout.tsx). Switching between Storefront (`Lihat Etalase Publik ↗`) and Backoffice causes jarring visual whiplash.
2. **Auth Routes & React Portal Boundary Constraints:** `AdminLayout` wraps `/admin/login` and `/admin/setup` alongside all management routes, while modals such as `FragranceNoteModal` portal directly to `document.body` (`createPortal`). Any theme mechanism not rooted cleanly on `<html>` (`data-theme`) would either skip portaled dialogs or break `color-scheme` synchronization on native `<input type="color">` (`NoteBespokeFields.tsx`) and scrollbars.
3. **Dark-Only Status Badges & Swatches Fail Light Mode Contrast:** Backoffice tables and toggles encode status using hardcoded dark utilities (`bg-emerald-950/80 text-emerald-400`, `bg-rose-950/60 text-rose-300`, `bg-red-950/40 text-red-200`, `bg-sky-500/10 text-sky-400`, `text-amber-100`, `border-white/20`), which turn into dark ink blotches or fail WCAG contrast (`< 2.5:1`) on Light Atelier surfaces.
4. **Tight `< 250 LOC` Guard Near Form Coordinators:** Three central admin files sit immediately beneath the `250` LOC invariant (`ProductFormCoordinator.tsx` at `242` LOC, `JournalFormCoordinator.tsx` at `237` LOC, and `FragrancePyramidFields.tsx` at `236` LOC). Verbose paired Tailwind classes risk breaking LOC checks unless replacements remain concise.

---

## 2. Options Considered

### Option 1: Shared `data-theme` (`ThemeSwitcher` in `AdminLayout`) + Semantic Status CSS Tokens (Chosen)
- Reuse existing `ThemeSwitcher.tsx` directly inside [src/app/admin/layout.tsx](../../src/app/admin/layout.tsx) header, sharing `fgr_theme`, root `<head>` anti-FOUC `<script>` (`src/app/layout.tsx`), and synced `color-scheme`. Because `[data-theme="dark"]` lives on `<html>`, even `document.body`-portaled modals (`FragranceNoteModal.tsx`) inherit the active theme cleanly.
- Reuse core Light/Dark tokens (`--bg`, `--surface`, `--surface-hover`, `--ink`, `--muted`, `--line`, `--control-line`, `--panel-shadow`, `--gold*`) and add compact dual-theme semantic status variables inside `src/app/globals.css`:
  - Success (`--ok-bg`, `--ok-text`, `--ok-border`, `--ok-solid`) for `IN_STOCK` / `Ready` / `Aktif` / `PUBLISHED` / emerald `Checkbox`
  - Danger (`--danger-bg`, `--danger-text`, `--danger-border`) for `OUT_OF_STOCK` / `Habis` / error banners / `Hapus` actions
  - Info (`--info-bg`, `--info-text`, `--info-border`) for the `Top Notes` pyramid tab
- Migrate all `36` admin files (including `/admin/login`, `/admin/setup`) and `2` UI primitives (`Checkbox.tsx`, `Select.tsx`) via compact 1-to-1 `var(--*)` token replacements.

### Option 2: Tailwind v4 `@custom-variant dark` Paired Utility Classes
- Define `@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));` in `globals.css` and convert admin files using inline paired utilities (`bg-[#FAF8F5] dark:bg-neutral-950`, `bg-emerald-50 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-400`).
- **Pros:** Minimal additions to `globals.css`; keeps Tailwind color shade names explicit inline.
- **Cons:** Doubles utility string lengths across all 38 files—pushing long lines near/over `< 250 LOC` limits on `ProductFormCoordinator` (`242`), `JournalFormCoordinator` (`237`), and `FragrancePyramidFields` (`236`)—and diverges from CSS-variable theming used on the storefront (`ADR-0034`).

### Option 3: Independent Admin Theme Wrapper (`[data-admin-theme]`, Default Dark)
- Create a separate admin switcher persisting `fgr_admin_theme` and scoping CSS variables inside `<div data-admin-theme="...">` on `AdminLayout`.
- **Rejected by stakeholder direction & architecture:** User explicitly requested a unified shared theme across admin and storefront pages; additionally, wrapper-level attributes fail to reach `document.body` portals (`FragranceNoteModal`), cannot sync `<html color-scheme>` cleanly, and risk FOUC on reload unless duplicated in root `<head>`.

---

## 3. Deep Trade-Off Matrix

| Evaluation Dimension | Option 1: Shared `data-theme` + Semantic Status CSS Tokens (Chosen) | Option 2: Tailwind `@custom-variant dark` Paired Utilities | Option 3: Independent `[data-admin-theme]` Scoped Wrapper |
| :--- | :--- | :--- | :--- |
| **Business & Operational Continuity** | **Highest** — 1 toggle syncs Storefront & Admin; zero FOUC; central status contrast calibration across 38 files | Moderate — Badge colors scattered across 38 files; harder to audit/adjust globally | Rejected (decouples Storefront/Admin theme; FOUC/portal gaps) |
| **Engineering Cost & `< 250 LOC` Compliance** | **Lowest bloat** — 1:1 token swaps preserve `242`/`237`/`236` LOC coordinators `< 250 LOC` | **High LOC risk** — Paired utilities inflate long JSX blocks in `236–242` LOC files | Higher — Duplicate switcher + storage key + init logic |
| **Data Integrity & UI Fidelity** | **Optimal** — Covers `document.body` portals (`FragranceNoteModal`) & native `<input type="color">` / scrollbars seamlessly via `<html>` `color-scheme` | Works visually, but inconsistent with storefront CSS variable architecture (`ADR-0034`) | Broken on `document.body` portals and root scrollbars |

---

## 4. Decision & Architectural Contracts

We adopt **Option 1: Shared `data-theme` (`ThemeSwitcher` in `AdminLayout`) + Semantic Status CSS Tokens**.

1. **Shared Toggle Placement & Root Sync (`src/app/admin/layout.tsx`):**
   - Mount `<ThemeSwitcher />` inside `AdminLayout`'s sticky header utility group (beside `"Lihat Etalase Publik ↗"` and `"Keluar"`).
   - Convert `AdminLayout` canvas, sticky header, badge, buttons, and footer from `bg-neutral-950` / `border-neutral-900` to `--bg`, `--surface`, `--line`, `--ink`, `--muted`, `--gold`, and `--danger-*`. Because `src/app/layout.tsx` initializes `data-theme` from `fgr_theme` pre-paint, `/admin/*` loads without FOUC and synchronizes immediately with the public storefront.
2. **Semantic Status & Control Tokens (`src/app/globals.css`):**
   - Build upon `ADR-0034` (`--bg`, `--surface`, `--surface-hover`, `--ink`, `--muted`, `--line`, `--gold*`) and `ADR-0035` (`--control-line`, `--panel-shadow`).
   - Add Light & Dark semantic status custom properties verifying `>= 4.5:1` badge text contrast:
     - `--ok-bg`, `--ok-text`, `--ok-border`, `--ok-solid`, `--ok-dot` (`5.91:1` Light pill, `5.48:1` solid check, `8.46:1` Dark pill)
     - `--danger-bg`, `--danger-text`, `--danger-border`, `--danger-dot` (`5.98:1` Light pill, `9.15:1` Dark pill)
     - `--info-bg`, `--info-text`, `--info-border` (`5.84:1` Light pill, `7.26:1` Dark pill)
3. **Full Backoffice & UI Primitive Scope (`38` files):**
   - Convert shared primitives `src/components/ui/Checkbox.tsx` (`79` LOC) and `src/components/ui/Select.tsx` (`193` LOC) cleanly onto semantic variables, closing `ADR-0034` deferred technical debt cleanly across both Light and Dark surfaces.
   - Convert all `/admin/*` route headers (`AdminHeaderTabs.tsx`, `/admin/page.tsx`, `/admin/login`, `/admin/setup`, categories, notes, vessels, journal, products new/edit), tables (`CatalogTable`, `QuickStockToggle`, `CategoryTable`, `FragranceNoteTable`, `JournalTable`, `BespokeVesselManager`), modals (`CategoryModal`, `FragranceNoteModal` portal + `NoteBespokeFields`), and form modules (`ProductFormCoordinator`, `BasicInfoFields`, `FragrancePyramidFields`, `MasterNotePalette`, `MasterNoteChip`, `NoteStoryFields`, `VariantManagerTable`, `ImageUploader`, `JournalFormCoordinator`, `JournalCoverImageField`, `JournalBasicInfoFields`, `JournalContentEditorFields`).
   - Use `border-[var(--control-line)]` + `placeholder:text-[var(--muted)]` across inputs/textareas/checkboxes (`ADR-0035`), `--gold-ink` over `--gold` primary buttons, `--gold-strong` on `--gold-soft` chips (`MasterNoteChip`, `MasterNotePalette`, `JournalTable` category pill, `FragranceNoteTable` surcharge pill), and `border-[var(--ink)]/20` on fragrance liquid swatch rings instead of `border-white/20`.
4. **Architectural Boundaries:**
   - **No `.storefront-aurora` on Admin:** Admin routes keep crisp `--bg` / `--surface` panels free of decorative radial gradients (`ADR-0033` invariant preserving backoffice readability).
   - **Strict `< 250 LOC` Preservation:** In-place 1-to-1 class replacements MUST keep `ProductFormCoordinator.tsx` (`242` LOC), `JournalFormCoordinator.tsx` (`237` LOC), `FragrancePyramidFields.tsx` (`236` LOC), and every other file strictly `<= 250` LOC.

---

## 5. Consequences & Accepted Technical Debt

### Positive
- Administrators gain seamless Light Atelier readability in daylight and Dark Noir comfort at night using one unified switcher synchronized with `"Lihat Etalase Publik ↗"`.
- Resolves `ADR-0034` technical debt by making `Checkbox.tsx` and `Select.tsx` dual-theme safe for future storefront adoption.
- React portals (`FragranceNoteModal`) and native pickers (`<input type="color">`) adapt cleanly via `html[data-theme]` + `color-scheme`.

### Accepted Negative Consequences / Technical Debt
- Changing theme in `/admin/*` updates the shared `fgr_theme` key for the public storefront on the same browser (explicitly requested by the stakeholder; separating later remains trivial via a parameterized `storageKey` prop on `ThemeSwitcher` if workflows diverge).
- `globals.css` adds ~12 semantic status custom properties (`--ok-*`, `--danger-*`, `--info-*`), creating a strict requirement for developers adding new admin alerts or status pills to reuse those tokens rather than raw Tailwind `*-950` shades.
- **Sequencing Prerequisite:** Execution depends on `ADR-0035` (`--control-line`, `--panel-shadow`) landing first or concurrently inside `src/app/globals.css`.

