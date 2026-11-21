# Full-Bleed Video Scrollytelling Hero Implementation Plan

- **Date:** 2026-11-21
- **Status:** Approved
- **Spec:** `docs/superpowers/specs/2026-11-21-full-bleed-video-scrollytelling-hero-design.md`
- **ADR:** `docs/adr/0015-full-bleed-video-scrollytelling-hero.md`

---

## 1. Executive Roadmap & Phased Implementation Tasks

### Phase 1: Component Scaffolding & Media Resilient Subsystem
- [x] Task 1.1: Create `src/components/home/VideoStoryHero.tsx` with layout geometry:
  - Outer scroll container: `relative w-full h-[240vh] -mt-[65px] pt-[65px]`.
  - Pinned viewport stage: `sticky top-0 h-[100dvh] w-full overflow-hidden`.
- [x] Task 1.2: Embed `<video>` element with mandatory attributes:
  - `autoPlay`, `loop`, `muted`, `playsInline`.
  - `poster="/images/products/sello-cendana-01.jpeg"` fallback.
  - Absolute positioning: `absolute inset-0 h-full w-full object-cover z-0 pointer-events-none`.
- [x] Task 1.3: Overlay dark scrim layer:
  - `absolute inset-0 bg-black/45 z-10 pointer-events-none`.
- [x] Task 1.4: Implement playback toggle control:
  - Position: `absolute bottom-8 right-8 z-30`.
  - State toggle: `paused` vs `playing` with `videoRef.current.play().catch(...)`.
  - Label: `Jeda video` (`||`) / `Putar video` (`▶`).
  - Listen for `prefers-reduced-motion` to pause automatically on mount.

---

### Phase 2: Mathematical Scroll Engine & Three-Act Presentation
- [x] Task 2.1: Implement normalized scroll progress computation:
  - Setup `IntersectionObserver` to activate listener only when track is visible.
  - Passive `scroll` event listener with `requestAnimationFrame` calculating:
    $$P = \frac{\text{scrollY} - \text{offsetTop}}{\text{containerHeight} - \text{viewportHeight}}$$
  - Bound $P$ strictly to $[0.0, 1.0]$.
- [x] Task 2.2: Implement Act 1 (Brand Philosophy):
  - Active range: $0.00 \le P < 0.22$ (fade out $0.08 \le P < 0.22$).
  - Headline: "Wangi yang menyimpan ingatan."
  - Paragraph: "FRG Parfume meracik wewangian dari momen-momen kecil Nusantara yang ingin kita simpan. Setiap botol membawa satu memori abadi."
  - Dual CTAs: `<InteractiveHoverButton href="/catalog">` ("Kenali Koleksi") + secondary journal link ("Baca Cerita Wewangian").
  - Clickable scroll prompt: "Gulir untuk melanjutkan ↓" (smooth-scrolls down).
- [x] Task 2.3: Implement Act 2 (Fragrance Spotlight):
  - Active range: $0.22 \le P < 0.65$ (fade in $0.22 \le P < 0.32$, fade out $0.55 \le P < 0.65$).
  - Eyebrow: `Memory Line 01`.
  - Title: `After Sunrise`.
  - Subtitle: `Eau de Parfum, 50 ml`.
  - Narrative prose describing the morning blue hour and warmth on skin.
- [x] Task 2.4: Implement Act 3 (Olfactory Breakdown):
  - Active range: $0.65 \le P \le 1.00$ (fade in $0.65 \le P < 0.75$).
  - Headline: "Dari citrus dingin sampai musk."
  - Two-column inline pyramid table (`Top`, `Heart`, `Base`).
  - Action button: `<InteractiveHoverButton href="/catalog">` ("Lihat Perjalanan Wanginya").

---

### Phase 3: Homepage Integration & Verification
- [x] Task 3.1: Mount `VideoStoryHero` into `src/app/page.tsx`:
  - Replace `<HeroSection />` with `<VideoStoryHero />`.
  - Retain `ProductHighlightShowcase` directly beneath `VideoStoryHero`.
- [x] Task 3.2: Run verification gates:
  - `npm run drift:check` (verify all invariants, file length < 250 LOC, zero emojis).
  - `npm test` (verify 40/40 tests pass).
  - `npm run build:check` (verify 30/30 static pages prerender cleanly).
- [x] Task 3.3: Update `docs/SESSION_STATE.md`.

---

## 2. File Manifest with LOC Estimates

| File Path | Action | Estimated LOC | Responsibility |
| :--- | :--- | :--- | :--- |
| `src/components/home/VideoStoryHero.tsx` | Create | ~185 LOC | 240vh scrollytelling container, zero-offset pinning, video player, rAF scroll engine, 3 narrative acts |
| `src/app/page.tsx` | Modify | ~50 LOC | Replace `HeroSection` with `VideoStoryHero` |
| `docs/SESSION_STATE.md` | Modify | ~160 LOC | Synchronize active phase and verification results |

---

## 3. Risks & Mitigations

| Risk | Impact | Mitigation Strategy |
| :--- | :--- | :--- |
| Video file not yet uploaded by user | High | Component ships with high-res poster fallback (`/images/products/sello-cendana-01.jpeg`). Page renders gracefully as static dark editorial hero until video file is provided. |
| Mobile URL bar height shifts | Medium | Pinned stage uses `100dvh` (with `100vh` fallback) and `overflow-hidden` preventing vertical layout snapping. |
| Invariant violation (> 250 LOC) | High | Act narrative data is defined as a clean array structure inside the component, keeping coordinator logic tightly scoped under 200 LOC. |
| Scroll desynchronization on fast swipe | Low | Instantaneous math clamp ($P \in [0.0, 1.0]$) inside rAF ensures continuous state alignment with zero lag or frame jump. |

---

## 4. Verification Checkpoints

1. Verify `npm run drift:check` passes with zero violations.
2. Verify `npm test` passes with 40/40 tests.
3. Verify `npm run build:check` succeeds with 30/30 static pages.
4. Verify playback toggle button updates state and icon smoothly.
5. Verify scroll track smoothly pins immediately at scrollY = 0 with zero lag, and unpins upon crossing `240vh`.



