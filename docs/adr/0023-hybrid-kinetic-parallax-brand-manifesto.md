# ADR 0023: Multi-Planar Kinetic Parallax Brand Manifesto Architecture

- **Status:** Accepted
- **Date:** 2026-11-23
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0002, ADR-0003, ADR-0013, ADR-0015

---

## 1. Context & Business Problem

In ADR-0013, the Brand Manifesto section (`src/components/home/BrandManifesto.tsx`) was introduced to communicate the core philosophical identity of FRG Parfume: *"Buat yang jalan sendiri"* (For those who walk alone).

While the original implementation established a 60fps rAF scroll loop, visual critique revealed that the section felt too flat and simplistic for a flagship luxury Haute Parfumerie house. Specifically:
1. The typography remained completely static once revealed, lacking interactive tactile engagement during scroll.
2. The spatial depth was limited to subtle background ring translations without multi-planar foreground or midground visual anchors.
3. High-end luxury perfumery demands an evocative, tactile scrollytelling experience (comparable to Byredo, Aesop, and Le Labo) that connects poetic prose directly to artisanal materials (e.g. raw sandalwood, alembic distillation vessels).

The business requirement is to elevate `BrandManifesto.tsx` into a multi-planar kinetic scrollytelling experience combining sequential line-by-line text illumination, drifting background watermark, and floating glassmorphic artifact cards, while maintaining 60fps locked execution and zero external runtime dependencies.

---

## 2. Options Considered

### Option 1: Zero-Dependency Native rAF Engine with Multi-Planar Layers (Chosen)
Enhance `src/components/home/BrandManifesto.tsx` using an optimized native browser engine (`IntersectionObserver` + `requestAnimationFrame` + GPU-accelerated CSS `translate3d` and `opacity`):
- **Kinetic Text Illumination:** Typography lines illuminate sequentially (`opacity-20` to `opacity-100` warm white & amber) based on scroll progress.
- **Deep Watermark Drift:** A massive outline serif watermark (*"HAUTE PARFUMERIE"*) drifts horizontally and vertically behind the content.
- **Floating Glassmorphic Cards:** Two offset physical artifact cards (Botanical Sandalwood & Alembic Vessel) drift at differential velocities (`-0.28x` and `+0.32x`) to establish 3D foreground depth.
- **Astrolabe Rotation:** The celestial compass rings rotate dynamically with scroll progress.
- Zero new npm dependencies, 100% compatible with Next.js 16 and React 19.3.

### Option 2: External Animation Library (Framer Motion / Motion v12 / GSAP)
Install `motion` (v12) or GSAP ScrollTrigger to orchestrate scroll timelines.
- Offers declarative JSX syntax.
- Adds +35kB to +60kB to the client-side JavaScript bundle for a single homepage section, introduces React 19 hydration reconciliation risks with Partial Prerendering (PPR), and violates the YAGNI invariant.

### Option 3: CSS Scroll-Driven Animations (`animation-timeline: view()`)
Drive the multi-layer transforms using pure CSS scroll timelines.
- Runs on the browser compositor thread with zero JavaScript execution.
- Incomplete and inconsistent browser support across iOS Safari versions, requiring fragile polyfills or extensive fallback logic.

---

## 3. Deep Trade-Off Matrix

| Evaluation Criteria | Option 1: Zero-Dep Native rAF (Chosen) | Option 2: Motion v12 / GSAP | Option 3: CSS Scroll-Driven |
| :--- | :--- | :--- | :--- |
| **Visual Luxury & Depth** | Full multi-planar kinetic typography + 2 floating cards | Full multi-planar kinetic typography + 2 floating cards | Limited by complex CSS multi-keyframe choreographies |
| **Bundle Footprint** | **0 KB** (standard browser APIs) | +35 KB to +60 KB | **0 KB** |
| **React 19 & Next.js 16 SSR/PPR** | 100% stable, zero hydration warnings | Potential SSR hydration mismatch on `useScroll` | High compatibility |
| **Runtime Performance** | 60fps locked (GPU-accelerated transforms) | 60fps (JavaScript driver overhead) | 60fps (Compositor thread) |
| **Offscreen Resource Usage** | 0% (IntersectionObserver disconnect) | Variable unless manually disconnected | 0% |
| **Cross-Browser Parity** | 100% across all modern iOS & desktop engines | 100% across modern browsers | Inconsistent on older iOS Safari |

---

## 4. Decision & Architectural Contracts

We adopt **Option 1: Zero-Dependency Native rAF Engine with Multi-Planar Layers**.

### 4.1 Layer Architecture (`src/components/home/BrandManifesto.tsx` & `src/app/globals.css`)
1. **Background Layer (Z-0):**
   - Radial ambient glow (`rgba(217,119,6,0.20)`) drifting vertically with `translate3d(0, ${drift}px, 0)`.
   - SVG Astrolabe celestial rings rotating smoothly (`rotate(${rot}deg) scale(...)`).
   - Full-viewport SVG `feTurbulence` + `mix-blend-soft-light` removed to avoid per-frame full-section GPU blend passes.
2. **Deep Watermark Layer (Z-5):**
   - Huge outline serif typography (*"HAUTE PARFUMERIE"*) drifting horizontally and vertically.
3. **Midground Floating Artifacts (Z-20):**
   - **Card 1 (Top Left):** Botanical origin card (*Santalum Album / Cendana Timor*) drifting downwards across 38vh (`~0.45x` height).
   - **Card 2 (Bottom Right):** Alembic apothecary vessel card (*72-Hour Aging / Batch #01*) drifting upwards across 38vh.
   - **Micro-Marginalia:** Monospace boutique coordinates on far margins.
   - Solid/high-density dark atelier surfaces (`bg-neutral-900/95` / `bg-neutral-950/90`) without moving `backdrop-blur` passes.
4. **Foreground Content Layer (Z-10):**
   - **Kinetic Line Illumination (Compositor-Only):**
     - Lines 1–3 animate purely via `opacity` and `translate3d`, eliminating `transition-all` conflicts and `.style.color` repaints (Line 3 crossfades an `aria-hidden` amber overlay via `opacity`).
   - **Progress Indicator:** Amber track animated via `transform: scaleX(...)` (`origin-left`) instead of `width` layout mutations.

### 4.2 Rendering Performance, Compositor Offloading & Offscreen Containment
1. **Native CSS Scroll-Driven Animations First (`view-timeline`):**
   - Browsers supporting `@supports ((animation-timeline: view()) and (animation-range: entry))` run all parallax, ring rotation, line illumination, and `scaleX` progress natively off the main thread on the compositor.
   - Non-supporting browsers fall back automatically to an `IntersectionObserver` + `rAF` compositor-only loop (`transform`/`opacity` only, cached height via resize listener) with zero React state updates during scroll.
2. **Offscreen Rendering Deferral (`content-visibility: auto`):**
   - `.manifesto-section` applies `content-visibility: auto` paired with `contain-intrinsic-block-size: auto 85vh` (and `overflow: clip`) so layout and paint are skipped while the user is in the hero above.
3. **Zero Moving `backdrop-filter` / Global `will-change` Bloat:**
   - Removed moving `backdrop-blur-*`, `feTurbulence` `mix-blend-soft-light`, and permanent `will-change-transform` flags across background layers.

---

## 5. Failure Modes & Operational Resilience

1. **Mobile Viewport Collisions (< 640px):**
   - On small screens, floating cards could overlap center typography if positioned with fixed desktop offsets.
   - Guard: Floating cards are scaled down, given subtle opacity, or aligned to safe outer margins, with media-query guards to prevent typography obscuration.
2. **Vestibular Safety (`prefers-reduced-motion`):**
   - When the user enables reduced motion, all `translate3d` drifts and rotations are completely disabled (`drift = 0`, `rot = 0`), and typography is displayed at static 100% opacity.
3. **Offscreen Resource Bleed:**
   - The rAF scroll loop is strictly gated by `IntersectionObserver`. When the section is offscreen, all scroll calculations cease immediately.

---

## 6. Consequences & Technical Debt Accepted

### Positive
- Delivers an evocative, high-end sensory parallax experience that rivals international luxury fragrance houses.
- Preserves 0-byte bundle overhead and prevents React 19 / Next.js 16 hydration conflicts.
- Code remains contained in a single coordinator component strictly `< 250 LOC`.

### Accepted Trade-off
- Visual fine-tuning requires adjusting numerical multiplier factors directly in the component rather than relying on external animation configuration files.
