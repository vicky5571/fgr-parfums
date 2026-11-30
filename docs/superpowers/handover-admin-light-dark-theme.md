# Execution Handover: Shared Admin Light/Dark Theme Toggle & Semantic Status Tokens

**Date:** 2026-11-28  
**Target:** Mount shared `<ThemeSwitcher />` in `AdminLayout` and convert all `36` admin files + `2` shared UI primitives (`Checkbox.tsx`, `Select.tsx`) onto dual-theme WCAG-verified CSS variables  
**Spec:** `docs/superpowers/specs/2026-11-28-admin-light-dark-theme-design.md`  
**Plan:** `docs/superpowers/plans/2026-11-28-admin-light-dark-theme.md`  
**Refs:** ADR-0036 (builds on ADR-0034 & ADR-0035)

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. Exact File Paths & One-Line Purpose

| Layer / File Path | Action | Purpose |
| :--- | :--- | :--- |
| `src/app/globals.css` | Modify | Define semantic status variables (`--ok-*`, `--danger-*`, `--info-*`) and verify `ADR-0035` tokens (`--control-line`, `--panel-shadow`). |
| `src/components/ui/Checkbox.tsx` | Modify | Convert checkbox box, focus ring, `--gold` amber check, `--ok-solid` emerald check, & labels to CSS tokens. |
| `src/components/ui/Select.tsx` | Modify | Convert dropdown trigger, chevron, listbox panel, focus hover, & selected option colors to CSS tokens. |
| `src/app/admin/layout.tsx` | Modify | Mount shared `<ThemeSwitcher />` in sticky header and convert shell header/buttons/footer to semantic variables. |
| `src/components/admin/AdminHeaderTabs.tsx` | Modify | Convert admin tab strip and active state onto `--line`, `--surface-hover`, `--gold-strong`, and `--muted`. |
| `src/app/admin/login/page.tsx`, `src/app/admin/setup/page.tsx` | Modify | Convert outer backdrop and auth card frames onto `--bg`, `--surface`, `--line`, `--gold*`, and `--panel-shadow`. |
| `src/components/admin/LoginForm.tsx`, `SetupForm.tsx` | Modify | Convert form labels, `--control-line` inputs, `--danger-*` error alerts, and `--gold` buttons. |
| `src/app/admin/page.tsx`, `categories/page.tsx`, `notes/page.tsx`, `vessels/page.tsx`, `journal/page.tsx`, `journal/new/page.tsx`, `journal/[id]/edit/page.tsx`, `products/new/page.tsx`, `products/[id]/edit/page.tsx` | Modify | Convert page breadcrumbs, `<h1>` headings, muted subtitles, hairline dividers, and `+ Tambah...` links. |
| `src/components/admin/CatalogTable.tsx`, `QuickStockToggle.tsx`, `categories/CategoryTable.tsx`, `notes/FragranceNoteTable.tsx`, `journal/JournalTable.tsx`, `vessels/BespokeVesselManager.tsx` | Modify | Convert tables, search bars, image frames, `--ok-*`/`--gold*`/`--danger-*` status pills, and icon/delete buttons. |
| `src/components/admin/categories/CategoryModal.tsx`, `notes/FragranceNoteModal.tsx`, `notes/NoteBespokeFields.tsx` | Modify | Convert dialogs, raw checkbox accent (`CategoryModal`), and color swatches (`NoteBespokeFields`) onto Light/Dark tokens. |
| `src/components/admin/form/ProductFormCoordinator.tsx`, `BasicInfoFields.tsx`, `FragrancePyramidFields.tsx`, `MasterNotePalette.tsx`, `MasterNoteChip.tsx`, `NoteStoryFields.tsx`, `VariantManagerTable.tsx`, `ImageUploader.tsx` | Modify | Migrate product form slices & `242`-LOC coordinator via 1:1 token replacements (`--info-*`/`--danger-*`/`--gold*` tabs). |
| `src/components/admin/journal/JournalFormCoordinator.tsx`, `JournalCoverImageField.tsx`, `JournalBasicInfoFields.tsx`, `JournalContentEditorFields.tsx` | Modify | Migrate journal form slices & `237`-LOC coordinator onto semantic CSS tokens with zero LOC growth. |

---

## 2. Explicit "Do Not Touch" List

1. **No `.storefront-aurora*` on Admin routes:** Backoffice pages stay crisp paper/carbon surfaces without decorative ember/vermilion radial washes (`ADR-0033`).
2. **`src/components/common/ThemeSwitcher.tsx` internals (`fgr_theme` storage logic):** Reuse `<ThemeSwitcher />` as-is inside `AdminLayout`; do not split `fgr_theme` into `fgr_admin_theme`.
3. **`src/actions/**`, `src/lib/**`, `src/types/**`, `supabase/**`:** Zero backend logic, queries, validation schemas, or SQL changes.
4. **Public storefront components (`src/components/home/**`, `src/components/bespoke/**`, `src/components/catalog/**`, `Header.tsx`):** Untouched here (covered cleanly by `ADR-0034` and `ADR-0035`).

---

## 3. Exact Change Instructions — Phase 1: Tokens, UI Primitives, Shell & Auth

### Step 1A: Add Semantic Status Tokens (`src/app/globals.css`)

**Current (`src/app/globals.css`, lines 19–26 `:root`):**
```css
  --gold: #9A5B13;
  --gold-strong: #783F04;
  --gold-ink: #FFFFFF;
  --gold-soft: rgba(154, 91, 19, 0.10);
  --gold-border: rgba(154, 91, 19, 0.40);
  --control-line: #8F877C;
  --panel-shadow: 0 12px 32px -12px rgba(20, 18, 16, 0.08);
  --pcard-glow-opacity: 0.42;
```

**Replace with:**
```css
  --gold: #9A5B13;
  --gold-strong: #783F04;
  --gold-ink: #FFFFFF;
  --gold-soft: rgba(154, 91, 19, 0.10);
  --gold-border: rgba(154, 91, 19, 0.40);
  --control-line: #8F877C;
  --panel-shadow: 0 12px 32px -12px rgba(20, 18, 16, 0.08);
  --ok-bg: rgba(5, 150, 105, 0.11);
  --ok-text: #065F46;
  --ok-border: rgba(5, 150, 105, 0.35);
  --ok-solid: #047857;
  --ok-dot: #059669;
  --danger-bg: rgba(179, 38, 30, 0.10);
  --danger-text: #9F1239;
  --danger-border: rgba(179, 38, 30, 0.32);
  --danger-dot: #B3261E;
  --info-bg: rgba(2, 132, 199, 0.10);
  --info-text: #075985;
  --info-border: rgba(2, 132, 199, 0.32);
  --pcard-glow-opacity: 0.42;
```

**Current (`src/app/globals.css`, lines 59–66 `[data-theme="dark"]`):**
```css
  --gold: #FBBF24;
  --gold-strong: #FCD34D;
  --gold-ink: #141210;
  --gold-soft: rgba(251, 191, 36, 0.12);
  --gold-border: rgba(251, 191, 36, 0.45);
  --control-line: #63636B;
  --panel-shadow: 0 20px 44px -16px rgba(0, 0, 0, 0.65);
  --pcard-glow-opacity: 0.95;
```

**Replace with:**
```css
  --gold: #FBBF24;
  --gold-strong: #FCD34D;
  --gold-ink: #141210;
  --gold-soft: rgba(251, 191, 36, 0.12);
  --gold-border: rgba(251, 191, 36, 0.45);
  --control-line: #63636B;
  --panel-shadow: 0 20px 44px -16px rgba(0, 0, 0, 0.65);
  --ok-bg: rgba(2, 44, 34, 0.75);
  --ok-text: #34D399;
  --ok-border: rgba(16, 185, 129, 0.30);
  --ok-solid: #10B981;
  --ok-dot: #34D399;
  --danger-bg: rgba(76, 5, 25, 0.65);
  --danger-text: #FDA4AF;
  --danger-border: rgba(244, 63, 94, 0.32);
  --danger-dot: #F87171;
  --info-bg: rgba(56, 189, 248, 0.12);
  --info-text: #38BDF8;
  --info-border: rgba(56, 189, 248, 0.30);
  --pcard-glow-opacity: 0.95;
```

### Step 1B: Dual-Theme UI Primitives (`src/components/ui/Checkbox.tsx`, `src/components/ui/Select.tsx`)

**Current (`Checkbox.tsx`, lines 24–28, 45–47, 65–74):**
```tsx
  const accentStyles =
    accentColor === 'emerald'
      ? 'peer-checked:bg-emerald-500 peer-checked:border-emerald-500 text-neutral-950'
      : 'peer-checked:bg-amber-500 peer-checked:border-amber-500 text-neutral-950';
```
```tsx
        <span
          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border border-neutral-700 bg-neutral-900 transition-all duration-150 peer-focus-visible:ring-2 peer-focus-visible:ring-amber-400 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-neutral-950 peer-checked:[&>svg]:opacity-100 ${accentStyles} ${className}`}
        >
```
```tsx
          {label && (
            <span className="text-xs sm:text-sm text-neutral-300 font-sans group-hover:text-neutral-100 transition-colors">
              {label}
            </span>
          )}
          {description && (
            <span className="font-mono text-[10px] text-neutral-500 mt-0.5">
              {description}
            </span>
          )}
```

**Replace with:**
```tsx
  const accentStyles =
    accentColor === 'emerald'
      ? 'peer-checked:bg-[var(--ok-solid)] peer-checked:border-[var(--ok-solid)] text-[var(--gold-ink)]'
      : 'peer-checked:bg-[var(--gold)] peer-checked:border-[var(--gold)] text-[var(--gold-ink)]';
```
```tsx
        <span
          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border border-[var(--control-line)] bg-[var(--bg)] transition-all duration-150 peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--gold)] peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-[var(--bg)] peer-checked:[&>svg]:opacity-100 ${accentStyles} ${className}`}
        >
```
```tsx
          {label && (
            <span className="text-xs sm:text-sm text-[var(--ink)]/85 font-sans group-hover:text-[var(--ink)] transition-colors">
              {label}
            </span>
          )}
          {description && (
            <span className="font-mono text-[10px] text-[var(--muted)] mt-0.5">
              {description}
            </span>
          )}
```

**Current (`Select.tsx`, lines 115, 132–140, 155, 173–185):**
```tsx
          className="block font-mono text-xs uppercase tracking-wider text-neutral-400 mb-1.5"
```
```tsx
        className={`w-full flex items-center justify-between rounded-xl border border-neutral-800 bg-neutral-900 text-neutral-100 transition-colors focus:border-amber-400 focus:outline-none cursor-pointer ${
          isSm ? 'px-2.5 py-1.5 text-xs' : 'px-4 py-2.5 text-sm'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:border-neutral-700'}`}
      >
        <span className="truncate">{selectedOption ? selectedOption.label : placeholder}</span>
        <svg
          className={`w-4 h-4 text-neutral-400 shrink-0 ml-2 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-amber-400' : ''
          }`}
```
```tsx
          className={`absolute left-0 right-0 z-50 rounded-xl border border-neutral-800 bg-neutral-900/95 backdrop-blur-md py-1.5 shadow-2xl max-h-60 overflow-y-auto focus:outline-none ${
```
```tsx
                  isSelected
                    ? 'bg-amber-500/10 text-amber-400 font-medium'
                    : isFocused
                      ? 'bg-neutral-800/80 text-white'
                      : 'text-neutral-200'
                } ${option.disabled ? 'opacity-40 cursor-not-allowed' : ''}`}
              >
                <span className="truncate">{option.label}</span>
                {isSelected && (
                  <svg className="w-3.5 h-3.5 text-amber-400 shrink-0 ml-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
```

**Replace cleanly with:**
- Line 115: `text-[var(--muted)]`
- Line 132–134: `border-[var(--control-line)] bg-[var(--surface)] text-[var(--ink)] ... focus:border-[var(--gold)]` and `hover:border-[var(--ink)]/60`
- Line 138–139: `text-[var(--muted)]`, `isOpen ? 'rotate-180 text-[var(--gold)]' : ''`
- Line 155: `border-[var(--line)] bg-[var(--surface)]/95 backdrop-blur-md py-1.5 [box-shadow:var(--panel-shadow)]`
- Line 174–182: `isSelected ? 'bg-[var(--gold-soft)] text-[var(--gold-strong)] font-medium' : isFocused ? 'bg-[var(--surface-hover)] text-[var(--ink)]' : 'text-[var(--ink)]/90'`, checkmark `text-[var(--gold-strong)]`.

### Step 1C: Mount `<ThemeSwitcher />` & Theme Shell / Tabs (`src/app/admin/layout.tsx`, `AdminHeaderTabs.tsx`)

**Current (`src/app/admin/layout.tsx`, lines 1–54):**
```tsx
import React from 'react';
import Link from 'next/link';
import { logoutAdminAction } from '../../actions/auth.ts';
```
*(lines 11–52)*:
```tsx
    <div className="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col font-sans">
      <header className="sticky top-0 z-40 border-b border-neutral-900 bg-neutral-950/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-4">
            <Link href="/admin" className="font-serif text-lg font-bold tracking-wider text-amber-400">
              FGR BACKOFFICE
            </Link>
            <span className="hidden sm:inline-block rounded-full bg-neutral-900 px-2.5 py-0.5 text-[11px] font-medium border border-neutral-800 text-neutral-400">
              Katalog & Stok
            </span>
          </div>

          <div className="flex items-center gap-4 sm:gap-6 text-xs sm:text-sm">
            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-neutral-400 hover:text-amber-400 transition"
            >
              Lihat Etalase Publik ↗
            </Link>

            <form action={logoutAdminAction}>
              <button
                type="submit"
                className="rounded-lg border border-neutral-800 bg-neutral-900/80 px-3 py-1.5 text-xs font-medium text-neutral-300 transition hover:border-rose-500/40 hover:bg-rose-950/40 hover:text-rose-300 cursor-pointer"
              >
                Keluar
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl w-full flex-1 px-6 py-8">
        {children}
      </main>

      <footer className="border-t border-neutral-900 bg-neutral-950 py-6 text-center text-xs text-neutral-600">
        FGR Parfums Backoffice Management System &copy; 2026
      </footer>
    </div>
```

**Replace with:**
- Add import `import { ThemeSwitcher } from '../../components/common/ThemeSwitcher.tsx';`
- Root wrapper: `className="min-h-screen bg-[var(--bg)] text-[var(--ink)] flex flex-col font-sans transition-colors"`
- Header: `className="sticky top-0 z-40 border-b border-[var(--line)] bg-[var(--bg)]/85 backdrop-blur-md"`
- Title link: `text-[var(--gold)]`, pill: `bg-[var(--surface)] px-2.5 py-0.5 text-[11px] font-medium border border-[var(--line)] text-[var(--muted)]`
- Action cluster: add `<ThemeSwitcher />` before `<Link href="/" ... className="text-[var(--muted)] hover:text-[var(--gold)] transition">`, and style logout button: `border border-[var(--control-line)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink)]/85 transition hover:border-[var(--danger-border)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)] cursor-pointer`
- Footer: `border-t border-[var(--line)] bg-[var(--bg)] py-6 text-center text-xs text-[var(--muted)]`

**Current (`AdminHeaderTabs.tsx`, lines 26–39):**
```tsx
    <nav className="flex flex-wrap items-center gap-2 border-b border-neutral-800 pb-3 font-mono text-xs uppercase tracking-wider">
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          className={`rounded-lg px-4 py-2 transition-colors ${
            tab.active
              ? 'bg-neutral-800 text-amber-400 font-semibold'
              : 'text-neutral-400 hover:bg-neutral-900 hover:text-neutral-200'
          }`}
        >
```

**Replace with:**
- Nav border: `border-b border-[var(--line)]`
- Active tab: `'bg-[var(--surface-hover)] text-[var(--gold-strong)] font-semibold border border-[var(--line)]'`
- Inactive tab: `'text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--ink)]'`

### Step 1D: Auth Screens (`login/page.tsx`, `setup/page.tsx`, `LoginForm.tsx`, `SetupForm.tsx`) & Route Headers (`9` Admin Page Files)

Map every dark literal cleanly as follows:
- **Wrappers (`login/page.tsx` line 9, `setup/page.tsx` line 14):** `bg-neutral-950 ... text-neutral-100` $\rightarrow$ `bg-[var(--bg)] ... text-[var(--ink)]`; inner auth card (`line 10`/`line 15`): `border-[var(--line)] bg-[var(--surface)]/90 p-8 backdrop-blur-md [box-shadow:var(--panel-shadow)]`; badge pill: `bg-[var(--gold-soft)] ... text-[var(--gold-strong)] border border-[var(--gold-border)]`; subcopy: `text-[var(--muted)]`.
- **`LoginForm.tsx` & `SetupForm.tsx`:** error banner $\rightarrow$ `border-[var(--danger-border)] bg-[var(--danger-bg)] p-3 text-xs text-[var(--danger-text)]`; labels $\rightarrow$ `text-[var(--muted)]`; inputs $\rightarrow$ `border-[var(--control-line)] bg-[var(--bg)] text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)]`; submit CTA $\rightarrow$ `bg-[var(--gold)] ... text-[var(--gold-ink)] hover:bg-[var(--gold-strong)]`; setup link $\rightarrow$ `text-[var(--gold)]`.
- **Route Headers (`admin/page.tsx`, `categories`, `notes`, `vessels`, `journal`, `journal/new`, `journal/[id]/edit`, `products/new`, `products/[id]/edit`):**
  - Breadcrumb container `text-neutral-500` $\rightarrow$ `text-[var(--muted)]`; hover link $\rightarrow$ `hover:text-[var(--gold)]` / `hover:text-[var(--ink)]`; active segment `text-amber-400` / `text-neutral-300` $\rightarrow$ `text-[var(--gold)]` / `text-[var(--ink)]`.
  - Section divider `border-neutral-900` $\rightarrow$ `border-[var(--line)]`; `<h1>` `text-neutral-100` $\rightarrow$ `text-[var(--ink)]`; subtitle `text-neutral-400` $\rightarrow$ `text-[var(--muted)]`.
  - Primary links (`+ Tambah Wewangian` in `admin/page.tsx`, `+ Tulis Artikel Baru` in `journal/page.tsx`): `bg-[var(--gold)] text-[var(--gold-ink)] hover:bg-[var(--gold-strong)]`.

---

## 4. Exact Change Instructions — Phase 2 & Phase 3

### Step 2A: Stock Toggle Badges (`src/components/admin/QuickStockToggle.tsx`, lines 13–21 & 45–61)

**Current (`QuickStockToggle.tsx`, lines 13–21, 46–61):**
```tsx
const STATUS_OPTIONS: Array<{
  value: AvailabilityStatus;
  label: string;
  colorClass: string;
}> = [
  { value: 'IN_STOCK', label: 'Ready', colorClass: 'text-emerald-400 bg-emerald-950/80 border-emerald-500/30' },
  { value: 'PRE_ORDER', label: 'PO', colorClass: 'text-amber-400 bg-amber-950/80 border-amber-500/30' },
  { value: 'OUT_OF_STOCK', label: 'Habis', colorClass: 'text-rose-400 bg-rose-950/80 border-rose-500/30' },
];
```
```tsx
    <div className="flex items-center gap-1.5 bg-neutral-950/80 rounded-xl p-1 border border-neutral-800">
      <span className="text-[11px] font-mono text-neutral-400 px-1.5">{variantName}</span>
...
                isSelected
                  ? opt.colorClass
                  : 'border-transparent text-neutral-500 hover:text-neutral-300 hover:bg-neutral-900'
```

**Replace with:**
```tsx
const STATUS_OPTIONS: Array<{
  value: AvailabilityStatus;
  label: string;
  colorClass: string;
}> = [
  { value: 'IN_STOCK', label: 'Ready', colorClass: 'text-[var(--ok-text)] bg-[var(--ok-bg)] border-[var(--ok-border)]' },
  { value: 'PRE_ORDER', label: 'PO', colorClass: 'text-[var(--gold-strong)] bg-[var(--gold-soft)] border-[var(--gold-border)]' },
  { value: 'OUT_OF_STOCK', label: 'Habis', colorClass: 'text-[var(--danger-text)] bg-[var(--danger-bg)] border-[var(--danger-border)]' },
];
```
- Wrapper line 46: `bg-[var(--bg)]/90 ... border-[var(--line)]`, `variantName` `text-[var(--muted)]`, unselected pill: `'border-transparent text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface)]'`.

### Step 2B: Tables & Vessels Manager (`CatalogTable`, `CategoryTable`, `FragranceNoteTable`, `JournalTable`, `BespokeVesselManager`)

Apply exact token replacements across all 5 table/console components:
- **Search inputs (`CatalogTable` line 51, `JournalTable` line 48):** `border-[var(--control-line)] bg-[var(--bg)] ... text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)]`.
- **Table wrappers & rows:** wrapper `border-[var(--line)] bg-[var(--surface)]/85`, `<thead>` `border-b border-[var(--line)] bg-[var(--surface-hover)]/75 text-[var(--muted)]`, `<tbody divide->` `divide-[var(--line)]`, `<tr hover>` `hover:bg-[var(--surface-hover)]/45`.
- **Thumbnails (`CatalogTable` line 76, `JournalTable` line 80):** `border-[var(--line)] bg-[var(--bg)]`.
- **Semantic pills:**
  - `Aktif` / `PUBLISHED` / `Ready` (`BespokeVesselManager` line 135, `JournalTable` line 125): `border-[var(--ok-border)] bg-[var(--ok-bg)] text-[var(--ok-text)]` + dot `bg-[var(--ok-dot)]`; saved confirmation (`BespokeVesselManager` line 208): `text-[var(--ok-text)]`.
  - `Sedang Habis` / error banners / `Hapus` hovers (`BespokeVesselManager` line 93 & 136, `CategoryTable` line 69 & 152, `FragranceNoteTable` line 69 & 172, `CatalogTable` line 148, `JournalTable` line 150): `border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)]` + dot `bg-[var(--danger-dot)]`; delete button base `text-[var(--muted)] ... hover:border-[var(--danger-border)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)]`.
  - `Arsip` / `DRAFT` / `Nonaktif`: `border-[var(--control-line)] bg-[var(--bg)] text-[var(--muted)]` + dot `bg-[var(--muted)]`.
  - Gold buttons (`+ Tambah Kategori`, `+ Tambah Catatan Aroma`, `Simpan Harga`): `bg-[var(--gold)] ... text-[var(--gold-ink)] hover:bg-[var(--gold-strong)]`.
  - Gold pills (`CategoryTable` line 120 count, `FragranceNoteTable` lines 116 & 137 surcharge/usage, `JournalTable` line 106 category): `border border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold-strong)]`.
  - Swatch ring (`FragranceNoteTable` line 107): `border-[var(--ink)]/20`.
  - Number inputs (`BespokeVesselManager` lines 171 & 197): `border-[var(--control-line)] bg-[var(--bg)] text-[var(--ink)] focus:border-[var(--gold)]`, formatted Rp preview (`lines 155, 181`): `text-[var(--gold)]`.

### Step 2C: Modals & Bespoke Note Fields (`CategoryModal.tsx`, `FragranceNoteModal.tsx`, `NoteBespokeFields.tsx`)

- **Dialog frames (`CategoryModal` lines 72–93, `FragranceNoteModal` lines 121–143):** Keep backdrop `bg-black/75 backdrop-blur-sm`; inner box $\rightarrow$ `border-[var(--line)] bg-[var(--surface)] p-6 text-[var(--ink)] [box-shadow:var(--panel-shadow)]`; header border `border-[var(--line)]`, heading `text-[var(--gold)]`, close button `text-[var(--muted)] hover:text-[var(--ink)]`, error box `border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)]`.
- **Modal form inputs (`CategoryModal` & `FragranceNoteModal`):** Labels `text-[var(--muted)]`, required dot `text-[var(--gold)]`, `<input>`/`<textarea>` `border-[var(--control-line)] bg-[var(--bg)] text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)]`, Cancel `text-[var(--muted)] hover:bg-[var(--surface-hover)]`, Save `bg-[var(--gold)] text-[var(--gold-ink)] hover:bg-[var(--gold-strong)]`.
- **Native checkbox (`CategoryModal.tsx`, line 151):** Replace `className="rounded border-neutral-800 bg-neutral-950 text-amber-500 focus:ring-amber-500/20"` with `className="rounded border-[var(--control-line)] bg-[var(--bg)] accent-[var(--gold)]"`, label `text-[var(--ink)]/90`.
- **Bespoke sub-panel (`NoteBespokeFields.tsx`, lines 36–118):** Box `border-[var(--line)] bg-[var(--bg)]/80`; header border `border-[var(--line)]`, title `text-[var(--gold)]`; numeric input `border-[var(--control-line)] bg-[var(--surface)] text-[var(--ink)] focus:border-[var(--gold)]`; native `<input type="color">` (`line 96`) `border-[var(--control-line)] bg-[var(--surface)]`; preset swatches (`line 106–110`): active `'border-[var(--gold)] ring-2 ring-[var(--gold-border)]'`, default `'border-[var(--ink)]/20'`.

### Step 3A: Product Pyramid Tabs & Master Note Palette (`FragrancePyramidFields.tsx`, `MasterNotePalette.tsx`, `MasterNoteChip.tsx`)

**Current (`FragrancePyramidFields.tsx`, lines 28–32 — keeping total `236` LOC):**
```tsx
const LAYER_TABS: Array<{ key: NoteLayer; shortLabel: string; label: string; activeClass: string }> = [
  { key: 'top', shortLabel: 'Top', label: 'Top Notes', activeClass: 'bg-sky-500/10 text-sky-400 border border-sky-500/30' },
  { key: 'middle', shortLabel: 'Heart', label: 'Heart Notes', activeClass: 'bg-rose-500/10 text-rose-400 border border-rose-500/30' },
  { key: 'base', shortLabel: 'Base', label: 'Base Notes', activeClass: 'bg-amber-500/10 text-amber-400 border border-amber-500/30' },
];
```

**Replace with:**
```tsx
const LAYER_TABS: Array<{ key: NoteLayer; shortLabel: string; label: string; activeClass: string }> = [
  { key: 'top', shortLabel: 'Top', label: 'Top Notes', activeClass: 'bg-[var(--info-bg)] text-[var(--info-text)] border border-[var(--info-border)]' },
  { key: 'middle', shortLabel: 'Heart', label: 'Heart Notes', activeClass: 'bg-[var(--danger-bg)] text-[var(--danger-text)] border border-[var(--danger-border)]' },
  { key: 'base', shortLabel: 'Base', label: 'Base Notes', activeClass: 'bg-[var(--gold-soft)] text-[var(--gold-strong)] border border-[var(--gold-border)]' },
];
```
- **Remaining classes inside `FragrancePyramidFields.tsx` (1:1 replacements):** section panel `border-[var(--line)] bg-[var(--surface)]/85`, dividers `border-[var(--line)]`, unselected tab `text-[var(--muted)] hover:text-[var(--ink)]`, search input `border-[var(--control-line)] bg-[var(--bg)] text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)]`, `+ Pilih` button `bg-[var(--surface-hover)] text-[var(--ink)] hover:bg-[var(--line)]`, selected pills tray `border-[var(--line)] bg-[var(--bg)]/80`, pill chip `border-[var(--control-line)] bg-[var(--surface)] text-[var(--ink)]`, remove `×` `text-[var(--muted)] hover:text-[var(--danger-text)] focus-visible:outline-[var(--gold)]`.

**Current (`MasterNoteChip.tsx`, lines 13–14, 54–58, 74–86):**
```tsx
export const MASTER_CHIP_FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2';
```
```tsx
  const toneClass = isSelected
    ? 'border-amber-400/80 bg-amber-500/25 text-amber-100 font-semibold shadow-sm shadow-amber-500/15'
    : isEnterTarget
      ? 'border-amber-400/25 bg-amber-500/[0.06] text-neutral-100 hover:border-amber-400/40 hover:bg-amber-500/10'
      : 'border-neutral-800/90 bg-neutral-900/90 text-neutral-300 hover:border-neutral-700 hover:text-neutral-100';
```
```tsx
        <span className="text-[10px] text-neutral-400">· {item.totalUsage}</span>
...
        <span className="rounded bg-neutral-800 px-1 text-[9px] text-neutral-400">
...
            className="inline-flex items-center justify-center rounded border border-amber-400/30 bg-amber-500/10 px-1 py-0.5 text-amber-200/90"
```

**Replace cleanly with:**
- `MASTER_CHIP_FOCUS_RING`: `focus-visible:outline-2 focus-visible:outline-[var(--gold)] focus-visible:outline-offset-2`
- `toneClass`:
  - `isSelected`: `'border-[var(--gold)] bg-[var(--gold-soft)] text-[var(--gold-strong)] font-semibold'`
  - `isEnterTarget`: `'border-[var(--gold-border)] bg-[var(--bg)] text-[var(--ink)] hover:border-[var(--gold)] hover:bg-[var(--gold-soft)]'`
  - default: `'border-[var(--line)] bg-[var(--surface)] text-[var(--ink)]/85 hover:border-[var(--control-line)] hover:text-[var(--ink)]'`
- Usage count (`line 75`): `text-[var(--muted)]`; cross-layer badge (`line 78`): `bg-[var(--surface-hover)] text-[var(--muted)]`; Enter key pill (`line 86`): `border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold-strong)]`.

- **`MasterNotePalette.tsx`:** container `border-[var(--line)] bg-[var(--bg)]/80`; labels `text-[var(--muted)]`; active `"Semua"`/family buttons `border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold-strong)]`, inactive `border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--ink)]`; fuzzy hint `text-[var(--gold)]`; blocked notice `border-[var(--line)] bg-[var(--surface)] text-[var(--gold-strong)]`; inline create CTA `border-dashed border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold-strong)]`.

### Step 3B: Product & Journal Form Coordinators & Remaining Slices (`ProductFormCoordinator` `242` LOC, `JournalFormCoordinator` `237` LOC)

Apply single-line 1-to-1 substitutions keeping exact LOC counts:
- **`ProductFormCoordinator.tsx` (`242` LOC):**
  - Line 184 error banner: `border-[var(--danger-border)] bg-[var(--danger-bg)] p-4 text-xs sm:text-sm text-[var(--danger-text)]`
  - Line 216 sticky bar: `border-[var(--line)] bg-[var(--bg)]/95 p-4 backdrop-blur-md [box-shadow:var(--panel-shadow)]`
  - Line 219 back link: `text-[var(--muted)] hover:text-[var(--ink)]`
  - Line 227 submit button: `bg-[var(--gold)] px-6 py-3 text-xs sm:text-sm font-semibold text-[var(--gold-ink)] transition hover:bg-[var(--gold-strong)]`
- **`JournalFormCoordinator.tsx` (`237` LOC):**
  - Line 178 error banner: `border-[var(--danger-border)] bg-[var(--danger-bg)] p-4 text-xs text-[var(--danger-text)]`
  - Line 211 border divider: `border-t border-[var(--line)]`
  - Line 222 `"Batal"` link: `border-[var(--control-line)] bg-[var(--surface)] px-5 py-2.5 text-xs sm:text-sm text-[var(--muted)] hover:text-[var(--ink)]`
  - Line 229 submit button: `bg-[var(--gold)] px-6 py-2.5 text-xs sm:text-sm font-semibold text-[var(--gold-ink)] transition hover:bg-[var(--gold-strong)]`
- **Product Slices (`BasicInfoFields`, `NoteStoryFields`, `VariantManagerTable`, `ImageUploader`):**
  - Panel containers `border-[var(--line)] bg-[var(--surface)]/85`, dividers `border-[var(--line)]`, headings `text-[var(--ink)]`, labels/hints `text-[var(--muted)]`, inputs/textareas `border-[var(--control-line)] bg-[var(--bg)] text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)]`.
  - `BasicInfoFields.tsx` category pills (`lines 158–159`): selected `bg-[var(--gold)] text-[var(--gold-ink)] font-semibold`, unselected `bg-[var(--bg)] border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)]`.
  - `VariantManagerTable.tsx`: `+ Tambah Varian` `border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold-strong)]`; price input `text-[var(--gold)]`; delete `text-[var(--muted)] hover:text-[var(--danger-text)]`.
  - `ImageUploader.tsx`: dropbox (`line 175`) `border-dashed border-[var(--control-line)] bg-[var(--bg)] hover:border-[var(--gold)] hover:bg-[var(--surface-hover)]`; image tiles (`lines 138–167`): `img.isPrimary ? 'border-[var(--gold)]' : 'border-[var(--line)]'`, badge `img.isPrimary ? 'bg-[var(--gold)] text-[var(--gold-ink)]' : 'bg-[var(--surface)]/90 text-[var(--muted)] hover:text-[var(--gold)]'`, remove `bg-[var(--surface)]/90 text-[var(--muted)] hover:text-[var(--danger-text)]`.
- **Journal Slices (`JournalCoverImageField`, `JournalBasicInfoFields`, `JournalContentEditorFields`):**
  - Panel containers `border-[var(--line)] bg-[var(--surface)]/85`, headings `text-[var(--ink)]`, labels/stars `text-[var(--muted)]` / `text-[var(--gold)]`, inputs `border-[var(--control-line)] bg-[var(--bg)] text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)]`, disabled slug field (`JournalBasicInfoFields` line 79) `bg-[var(--surface)] text-[var(--muted)] cursor-not-allowed`, cover frame (`JournalCoverImageField` line 23) `border-[var(--line)] bg-[var(--bg)]`, file button (`line 36`) `file:bg-[var(--surface-hover)] file:text-[var(--ink)] hover:file:bg-[var(--line)]`, section counter (`JournalContentEditorFields` line 61) `text-[var(--gold)]`, product chips (`lines 94–96`) selected `'border-[var(--gold)] bg-[var(--gold-soft)] text-[var(--gold-strong)] font-medium'` / unselected `'border-[var(--line)] bg-[var(--bg)] text-[var(--muted)] hover:border-[var(--control-line)] hover:text-[var(--ink)]'`.

---

## 5. Numbered Execution Order

1. Edit `src/app/globals.css`: add `--ok-*`, `--danger-*`, and `--info-*` semantic variables inside `:root` and `[data-theme="dark"]` (and define `--control-line` + `--panel-shadow` if `ADR-0035` has not landed yet).
2. Edit `src/components/ui/Checkbox.tsx` and `src/components/ui/Select.tsx`.
3. Edit `src/app/admin/layout.tsx` (mount `<ThemeSwitcher />` + theme shell) and `src/components/admin/AdminHeaderTabs.tsx`.
4. Edit `/admin/login` (`page.tsx`, `LoginForm.tsx`), `/admin/setup` (`page.tsx`, `SetupForm.tsx`), and the `9` management route page headers (`admin/page.tsx`, `categories/page.tsx`, `notes/page.tsx`, `vessels/page.tsx`, `journal/page.tsx`, `journal/new/page.tsx`, `journal/[id]/edit/page.tsx`, `products/new/page.tsx`, `products/[id]/edit/page.tsx`). Run Gate 1: `npx tsc --noEmit`.
5. Edit tables & stock/vessel consoles (`QuickStockToggle`, `CatalogTable`, `CategoryTable`, `FragranceNoteTable`, `JournalTable`, `BespokeVesselManager`) and modals (`CategoryModal`, `FragranceNoteModal`, `NoteBespokeFields`). Run Gate 2: `npm run drift:check`.
6. Edit product form modules (`ProductFormCoordinator`, `BasicInfoFields`, `FragrancePyramidFields`, `MasterNotePalette`, `MasterNoteChip`, `NoteStoryFields`, `VariantManagerTable`, `ImageUploader`) and journal form modules (`JournalFormCoordinator`, `JournalCoverImageField`, `JournalBasicInfoFields`, `JournalContentEditorFields`) using strict 1-to-1 class replacements (`<= 242` LOC). Run Gate 3: `npm run drift:check`.
7. Run dark-literal leak check across admin & UI primitives:
   `rg -n "(neutral-|text-white|bg-black|emerald-|rose-|red-|sky-|amber-)" src/app/admin src/components/admin src/components/ui/Checkbox.tsx src/components/ui/Select.tsx`
   Confirm only intentional dark modal scrims (`bg-black/75` backdrops inside `CategoryModal`/`FragranceNoteModal`) remain.
8. Clear stale dev chunks (`rm -rf .next/dev`), run full verification (`npm run drift:check && npm test && npm run build:check`), hard-refresh (`Cmd+Shift+R`), and inspect Light/Dark parity + Storefront `fgr_theme` sync across all `/admin/*` tabs, portals (`FragranceNoteModal`), and auth pages.
9. Mark Spec (`Status: Implemented`) & Plan (`Status: Complete`), and update `docs/SESSION_STATE.md` + `CHANGELOG.md`.

---

## 6. Acceptance Criteria Checklist

- [ ] `<ThemeSwitcher />` is visible in `AdminLayout` header and switches `/admin/*` identically with public storefront via shared `fgr_theme` (`data-theme="light" | "dark"`), with zero reload FOUC and synced native `color-scheme` (`<input type="color">`, scrollbars).
- [ ] `Checkbox.tsx` (`amber` & `emerald` variants) and `Select.tsx` (trigger & listbox popover) render cleanly in Light Atelier and Dark Noir.
- [ ] Portaled `FragranceNoteModal`, inline `CategoryModal`, `/admin/login`, and `/admin/setup` conform seamlessly to active Light/Dark tokens.
- [ ] All status badges (`Ready`, `PO`, `Habis`, `Aktif`, `Nonaktif`, `PUBLISHED`, `DRAFT`, `Top/Heart/Base`) meet WCAG AA contrast (`>= 5.8:1`) via `--ok-*`, `--danger-*`, `--info-*`, and `--gold*`.
- [ ] Admin tables/forms remain free of `.storefront-aurora*` backdrops and retain zero `bg-neutral-950` / `emerald-950` / `rose-950` / `border-white/20` dark literals.
- [ ] Zero files exceed `250 LOC` (`ProductFormCoordinator` `<= 242`, `JournalFormCoordinator` `<= 237`, `FragrancePyramidFields` `<= 236`).
- [ ] Verification gates pass cleanly after final edit:
  - `npm run drift:check` (`✅ No drift detected`, 0 emojis, `< 250 LOC`)
  - `npm test` (`fail 0`)
  - `npm run build:check` (`tsc --noEmit && next build`, `0` errors)

