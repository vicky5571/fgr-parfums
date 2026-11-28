# Implementation Plan: Shared Admin Light/Dark Theme Toggle & Semantic Status Tokens

**Date:** 2026-11-28  
**Status:** Complete  
**Spec:** [2026-11-28-admin-light-dark-theme-design.md](../specs/2026-11-28-admin-light-dark-theme-design.md)  
**Refs:** ADR-0036 (Prerequisite: ADR-0035 tokens `--control-line`, `--panel-shadow`)

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. File Manifest & Complexity Budget (< 250 LOC Guard)

| File Group / Path | Action | Current -> Est. LOC | Responsibility |
| :--- | :--- | :--- | :--- |
| `src/app/globals.css` | Modify | 414 -> 438 `.css` | Add semantic status tokens (`--ok-*`, `--danger-*`, `--info-*`) alongside existing `ADR-0035` `--control-line`/`--panel-shadow` in `:root` & `[data-theme="dark"]` |
| `src/components/ui/Checkbox.tsx` | Modify | 79 -> 79 LOC | Convert checkbox box, focus ring, `--gold` amber check, `--ok-solid` emerald check, & label copy to CSS vars |
| `src/components/ui/Select.tsx` | Modify | 193 -> 193 LOC | Convert trigger button, chevron, popover listbox, hover & selected options to CSS vars |
| `src/app/admin/layout.tsx` | Modify | 54 -> 57 LOC | Import & mount `<ThemeSwitcher />`; convert header, badge, `"Keluar"`, canvas, & footer to CSS vars |
| `src/components/admin/AdminHeaderTabs.tsx` | Modify | 42 -> 42 LOC | Convert horizontal admin tab bar & active tab styling to `--surface-hover`, `--gold-strong`, `--line`, & `--muted` |
| `src/app/admin/login/page.tsx`, `setup/page.tsx`, `LoginForm.tsx`, `SetupForm.tsx` | Modify | 27–97 LOC each | Convert auth wrappers, cards, badges, inputs (`--control-line`), alerts (`--danger-*`), & primary `--gold` CTAs |
| `src/app/admin/page.tsx`, `categories`, `notes`, `vessels`, `journal`, `journal/new`, `journal/[id]/edit`, `products/new`, `products/[id]/edit` | Modify | 31–94 LOC each | Convert breadcrumbs, `<h1>` headings, subtitles, dividers, & primary action links across all 9 management routes |
| `CatalogTable.tsx`, `QuickStockToggle.tsx`, `CategoryTable.tsx`, `FragranceNoteTable.tsx`, `JournalTable.tsx`, `BespokeVesselManager.tsx` | Modify | 70–225 LOC each | Convert table containers, headers, search inputs, thumbnails, semantic `Ready`/`PO`/`Habis`/`Aktif`/`PUBLISHED` pills & buttons |
| `CategoryModal.tsx`, `FragranceNoteModal.tsx`, `NoteBespokeFields.tsx` | Modify | 123–219 LOC each | Convert modal cards (`document.body` portal inherits `data-theme`), inputs, surcharge presets, & liquid swatch rings (`border-[var(--ink)]/20`) |
| `ProductFormCoordinator.tsx`, `FragrancePyramidFields.tsx`, `BasicInfoFields.tsx`, `MasterNotePalette.tsx`, `MasterNoteChip.tsx`, `NoteStoryFields.tsx`, `VariantManagerTable.tsx`, `ImageUploader.tsx` | Modify | 56–242 LOC (`242` max) | Preserve `< 250 LOC` strictly via 1:1 token replacements across sticky bar, pyramid layer tabs (`--info-*`, `--danger-*`, `--gold*`), master note chips, variant table, & image dropbox |
| `JournalFormCoordinator.tsx`, `JournalBasicInfoFields.tsx`, `JournalContentEditorFields.tsx`, `JournalCoverImageField.tsx` | Modify | 55–237 LOC (`237` max) | Preserve `< 250 LOC` via 1:1 token replacements across journal cover box, textareas, auto-slug field, & related product chips |
| `docs/SESSION_STATE.md`, `CHANGELOG.md` | Modify | — | Log execution completion and triple verification pass |

---

## 2. Dependency-Ordered Engineering Phases

### Phase 1: Semantic CSS Tokens, UI Primitives & Admin Shell / Auth (`15` files)
- [x] **1.1 Define Semantic Status Variables (`src/app/globals.css`):**
  - Ensure `--control-line` (`#8F877C` / `#63636B`) and `--panel-shadow` (`ADR-0035`) are present in `:root` and `[data-theme="dark"]`.
  - Add `--ok-bg`, `--ok-text`, `--ok-border`, `--ok-solid`, `--ok-dot`, `--danger-bg`, `--danger-text`, `--danger-border`, `--danger-dot`, `--info-bg`, `--info-text`, `--info-border` cleanly inside both `:root` and `[data-theme="dark"]`.
- [x] **1.2 Convert Shared UI Primitives (`Checkbox.tsx`, `Select.tsx`):**
  - Replace hardcoded neutral/amber/emerald literals with semantic CSS variables (resolving `ADR-0034` deferred technical debt).
- [x] **1.3 Mount `<ThemeSwitcher />` & Theme Shell / Auth / Route Headers (`src/app/admin/layout.tsx`, `AdminHeaderTabs.tsx`, `login`, `setup`, `9` page headers):**
  - Mount `<ThemeSwitcher />` inside `AdminLayout` header beside `"Lihat Etalase Publik ↗"` and migrate layout, tabs, auth forms, and sub-route headers cleanly onto CSS vars.
  - **Verification Gate 1:** `npx tsc --noEmit` compiles cleanly (`0` errors).

### Phase 2: Operational Tables, Modals & Vessels Console (`9` files)
- [x] **2.1 Tables & Status Toggles (`CatalogTable.tsx`, `QuickStockToggle.tsx`, `CategoryTable.tsx`, `FragranceNoteTable.tsx`, `JournalTable.tsx`, `BespokeVesselManager.tsx`):**
  - Migrate containers, `<thead/>`, search bars (`--control-line`), status buttons/pills (`--ok-*`, `--gold*`, `--danger-*`), icon actions, & delete hover states.
- [x] **2.2 Modals & Bespoke Note Controls (`CategoryModal.tsx`, `FragranceNoteModal.tsx`, `NoteBespokeFields.tsx`):**
  - Convert modal surfaces to `bg-[var(--surface)] [box-shadow:var(--panel-shadow)]`, native checkbox in `CategoryModal.tsx` (`accent-[var(--gold)] border-[var(--control-line)]`), and preset swatch borders (`border-[var(--ink)]/20`).
  - **Verification Gate 2:** `npm run drift:check` (`✅ No drift detected`, zero emojis, all files `<= 250 LOC`).

### Phase 3: High-LOC Product & Journal Form Coordinators (`12` files)
- [x] **3.1 Product Form Coordinators & Slices (`ProductFormCoordinator.tsx` `242`, `FragrancePyramidFields.tsx` `236`, `BasicInfoFields.tsx` `222`, `MasterNotePalette.tsx`, `MasterNoteChip.tsx`, `NoteStoryFields.tsx`, `VariantManagerTable.tsx`, `ImageUploader.tsx`):**
  - Execute strictly 1-to-1 single-line class replacements preserving exact line counts (`<= 242 LOC`).
- [x] **3.2 Journal Form Coordinators & Slices (`JournalFormCoordinator.tsx` `237`, `JournalBasicInfoFields.tsx`, `JournalContentEditorFields.tsx`, `JournalCoverImageField.tsx`):**
  - Execute strictly 1-to-1 class replacements preserving `JournalFormCoordinator.tsx` at `237 LOC`.
  - **Verification Gate 3:** `npm run drift:check` confirming `0` files exceed `250 LOC`.

### Phase 4: Clean Dev Reload QA, Full Gate Suite & Docs Sync
- [x] **4.1 Clean Bundle Verification & Triple Gates:**
  - Execute `rm -rf .next/dev && npm run drift:check && npm test && npm run build:check`. _(All automated gates + `rg` dark-literal audit passed; interactive browser route walkthrough across Light/Dark left for visual verification)_
- [x] **4.2 Finalize Documentation:**
  - Update Spec `Status` to `Implemented`, Plan `Status` to `Complete`, `docs/SESSION_STATE.md`, and `CHANGELOG.md`.

---

## 3. Risks & Mitigations

| Risk | Mitigation |
| :--- | :--- |
| Exceeding `< 250 LOC` ceiling on `ProductFormCoordinator` (`242`), `JournalFormCoordinator` (`237`), or `FragrancePyramidFields` (`236`) | Perform strictly single-line 1:1 token replacements without adding JSX wrappers or multi-line expressions; enforce via `npm run drift:check` at Gate 2 and Gate 3. |
| Running `ADR-0036` before `ADR-0035` lands `--control-line` / `--panel-shadow` in `globals.css` | Phase 1 step `1.1` checks and guarantees both `--control-line` and `--panel-shadow` exist before any UI primitive or Admin input edits begin. |
| Leftover `*-950` status pills or faint `neutral-500/600` text in nested modal portals (`FragranceNoteModal`) | Migrate status badges centrally to `--ok-*` / `--danger-*` / `--info-*` (`>= 5.8:1`), verify `document.body` portals inherit `html[data-theme]`, and run `rg` audit over `src/app/admin src/components/admin src/components/ui`. |
| Split `.next/dev` dev chunk artifacts across 38 modified files | Clear `.next/dev` cleanly (`rm -rf .next/dev`) and hard-refresh before visual QA across Light & Dark modes. |
