# Implementation Plan: Interactive Bespoke Custom Fragrance Formulation

- **Status:** Pending Execution
- **Date:** 2026-11-24
- **Author:** Antigravity AI
- **Related ADR:** [ADR-0025: Interactive Bespoke Custom Fragrance Formulation Architecture](../../adr/0025-interactive-bespoke-custom-fragrance-formulation-architecture.md)
- **Related Spec:** [Interactive Bespoke Custom Fragrance Formulation Specification](../specs/2026-11-24-interactive-bespoke-formulation-design.md)

---

## 1. Overview & File Manifest

This plan defines the staged engineering roadmap for delivering the interactive custom perfume mixing atelier ("Racik Formula Privat") on route `/bespoke`.

All implementation steps strictly enforce the `< 250 LOC` invariant, single source of truth (SSOT) domain typing in `src/types/index.ts`, zero emojis, and zero third-party runtime npm packages.

### File Manifest & LOC Budget
| File Path | Action | Role | Estimated LOC | Invariant Limit |
| :--- | :--- | :--- | :--- | :--- |
| `src/types/index.ts` | Modify | SSOT interfaces: `BespokeFormula`, `BespokeRatios`, `BespokePriceBreakdown` | ~230 LOC | < 250 LOC |
| `src/lib/bespoke.ts` | Create | Pure logic: dynamic pricing, ratio balancer, fluid chromatic theme | ~170 LOC | < 250 LOC |
| `tests/bespoke.test.ts` | Create | Unit test suite: pricing formulas, ratio 100% sum, note guardrails | ~160 LOC | < 250 LOC |
| `src/components/bespoke/LiveBottleMockup.tsx` | Create | Visual SVG flacon with dynamic gradient fluid & engraved text | ~190 LOC | < 250 LOC |
| `src/components/bespoke/BespokeStepperHeader.tsx` | Create | 5-stage progress indicator with hairline borders (01–05) | ~80 LOC | < 250 LOC |
| `src/components/bespoke/VesselStep.tsx` | Create | Format selection (30ml/50ml) & concentration toggle | ~140 LOC | < 250 LOC |
| `src/components/bespoke/PyramidStep.tsx` | Create | 3-tier olfactory note curation with max-note guards | ~220 LOC | < 250 LOC |
| `src/components/bespoke/HarmonizationStep.tsx` | Create | Accord profile buttons & auto-balancing sliders (100%) | ~170 LOC | < 250 LOC |
| `src/components/bespoke/InscriptionStep.tsx` | Create | Formula name input, customer dedication, wax seal color | ~180 LOC | < 250 LOC |
| `src/components/bespoke/ReviewStep.tsx` | Create | Price breakdown table, maturation note, recipe card, CTAs | ~210 LOC | < 250 LOC |
| `src/lib/whatsapp.ts` | Modify | Generator functions for structured bespoke WhatsApp order | ~170 LOC | < 250 LOC |
| `src/components/bespoke/BespokeCoordinator.tsx` | Create | `useReducer` state orchestrator, split-screen desktop & mobile sheet | ~210 LOC | < 250 LOC |
| `src/app/bespoke/page.tsx` | Modify | SSR page shell, master notes hydration, SEO metadata | ~70 LOC | < 250 LOC |

---

## 2. Phase 1: SSOT Domain Types & Pure Logic Engine (`tests-first`)

- [ ] **Task 1.1: SSOT Domain Models (`src/types/index.ts`)**
  - Define `BespokeVesselSize` (`30 | 50`), `BespokeConcentration` (`'EAU_DE_PARFUM' | 'EXTRAIT_DE_PARFUM'`).
  - Define `BespokeAccordProfile` (`'FRESH_FORWARD' | 'BALANCED_HARMONY' | 'DEEP_RESINOUS'`).
  - Define `BespokeWaxSeal` (`'BURGUNDY' | 'OBSIDIAN' | 'AMBER'`), `BespokePackaging` (`'RIGID_COFFRET' | 'MAHOGANY_WOOD'`).
  - Define `BespokeRatios`, `BespokeFormula`, and `BespokePriceBreakdown` interfaces per Spec Section 3.
  - Verify `src/types/index.ts` remains < 250 LOC.
- [ ] **Task 1.2: Pure Mathematical & Pricing Logic (`src/lib/bespoke.ts`)**
  - Implement `calculateBespokePrice(formula, notesCatalog)`:
    - Base price by vessel and concentration.
    - Surcharge addition for precious harvests (+Rp 35.000–Rp 65.000).
    - Packaging upgrade fee (+Rp 75.000 for mahogany box).
  - Implement `rebalanceAccordRatios(adjustedTier, incomingValue, currentRatios)`:
    - Normalizes sliders dynamically so $\text{top} + \text{heart} + \text{base} = 100\%$.
  - Implement `deriveFluidChromaticTheme(formula, notesCatalog)`:
    - Returns primary, secondary, and accent glow hex values derived from selected notes' olfactory families.
- [ ] **Task 1.3: Automated Test Suite (`tests/bespoke.test.ts`)**
  - Test pricing calculation for 30ml EDP, 50ml Extrait, with and without precious note additions.
  - Test ratio rebalancing across all permutations ensuring sum equals 100%.
  - Test fluid chromatic palette derivation.
  - Run `node --experimental-strip-types --test tests/bespoke.test.ts` and ensure 100% pass rate.

---

## 3. Phase 2: Live SVG Flacon Mockup & Header Stepper

- [ ] **Task 2.1: SVG Flacon Visualizer (`src/components/bespoke/LiveBottleMockup.tsx`)**
  - Build precision SVG apothecary bottle with metallic atomizer spray head and neck collar.
  - Implement dynamic `<linearGradient>` with stop offsets bound to `formula.ratios.top`, `heart`, and `base`.
  - Render live SVG `<text>` elements for `formula.formulaTitle` in serif font with letter-spacing.
  - Render customer dedication inscription in small italic script below the title.
  - Render artisanal wax seal emblem positioned at the flacon shoulder with selected color tint.
  - Support `prefers-reduced-motion` to disable fill transitions for sensitive users.
  - Verify LOC < 200.
- [ ] **Task 2.2: Hairline Stepper Header (`src/components/bespoke/BespokeStepperHeader.tsx`)**
  - Render 5-stage progress indicator: `01 Bejana`, `02 Piramida`, `03 Harmoni`, `04 Inskripsi`, `05 Penyerahan`.
  - Distinguish *Completed*, *Active* (with amber accent highlight), and *Upcoming* states.
  - Accessible ARIA milestone tagging (`aria-current="step"`).
  - Verify LOC < 100.

---

## 4. Phase 3: 5 Modular Step Components

- [ ] **Task 3.1: `VesselStep.tsx` (Format & Concentration)**
  - 30ml vs 50ml card selection with dimensions, description, and base price.
  - Concentration toggle: Eau de Parfum (20%) vs Extrait de Parfum (35%).
- [ ] **Task 3.2: `PyramidStep.tsx` (Olfactory Pyramid Note Curation)**
  - Top, Heart, and Base tabbed/tiered selector.
  - Note cards with olfactory family pill badges and "Precious" surcharge labels.
  - Enforce curatorial guardrail: minimum 1 per tier, maximum 2 per tier (total 4–6 notes).
  - Disable "Lanjut" button until minimum criteria satisfied.
- [ ] **Task 3.3: `HarmonizationStep.tsx` (Accord Profile & Ratios)**
  - 3 preset profile selectors: *Fresh-Forward*, *Balanced Harmony*, *Deep-Resinous*.
  - 3 synchronized range sliders for Top, Heart, and Base percentages.
  - Bind slider changes to `rebalanceAccordRatios()`.
- [ ] **Task 3.4: `InscriptionStep.tsx` (Vessel Personalization & Wax Seal)**
  - Input field for `formulaTitle` (max 28 characters) with live character counter.
  - Input field for `inscription` dedication (max 40 characters).
  - 3-way radio pill for wax seal color: Burgundy Crimson, Obsidian Black, Imperial Amber.
- [ ] **Task 3.5: `ReviewStep.tsx` (Archival Packaging & Summary)**
  - Packaging selector: Atelier Rigid Coffret (Included) vs Mahoni Wooden Box (+Rp 75.000).
  - Itemized recipe card: pyramid breakdown, percentages, inscription text, wax seal.
  - Transparent price summary table.
  - Cold maturation lead-time notification (3–7 business days).

---

## 5. Phase 4: Coordinator State Machine, WhatsApp Generator & Storefront Integration

- [ ] **Task 4.1: WhatsApp Payload Generator (`src/lib/whatsapp.ts`)**
  - Implement `generateBespokeOrderText(formula, pricing, storeName)` matching Spec Section 6.
  - Implement `generateBespokeOrderUrl(formula, pricing, config)`.
  - Add unit tests in `tests/whatsapp.test.ts` to verify serialization and URL-encoding integrity.
- [ ] **Task 4.2: Bespoke State Coordinator (`src/components/bespoke/BespokeCoordinator.tsx`)**
  - Implement `useReducer` with actions: `SET_VESSEL`, `SET_CONCENTRATION`, `TOGGLE_NOTE`, `SET_ACCORD_PROFILE`, `SET_RATIOS`, `SET_INSCRIPTION`, `SET_WAX_SEAL`, `SET_PACKAGING`, `NEXT_STEP`, `PREV_STEP`, `GO_TO_STEP`.
  - Implement responsive split-screen grid:
    - Desktop (>= 1024px): Left sticky column renders `LiveBottleMockup`, right column renders active step component.
    - Mobile (< 1024px): Top sticky preview pill with collapsible modal/drawer trigger to inspect bottle full-view without blocking scrolling.
  - Render dual CTAs on ReviewStep: "Pesan Formula Kustom ↗" and "Konsultasi Bersama Perfumer ↗".
  - Ensure file remains strictly < 220 LOC.
- [ ] **Task 4.3: Storefront Page Integration (`src/app/bespoke/page.tsx`)**
  - Fetch active master fragrance notes from `getAllFragranceNotes()` (`src/lib/catalog.ts`).
  - Render `<BespokeCoordinator activeNotes={notes} />` inside standard atelier layout with `<Header />` and `<ApothecaryTicker />`.
  - Maintain page size < 80 LOC.

---

## 6. Phase 5: Triple-Layer Verification Gates & Session Handoff

- [ ] **Task 5.1: Drift Invariant Verification**
  - Run `npm run drift:check` and confirm 0 violations across all files (< 250 LOC, zero emojis, SSOT).
- [ ] **Task 5.2: Unit Test Suite Verification**
  - Run `npm test` and confirm 100% pass rate across existing 53 tests + new bespoke tests.
- [ ] **Task 5.3: Production Build Verification**
  - Run `npm run build:check` to verify TypeScript compile and Next.js static/PPR build cleanly.
- [ ] **Task 5.4: Execution Handover & Documentation**
  - Create execution handover: `docs/superpowers/handover-interactive-bespoke-formulation.md`.
  - Update `docs/SESSION_STATE.md`.



