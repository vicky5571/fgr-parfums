# Full-Bleed Video Scrollytelling Hero Implementation Plan

- **Date:** 2026-11-21
- **Status:** Approved
- **Spec:** `docs/superpowers/specs/2026-11-21-full-bleed-video-scrollytelling-hero-design.md`
- **ADR:** `docs/adr/0015-full-bleed-video-scrollytelling-hero.md`

---

## 1. Executive Roadmap & Phased Implementation Tasks

### Phase 1: Component Scaffolding & Media Resilient Subsystem
- [x] Task 1.1: Create `src/components/home/VideoStoryHero.tsx` with layout geometry:
  - Outer scroll container: `relative w-full h-[300vh]`.
  - Pinned viewport stage: `sticky top-0 h-[100dvh] w-full overflow-hidden bg-black text-white`.
  - Decoupled Navbar: `Header` supports `isFixed?: boolean` to remove Header from document flow on homepage.
- [x] Task 1.2: Embed dual-video background canvas (`src/components/home/HeroVideoCanvas.tsx`) with mandatory attributes:
  - `autoPlay` (clip 1), `muted`, `playsInline`, sequential crossfade (`video_1.mp4` ↔ `video_2.mp4`).
  - `poster="/images/hero/hero-poster.jpg"` fallback (extracted from frame 0 of `video_1.mp4`).
  - Absolute positioning: `absolute inset-0 h-full w-full object-cover pointer-events-none brightness-[0.72]`.
- [x] Task 1.3: Overlay dark scrim layer:
  - `absolute inset-0 bg-black/45 z-10 pointer-events-none`.
- [x] Task 1.4: Implement playback toggle control:
  - Position: bottom bar right corner.
  - State toggle: `paused` vs `playing` with `videoRef.current.play().catch(...)`.
  - Label: `Jeda video` (`||`) / `Putar video` (`▶`).
  - Listen for `prefers-reduced-motion` to pause automatically on mount.

---

### Phase 2: Mathematical Scroll Engine & Three-Act Presentation
- [x] Task 2.1: Implement normalized scroll progress computation:
  - Passive `scroll` event listener with `requestAnimationFrame` calculating:
    $$P = \frac{-\text{rect.top}}{\text{containerHeight} - \text{viewportHeight}}$$
  - Bound $P$ strictly to $[0.0, 1.0]$.
- [x] Task 2.2: Implement Shared Grid Cell Stacking & Vertical Centering:
  - Wrap acts in `grid grid-cols-1 w-full max-w-2xl my-auto` with each act in `col-start-1 row-start-1 flex flex-col items-start justify-center`.
  - Use `visibility: hidden/visible` and `opacity` to avoid reflow and vertical jumping.
- [x] Task 2.3: Implement Act 1 (Brand Philosophy):
  - Active range: $0.00 \le P < 0.38$ (fade out $0.22 \le P < 0.38$).
  - Headline: "Wangi yang menyimpan ingatan."
  - Paragraph: "FRG Parfume meracik wewangian dari momen-momen kecil Nusantara yang ingin kita simpan. Setiap botol membawa satu memori abadi."
  - Primary CTA: `<InteractiveHoverButton href="/catalog" variant="amber">` ("Jelajahi Seluruh Koleksi").
  - Clickable scroll prompt: "Gulir untuk melanjutkan ↓" (smooth-scrolls down to next section).
- [x] Task 2.4: Implement Act 2 (Fragrance Spotlight):
  - Active range: $0.28 \le P < 0.76$ (fade in $0.28 \le P < 0.44$, solid $0.44 \le P < 0.62$, fade out $0.62 \le P < 0.76$).
  - Eyebrow: `Memory Line 01`.
  - Title: `After Sunrise`.
  - Subtitle: `Eau de Parfum, 50 ml`.
  - Narrative prose describing the morning blue hour and warmth on skin.
  - Primary CTA: `<InteractiveHoverButton href="/catalog" variant="amber">` ("Jelajahi Seluruh Koleksi").
- [x] Task 2.5: Implement Act 3 (Olfactory Breakdown):
  - Active range: $0.70 \le P \le 1.00$ (fade in $0.70 \le P < 0.84$, solid $0.84 \le P \le 1.00$).
  - Headline: "Dari citrus dingin sampai musk."
  - Two-column inline pyramid table (`Top`, `Heart`, `Base`).
  - Action buttons: `<InteractiveHoverButton href="/catalog" variant="amber">` ("Jelajahi Seluruh Koleksi") + `<Link href="/journal">` ("Lihat Perjalanan Wanginya").

---

### Phase 3: Homepage Integration & Verification
- [x] Task 3.1: Mount `VideoStoryHero` into `src/app/page.tsx`:
  - Pass `isFixed` to `<Header isFixed />`.
  - Replace `<HeroSection />` with `<VideoStoryHero />`.
  - Mount `<ApothecaryTicker />` directly below `VideoStoryHero`.
  - Retain `ProductHighlightShowcase` below ticker.
- [x] Task 3.2: Run verification gates:
  - `npm run drift:check` (verify all invariants, file length < 250 LOC, zero emojis).
  - `npm test` (verify 40/40 tests pass).
  - `npm run build:check` (verify 30/30 static pages prerender cleanly).
- [x] Task 3.3: Update `docs/SESSION_STATE.md`.

---

## 2. File Manifest with LOC Estimates

| File Path | Action | Estimated LOC | Responsibility |
| :--- | :--- | :--- | :--- |
| `src/components/home/HeroVideoCanvas.tsx` | Create | ~131 LOC | Dual `<video>` layer sequencing `/images/hero/video_1.mp4` and `/images/hero/video_2.mp4` with 1s crossfade and `hero-poster.jpg` fallback |
| `src/components/home/VideoStoryHero.tsx` | Create | ~211 LOC | 300vh scrollytelling container, instant zero-delay pinning, rAF scroll engine, 3 narrative acts with vertical centering |
| `src/components/common/Header.tsx` | Modify | ~170 LOC | Add `isFixed?: boolean` to support out-of-flow navbar on homepage |
| `src/app/page.tsx` | Modify | ~54 LOC | Mount `<Header isFixed />`, `<VideoStoryHero />`, and reposition `<ApothecaryTicker />` |
| `docs/SESSION_STATE.md` | Modify | ~30 LOC | Synchronize active phase and verification results |

---

## 3. Risks & Mitigations

| Risk | Impact | Mitigation Strategy |
| :--- | :--- | :--- |
| Video file not yet uploaded by user | High | Component ships with high-res poster fallback (`/images/products/sello-cendana-01.jpeg`). Page renders gracefully as static dark editorial hero until video file is provided. |
| Mobile URL bar height shifts | Medium | Pinned stage uses `100dvh` (with `100vh` fallback) and `overflow-hidden` preventing vertical layout snapping. |
| Invariant violation (> 250 LOC) | High | Act narrative data and styles use atomic helper functions, keeping coordinator logic tightly scoped at 226 LOC (< 250 LOC). |
| Layout shift during act transitions | Medium | CSS Grid cell stacking (`col-start-1 row-start-1`) with visibility toggles guarantees identical spatial bounds for all 3 acts. |
| Header collision / cut-off | Medium | Navbar decoupled as `fixed top-0` and content layer padded with `pt-20` and `my-auto` centering. |

---

## 4. Verification Checkpoints

1. Verify `npm run drift:check` passes with zero violations.
2. Verify `npm test` passes with 40/40 tests.
3. Verify `npm run build:check` succeeds with 30/30 static pages.
4. Verify playback toggle button updates state and icon smoothly.
5. Verify scroll track smoothly pins immediately at scrollY = 0 with zero lag, and unpins upon crossing `300vh`.



