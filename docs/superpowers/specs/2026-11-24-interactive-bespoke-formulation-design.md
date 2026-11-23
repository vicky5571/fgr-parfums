# Technical Specification: Interactive Bespoke Custom Fragrance Formulation

- **Status:** Draft
- **Date:** 2026-11-24
- **Author:** Antigravity AI
- **Related ADR:** [ADR-0025: Interactive Bespoke Custom Fragrance Formulation Architecture](../../adr/0025-interactive-bespoke-custom-fragrance-formulation-architecture.md)

---

## 1. Executive Summary

This specification outlines the technical design, UX state machine, SSOT data contracts, visual SVG mockup mechanics, dynamic pricing engine, and WhatsApp Concierge payload generator for the **Interactive Bespoke Formulation Atelier ("Racik Formula Privat")** on route `/bespoke`.

Modeled after the bespoke fragrance mixing journey at **Rhen Atelier (`rhenatelier.store/#racik`)**, this system elevates FRG Parfume's Haute Parfumerie quiet luxury identity. It transitions the previous static marketing brochure into an interactive, multi-stage digital laboratory where clients curate their custom fragrance formula with real-time visual feedback, strict curatorial guardrails, and deterministic WhatsApp order integration.

All components adhere strictly to project invariants: `< 250 LOC` per file, zero external runtime npm dependencies, zero emojis, full TypeScript rigor, and WCAG AA accessibility.

---

## 2. UX Flow & State Machine

### 2.1 5-Stage Formulation State Machine
The formulation experience is governed by a linear, step-bounded finite state machine:

```
[ 01: Vessel & Base ]
       |
       |-- (vesselSize & concentration selected) -> Next
       v
[ 02: Pyramid Notes ] <------------------------------------+
       |                                                    |
       |-- (1-2 Top, 1-2 Heart, 1-2 Base notes selected)    | (Back navigation
       v                                                    |  preserves state)
[ 03: Accord Harmonization ]                                |
       |                                                    |
       |-- (profile chosen & ratios sum to 100%) -> Next    |
       v                                                    |
[ 04: Bottle Inscription & Seal ]                           |
       |                                                    |
       |-- (valid formulaTitle <= 28 chars & wax seal)      |
       v                                                    |
[ 05: Presentation & Concierge Review ] --------------------+
       |
       |-- Click "Pesan Formula Kustom ↗" -> wa.me Order Payload
       |-- Click "Konsultasi Bersama Perfumer ↗" -> wa.me Consultation
```

### 2.2 Stage Validation Guards
1. **Stage 01 Guard:** Must specify `vesselSize` (30 or 50) and `concentration` (`EAU_DE_PARFUM` or `EXTRAIT_DE_PARFUM`). Default initialized to 50ml Extrait.
2. **Stage 02 Guard:** Requires at least 1 Top note, 1 Heart note, and 1 Base note. Total notes across all three tiers cannot exceed 6. "Lanjut ke Harmonisasi" remains disabled until this condition evaluates to true.
3. **Stage 03 Guard:** The three accord tiers (Top %, Heart %, Base %) must strictly sum to 100. Any adjustment on one slider rebalances adjacent sliders automatically.
4. **Stage 04 Guard:** `formulaTitle` is mandatory (1 to 28 characters). Optional customer inscription dedication up to 40 characters. Wax seal color must be selected from `'BURGUNDY' | 'OBSIDIAN' | 'AMBER'`.
5. **Stage 05 Action:** Review step presents itemized price computation, maseration timeline notice (3–7 days), recipe card summary, and triggers pure URL generator to WhatsApp Concierge.

---

## 3. Data Contracts & SSOT Architecture

All domain models are centralized in `src/types/index.ts` to enforce the SSOT invariant:

### 3.1 Domain Types
```typescript
export type BespokeVesselSize = 30 | 50;
export type BespokeConcentration = 'EAU_DE_PARFUM' | 'EXTRAIT_DE_PARFUM';
export type BespokeAccordProfile = 'FRESH_FORWARD' | 'BALANCED_HARMONY' | 'DEEP_RESINOUS';
export type BespokeWaxSeal = 'BURGUNDY' | 'OBSIDIAN' | 'AMBER';
export type BespokePackaging = 'RIGID_COFFRET' | 'MAHOGANY_WOOD';

export interface BespokeRatios {
  top: number;
  heart: number;
  base: number;
}

export interface BespokeFormula {
  vesselSize: BespokeVesselSize;
  concentration: BespokeConcentration;
  topNotes: string[];
  heartNotes: string[];
  baseNotes: string[];
  accordProfile: BespokeAccordProfile;
  ratios: BespokeRatios;
  formulaTitle: string;
  inscription: string;
  waxSealColor: BespokeWaxSeal;
  boxPackaging: BespokePackaging;
}

export interface BespokePriceBreakdown {
  basePrice: number;
  concentrationSurcharge: number;
  preciousNotesSurcharges: Array<{ noteName: string; surcharge: number }>;
  packagingSurcharge: number;
  totalPrice: number;
}
```

### 3.2 Pure Business Logic Functions (`src/lib/bespoke.ts`)
```typescript
/**
 * Calculates itemized bespoke pricing deterministically based on vessel,
 * concentration tier, precious ingredient additions, and presentation coffret.
 */
export function calculateBespokePrice(
  formula: BespokeFormula,
  notesCatalog?: FragranceNote[]
): BespokePriceBreakdown;

/**
 * Rebalances accord ratios when the user moves any individual slider
 * so that the sum (top + heart + base) is mathematically guaranteed to equal 100%.
 */
export function rebalanceAccordRatios(
  adjustedTier: 'top' | 'heart' | 'base',
  incomingValue: number,
  currentRatios: BespokeRatios
): BespokeRatios;

/**
 * Derives dynamic fluid color tints from the selected olfactory families
 * to power the live SVG liquid rendering.
 */
export function deriveFluidChromaticTheme(
  formula: Pick<BespokeFormula, 'topNotes' | 'heartNotes' | 'baseNotes'>,
  notesCatalog?: FragranceNote[]
): {
  topColor: string;
  middleColor: string;
  baseColor: string;
  glowColor: string;
};
```

---

## 4. Component Decomposition & Strangler Architecture

To strictly enforce the `< 250 LOC` project invariant while maintaining fluid UX, the system is decomposed into atomic modules:

```
src/
├── app/
│   └── bespoke/
│       └── page.tsx                         # (< 70 LOC) SSR page shell, metadata, master notes fetch
├── components/
│   └── bespoke/
│       ├── BespokeCoordinator.tsx           # (< 210 LOC) useReducer state machine & stage orchestrator
│       ├── LiveBottleMockup.tsx             # (< 250 LOC) Responsive SVG bottle visualizer & live typography
│       ├── BespokeStepperHeader.tsx         # (< 80 LOC) 5-stage progress indicator (01–05)
│       ├── VesselStep.tsx                   # (< 140 LOC) Bottle volume (30/50ml) & concentration picker
│       ├── PyramidStep.tsx                  # (< 220 LOC) Olfactory note selector with family pills & limits
│       ├── HarmonizationStep.tsx            # (< 170 LOC) Accord profile buttons & auto-balancing sliders
│       ├── InscriptionStep.tsx              # (< 180 LOC) Title text, dedication name, and wax seal selector
│       └── ReviewStep.tsx                   # (< 210 LOC) Recipe summary card, price table, WhatsApp CTAs
├── lib/
│   ├── bespoke.ts                           # (< 200 LOC) Pure pricing, ratio normalization, chromatic tints
│   ├── bespoke-reducer.ts                   # (< 130 LOC) State machine reducer, actions, and initial state
│   ├── bottle-geometry.ts                   # (< 100 LOC) Parameterized flacon geometry for 30ml/50ml
│   └── whatsapp.ts                          # Extended with bespoke order formatting (< 200 LOC)
└── types/
    └── index.ts                             # SSOT extensions (< 250 LOC)
```

---

## 5. Live Bottle SVG Mockup Mechanics

The visual centerpiece is `LiveBottleMockup.tsx`. Rather than using heavy Canvas or 3D WebGL libraries, it renders a precision SVG flacon:
1. **Flacon Silhouette & Physical Scaling Invariant:** Changing vessel volume (30ml vs 50ml) changes the physical flacon dimensions (30ml compact flacon $180 \times 278\text{px}$ vs 50ml standard flacon $230 \times 330\text{px}$), **NOT the liquid level inside the bottle**. In both capacities, the bottle is 100% full of perfume liquid. The cap, collar, body outline, label parchment, and wax seal scale adaptively via `getBottleGeometry()` in `src/lib/bottle-geometry.ts`, with smooth CSS transitions (`duration-500`).
2. **Dynamic Fluid Gradient:** The interior fluid path uses an SVG `<linearGradient>` with stop offsets mapped to `ratios.top`, `ratios.heart`, and `ratios.base`. The stop colors dynamically morph based on the chosen olfactory families (e.g. Citrus = pale gold `#F2C94C`, Floral = soft rose `#D88A8A`, Woody = deep amber `#8B5A2B`, Oud/Smoky = midnight obsidian `#2B2523`).
3. **Typography Inscription Engine:** Renders an SVG `<text>` element in the center label using the project's signature serif typeface (`font-serif`) with letter-spacing. Formula title updates immediately on keystroke; sub-label dedication renders in small italic script below it.
4. **Artisanal Wax Seal SVG:** Positioned at the flacon shoulder, rendering a rich circular seal with an authentic wax stamp relief in the selected wax seal color (`#7B1818` for Burgundy, `#1A1A1A` for Obsidian, `#C28422` for Imperial Amber).
5. **Reduced-Motion Compliance:** In accordance with accessibility invariants, all fluid filling animations are governed by `prefers-reduced-motion` media queries.

---

## 6. WhatsApp Concierge Order Serialization

The WhatsApp link is compiled via `generateBespokeOrderUrl`:

```
Halo FRG Parfume Atelier, saya ingin memesan wewangian racikan kustom:

[DETAIL FORMULA BESPOKE]
• Nama Formula: "Nocturne No. 9"
• Format: 50ml Extrait de Parfum (35% Konsentrat)
• Inskripsi Label: "Formulated for Adrian W."
• Pilihan Wax Seal: Obsidian Black
• Kemasan: Atelier Rigid Coffret Box

[PIRAMIDA OLFAKTORI]
• Aroma Pembuka (Top - 20%): Bergamot Calabria, Pink Pepper
• Aroma Inti (Heart - 40%): Damask Rose, Tembakau Jawa
• Aroma Dasar (Base - 40%): Cendana Jawa, Oud Kalimantan [Precious]

[ESTIMASI BIAYA]
• Dasar 50ml Extrait: Rp 369.000
• Bahan Langka (Oud Kalimantan): +Rp 50.000
• Personalisasi & Sertifikat: Gratis (Atelier Privilege)
• Total Biaya: Rp 419.000

*Estimasi Waktu Maserasi Dingin:* 3-7 Hari Kerja.
Mohon konfirmasi ketersediaan bahan mentah dan jadwal peracikan botol saya. Terima kasih.
```

---

## 7. Acceptance Criteria

- [ ] **State Integrity:** User can navigate forward and backward across all 5 stages without losing selected notes, ratios, or text inscriptions.
- [ ] **Curatorial Guardrail Enforcement:** Attempting to proceed from Stage 02 without at least 1 Top, 1 Heart, and 1 Base note is strictly prevented by button disabled state.
- [ ] **Ratio Invariant:** Ratio sum $\sum(\text{top}, \text{heart}, \text{base}) = 100\%$ is guaranteed across all slider inputs.
- [ ] **Live Visual Feedback:** Editing formula title or changing wax seal color reflects instantly on `LiveBottleMockup.tsx`.
- [ ] **Deterministic Pricing:** Price calculation matches base pricing + precious note surcharges with zero rounding errors.
- [ ] **WhatsApp Handoff:** WhatsApp CTA generates a valid, properly URL-encoded `wa.me` link with complete formula specifications.
- [ ] **Architectural Invariants:**
  - Every single file in the implementation is strictly `< 250 LOC`.
  - Zero emojis anywhere in code, UI, or generated messages.
  - Zero external runtime npm packages installed.
  - 100% unit test coverage for `src/lib/bespoke.ts` and bespoke WhatsApp payloads.



