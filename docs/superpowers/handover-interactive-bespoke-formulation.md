# Handover: Interactive Bespoke Custom Fragrance Formulation

- **Status:** Execution Ready
- **Date:** 2026-11-24
- **Author:** Antigravity AI
- **Related ADR:** [ADR-0025: Interactive Bespoke Custom Fragrance Formulation Architecture](../../adr/0025-interactive-bespoke-custom-fragrance-formulation-architecture.md)
- **Related Spec:** [Interactive Bespoke Custom Fragrance Formulation Specification](../specs/2026-11-24-interactive-bespoke-formulation-design.md)
- **Related Plan:** [Interactive Bespoke Custom Fragrance Formulation Plan](../plans/2026-11-24-interactive-bespoke-formulation.md)

---

## 1. File Manifest & "Do Not Touch" Directives

### 1.1 Affected & Created Files
| File Path | Action | Role |
| :--- | :--- | :--- |
| `src/types/index.ts` | Modify | Adds SSOT types: `BespokeFormula`, `BespokeRatios`, `BespokePriceBreakdown` |
| `src/lib/bespoke.ts` | Create | Pure functions for pricing, ratio rebalancing, and fluid colors |
| `src/lib/bespoke-reducer.ts` | Create | State machine reducer, actions, and initial state |
| `src/lib/bottle-geometry.ts` | Create | Parameterized bottle geometry matrix for 30ml/50ml scaling |
| `tests/bespoke.test.ts` | Create | Unit tests for pricing, ratios, and note guards |
| `src/components/bespoke/LiveBottleMockup.tsx` | Create | SVG flacon with dynamic gradient fill, engraved text, and wax seal |
| `src/components/bespoke/BespokeStepperHeader.tsx` | Create | 5-stage progress indicator with hairline borders (01–05) |
| `src/components/bespoke/VesselStep.tsx` | Create | Format (30/50ml) and concentration (EDP/Extrait) cards |
| `src/components/bespoke/PyramidStep.tsx` | Create | Olfactory pyramid note curation (minimum 1 per tier, unlimited selection) |
| `src/components/bespoke/HarmonizationStep.tsx` | Create | Accord profile presets and auto-balancing 100% sliders |
| `src/components/bespoke/InscriptionStep.tsx` | Create | Formula name input, customer dedication, wax seal color |
| `src/components/bespoke/ReviewStep.tsx` | Create | Price breakdown table, maturation note, recipe card, WhatsApp CTAs |
| `src/lib/whatsapp.ts` | Modify | Serializes bespoke formula into structured WhatsApp messages |
| `src/components/bespoke/BespokeCoordinator.tsx` | Create | Central `useReducer` state machine and responsive split-screen layout |
| `src/app/bespoke/page.tsx` | Modify | Mounts `<BespokeCoordinator />` with master notes and SSR metadata |

### 1.2 "Do Not Touch" Invariants
- **Do NOT install external npm packages:** Build entirely with native React 19, Tailwind CSS v4, and SVG. Zero external runtime libraries.
- **Do NOT exceed 250 LOC:** Every created or modified file must strictly remain `< 250 LOC`. Use subcomponents if files approach 220 LOC.
- **Do NOT introduce emojis:** Strict zero-emoji compliance. Use SVG icons or monospace typography.
- **Do NOT bypass `src/types/index.ts` SSOT:** Never define duplicate inline interfaces for bespoke entities in components.
- **Do NOT alter catalog pricing logic:** Standard product catalog variants in `src/lib/mock-data.ts` and `src/lib/catalog.ts` must remain unaffected.
- **Do NOT remove WhatsApp-first ordering:** Do not attempt to integrate cart checkout gateways for bespoke products.

---

## 2. Numbered Execution Order

### Step 1: Extend SSOT Domain Types (`src/types/index.ts`)
Add the bespoke domain models to `src/types/index.ts`:

```typescript
// Bespoke Perfumery Domain Models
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

### Step 2: Implement Pure Logic Engine & Unit Tests
Create `src/lib/bespoke.ts` and `tests/bespoke.test.ts`:

#### `src/lib/bespoke.ts` (< 180 LOC)
```typescript
import type {
  BespokeFormula,
  BespokePriceBreakdown,
  BespokeRatios,
  FragranceNote,
} from '../types/index.ts';

export const PRECIOUS_NOTE_NAMES = [
  'Oud Kalimantan',
  'Pure Damask Rose',
  'Cendana Kupang',
  'Nilam Tua',
];

export const BASE_PRICES: Record<number, Record<string, number>> = {
  30: { EAU_DE_PARFUM: 219000, EXTRAIT_DE_PARFUM: 249000 },
  50: { EAU_DE_PARFUM: 319000, EXTRAIT_DE_PARFUM: 369000 },
};

export function calculateBespokePrice(
  formula: BespokeFormula,
  notesCatalog?: FragranceNote[]
): BespokePriceBreakdown {
  const sizePrices = BASE_PRICES[formula.vesselSize] || BASE_PRICES[50];
  const totalPriceForBase = sizePrices[formula.concentration] || sizePrices.EXTRAIT_DE_PARFUM;
  const standardBase = sizePrices.EAU_DE_PARFUM;
  const concentrationDiff = totalPriceForBase - standardBase;

  const allSelectedNotes = [...formula.topNotes, ...formula.heartNotes, ...formula.baseNotes];
  const preciousSurcharges: Array<{ noteName: string; surcharge: number }> = [];

  for (const noteName of allSelectedNotes) {
    const isPrecious = PRECIOUS_NOTE_NAMES.some((pn) =>
      noteName.toLowerCase().includes(pn.toLowerCase())
    );
    if (isPrecious) {
      preciousSurcharges.push({ noteName, surcharge: 50000 });
    }
  }

  const packagingFee = formula.boxPackaging === 'MAHOGANY_WOOD' ? 75000 : 0;
  const preciousTotal = preciousSurcharges.reduce((acc, curr) => acc + curr.surcharge, 0);

  return {
    basePrice: standardBase,
    concentrationSurcharge: concentrationDiff,
    preciousNotesSurcharges: preciousSurcharges,
    packagingSurcharge: packagingFee,
    totalPrice: standardBase + concentrationDiff + preciousTotal + packagingFee,
  };
}

export function rebalanceAccordRatios(
  adjustedTier: 'top' | 'heart' | 'base',
  incomingValue: number,
  currentRatios: BespokeRatios
): BespokeRatios {
  const clampedValue = Math.max(10, Math.min(80, Math.round(incomingValue)));
  const remaining = 100 - clampedValue;

  const otherKeys = (['top', 'heart', 'base'] as const).filter((k) => k !== adjustedTier);
  const sumOthers = currentRatios[otherKeys[0]] + currentRatios[otherKeys[1]] || 1;

  const ratio0 = Math.round((currentRatios[otherKeys[0]] / sumOthers) * remaining);
  const ratio1 = remaining - ratio0;

  return {
    [adjustedTier]: clampedValue,
    [otherKeys[0]]: ratio0,
    [otherKeys[1]]: ratio1,
  } as unknown as BespokeRatios;
}
```

Run test suite: `node --experimental-strip-types --test tests/bespoke.test.ts`.

### Step 3: Implement Visual SVG Flacon Mockup (`src/components/bespoke/LiveBottleMockup.tsx` & `src/lib/bottle-geometry.ts`)
Create `src/components/bespoke/LiveBottleMockup.tsx` (< 250 LOC) and `src/lib/bottle-geometry.ts` (< 90 LOC):
- Render precision SVG flacon bottle with metal collar, atomiser, and glass reflection gradients.
- **Physical Vessel Scaling Invariant:** Changing vessel capacity (30ml vs 50ml) changes the physical flacon dimensions (30ml $180 \times 278\text{px}$ vs 50ml $230 \times 330\text{px}$), maintaining a completely filled bottle cavity in both formats rather than reducing the liquid level.
- SVG `<linearGradient id="bespokeFluid" x1="0" y1="0" x2="0" y2="1">` bound to top, middle, and base colors derived from selected note families.
- Live typography rendering for `formula.formulaTitle` in signature serif font (`font-serif tracking-[1.2px] uppercase`).
- Live sub-label dedication inscription (`font-serif italic text-neutral-400`).
- Artisanal wax seal badge at flacon shoulder tinted by `formula.waxSealColor`.

---

### Step 4: Implement 5 Step Components (`src/components/bespoke/`)

1. **`BespokeStepperHeader.tsx` (< 80 LOC):**
   - Renders 5 steps: `01 Bejana`, `02 Piramida`, `03 Harmoni`, `04 Inskripsi`, `05 Penyerahan`.
   - Indicators: Active (amber text & border), Completed (line indicator), Inactive (neutral-600).
2. **`VesselStep.tsx` (< 140 LOC):**
   - Format cards for 30ml (Rp 219k/249k) vs 50ml (Rp 319k/369k).
   - Concentration segment control: Eau de Parfum (20%) vs Extrait de Parfum (35%).
3. **`PyramidStep.tsx` (< 220 LOC):**
   - 3 olfactory tiers: Top Notes, Heart Notes, Base Notes.
   - Count badges: shows selected count per tier (e.g. `1` without an upper cap).
   - Note pills with family tag and "Precious" indicator.
   - Validation warning if fewer than 1 note is selected in any tier.
4. **`HarmonizationStep.tsx` (< 170 LOC):**
   - Accord profile buttons: *Fresh-Forward* (40/35/25), *Balanced Harmony* (25/45/30), *Deep-Resinous* (15/35/50).
   - 3 synchronized range inputs (`<input type="range" min="10" max="80" ... />`) calling `rebalanceAccordRatios`.
5. **`InscriptionStep.tsx` (< 180 LOC):**
   - Title input (`formulaTitle`, max 28 chars) with character counter.
   - Sub-label dedication input (`inscription`, max 40 chars).
   - Wax seal 3-state radio buttons (Burgundy Crimson, Obsidian Black, Imperial Amber).
6. **`ReviewStep.tsx` (< 210 LOC):**
   - Packaging upgrade toggle (Rigid Coffret included vs Mahogany Wood Box +Rp 75k).
   - Itemized price breakdown: Base format, Concentration, Precious notes, Packaging.
   - Maturation lead-time banner: *"Waktu Maserasi Dingin: 3-7 Hari Kerja"*.
   - Dual CTAs: "Pesan Formula Kustom ↗" and "Konsultasi Bersama Perfumer ↗".

---

### Step 5: Implement WhatsApp Serialization (`src/lib/whatsapp.ts`)
Extend `src/lib/whatsapp.ts` with:
```typescript
export function generateBespokeOrderText(
  formula: BespokeFormula,
  pricing: BespokePriceBreakdown,
  storeName: string = 'FRG Parfume'
): string {
  const preciousText = pricing.preciousNotesSurcharges.length > 0
    ? `\n• Bahan Langka: ${pricing.preciousNotesSurcharges.map((p) => `${p.noteName} (+${formatRupiah(p.surcharge)})`).join(', ')}`
    : '';

  return `Halo ${storeName} Atelier, saya ingin memesan wewangian racikan kustom:

*Detail Formula Bespoke:*
• Nama Formula: "${formula.formulaTitle || 'Bespoke Atelier'}"
• Format: ${formula.vesselSize}ml ${formula.concentration === 'EXTRAIT_DE_PARFUM' ? 'Extrait de Parfum (35%)' : 'Eau de Parfum (20%)'}
• Inskripsi: "${formula.inscription || '-'}"
• Wax Seal: ${formula.waxSealColor}
• Kemasan: ${formula.boxPackaging === 'MAHOGANY_WOOD' ? 'Mahogany Wood Box' : 'Atelier Rigid Coffret Box'}

*Piramida Olfaktori:*
• Top Notes (${formula.ratios.top}%): ${formula.topNotes.join(', ') || '-'}
• Heart Notes (${formula.ratios.heart}%): ${formula.heartNotes.join(', ') || '-'}
• Base Notes (${formula.ratios.base}%): ${formula.baseNotes.join(', ') || '-'}

*Estimasi Biaya:*
• Format ${formula.vesselSize}ml: ${formatRupiah(pricing.basePrice + pricing.concentrationSurcharge)}${preciousText}
• Personalisasi & Sertifikat: Gratis (Atelier Privilege)
• Total Biaya: ${formatRupiah(pricing.totalPrice)}

*Estimasi Waktu Maserasi Dingin:* 3-7 Hari Kerja.
Mohon konfirmasi ketersediaan bahan mentah dan jadwal peracikan botol saya. Terima kasih.`;
}

export function generateBespokeOrderUrl(
  formula: BespokeFormula,
  pricing: BespokePriceBreakdown,
  config: WhatsAppConfig
): string {
  const text = generateBespokeOrderText(formula, pricing, config.storeName);
  const cleanPhone = config.phoneNumber.replace(/[^0-9]/g, '');
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
}
```

---

### Step 6: Build Coordinator & Page Integration

1. **`src/components/bespoke/BespokeCoordinator.tsx` (< 210 LOC):**
   - Manages state via `useReducer`: initial state with 50ml Extrait, default ratios 25/45/30, and empty note arrays.
   - Desktop layout: Grid with `lg:grid-cols-12`, left column `lg:col-span-5 sticky top-28` rendering `LiveBottleMockup`.
   - Mobile layout: Sticky top bar with "Preview Botol" modal/drawer trigger.
   - Next/Prev navigation buttons with stage validation guards.
2. **`src/app/bespoke/page.tsx` (< 70 LOC):**
   - Server Component with SEO metadata.
   - Loads active notes via `getAllFragranceNotes()` and mounts `<BespokeCoordinator activeNotes={notes} />`.

---

## 3. Triple-Layer Verification Gates

Execute all three gates in sequence. Zero errors or regressions allowed:

```bash
# 1. Architectural Drift & Invariants Gate
npm run drift:check

# 2. Automated Test Suite Gate
npm test

# 3. TypeScript & Next.js Production Build Gate
npm run build:check
```

---

## 4. Acceptance Criteria Checklist

- [ ] `npm run drift:check` passes with `✅ No drift detected` (all files strictly < 250 LOC, zero emojis).
- [ ] `npm test` passes with 0 failures across all unit test suites.
- [ ] `npm run build:check` compiles all routes cleanly without TypeScript errors.
- [ ] Stage 01 allows selecting 30ml / 50ml and EDP / Extrait.
- [ ] Stage 02 prevents proceeding until at least 1 Top, 1 Heart, and 1 Base note are selected (max 6 total).
- [ ] Stage 03 sliders rebalance automatically to guarantee $100\%$ sum.
- [ ] Stage 04 formula title immediately renders on the live SVG flacon label.
- [ ] Stage 05 displays correct itemized price computation and generates valid WhatsApp pre-filled order URL.




