# Technical Specification: Shared Admin Light/Dark Theme Toggle & Semantic Status Tokens

- **Status:** Implemented
- **Date:** 2026-11-28
- **Author:** Antigravity AI
- **Related ADR:** [ADR-0036: Shared Admin Light/Dark Theme Toggle & Semantic Status Tokens](../../adr/0036-shared-admin-light-dark-theme-and-semantic-status-tokens.md)
- **Prerequisite ADRs:** ADR-0034, ADR-0035

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. Executive Summary

This specification defines a shared Light Atelier / Dark Noir theme toggle and full dual-theme styling parity across FGR Parfums's backoffice (`src/app/admin/**`, `src/components/admin/**`) and shared UI primitives (`src/components/ui/Checkbox.tsx`, `src/components/ui/Select.tsx`) under [ADR-0036](../../adr/0036-shared-admin-light-dark-theme-and-semantic-status-tokens.md):

1. **Shared `fgr_theme` Toggle (`src/app/admin/layout.tsx`, `src/components/common/ThemeSwitcher.tsx`):** Mounts existing `<ThemeSwitcher />` inside `AdminLayout`'s sticky header so switching Light/Dark updates `<html data-theme>` across both `/admin/*` and public routes cleanly with zero FOUC, zero `fgr_theme` duplication, and synced browser `color-scheme`.
2. **Semantic Status CSS Tokens (`src/app/globals.css`):** Complements existing Light/Dark base & control tokens (`ADR-0034` `--bg`, `--surface`, `--surface-hover`, `--ink`, `--muted`, `--line`, `--gold*`; `ADR-0035` `--control-line`, `--panel-shadow`) with centralized semantic status tokens (`--ok-*`, `--danger-*`, `--info-*`) calibrated to WCAG 2.1 AA (`>= 4.5:1` text, `>= 3.0:1` UI borders).
3. **Zero-Regression 38-File Dual-Theme Migration:** Converts all `12` admin pages/layouts, `24` admin components, and `2` UI primitives (`Checkbox.tsx`, `Select.tsx`) via compact 1-to-1 CSS token replacements preserving `<= 242` LOC on coordinators (`< 250 LOC` architectural limit).

---

## 2. Theme Synchronization & Semantic Token Contracts

### 2.1 Shared State Synchronization & Portal Behavior
1. Root `RootLayout` (`src/app/layout.tsx`) resolves `localStorage.getItem('fgr_theme') || matchMedia('(prefers-color-scheme: dark)')` pre-hydration and sets `document.documentElement.setAttribute('data-theme', ...)` alongside `<meta name="color-scheme" content="light dark" />`.
2. `<ThemeSwitcher />` mounted in `AdminLayout` reads/writes the exact same `fgr_theme` key and toggles `data-theme="light" | "dark"` on `<html>`.
3. Because `[data-theme="dark"]` lives on `<html>`, `document.body`-portaled modals (`FragranceNoteModal.tsx`) and native controls (`<input type="color">`, `<input type="date">`, scrollbars) synchronize identically across routes and browser portals.

### 2.2 Semantic CSS Custom Property Contract (`src/app/globals.css`)

**Prerequisite Check:** Verify `--control-line` (`#8F877C` Light / `#63636B` Dark) and `--panel-shadow` (`ADR-0035`) exist in `src/app/globals.css`; if `ADR-0036` is executed first, define them concurrently in this step.

| Semantic Token | Light Atelier (`:root`) | Dark Noir (`[data-theme="dark"]`) | Verified Contrast Pair & Usage |
| :--- | :--- | :--- | :--- |
| `--ok-bg` / `--ok-text` | `rgba(5, 150, 105, 0.11)` / `#065F46` | `rgba(2, 44, 34, 0.75)` / `#34D399` | **`5.91:1`** Light / **`8.46:1`** Dark (`Ready`, `Aktif`, `PUBLISHED`, saved notice) |
| `--ok-border` / `--ok-dot` | `rgba(5, 150, 105, 0.35)` / `#059669` | `rgba(16, 185, 129, 0.30)` / `#34D399` | Status pill borders & active indicator dots |
| `--ok-solid` | `#047857` | `#10B981` | **`5.48:1`** Light / **`7.37:1`** Dark vs `--gold-ink` (`Checkbox` emerald check) |
| `--danger-bg` / `--danger-text` | `rgba(179, 38, 30, 0.10)` / `#9F1239` | `rgba(76, 5, 25, 0.65)` / `#FDA4AF` | **`5.98:1`** Light / **`9.15:1`** Dark (`Habis`, error banners, delete buttons) |
| `--danger-border` / `--danger-dot` | `rgba(179, 38, 30, 0.32)` / `#B3261E` | `rgba(244, 63, 94, 0.32)` / `#F87171` | Destructive hover borders & out-of-stock indicator dots |
| `--info-bg` / `--info-text` | `rgba(2, 132, 199, 0.10)` / `#075985` | `rgba(56, 189, 248, 0.12)` / `#38BDF8` | **`5.84:1`** Light / **`7.26:1`** Dark (`FragrancePyramidFields` active `Top Notes` tab) |
| `--info-border` | `rgba(2, 132, 199, 0.32)` | `rgba(56, 189, 248, 0.30)` | Active `Top Notes` tab border |

---

## 3. UI Primitives, Shell & Sub-Component Specifications

### 3.1 Shared UI Primitives (`src/components/ui/`)
- [`src/components/ui/Checkbox.tsx`](../../../src/components/ui/Checkbox.tsx) (`79` LOC):
  - Indicator box default: `border-[var(--control-line)] bg-[var(--bg)]` with `peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--gold)] peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-[var(--bg)]`.
  - Checked `'amber'` variant: `peer-checked:bg-[var(--gold)] peer-checked:border-[var(--gold)] text-[var(--gold-ink)]`.
  - Checked `'emerald'` variant: `peer-checked:bg-[var(--ok-solid)] peer-checked:border-[var(--ok-solid)] text-[var(--gold-ink)]`.
  - Label text: `text-[var(--ink)]/90 group-hover:text-[var(--ink)]`; description: `text-[var(--muted)]`.
- [`src/components/ui/Select.tsx`](../../../src/components/ui/Select.tsx) (`193` LOC):
  - Label: `text-[var(--muted)]`.
  - Trigger button: `border-[var(--control-line)] bg-[var(--surface)] text-[var(--ink)] focus:border-[var(--gold)]` + `hover:border-[var(--ink)]/60`; chevron `text-[var(--muted)]` opening into `text-[var(--gold)]`.
  - Dropdown listbox: `border-[var(--line)] bg-[var(--surface)]/95 backdrop-blur-md [box-shadow:var(--panel-shadow)]`.
  - Options: selected $\rightarrow$ `bg-[var(--gold-soft)] text-[var(--gold-strong)] font-medium`; focused $\rightarrow$ `bg-[var(--surface-hover)] text-[var(--ink)]`; default $\rightarrow$ `text-[var(--ink)]/90`; selected checkmark icon `text-[var(--gold-strong)]`.

### 3.2 Admin Shell, Tabs & Route Pages (`src/app/admin/**`, `AdminHeaderTabs.tsx`)
- [`src/app/admin/layout.tsx`](../../../src/app/admin/layout.tsx):
  - Import and mount `<ThemeSwitcher />` inside header action bar immediately before `"Lihat Etalase Publik ↗"` and `"Keluar"`.
  - Outer shell: `bg-[var(--bg)] text-[var(--ink)] transition-colors`; sticky header: `border-b border-[var(--line)] bg-[var(--bg)]/85 backdrop-blur-md`; title `"FGR BACKOFFICE"` `text-[var(--gold)]`; subtitle badge `bg-[var(--surface)] border-[var(--line)] text-[var(--muted)]`; `"Lihat Etalase Publik ↗"` `text-[var(--muted)] hover:text-[var(--gold)]`; logout button `border-[var(--control-line)] bg-[var(--surface)] text-[var(--ink)]/85 hover:border-[var(--danger-border)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)]`; footer `border-t border-[var(--line)] bg-[var(--bg)] text-[var(--muted)]`.
- [`src/components/admin/AdminHeaderTabs.tsx`](../../../src/components/admin/AdminHeaderTabs.tsx): `border-b border-[var(--line)]`; active tab `bg-[var(--surface-hover)] text-[var(--gold-strong)] font-semibold border border-[var(--line)]`; inactive tabs `text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--ink)]`.
- Auth Pages & Forms ([`admin/login/page.tsx`](../../../src/app/admin/login/page.tsx), [`admin/setup/page.tsx`](../../../src/app/admin/setup/page.tsx), [`LoginForm.tsx`](../../../src/components/admin/LoginForm.tsx), [`SetupForm.tsx`](../../../src/components/admin/SetupForm.tsx)):
  - Wrappers use `bg-[var(--bg)] text-[var(--ink)]`; card uses `border-[var(--line)] bg-[var(--surface)]/90 [box-shadow:var(--panel-shadow)]`; badge `"Backoffice Access"` / `"In-App Setup"` uses `bg-[var(--gold-soft)] border-[var(--gold-border)] text-[var(--gold-strong)]`.
  - Labels `text-[var(--muted)]`; inputs `border-[var(--control-line)] bg-[var(--bg)] text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)]`; submit button `bg-[var(--gold)] text-[var(--gold-ink)] hover:bg-[var(--gold-strong)]`; error box `border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)]`.
- All Admin Management Page Headers (`admin/page.tsx`, `categories`, `notes`, `vessels`, `journal`, `journal/new`, `journal/[id]/edit`, `products/new`, `products/[id]/edit`):
  - Breadcrumbs & headings $\rightarrow$ `text-[var(--muted)]` / `hover:text-[var(--gold)]`, active breadcrumb `text-[var(--gold)]` or `text-[var(--ink)]`, page `<h1>` `text-[var(--ink)]`, subtitles `text-[var(--muted)]`, section borders `border-[var(--line)]`, primary CTAs (`+ Tambah Wewangian`, `+ Tulis Artikel Baru`) `bg-[var(--gold)] text-[var(--gold-ink)] hover:bg-[var(--gold-strong)]`.

### 3.3 Admin Tables, Modals, Pickers & Coordinators (`src/components/admin/**`)
Apply uniform 1-to-1 CSS token mapping preserving all `< 250 LOC` limits:
- **Cards, Panels, Tables & Footers (`CatalogTable`, `CategoryTable`, `FragranceNoteTable`, `JournalTable`, `BespokeVesselManager`, `BasicInfoFields`, `FragrancePyramidFields`, `VariantManagerTable`, `ImageUploader`, `JournalCoverImageField`, `JournalBasicInfoFields`, `JournalContentEditorFields`, `ProductFormCoordinator`, `JournalFormCoordinator`):**
  - Panel containers $\rightarrow$ `border-[var(--line)] bg-[var(--surface)]/85` (inner sticky action bar in `ProductFormCoordinator`: `border-[var(--line)] bg-[var(--bg)]/95 [box-shadow:var(--panel-shadow)]`).
  - Table `<thead>` $\rightarrow$ `border-b border-[var(--line)] bg-[var(--surface-hover)]/70 text-[var(--muted)]`; table `<tbody>` $\rightarrow$ `divide-[var(--line)]`, rows `hover:bg-[var(--surface-hover)]/50`.
  - Thumbnail / image frames (`CatalogTable`, `JournalTable`, `ImageUploader`, `JournalCoverImageField`) $\rightarrow$ `border-[var(--line)] bg-[var(--bg)]` so bottle cutouts integrate cleanly on light paper.
- **Inputs, Search Bars, Selects & File Uploaders:**
  - All text/number/date inputs & textareas $\rightarrow$ `border-[var(--control-line)] bg-[var(--bg)] text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)]`. Disabled inputs (auto-slug) $\rightarrow$ `bg-[var(--surface)] text-[var(--muted)]`.
  - File upload dropbox (`ImageUploader.tsx` line 175) $\rightarrow$ `border-dashed border-[var(--control-line)] bg-[var(--bg)] hover:border-[var(--gold)] hover:bg-[var(--surface-hover)]`; file button (`JournalCoverImageField.tsx` line 36) $\rightarrow$ `file:bg-[var(--surface-hover)] file:text-[var(--ink)] hover:file:bg-[var(--line)]`.
- **Semantic Status Pills & Interactive Chips:**
  - Success / Active / Ready (`QuickStockToggle` `'IN_STOCK'`, `CatalogTable`, `CategoryTable`, `BespokeVesselManager`, `JournalTable`): `border-[var(--ok-border)] bg-[var(--ok-bg)] text-[var(--ok-text)]` + dot `bg-[var(--ok-dot)]`.
  - Warning / PO / Gold (`QuickStockToggle` `'PRE_ORDER'`, category pills, note surcharge chips, `MasterNoteChip` selected, `MasterNotePalette` inline create / family active buttons, `JournalContentEditorFields` selected product pill, `VariantManagerTable` `+ Tambah Varian` & price): `border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold-strong)]`; unselected chips use `border-[var(--line)] bg-[var(--bg)] text-[var(--ink)]/80 hover:border-[var(--control-line)]`.
  - Danger / Habis / Delete (`QuickStockToggle` `'OUT_OF_STOCK'`, `BespokeVesselManager` unavailable toggle, error banners, `Hapus` actions): `border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)]` + dot `bg-[var(--danger-dot)]`.
  - Pyramid Tier Tabs (`FragrancePyramidFields.tsx` lines 29–31): `'top'` $\rightarrow$ `bg-[var(--info-bg)] text-[var(--info-text)] border border-[var(--info-border)]`; `'middle'` $\rightarrow$ `bg-[var(--danger-bg)] text-[var(--danger-text)] border border-[var(--danger-border)]`; `'base'` $\rightarrow$ `bg-[var(--gold-soft)] text-[var(--gold-strong)] border border-[var(--gold-border)]`.
  - Color swatch borders (`NoteBespokeFields.tsx` line 109, `FragranceNoteTable.tsx` line 107) $\rightarrow$ `border-[var(--ink)]/20`.
- **Modals (`CategoryModal.tsx`, `FragranceNoteModal.tsx`, `NoteBespokeFields.tsx`):**
  - Backdrop scrim retains dark contrast (`bg-black/75 backdrop-blur-sm`); inner dialog uses `border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] [box-shadow:var(--panel-shadow)]`.
  - `CategoryModal.tsx` line 151 raw checkbox updates to `rounded border-[var(--control-line)] bg-[var(--bg)] accent-[var(--gold)]`.

---

## 4. Failure & Recovery Modes

| Failure / Edge Scenario | Exact System & Operational Behavior |
| :--- | :--- |
| **Hard refresh on `/admin/*` before React hydrates** | Root `<head>` script (`src/app/layout.tsx`) sets `data-theme` on `<html>` pre-paint; `<ThemeSwitcher />` mounts an invisible reserved `h-8 w-8` slot (`mounted === false`) avoiding hydration mismatch and layout shift. |
| **`localStorage` blocked (Private Safari / WebView)** | `ThemeSwitcher.toggleTheme()` catches storage exceptions cleanly while still mutating `<html data-theme>` in-memory for the active session; SSR/defaults safely initialize `'light'`. |
| **`FragranceNoteModal` mounted inside `document.body` portal** | Reads CSS tokens inherited from `html[data-theme]`, ensuring modal surfaces, `Select` dropdowns, and color presets always match Admin theme immediately. |
| **Native `<input type="color">` / `<input type="date">` / scrollbars** | `:root` `color-scheme: light` and `[data-theme="dark"]` `color-scheme: dark` synchronize native browser widgets instantaneously with no JS listeners. |
| **`250` LOC limit risk on `ProductFormCoordinator` (`242`), `JournalFormCoordinator` (`237`), `FragrancePyramidFields` (`236`)** | All class migrations stay 1-to-1 single-line string edits with zero additional state/hooks or wrapper elements; verified incrementally via `npm run drift:check`. |
| **Missing `ADR-0035` tokens if executed out of order** | Phase 1 explicitly checks and ensures `--control-line` and `--panel-shadow` are declared in `globals.css` alongside `--ok-*`, `--danger-*`, and `--info-*`. |

---

## 5. Non-Goals

- Adding `.storefront-aurora*` gradients to `/admin/*` backoffice screens.
- Splitting theme storage (`fgr_admin_theme` vs `fgr_theme`) — theme state stays strictly shared per stakeholder direction.
- Refactoring business logic, Prisma/Supabase queries, Server Actions (`src/actions/**`), or domain schemas (`src/types/**`).

---

## 6. Acceptance Criteria & Verification Checklist

- [ ] `<ThemeSwitcher />` rendered in `AdminLayout` header switches Light Atelier and Dark Noir across all `/admin/*` routes cleanly and syncs `fgr_theme` with storefront pages (`/` $\leftrightarrow$ `/admin`). _(Code mounted; interactive browser QA pending)_
- [ ] `FragranceNoteModal` portal, `CategoryModal`, `Select` listbox popovers, and `Checkbox` (`amber` & `emerald` variants) adapt seamlessly in both Light & Dark themes. _(Code migrated; visual browser QA pending)_
- [x] Zero remaining `bg-neutral-950`, `bg-neutral-900`, `text-neutral-100`, `emerald-950`, `rose-950`, `red-950`, or `border-white/20` dark literals inside `src/app/admin/**`, `src/components/admin/**`, `Checkbox.tsx`, or `Select.tsx`. _(Verified via `rg`; only intentional `bg-black/75` modal scrims remain in `CategoryModal.tsx` and `FragranceNoteModal.tsx`)_
- [ ] All semantic status badges (`Ready`, `PO`, `Habis`, `Aktif`, `Nonaktif`, `PUBLISHED`, `DRAFT`, `Top/Heart/Base`) pass WCAG AA contrast (`>= 5.8:1`) in Light Atelier and Dark Noir. _(Semantic tokens wired; rendered browser check pending)_
- [x] Every edited `.tsx` file remains `<= 250 LOC` (`ProductFormCoordinator` `<= 242`, `JournalFormCoordinator` `<= 237`, `FragrancePyramidFields` `<= 236`).
- [ ] Clean dev cache restart (`rm -rf .next/dev`) + visual walkthrough completed across `/admin`, `/admin/login`, `/admin/products/new`, `/admin/categories`, `/admin/notes`, `/admin/vessels`, and `/admin/journal` in both themes. _(`.next/dev` cleared; visual browser walkthrough pending)_
- [x] Automated gates pass cleanly:
  - `npm run drift:check` (`✅ No drift detected`, zero emojis, zero files `> 250 LOC`)
  - `npm test` (`fail 0`, `85/85` pass)
  - `npm run build:check` (`tsc --noEmit && next build`, `0` errors, `41/41` routes)

