# Technical Specification: Multi-Planar Hybrid Kinetic Parallax Brand Manifesto

- **Status:** Draft
- **Date:** 2026-11-23
- **Author:** Antigravity AI
- **Related ADR:** [ADR-0023: Multi-Planar Kinetic Parallax Brand Manifesto Architecture](../../adr/0023-hybrid-kinetic-parallax-brand-manifesto.md)

---

## 1. Executive Summary

This specification establishes the technical implementation, mathematical velocity formulas, DOM layering hierarchy, and responsive behaviors for elevating the Brand Manifesto (`src/components/home/BrandManifesto.tsx`) into a multi-planar kinetic scrollytelling experience.

Combining progressive text luminance with opposing-velocity floating physical artifact cards, the section translates FRG Parfume's Haute Parfumerie ethos into a tangible spatial experience at a locked 60fps without external animation dependencies.

---

## 2. Visual Layer Hierarchy & Mathematical Model

The section computes a normalized scroll progress value $p \in [0, 1]$ using a passive, rAF-throttled scroll observer gated by an `IntersectionObserver`:

$$p = \operatorname{clamp}\left(0, 1, \frac{H_{\text{viewport}} - \text{rect.top}}{H_{\text{viewport}} + \text{rect.height}}\right)$$

### 2.1 Layer Motion Matrix
| Layer | Element ID / Selector | Velocity Formula | Transform Property | Z-Index |
| :--- | :--- | :--- | :--- | :--- |
| **0** | Atmospheric Radial Glow | $Y = (p - 0.5) \times 140\text{px}$ | `translate3d(0, Y, 0)` | 0 |
| **1** | Astrolabe SVG Compass | $\theta = p \times 40^\circ, s = 1 + p \times 0.08$ | `rotate(θ) scale(s)` | 0 |
| **2** | Deep Watermark ("HAUTE PARFUMERIE") | $X = (p - 0.5) \times -160\text{px}, Y = (p - 0.5) \times 50\text{px}$ | `translate3d(X, Y, 0)` | 5 |
| **3** | Floating Card 1 (Santalum Album) | $Y_1 = p \times (0.45 \times H_{\text{section}})$ | `translate3d(0, Y_1, 0)` | 20 |
| **4** | Floating Card 2 (Alembic Vessel) | $Y_2 = -p \times (0.45 \times H_{\text{section}})$ | `translate3d(0, Y_2, 0)` | 20 |
| **5** | Boutique Micro-Marginalia | $Y_L = (p - 0.5) \times -60\text{px}, Y_R = (p - 0.5) \times 60\text{px}$ | `translate3d(0, Y, 0)` | 10 |
| **6** | Kinetic Central Typography | See Section 2.2 | `opacity` + `translate3d` | 10 |
| **7** | Progress Indicator Track | $W = p \times 100\%$ | `style.width = W%` | 10 |

### 2.2 Kinetic Text Luminance Model
Instead of static visibility, individual quotation sentences illuminate sequentially:
- **Line 1 ("Wewangian sejati..."):**
  $$p_1 = \operatorname{clamp}\left(0.18, 1, \frac{p - 0.05}{0.30}\right)$$
  Color: `#ffffff` when $p_1 > 0.75$, otherwise `#737373`. Drift: $(1 - p_1) \times 8\text{px}$.
- **Line 2 ("Ia berbicara pelan..."):**
  $$p_2 = \operatorname{clamp}\left(0.18, 1, \frac{p - 0.25}{0.30}\right)$$
  Color: `#ffffff` when $p_2 > 0.75$, otherwise `#737373`. Drift: $(1 - p_2) \times 8\text{px}$.
- **Line 3 ("meninggalkan jejak ingatan..."):**
  $$p_3 = \operatorname{clamp}\left(0.18, 1, \frac{p - 0.50}{0.30}\right)$$
  Color: `#fbbf24` (Amber-400) when $p_3 > 0.75$, otherwise `#737373`. Drift: $(1 - p_3) \times 8\text{px}$.

---

## 3. Responsive Layout & Viewport Guards

1. **Desktop / Tablet (>= 768px):**
   - Floating cards are placed at outer margins (`left-6 sm:left-14` and `right-6 sm:right-14`) with widths `w-48` to `w-56`.
   - Central quotation width is constrained to `max-w-2xl sm:max-w-3xl`, creating a 48px safety gap between cards and text.
2. **Mobile (< 768px):**
   - Floating cards are scaled down (`scale-90` or `w-36`), placed at reduced vertical travel bounds, and styled with subtle transparency (`opacity-70`) to ensure 100% legibility of center text.
3. **Typography Containment:**
   - Central typography container is marked with `pointer-events-none` so accidental touches on mobile do not trap scroll gestures.

---

## 4. Accessibility & Performance Guards

1. **Vestibular Protection (`prefers-reduced-motion`):**
   - Media query listener on `(prefers-reduced-motion: reduce)` disables all parallax transforms (`drift = 0`, `rot = 0`).
   - Text is set to static `opacity-100` and `translate-y-0`.
2. **IntersectionObserver Disconnect:**
   - Scroll events are strictly ignored when the section is not intersecting with the viewport threshold (`threshold: 0.05`), guaranteeing 0% background CPU consumption.
3. **GPU Hardware Acceleration:**
   - All spatial motion properties exclusively use `transform: translate3d(...)` and `opacity`, avoiding expensive CPU reflow or layout recalculation.
4. **Zero-Rerender Scroll Architecture (Direct Ref Mutation):**
   - The scroll progress indicator avoids React state updates (`setProgress`) during scrolling. It mutates `progressBarRef.current.style.width` directly, guaranteeing zero React component re-renders while the user scrolls.
5. **GPU Fill-Rate Optimization:**
   - Floating cards use `backdrop-blur-sm` paired with `bg-neutral-900/85` rather than `backdrop-blur-xl`, preventing heavy multi-pass Gaussian framebuffer recalculations on moving composited layers.

---

## 5. Acceptance Criteria

- [ ] **Kinetic Scrollytelling:** Teks manifesto 3 baris menyala secara sekuensial dan berubah ke warna emas/amber seiring scroll.
- [ ] **Watermark Parallax:** Watermark serif raksasa bergerak perlahan di lapisan belakang tanpa menutupi keterbacaan teks.
- [ ] **Floating Artifact Cards:** 2 kartu kaca buram (Cendana Timor & Alembic Aging) melayang dengan laju berlawanan dan kedalaman multi-planar.
- [ ] **Mobile Safety:** Teks manifesto di layar smartphone tetap terbaca jelas tanpa terhalang kartu.
- [ ] **60fps Locked:** Berjalan mulus di 60fps dengan engine native tanpa library pihak ketiga.
- [ ] **Invariant Conformance:** `src/components/home/BrandManifesto.tsx` tetap `< 250 LOC`. Zero emojis.

---

## 6. Verification Checklist

1. `npm run drift:check` passes with 0 drift and all files `< 250 LOC`.
2. `npm test` passes 100% (53/53 tests pass).
3. `npm run build:check` compiles cleanly without TypeScript or Next.js build errors.
