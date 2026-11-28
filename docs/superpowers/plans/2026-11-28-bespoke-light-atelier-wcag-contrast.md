# Implementation Plan: Bespoke Light Atelier WCAG Contrast & Interactive Control Legibility

**Date:** 2026-11-28  
**Status:** Complete  
**Spec:** [2026-11-28-bespoke-light-atelier-wcag-contrast-design.md](../specs/2026-11-28-bespoke-light-atelier-wcag-contrast-design.md)  
**Refs:** ADR-0035

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. File Manifest & Complexity Budget (< 250 LOC Guard)

| File Path | Action | Est. LOC | Responsibility |
| :--- | :--- | :--- | :--- |
| `src/app/globals.css` | Modify | 414 LOC (`.css`) | Declare `--control-line` (`#8F877C` Light / `#63636B` Dark) and `--panel-shadow` without modifying `--line` |
| `src/components/bespoke/BespokeStepperHeader.tsx` | Modify | 82 LOC | Remove `/55` opacity attenuation (`2.44:1`) on locked steps; apply `--gold-strong` on active pill badge |
| `src/components/bespoke/BespokeCoordinator.tsx` | Modify | 197 LOC | Replace heavy `shadow-xl`/`shadow-lg` with theme-calibrated `[box-shadow:var(--panel-shadow)]` |
| `src/components/bespoke/VesselStep.tsx` | Modify | 187 LOC | Replace whole-card `opacity-55` out-of-stock dimming with `--surface/70` + full-contrast status copy; apply `--gold-strong` to selected card prices & Extrait concentration |
| `src/components/bespoke/PyramidStep.tsx` | Modify | 236 LOC | Upgrade active tier count badge text inside `--gold-soft` from `--gold` to `--gold-strong` |
| `src/components/bespoke/PyramidNoteCard.tsx` | Modify | 80 LOC | Upgrade surcharge fee pill inside `--gold-soft` to `--gold-strong` (`6.08:1` nested contrast) |
| `src/components/bespoke/HarmonizationStep.tsx` | Modify | 175 LOC | Bind selected accord preset ratio text & `Total Rasio` badge to `--gold-strong`; upgrade 3 slider rails from `--line` to `--control-line` (`>= 3.09:1`) |
| `src/components/bespoke/ReviewStep.tsx` | Modify | 231 LOC | Upgrade selected Mahogany packaging surcharge & Cold Maceration box header over `--gold-soft` to `--gold-strong` |
| `src/components/common/RecipientDetailsForm.tsx` | Modify | 127 LOC | Uniformly apply `border-[var(--control-line)]` and `placeholder:text-[var(--muted)]` to both `'atelier'` and `'bespoke'` checkout variants |
| `docs/SESSION_STATE.md` & `CHANGELOG.md` | Modify | — | Log execution completion and verification gate results after coding |

---

## 2. Dependency-Ordered Engineering Phases

### Phase 1: Control-Contrast Tokens & Frame Foundation
- [x] **1.1 Add Control Border & Shadow Tokens (`src/app/globals.css`):**
  - Insert `--control-line: #8F877C;` and `--panel-shadow: 0 12px 32px -12px rgba(20, 18, 16, 0.08);` inside `:root`.
  - Insert `--control-line: #63636B;` and `--panel-shadow: 0 20px 44px -16px rgba(0, 0, 0, 0.65);` inside `[data-theme="dark"]`.
  - **Invariant Check:** Confirm `--line` (`#E2DACF` / `#2A2A2C`) remains untouched.
- [x] **1.2 Update Stepper & Panel Frames (`BespokeStepperHeader.tsx`, `BespokeCoordinator.tsx`):**
  - Remove `/55` on locked step labels & step circle badges (`text-[var(--muted)]` = `6.58:1` Light / `8.32:1` Dark); bind active step circle text to `text-[var(--gold-strong)]`.
  - Replace `shadow-xl` / `shadow-lg` on desktop flacon & step cards with `[box-shadow:var(--panel-shadow)]`.
  - **Verification Gate 1:** Run `npx tsc --noEmit` (`0` errors) and verify CSS variables resolve cleanly before Phase 2.

### Phase 2: Stepper Content, Sliders & Checkout Form Legibility
- [x] **2.1 Stage 01 & 02 Token Hardening (`VesselStep.tsx`, `PyramidStep.tsx`, `PyramidNoteCard.tsx`):**
  - Remove `opacity-55` on out-of-stock vessel card; style with `bg-[var(--surface)]/70`, `text-[var(--muted)]` title/copy, and `--control-line` border on `"Sedang Habis"` pill.
  - Conditionally apply `text-[var(--gold-strong)]` when `isSelected` (vessel price, Extrait `35% Konsentrasi`).
  - Switch `PyramidStep.tsx` line 156 active tier pill and `PyramidNoteCard.tsx` line 45 fee badge to `text-[var(--gold-strong)]`.
- [x] **2.2 Stage 03–04 & Shared Checkout Form Contrast (`HarmonizationStep.tsx`, `ReviewStep.tsx`, `RecipientDetailsForm.tsx`):**
  - Bind selected accord preset ratio text (`isSelected`) and `Total Rasio` badge in `HarmonizationStep.tsx` to `text-[var(--gold-strong)]`; swap all 3 slider track rails to `bg-[var(--control-line)]`.
  - Bind selected Mahogany surcharge (`formula.boxPackaging === 'MAHOGANY_WOOD'`) and Cold Maceration header in `ReviewStep.tsx` to `text-[var(--gold-strong)]`.
  - Update `VARIANT_STYLES.atelier` and `VARIANT_STYLES.bespoke` in `RecipientDetailsForm.tsx` cleanly to `border-[var(--control-line)]` + `placeholder:text-[var(--muted)]`.
  - **Verification Gate 2:** Run `npm run drift:check` confirming all edited files remain `< 250 LOC` (`PyramidStep` <= `236`, `ReviewStep` <= `231`, `VesselStep` `187`) with zero emojis.

### Phase 3: Clean Dev Bundle QA, Verification Suite & Docs Sync
- [x] **3.1 Clean Dev Cache & Run Automated Gates:**
  - Executed `rm -rf .next/dev && npm run drift:check && npm test && npm run build:check` (`85/85` pass, `41/41` routes compiled cleanly). *(Hard-refresh browser `Cmd+Shift+R` recommended for manual visual QA on Light & Dark modes.)*
- [x] **3.2 Record Completion:**
  - Update Spec `Status` header to `Implemented`, Plan `Status` header to `Complete`, `docs/SESSION_STATE.md`, and `CHANGELOG.md`.

---

## 3. Risks & Mitigations

| Risk | Mitigation |
| :--- | :--- |
| Exceeding `250` LOC limit on `PyramidStep.tsx` (`236` LOC) or `ReviewStep.tsx` (`231` LOC) | Perform strictly 1-to-1 in-place class substitutions (zero extra wrapper tags or multi-line expansions); verify immediately at Gate 2 with `npm run drift:check`. |
| Split `.next/dev` bundle confusion masking actual UI styling | Enforce `rm -rf .next/dev` + hard browser refresh (`Cmd+Shift+R`) in Phase 3 before capturing or judging visual output. |
| Visual flattening of completed vs locked stepper steps without opacity fade | Keep neutral `bg-[var(--bg)]` + circular border (`border-[var(--line)]`) on locked steps vs filled `bg-[var(--surface)]` checkmark + `--ink` label on completed steps and `--gold-soft` pill on active steps. |
| Dark Mode contrast regressions from Light-only hex overrides | Use exclusively `[data-theme]` CSS custom properties (`--control-line`, `--panel-shadow`, `--gold-strong`, `--muted`) verified against both `:root` and `[data-theme="dark"]`. |
