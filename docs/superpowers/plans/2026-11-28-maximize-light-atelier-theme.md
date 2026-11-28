# Implementation Plan: Storefront Light Atelier Theme Parity & Warm Canvas Calibration

**Date:** 2026-11-28  
**Status:** Complete  
**Spec:** `docs/superpowers/specs/2026-11-28-maximize-light-atelier-theme-design.md`  
**Refs:** ADR-0034

---

## 1. File Manifest & Complexity Budget (< 250 LOC Guard)

| File Path | Action | Est. LOC | Responsibility |
| :--- | :--- | :--- | :--- |
| `src/app/layout.tsx` | Modify | 50 LOC | Add `<meta name="color-scheme" content="light dark" />` |
| `src/app/globals.css` | Modify | 410 LOC (`.css`) | Add `color-scheme`, warm ivory/alabaster Light tokens, dual-theme `--gold*` palette, `--pcard-glow-opacity`, and `.storefront-aurora-bespoke` preset while keeping ADR-0033 `--brand-*`/`--aura-alpha-*` tokens |
| `src/app/bespoke/page.tsx` | Modify | 62 LOC | Convert root canvas (`storefront-aurora storefront-aurora-bespoke`), hero text/aurora scaling, borders, and footer from `bg-neutral-950`/`storefront-aurora-noir` to theme-adaptive CSS variables |
| `src/components/bespoke/BespokeStepperHeader.tsx` | Modify | 82 LOC | Adapt stepper surface, circles, borders, active bronze/gold text, and tracks |
| `src/components/bespoke/BespokeCoordinator.tsx` | Modify | 197 LOC | Adapt mobile preview button/frame and left/right desktop laboratory panels |
| `src/components/bespoke/VesselStep.tsx` | Modify | 187 LOC | Adapt vessel cards, concentration options, stock banner, and primary CTA button |
| `src/components/bespoke/PyramidStep.tsx` | Modify | 236 LOC | Adapt tier tabs, info notice, empty-tier card, and step navigation buttons |
| `src/components/bespoke/PyramidNoteCard.tsx` | Modify | 80 LOC | Adapt note card background/border, swatch ring, surcharge tag, and checkmark badge |
| `src/components/bespoke/HarmonizationStep.tsx` | Modify | 175 LOC | Adapt preset buttons, ratio sliders (`accent-[var(--gold)]`), and footer CTA |
| `src/components/bespoke/ReviewStep.tsx` | Modify | 231 LOC | Adapt packaging cards, formula recipe summary, price ledger, maturation box, and WhatsApp CTA |
| `src/components/bespoke/LiveBottleMockup.tsx` | Modify | 203 LOC | Adapt bottom caption pill & idle glow fallback while keeping obsidian crystal flacon silhouette bold |
| `src/components/common/RecipientDetailsForm.tsx` | Modify | 127 LOC | Update `VARIANT_STYLES.bespoke` from dark-only literals to theme-adaptive CSS vars with `--gold` focus |
| `src/components/home/BrandManifesto.tsx` | Modify | 210 LOC | Convert backdrop, rings, watermark, artifact cards, marginalia, quote lines, and progress track to theme tokens while preserving ADR-0023 scroll logic |
| `src/components/home/HighlightControls.tsx` | Modify | 132 LOC | Replace OS-bound `dark:text-amber-400` on pause button with `[data-theme]`-driven `var(--gold*)` tokens |
| `src/components/common/Header.tsx` | Modify | 181 LOC | Bind active nav link & underline bar cleanly to `var(--gold)` and adopt uniform theme-adaptive frosted bar across hero & sub-pages (`dynamicHero` removed from `page.tsx`) |
| `src/components/catalog/ProductCard.tsx` | Modify | 100 LOC | Replace near-black empty spotlight fallback with subtle theme-aware gradient over `--surface` |
| `docs/SESSION_STATE.md` | Modify | — | Log execution completion and verification pass |
| `CHANGELOG.md` | Modify | — | Record ADR-0034 Light Atelier implementation milestone |

---

## 2. Dependency-Ordered Engineering Phases

### Phase 1: System `color-scheme`, Warm Paper Calibration & `--gold*` Tokens
- [x] **1.1 Add Browser `color-scheme` Declaration (`src/app/layout.tsx`, `src/app/globals.css`):**
  - Insert `<meta name="color-scheme" content="light dark" />` in `RootLayout` `<head>`.
  - Add `color-scheme: light;` to `:root` and `color-scheme: dark;` to `[data-theme="dark"]` in `src/app/globals.css`.
- [x] **1.2 Calibrate Light Atelier Paper & `--gold*` Tokens (`src/app/globals.css`):**
  - Update Light `:root` (`--bg: #FAF8F5`, `--surface: #F2EFE9`, `--surface-hover: #EAE4DB`, `--ink: #141210`, `--muted: #5C5954`, `--line: #E2DACF`, `--accent-soft: #EAE6FA`), and add WCAG-verified dual-theme bronze/gold tokens (`--gold`, `--gold-strong`, `--gold-ink`, `--gold-soft`, `--gold-border`) plus `--pcard-glow-opacity`.
  - Attenuate `.pcard-glow` hover opacity cleanly via `var(--pcard-glow-opacity, 0.42)` and add `.storefront-aurora-bespoke` preset.
  - **Verification Gate 1:** `npx tsc --noEmit` compiles cleanly.

### Phase 2: Full Light/Dark Bespoke Laboratory Migration
- [x] **2.1 Route Shell & Stepper (`src/app/bespoke/page.tsx`, `BespokeStepperHeader.tsx`, `BespokeCoordinator.tsx`, `LiveBottleMockup.tsx`):**
  - Convert outer wrappers, hero text, borders, preview cards, and bottom bottle caption/idle glow to CSS theme tokens, switching `/bespoke` root to `.storefront-aurora storefront-aurora-bespoke`.
- [x] **2.2 Interactive Steps & Shared Recipient Form (`VesselStep.tsx`, `PyramidStep.tsx`, `PyramidNoteCard.tsx`, `HarmonizationStep.tsx`, `ReviewStep.tsx`, `RecipientDetailsForm.tsx`):**
  - Migrate all option cards, tabs, sliders, pricing rows, primary gold CTAs, and `VARIANT_STYLES.bespoke` to `--bg`, `--surface`, `--ink`, `--muted`, `--line`, and `--gold*`.
  - **Verification Gate 2:** `npm run drift:check` passes (`< 250 LOC` across every bespoke component, e.g. `PyramidStep` at `236` LOC and `ReviewStep` at `231` LOC remain safely beneath `250`).

### Phase 3: Homepage & Catalog Light Continuity
- [x] **3.1 Convert `BrandManifesto.tsx` Without Modifying Motion Engine:**
  - Replace `bg-[#08080B]`, `bg-neutral-900/95`, `text-white`, `text-neutral-400`, and `amber-400/500` classes with semantic theme tokens (`--bg`, `--surface`, `--ink`, `--muted`, `--line`, `--gold*`), keeping all `useRef` targets and `IntersectionObserver` / `rAF` transforms untouched.
- [x] **3.2 Polish Controls, Header Active Accent & Catalog Spotlight (`HighlightControls.tsx`, `Header.tsx`, `ProductCard.tsx`):**
  - Replace `dark:` pause state in `HighlightControls.tsx` with `var(--gold*)`.
  - Bind active nav indicator and surface in `Header.tsx` cleanly to `--bg`/`--ink`/`--gold` uniformly (no `dynamicHero` dark hero override).
  - Soften empty `getMoodSpotlight` fallback in `ProductCard.tsx`.

### Phase 4: Full Automated Gates & Doc Sync
- [x] **4.1 Run Full Verification Suite:**
  - Run `npm run drift:check && npm test && npm run build:check` (`85/85` pass, `41/41` routes built cleanly).
- [x] **4.2 Update `docs/SESSION_STATE.md` & `CHANGELOG.md`.**

---

## 3. Risks & Mitigations

| Risk | Mitigation |
| :--- | :--- |
| Exceeding 250 LOC limit on `PyramidStep.tsx` (236 LOC) or `ReviewStep.tsx` (231 LOC) or `Header.tsx` (227 LOC) | Class substitutions preserve exact line counts (1-to-1 class replacements) so LOC stays constant and `< 250`. |
| Unintended OS-level `dark:` override mismatching `ThemeSwitcher` | Eliminate Tailwind `dark:` variants in public storefront components; route all dual-theme styling through `[data-theme="dark"]` CSS vars. |
| Low contrast on bronze/gold badges or buttons in Light Mode | Enforce verified tokens (`--gold: #9A5B13` at `5.11:1` over `--bg`; `--gold-ink: #FFFFFF` at `5.38:1` on `--gold` fills). |
| Breaking `ADR-0023` scroll keyframes inside `BrandManifesto.tsx` | Keep `manifesto-line-*`, `manifesto-glow`, `manifesto-rings`, `manifesto-progress` classes & refs completely unmodified; swap only color/surface tokens. |
