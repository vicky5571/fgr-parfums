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
   - The `.glow` element is present in the DOM behind the bottle image (`z-index: -1`), but completely invisible (`opacity: 0; transform: scale(0.85);`).
   - It is set to `pointer-events: none;` to ensure zero interference with user clicks.
2. **Hover State (Mouse Enter / Focus):**
   - When the user hovers over any portion of the card container (`group-hover`):
     - The bottle photo gently zooms (`scale(1.05)` over 500ms ease-out).
     - The `.glow` element expands and fades in (`opacity: 1; transform: scale(1);` over 700ms ease-out).
     - The glow creates an ethereal, soft-lit backlight halo around the upper half of the bottle.
3. **Hover Exit (Mouse Leave):**
   - The glow slowly recedes back to `scale(0.85)` and `opacity: 0` with the same luxurious 700ms ease-out decay.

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

## 4. CSS Architecture & Overflow Invariant
```css
/* Card Root */
.pcard {
  position: relative;
  isolation: isolate;
}

/* Atmospheric Glow Element */
.pcard-glow {
  position: absolute;
  z-index: -1;
  left: -22%;
  right: -22%;
  top: 0;
  margin-top: -16%;
  aspect-ratio: 1 / 1.15;
  border-radius: 50%;
  filter: blur(22px);
  pointer-events: none;
  background: radial-gradient(
    closest-side,
    color-mix(in srgb, var(--c, #1F3BD6) 75%, transparent),
    color-mix(in srgb, var(--c, #1F3BD6) 35%, transparent) 60%,
    transparent
  );
  opacity: 0;
  transform: scale(0.85);
  transition: opacity 0.7s cubic-bezier(0.16, 1, 0.3, 1), transform 0.7s cubic-bezier(0.16, 1, 0.3, 1);
  will-change: opacity, transform;
}

/* Hover trigger */
.group:hover .pcard-glow {
  opacity: 1;
  transform: scale(1);
}
```

---

## 5. Non-Goals & Invariants
- **No Schema Changes:** `src/types/index.ts` remains untouched; `themeColor` is derived deterministically from domain notes.
- **No Module Bloat:** `ProductCard.tsx` must remain under 120 LOC (< 250 limit).
- **No Layout Breakage:** `overflow-x: clip;` prevents horizontal scrolling caused by the `-22%` glow overflow.
