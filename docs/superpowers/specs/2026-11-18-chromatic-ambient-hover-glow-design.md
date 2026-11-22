# Chromatic Ambient Hover Glow Design Specification

- **Date:** 2026-11-18
- **Status:** Approved
- **Refs:** ADR-0006, Spec-0006, Plan-0006

---

## 1. Executive Summary
This specification defines the interaction and visual mechanics of the **Chromatic Ambient Hover Glow** on product cards in the FRG Parfume public catalog. Mirroring Rhen Atelier's signature interaction (`rhenatelier.store`), each product card radiates a diffused, high-atmosphere color orb behind the bottle when hovered, derived from the fragrance's distinct olfactive family.

---

## 2. UX Interaction Flow & Visual Architecture
1. **Initial Idle State:**
   - The product card rests on the deep dark page background (`#000000`).
   - The `.pcard-glow` element is present in the DOM at background layer (`z-index: 0`), completely invisible (`opacity: 0; transform: scale(0.9);`).
   - The card image and typography containers reside in the foreground layer (`relative z-10`).
   - It is set to `pointer-events: none;` to ensure zero interference with user clicks.
2. **Hover State (Mouse Enter / Focus):**
   - When the user hovers over any portion of the card container (`group-hover`):
     - The bottle photo gently zooms (`scale(1.05)` over 500ms ease-out).
     - The `.pcard-glow` element expands and fades in (`opacity: 0.95; transform: scale(1.08);` over 600ms ease-out).
     - The glow creates an ethereal, soft-lit backlight halo closely hugging the upper half of the bottle.
     - Because all card image containers in the grid share the root stacking context at `z-10`, the glow from any card is strictly occluded behind adjacent product photos, never washing over neighboring items.
3. **Hover Exit (Mouse Leave):**
   - The glow slowly recedes back to `scale(0.9)` and `opacity: 0` with luxurious 600ms ease-out decay.

---

## 3. Pure Logic & Color Mapping Contract
The signature chromatic color `--c` is computed via `getProductThemeColor(product: Product): string` in `src/lib/formatters.ts`:

| Fragrance Line | Key Accords / Notes | Signature Hex (`--c`) | Visual Character |
| :--- | :--- | :--- | :--- |
| **Sello Cendana** | Mysore Sandalwood, Cardamom, White Amber | `#C57A24` | Warm Amber Gold |
| **Noir Mystique** | Cambodian Oud, Incense, Dark Plum | `#6E44B8` | Mystic Violet / Dark Plum |
| **Priyayi Heritage** | Virginia Tobacco, Java Vanilla, Honey | `#8C4320` | Spiced Honeyed Tobacco |
| **Akar Bumi** | Haitian Vetiver, Oakmoss, Patchouli | `#336B4D` | Forest Moss / Earthy Jade |
| **Crimson Amber** | Damask Rose, Saffron, Ambergris | `#9E2A2B` | Velvet Crimson Rose |
| **Dharma Surya** | Calabrian Bergamot, Green Tea, Neroli | `#D48B28` | Solar Citrus Glow |
| **Fallback** | Unmatched notes / default | `#1F3BD6` | Signature Atelier Blue |

---

## 4. CSS Architecture & Stacking Order Invariants
```css
/* Grid Root Stacking Context */
.grid {
  isolation: isolate;
}

/* Card Root (Shared Stacking Context) */
.group {
  position: relative;
  /* Do not add isolation: isolate here so children share grid z-indices */
}

/* Atmospheric Glow Element (Background Layer) */
.pcard-glow {
  position: absolute;
  z-index: 0;
  left: -12%;
  right: -12%;
  top: 0;
  margin-top: -10%;
  aspect-ratio: 1 / 1.1;
  border-radius: 50%;
  filter: blur(28px);
  pointer-events: none;
  background: radial-gradient(
    closest-side,
    color-mix(in srgb, var(--c, #1F3BD6) 75%, transparent),
    color-mix(in srgb, var(--c, #1F3BD6) 38%, transparent) 65%,
    color-mix(in srgb, var(--c, #1F3BD6) 12%, transparent) 85%,
    transparent
  );
  opacity: 0;
  transform: scale(0.9);
  transition: opacity 0.6s cubic-bezier(0.16, 1, 0.3, 1), transform 0.6s cubic-bezier(0.16, 1, 0.3, 1);
  will-change: opacity, transform;
}

/* Hover trigger */
.group:hover .pcard-glow {
  opacity: 0.95;
  transform: scale(1.08);
}

/* Card Image & Typography Containers (Foreground Layer) */
.pcard-foreground {
  position: relative;
  z-index: 10;
}
```

---

## 5. Non-Goals & Invariants
- **No Schema Changes:** `src/types/index.ts` remains untouched; `themeColor` is derived deterministically from domain notes.
- **Neighboring Card Occlusion Invariant:** Ambient hover glows must never bleed over or visually obscure adjacent product cards or images. Ensured by elevating all card image containers to `z-index: 10` above glows at `z-index: 0`.
- **No Module Bloat:** `ProductCard.tsx` must remain under 120 LOC (< 250 limit).
- **No Layout Breakage:** `overflow-x: clip;` prevents horizontal scrolling caused by ambient glow overflow.
