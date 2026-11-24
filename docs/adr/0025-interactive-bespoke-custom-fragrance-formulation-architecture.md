# ADR 0025: Interactive Bespoke Custom Fragrance Formulation Architecture

- **Status:** Accepted
- **Date:** 2026-11-24
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0001, ADR-0005, ADR-0012, ADR-0021, ADR-0024

---

## 1. Context & Business Problem

The existing `/bespoke` route in FRG Parfume previously functioned as a static marketing page (ADR-0012), presenting a high-level 4-stage narrative timeline (*Olfactive Interview, Accord Architecture, Maturation & Skin Trial, The Private Bottle*) ending in a generic WhatsApp link.

While this served initial brand positioning, it lacked the intimacy, autonomy, and tactile personalization expected of a modern Haute Parfumerie atelier. Prospective clients could not:
1. Interactively explore and select vessel capacities (30ml vs 50ml) and concentrations (Eau de Parfum vs Extrait de Parfum).
2. Curate their own bespoke olfactory pyramid (Top, Heart, and Base notes) from the active master ingredients catalog.
3. Balance accord character profiles (*Fresh-Forward, Balanced Harmony, Deep-Resinous*) with intuitive ratio constraints.
4. Preview their personalized bottle inscription, monogram, and artisanal wax seal color in real-time.
5. Receive an instantaneous, transparent price calculation and pre-filled, itemized WhatsApp order handoff.

Referencing the artisanal bespoke fragrance mixing experience at **Rhen Atelier (`rhenatelier.store/#racik`)**, the business requirement is to transform `/bespoke` into an interactive, multi-stage **Bespoke Formulation Atelier ("Racik Formula Privat")**.

The architectural challenge is to engineer this interactive formulation builder with live SVG visual feedback, dynamic pricing, and WhatsApp handoff while strictly preserving codebase health: zero external runtime dependencies, full SSOT domain modeling, zero emojis, and the non-negotiable invariant of `< 250 LOC` per file.

---

## 2. Options Considered

### Option 1: Modular Multi-Step Wizard with State Machine & Live Split-Screen Visualizer (Chosen)
- **Architecture:** Encapsulate state in a centralized `useReducer` inside `BespokeCoordinator.tsx` (< 200 LOC) managing a 5-stage progression:
  1. `VesselStep`: Format (30ml / 50ml) & Concentration (Eau de Parfum / Extrait de Parfum).
  2. `PyramidStep`: Curated selection of Top, Heart, and Base notes requiring minimum 1 note per tier without an upper cap per category.
  3. `HarmonizationStep`: Accord dominance selection (Fresh-Forward / Balanced / Deep-Resinous) with 100% normalized ratio allocation.
  4. `InscriptionStep`: Live custom formula title (up to 28 characters), sub-label customer inscription, and wax seal color (Burgundy, Obsidian, Amber).
  5. `ReviewStep`: Transparent price breakdown, packaging summary, and pre-filled dual-action WhatsApp handoff.
- **Split-Screen UX:** On desktop, the viewport is split: sticky left column renders `LiveBottleMockup.tsx` (an SVG-based bottle rendering fluid color tint matching selected olfactory families and live engraved typography), while the right column hosts the active step form. On mobile, the mockup is anchored compactly with an expandable sheet.
- **Evaluation:** Provides an unmatched quiet luxury experience mirroring Rhen Atelier. Isolates logic into pure atomic components (< 200 LOC each), highly testable, zero runtime library dependencies.

### Option 2: Single-Page Dynamic Accordion with Modal Bottle Preview
- **Architecture:** All 5 stages live on a single long vertical page with collapsible accordion panels. The bottle mockup is hidden behind a "Lihat Botol" trigger that opens a floating modal or bottom sheet.
- **Evaluation:** Simpler navigation without explicit step progression, but destroys the visceral visual feedback of watching the bespoke vessel formulate in real time. Modal overlays disrupt flow and create mobile layout shifting.

### Option 3: External Form Builder / Typeform Embed
- **Architecture:** Embed an external third-party form widget via iframe or external link.
- **Evaluation:** **Firmly rejected.** Violates Haute Parfumerie visual sovereignty, cannot hook into Supabase master fragrance notes, leaks customer privacy, and breaks SSOT domain types.

---

## 3. Deep Trade-Off Matrix

| Evaluation Dimension | Option 1: Modular Wizard + Live Visualizer (Chosen) | Option 2: Single-Page Accordion + Modal | Option 3: External Form Embed |
| :--- | :--- | :--- | :--- |
| **Haute Parfumerie Luxury Experience** | **Exemplary (immersive live bottle synthesis & quiet luxury)** | Moderate (static form feel, disconnected preview) | Inferior (generic third-party branding) |
| **Real-Time Visual Feedback** | **Instant (live fluid tint & engraved label typography)** | Delayed (requires clicking preview trigger) | None |
| **Code Modularity & `< 250 LOC` Limit** | **Ideal (atomic step components < 180 LOC each)** | Difficult (accordion sprawl exceeds 300+ LOC) | Externalized (zero internal code control) |
| **Master Note SSOT Synchronization** | **Direct (imports active notes from `src/lib/notes-data.ts`)** | Direct | Impossible (manual double-entry sync) |
| **WhatsApp Handoff Precision** | **100% Deterministic (pure generator in `src/lib/whatsapp.ts`)** | Deterministic | Fragile (webhook dependent) |
| **Runtime Bundle Overhead** | **0 KB (zero external npm packages, pure React/SVG/Tailwind)** | 0 KB | Heavy external script tag payload |

---

## 4. Decision: Option 1 (Modular Multi-Step Wizard with Live Split-Screen Visualizer)

We adopt **Option 1**. The interactive bespoke formulation builder will be implemented as follows:

### 4.1 State Machine & SSOT Domain Models
The formulation session is modeled strictly in `src/types/index.ts`:
```typescript
export interface BespokeFormula {
  vesselSize: 30 | 50;
  concentration: 'EAU_DE_PARFUM' | 'EXTRAIT_DE_PARFUM';
  topNotes: string[];
  heartNotes: string[];
  baseNotes: string[];
  accordProfile: 'FRESH_FORWARD' | 'BALANCED_HARMONY' | 'DEEP_RESINOUS';
  ratios: { top: number; heart: number; base: number };
  formulaTitle: string;
  inscription: string;
  waxSealColor: 'BURGUNDY' | 'OBSIDIAN' | 'AMBER';
  boxPackaging: 'RIGID_COFFRET' | 'MAHOGANY_WOOD';
}
```

### 4.2 Dynamic Pricing Engine
Bespoke pricing is calculated deterministically via a pure function `calculateBespokePrice(formula: BespokeFormula)`:
$$\text{Price} = \text{BasePrice}(\text{vesselSize}, \text{concentration}) + \sum \text{PreciousSurcharges} + \text{PackagingUpgrade}$$
- 30ml EDP: Rp 219.000 | 30ml Extrait: Rp 249.000
- 50ml EDP: Rp 319.000 | 50ml Extrait: Rp 369.000
- Rare / Precious harvests (*Oud Kalimantan, Pure Damask Rose*): +Rp 35.000 – Rp 65.000 per note.
- Custom engraving, monogram, wax seal, archival certificate: **Gratis (Bespoke Atelier Privilege)**.

---

## 5. Component Decomposition & Strangler Pattern (`< 250 LOC`)

To respect the `< 250 LOC` rule, the feature is decomposed into atomic modules under `src/components/bespoke/` and `src/lib/`:
1. `BespokeCoordinator.tsx` (< 200 LOC): Root state coordinator, step reducer integration, validation guards, and navigation headers.
2. `src/lib/bespoke-reducer.ts` (< 120 LOC): Pure reducer state machine, action definitions, and initial state.
3. `LiveBottleMockup.tsx` (< 250 LOC): SVG/HTML5 visual bottle renderer showing liquid tint, label typography, and wax seal badge.
4. `src/lib/bottle-geometry.ts` (< 90 LOC): Parameterized bottle geometry scaling matrix and wax seal configs.
5. `VesselStep.tsx` (< 150 LOC): Format cards (30ml / 50ml) and concentration toggle (EDP / Extrait).
6. `PyramidStep.tsx` (< 225 LOC): Olfactory note selector with tabs (Top, Heart, Base), note chips, and minimum 1 per tier validation.
7. `HarmonizationStep.tsx` (< 180 LOC): Segmented accord profile picker and normalized ratio sliders.
8. `InscriptionStep.tsx` (< 180 LOC): Formula name input, customer dedication sub-label, and wax seal color selector.
9. `ReviewStep.tsx` (< 210 LOC): Recipe card, transparent price breakdown, and dual WhatsApp action buttons.

### 5.1 Physical Vessel Scaling Invariant
A critical visual and UX invariant: changing vessel capacity (30ml vs 50ml) dynamically scales the physical dimensions of the flacon (30ml compact travel flacon $180 \times 278\text{px}$ vs 50ml standard atelier flacon $230 \times 330\text{px}$), **NOT the liquid fill level inside the bottle**. In both capacities, the bottle represents a pristine, 100% full flacon of perfume with adaptively scaled cap, collar, label parchment, and wax seal.

---

## 6. Failure & Edge-Case Behavior

| Scenario | System Handling |
| :--- | :--- |
| **Vessel Capacity Switch (30ml vs 50ml)** | Flacon outline, cap, collar, and label scale smoothly via `getBottleGeometry()`; liquid stays 100% filled in both formats. |
| **Insufficient Note Selection** | Step 02 "Lanjut" button is disabled until at least 1 Top, 1 Heart, and 1 Base note are selected (no upper limit per category). |
| **Out-of-Stock Master Note** | Notes marked `isActive: false` in `/admin/notes` are automatically excluded from the selection palette. |
| **Excessive Label Text Length** | Formula title capped at 28 chars; inscription capped at 40 chars with instant visual truncation on the live SVG label. |
| **Ratio Non-Equilibrium** | Changing one slider auto-balances adjacent sliders to guarantee $\text{Top} + \text{Heart} + \text{Base} = 100\%$ at all times. |
| **WhatsApp Encoding Corruption** | Payloads are serialized using pure `encodeURIComponent` with sanitized phone numbers, immune to URL corruption. |

---

## 7. Consequences & Invariant Protections

### 7.1 Positive Consequences
- **Conversion Elevation:** Transforms a passive marketing page into an engaging, interactive luxury laboratory that drives high-converting WhatsApp conversations.
- **Architectural Health:** Pure component decomposition ensures zero file exceeds 250 LOC.
- **Zero Bundle Impact:** Built purely with native React hooks, Tailwind CSS, and inline SVG, adding 0 bytes of third-party runtime npm dependencies.
- **Brand Consistency:** 100% adherence to the Dark Atelier visual language, quiet luxury typography, and zero-emoji invariant.

### 7.2 Accepted Trade-Offs
- Mobile viewport requires dynamic toggle/preview sheet since split-screen desktop side-by-side cannot fit on viewports < 768px.



