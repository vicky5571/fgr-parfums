# Technical Specification: Multi-Planar Hybrid Kinetic Parallax Brand Manifesto

- **Status:** Implemented (Amended 2026-12-04 — Floating Cards Removed)
- **Date:** 2026-11-23
- **Author:** Antigravity AI
- **Related ADR:** [ADR-0023: Multi-Planar Kinetic Parallax Brand Manifesto Architecture](../../adr/0023-hybrid-kinetic-parallax-brand-manifesto.md)

---

## 1. Executive Summary

This specification establishes the technical implementation, mathematical velocity formulas, DOM layering hierarchy, and responsive behaviors for elevating the Brand Manifesto (`src/components/home/BrandManifesto.tsx`) into a multi-planar kinetic scrollytelling experience.

Combining progressive text luminance with opposing-velocity floating physical artifact cards, the section translates FGR Parfums's Haute Parfumerie ethos into a tangible spatial experience at a locked 60fps without external animation dependencies.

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
| **3** | *(Removed 2026-12-04)* ~~Floating Card 1 (Santalum Album)~~ | — | Removed (`ADR-0023` amendment) | — |
| **4** | *(Removed 2026-12-04)* ~~Floating Card 2 (Alembic Vessel)~~ | — | Removed (`ADR-0023` amendment) | — |
| **5** | Boutique Micro-Marginalia | $Y_L = (p - 0.5) \times -60\text{px}, Y_R = (p - 0.5) \times 60\text{px}$ | `translate3d(0, Y, 0)` | 10 |
| **6** | Kinetic Central Typography | See Section 2.2 | `opacity` + `translate3d` | 10 |
| **7** | Progress Indicator Track | $S_x = p$ | `transform: scaleX(p)` (`origin-left`) | 10 |

### 2.2 Kinetic Text Luminance Model
Instead of static visibility, individual quotation sentences illuminate sequentially via compositor-only `opacity` and `translate3d`:
- **Line 1 ("Wewangian sejati..."):**
  $$p_1 = \operatorname{clamp}\left(0.22, 1, \frac{p - 0.05}{0.30}\right)$$
  Opacity $p_1$ on `#ffffff`. Drift: $(1 - p_1) \times 8\text{px}$.
- **Line 2 ("Ia berbicara pelan..."):**
  $$p_2 = \operatorname{clamp}\left(0.22, 1, \frac{p - 0.25}{0.30}\right)$$
  Opacity $p_2$ on `#ffffff`. Drift: $(1 - p_2) \times 8\text{px}$.
- **Line 3 ("meninggalkan jejak ingatan..."):**
  $$p_3 = \operatorname{clamp}\left(0.22, 1, \frac{p - 0.50}{0.30}\right)$$
  Opacity $p_3$, with an `aria-hidden` amber `#fbbf24` overlay crossfading via `opacity` from $p \in [0.62, 0.82]$ (zero text color repaint). Drift: $(1 - p_3) \times 8\text{px}$.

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
   - `@media (prefers-reduced-motion: reduce)` disables all scroll-driven animations and displays lines statically at `opacity: 1` (`transform: none`); the JS fallback skips initialization when reduced motion is active.
2. **Compositor-First Execution & Offscreen Containment:**
   - Browsers supporting `@supports ((animation-timeline: view()) and (animation-range: entry))` run all parallax, ring rotation, line illumination, and progress `scaleX` natively on the compositor via `view-timeline: --manifesto block`.
   - Non-supporting browsers run a passive `IntersectionObserver`-gated `rAF` fallback that mutates only `transform` and `opacity` (zero React state re-renders, cached section height).
   - `.manifesto-section` applies `content-visibility: auto`, `contain-intrinsic-block-size: auto 85vh`, and `overflow: clip`.
3. **Zero Moving `backdrop-filter` or `feTurbulence` Blending:**
   - Floating cards and micro-marginalia use solid/high-density dark atelier surfaces (`bg-neutral-900/95` / `bg-neutral-950/90`) without `backdrop-blur`, and the full-viewport `feTurbulence` + `mix-blend-soft-light` noise overlay is omitted.

---

## 5. Acceptance Criteria

- [x] **Kinetic Scrollytelling:** Teks manifesto 3 baris menyala secara sekuensial dan berubah ke warna emas/amber seiring scroll.
- [x] **Watermark Parallax:** Watermark serif raksasa bergerak perlahan di lapisan belakang tanpa menutupi keterbacaan teks.
- [x] **Floating Artifact Cards *(Amended & Removed 2026-12-04)*:** Both floating cards (`card1Ref` *Santalum Album* & `card2Ref` *72-Hour Aging*) and `.manifesto-card-{down,up}` keyframes were removed to foreground pure typography while keeping corner micro-marginalia (`metaLeft`/`metaRight`) intact (`tests/mobile-nav.test.ts`).
- [x] **Mobile Safety:** Teks manifesto di layar smartphone tetap terbaca jelas tanpa terhalang elemen dekoratif (`hidden md:grid lg:contents` pada sudut marginalia & constraint `max-w-3xl` / `max-w-xl` bebas pemotongan kartu).
- [x] **60fps Locked:** Berjalan mulus di 60fps dengan engine native tanpa library pihak ketiga.
- [x] **Invariant Conformance:** `src/components/home/BrandManifesto.tsx` tetap `< 250 LOC` (`184` LOC). Zero emojis.

---

## 6. Verification Checklist

1. `npm run drift:check` passes with 0 drift and all files `< 250 LOC`.
2. `npm test` passes 100% (53/53 tests pass).
3. `npm run build:check` compiles cleanly without TypeScript or Next.js build errors.
