# Technical Specification: Bespoke Light Atelier WCAG Contrast & Interactive Control Legibility

- **Status:** Implemented
- **Date:** 2026-11-28
- **Author:** Antigravity AI
- **Related ADR:** [ADR-0035: Bespoke Light Atelier WCAG Contrast & Interactive Control Legibility](../../adr/0035-bespoke-light-atelier-wcag-contrast-and-control-legibility.md)

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. Executive Summary

This specification closes the WCAG 2.1 Level AA text (`>= 4.5:1`) and UI control (`>= 3.0:1`) contrast gaps identified across `/bespoke` (and shared checkout form primitives) after [ADR-0034](../../adr/0034-maximize-light-atelier-theme-parity.md) without coarsening the subtle `--line` editorial hairlines defined in [ADR-0003](../../adr/0003-adaptive-atelier-design-system.md) and [ADR-0012](../../adr/0012-unified-atelier-editorial-surface-architecture.md).

Specifically, under [ADR-0035](../../adr/0035-bespoke-light-atelier-wcag-contrast-and-control-legibility.md):
1. **Additive Control & Shadow Tokens (`src/app/globals.css`):** Introduces `--control-line` (`#8F877C` Light / `#63636B` Dark) strictly for range slider rails and text input borders plus `--panel-shadow` for theme-calibrated coordinator card elevation.
2. **Hardened Gold-Tinted Chips, Locked Steps & Disabled Cards (`src/components/bespoke/*`):** Binds all `--gold-soft`-backed badges, selected option metadata, and headers to `--gold-strong` (`#783F04` Light / `#FCD34D` Dark); removes `/55` dimming on `BespokeStepperHeader` locked steps; removes whole-button `opacity-55` dimming on out-of-stock vessels (`VesselStep.tsx`).
3. **Uniform Form Input Contrast (`RecipientDetailsForm.tsx`, `HarmonizationStep.tsx`):** Upgrades slider tracks to `bg-[var(--control-line)]` and applies `border-[var(--control-line)]` + full `placeholder:text-[var(--muted)]` across both `'atelier'` (`/cart`, `DirectOrderModal`) and `'bespoke'` (`/bespoke`) checkout variants.

---

## 2. Design Token Contracts & Verified WCAG Contrast Matrix

### 2.1 New CSS Custom Properties (`src/app/globals.css`)
| Token | `:root` (Light Atelier) | `[data-theme="dark"]` (Dark Noir) | Purpose |
| :--- | :--- | :--- | :--- |
| `--control-line` | `#8F877C` | `#63636B` | Non-decorative interactive UI borders (text inputs, textarea, range slider track rails, disabled pill ring). |
| `--panel-shadow` | `0 12px 32px -12px rgba(20, 18, 16, 0.08)` | `0 20px 44px -16px rgba(0, 0, 0, 0.65)` | Subtle warm paper depth in Light Mode replacing heavy `shadow-xl`/`shadow-lg` black smudges on `#FAF8F5`. |

*Invariant:* Existing `--line` (`#E2DACF` Light / `#2A2A2C` Dark), `--gold*`, and `.storefront-aurora*` variables MUST NOT be altered.

### 2.2 Verified Contrast Matrix (Before $\rightarrow$ After)
| Element / Component | Legacy Contrast (`e74ed39`) | Target Class / Token Pair | After Light Contrast | After Dark Contrast |
| :--- | :--- | :--- | :--- | :--- |
| Locked step label & number (`BespokeStepperHeader.tsx`) | `2.44:1` (`--muted/55` on `--bg`) | `text-[var(--muted)]` on `--bg` | **`6.58:1`** (AA+) | **`8.32:1`** (AA+) |
| Single `--gold-soft` pill text (`HarmonizationStep`, `PyramidStep`, `ReviewStep`) | `4.15:1`–`4.46:1` (`--gold` on `--gold-soft`) | `text-[var(--gold-strong)]` on `bg-[var(--gold-soft)]` | **`6.41:1`–`6.89:1`** (AA+) | **`12.35:1`** (AAA) |
| Nested `--gold-soft` note fee badge (`PyramidNoteCard.tsx`) | `3.94:1` (`--gold` nested in selected card) | `text-[var(--gold-strong)]` nested in `--gold-soft` | **`6.08:1`** (AA+) | **`7.92:1`** (AAA) |
| Range slider track (`HarmonizationStep.tsx`) | `1.21:1`–`1.31:1` (`--line` on `--bg`) | `bg-[var(--control-line)]` on `--bg` / `--surface/95` | **`3.09:1`–`3.34:1`** (WCAG 1.4.11) | **`3.17:1`–`3.53:1`** (WCAG 1.4.11) |
| Input border unfocused (`RecipientDetailsForm.tsx`) | `1.31:1` (`--line` on `--bg`) | `border-[var(--control-line)]` on `--bg` / `--surface` | **`3.09:1`–`3.34:1`** (WCAG 1.4.11) | **`3.17:1`–`3.53:1`** (WCAG 1.4.11) |
| Input placeholder (`RecipientDetailsForm.tsx`) | `2.21:1` (`--muted/50` on `--bg`) | `placeholder:text-[var(--muted)]` on `--bg` | **`6.58:1`** (AA+) | **`8.32:1`** (AAA) |
| Out-of-stock vessel title & copy (`VesselStep.tsx`) | Dimmed via `opacity-55` | `bg-[var(--surface)]/70` + `text-[var(--muted)]` | **`6.08:1`** (AA+) | **`7.47:1`** (AAA) |

---

## 3. Component State & Styling Contracts

### 3.1 Stepper State Hierarchy ([`src/components/bespoke/BespokeStepperHeader.tsx`](../../../src/components/bespoke/BespokeStepperHeader.tsx))
- **Active (`isActive`):** Label `text-[var(--gold)] font-semibold`; badge `border-[var(--gold)] bg-[var(--gold-soft)] text-[var(--gold-strong)]` (raises circle number contrast inside `--gold-soft` pill to `6.89:1`).
- **Completed (`isCompleted`):** Label `text-[var(--ink)]/85 hover:text-[var(--gold)]`; badge `border-[var(--line)] bg-[var(--surface)] text-[var(--ink)]`; connector `bg-[var(--gold-border)]`.
- **Locked (`!isActive && !isCompleted`):** Button opacity attenuation removed; label `text-[var(--muted)]`, badge `border-[var(--line)] bg-[var(--bg)] text-[var(--muted)]`, connector `bg-[var(--line)]`. Both `9px` number and `11px` title maintain `6.58:1` on `--bg`.

### 3.2 Laboratory Panels ([`src/components/bespoke/BespokeCoordinator.tsx`](../../../src/components/bespoke/BespokeCoordinator.tsx))
- Sticky flacon preview card (line 131): replace `shadow-xl` with `[box-shadow:var(--panel-shadow)]` (`rounded-2xl border border-[var(--line)] bg-[var(--surface)]/85 p-8 [box-shadow:var(--panel-shadow)] transition-colors`).
- Active wizard step container (line 143): replace `shadow-lg` with `[box-shadow:var(--panel-shadow)]` (`rounded-2xl border border-[var(--line)] bg-[var(--surface)]/95 p-6 sm:p-8 [box-shadow:var(--panel-shadow)] transition-colors`).

### 3.3 Stage 01 Vessel Selection & Disabled Stock State ([`src/components/bespoke/VesselStep.tsx`](../../../src/components/bespoke/VesselStep.tsx))
- **Out-of-stock card (`!vessel.isAvailable`, lines 78–97):** Remove whole-button `opacity-55`. Apply `border-[var(--line)] bg-[var(--surface)]/70 cursor-not-allowed`; title uses `text-[var(--muted)]`; status pill reads `rounded-full border border-[var(--control-line)] bg-[var(--bg)] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]`; description remains `text-[var(--muted)]` (`>= 6.08:1`).
- **Available card price (line 90):** Apply `isSelected ? 'text-[var(--gold-strong)]' : 'text-[var(--gold)]'` so selected `bg-[var(--gold-soft)]` price reads at `6.41:1` rather than `4.15:1`.
- **Concentration Extrait label (line 161):** Apply `concentration === 'EXTRAIT_DE_PARFUM' ? 'text-[var(--gold-strong)]' : 'text-[var(--gold)]'` with `font-semibold`.

### 3.4 Stage 02 Pyramid & Note Cards
- [`src/components/bespoke/PyramidStep.tsx`](../../../src/components/bespoke/PyramidStep.tsx) (line 156): Active tier count pill (`count > 0`) MUST use `bg-[var(--gold-soft)] text-[var(--gold-strong)]` (`6.41:1` Light).
- [`src/components/bespoke/PyramidNoteCard.tsx`](../../../src/components/bespoke/PyramidNoteCard.tsx) (lines 44–48): Precious fee badge (`surcharge > 0`) MUST use `bg-[var(--gold-soft)] px-1 py-0.5 font-mono text-[9px] text-[var(--gold-strong)]`, maintaining `6.08:1` even when stacked inside an already selected `bg-[var(--gold-soft)]` note button.

### 3.5 Stage 03 Accord Presets & Range Sliders ([`src/components/bespoke/HarmonizationStep.tsx`](../../../src/components/bespoke/HarmonizationStep.tsx))
- **Preset ratio text (line 83):** Apply `isSelected ? 'text-[var(--gold-strong)]' : 'text-[var(--gold)]'`.
- **`Total Rasio: {sum}%` badge (line 100):** Replace `text-[var(--gold)]` with `text-[var(--gold-strong)]` (`6.89:1` over `--gold-soft` on `--bg`).
- **Range sliders (lines 117, 133, 149):** Replace `bg-[var(--line)]` with `bg-[var(--control-line)]` (`w-full accent-[var(--gold)] h-1.5 bg-[var(--control-line)] rounded-lg cursor-pointer`), delivering `3.34:1` rail contrast against `--bg` while preserving `color-scheme: light | dark` native thumb calibration and bronze `--gold` fill.

### 3.6 Stage 04 Review & Shared Recipient Checkout Form
- [`src/components/bespoke/ReviewStep.tsx`](../../../src/components/bespoke/ReviewStep.tsx):
  - Mahogany packaging surcharge (`line 92`): apply `formula.boxPackaging === 'MAHOGANY_WOOD' ? 'text-[var(--gold-strong)]' : 'text-[var(--gold)]'`.
  - Cold Maceration header (`line 175`): change `text-[var(--gold)]` over `bg-[var(--gold-soft)]` to `text-[var(--gold-strong)]` (`6.41:1` on `--surface/95`).
- [`src/components/common/RecipientDetailsForm.tsx`](../../../src/components/common/RecipientDetailsForm.tsx) (lines 16–35):
  - For **both** `VARIANT_STYLES.atelier` (`/cart`, `DirectOrderModal`) and `VARIANT_STYLES.bespoke` (`/bespoke`):
    - Replace `placeholder:text-[var(--muted)]/50` with `placeholder:text-[var(--muted)]` (`6.58:1` Light / `8.32:1` Dark on `--bg`).
    - Replace unfocused `validBorder` `border-[var(--line)]` with `border-[var(--control-line)]` (`3.34:1` Light / `3.53:1` Dark), keeping `focus:border-[var(--accent)]` (`atelier`) and `focus:border-[var(--gold)]` (`bespoke`).

---

## 4. Failure & Recovery Modes

| Failure / Edge Scenario | Exact System & Operational Behavior |
| :--- | :--- |
| **Native slider ignores track `bg-[var(--control-line)]` in legacy WebKit/Blink** | Native `<input type="range">` still inherits `color-scheme: light` (`:root`) and `color-scheme: dark` (`[data-theme="dark"]`) + `accent-[var(--gold)]`, while standard track rendering reflects `bg-[var(--control-line)]`; no custom pseudo-track CSS hacks needed unless a browser regression surfaces. |
| **Out-of-stock 30ml / 50ml vessel or all-vessels-empty (`vesselSize` guard)** | Disabled card keeps `disabled={!vessel.isAvailable}`, `aria-disabled={!vessel.isAvailable}`, and `cursor-not-allowed`, while rendering full-contrast `--muted` copy and `--control-line` `"Sedang Habis"` pill; when both formats are exhausted, existing restock card renders legible `--ink` copy over `--gold-soft` with direct WhatsApp link. |
| **Recipient validation failure (`customerName < 2` or `shippingAddress < 10`)** | Invalid border immediately overrides `border-[var(--control-line)]` with `border-[var(--danger)]` (`#B3261E` Light / `#F2B8B5` Dark) and displays `role="alert"` inline guidance. |
| **Dev bundle skew after multi-file theme edits (split SSR/client chunks)** | If Light SSR hero renders above legacy `bg-neutral-950` client cards in Chromium, operators execute hard reload (`Cmd+Shift+R`) or clean `.next/dev` restart (`rm -rf .next/dev && npm run dev`) before treating visual output as a CSS regression. |
| **Approaching `250` LOC ceiling (`PyramidStep.tsx` `236`, `ReviewStep.tsx` `231`)** | Every change stays an in-place token/expression replacement (0 extra wrapper elements or helper functions), preserving exact line counts (`<= 236` LOC) enforced by `npm run drift:check`. |

---

## 5. Non-Goals

- Changing global `--line` (`#E2DACF` / `#2A2A2C`) on non-interactive dividers across `/`, `/catalog`, `/journal`, or `/bespoke`.
- Re-styling `.storefront-aurora*` backdrops, `LiveBottleMockup.tsx` obsidian bottle vector geometry, `ApothecaryTicker.tsx`, `Header.tsx`, `BrandManifesto.tsx`, `HighlightControls.tsx`, `ProductCard.tsx`, or `/admin/*`.
- Modifying pricing formulas (`src/lib/bespoke.ts`), reducer transitions (`src/lib/bespoke-reducer.ts`), domain schemas (`src/types/`), or Supabase migrations.

---

## 6. Acceptance Criteria & Verification Checklist

- [x] `--control-line` and `--panel-shadow` defined in both `:root` and `[data-theme="dark"]` inside `src/app/globals.css`, with `--line` untouched.
- [x] All locked steps in `BespokeStepperHeader.tsx` read at `>= 6.5:1` contrast (no `/55` opacity attenuation).
- [x] All `--gold-soft` cards, active step pill numbers, fee chips, ratio badges, and cold-maceration headers use `--gold-strong` (`>= 6.08:1` Light, `>= 7.92:1` Dark).
- [x] All 3 sliders (`HarmonizationStep.tsx`) and both `'atelier'` & `'bespoke'` checkout inputs (`RecipientDetailsForm.tsx`) meet WCAG 1.4.11 border/rail contrast (`>= 3.09:1`) and WCAG 1.4.3 placeholder contrast (`>= 6.58:1`).
- [x] Out-of-stock `"Sedang Habis"` vessel cards drop `opacity-55` while preserving clear disabled semantics.
- [x] Desktop bespoke panels swap `shadow-xl`/`shadow-lg` for warm `[box-shadow:var(--panel-shadow)]`.
- [ ] Clean dev reload / production visual verification completed in both Light Atelier (`data-theme="light"`) and Dark Noir (`data-theme="dark"`) across `/bespoke`, `/cart`, and `/products/[slug]`.
- [x] Automated gates pass cleanly:
  - `npm run drift:check` (`✅ No drift detected`, zero files `> 250 LOC`, zero emojis)
  - `npm test` (`pass 85`, `fail 0`)
  - `npm run build:check` (`tsc --noEmit && next build`, 41/41 routes, `0` errors)

