# Full-Bleed Video Scrollytelling Hero Specification

- **Date:** 2026-11-21
- **Status:** Approved
- **Refs:** ADR-0015, ADR-0002, ADR-0003, ADR-0004, ADR-0007, ADR-0009, ADR-0012, ADR-0013, ADR-0014

---

## 1. Executive Summary & Goals

This specification details the architecture, state machine, layout geometry, and fallback resilience for the **Full-Bleed Video Scrollytelling Hero** on the FGR Parfums homepage (`src/app/page.tsx`).

### Objectives
1. **Sensory Brand Elevation**: Establish an edge-to-edge (100dvh x 100vw) cinematic introduction with a continuous background video loop and dark scrim overlay.
2. **Three-Act Narrative Arc**: Seamlessly guide customers through a three-phase story driven natively by scroll progress:
   - *Act 1 (Brand Philosophy)*: High-impact typography ("Wangi yang menyimpan ingatan.") + Dual CTAs + Scroll prompt.
   - *Act 2 (Fragrance Spotlight)*: Editorial line introduction ("After Sunrise" / Eau de Parfum 50ml + evocative prose).
   - *Act 3 (Olfactory Breakdown)*: Inline fragrance pyramid (Top, Heart, Base notes) + Catalog conversion CTA.
3. **Resilient Fallback & Zero Layout Shift**: Instant static rendering via high-resolution poster fallback when video is loading, blocked by mobile Low Power Mode, or offline.
4. **Architectural Guardrails**: Zero external dependencies (no GSAP/Framer Motion), all files strictly < 250 LOC, zero hydration errors, and strict adherence to zero-emoji and `prefers-reduced-motion` standards.

---

## 2. UX Flow & State Machine Architecture

### 2.1 State Machine Specification

```mermaid
stateDiagram-v2
    [*] --> Act1 : Initial Page Load / Scroll = 0.0
    Act1 --> Act2 : Scroll Progress >= 0.28
    Act2 --> Act1 : Scroll Progress < 0.22
    Act2 --> Act3 : Scroll Progress >= 0.70
    Act3 --> Act2 : Scroll Progress < 0.62
    Act3 --> TickerShowcaseBelow : Scroll Progress >= 1.0 (Unpins stage)
```

### 2.2 Mathematical State Ranges & Guard Conditions

Let $P$ represent the normalized scroll progress within the container:
$$P = \frac{-\text{rect.top}}{\text{containerHeight} - \text{viewportHeight}}$$
Clamped strictly to $[0.0, 1.0]$. Container height is calibrated to $300\text{vh}$ ($200\text{vh}$ / $\sim 1600\text{px}$ scroll travel).

| Act | Visible Range ($P$) | In-Transition Range | Out-Transition Range | Visual State |
| :--- | :--- | :--- | :--- | :--- |
| **Act 1: Brand** | $0.00 \le P < 0.38$ | Instant at load ($P=0$) | $0.22 \le P < 0.38$ | Opacity $1 \to 0$, $Y$-translate $0 \to -16\text{px}$ |
| **Act 2: Spotlight** | $0.28 \le P < 0.76$ | $0.28 \le P < 0.44$ | $0.62 \le P < 0.76$ | Opacity $0 \to 1 \to 0$, $Y$-translate $16\text{px} \to 0 \to -16\text{px}$ |
| **Act 3: Pyramid** | $0.70 \le P \le 1.00$ | $0.70 \le P < 0.84$ | Persists until unpin | Opacity $0 \to 1$, $Y$-translate $16\text{px} \to 0$ |

### 2.3 Media Playback State Machine
- `playbackStatus`: `'PLAYING' | 'PAUSED'`
- Trigger 1: User clicks "Jeda video" $\to$ sets video to `paused`, button changes to "Putar video" (`▶`).
- Trigger 2: User clicks "Putar video" $\to$ calls `video.play().catch(...)`, button changes to "Jeda video" (`||`).
- Trigger 3: System detects `prefers-reduced-motion: reduce` $\to$ sets video to `paused`, disables opacity/translate animations, shows instant active text state.

---

## 3. Layout Geometry & DOM Contracts

### 3.1 Structural Geometry
```
Navbar: fixed top-0 left-0 right-0 z-30 (decoupled out-of-flow via isFixed prop on homepage)
Outer Track: relative w-full h-[300vh] (starts at y=0, zero margin hacks, zero parent padding)
  └── Pinned Stage: sticky top-0 h-[100dvh] w-full overflow-hidden bg-black text-white
        ├── Video Element: absolute inset-0 w-full h-full object-cover z-0 pointer-events-none brightness-[0.72]
        ├── Dark Scrim: absolute inset-0 bg-black/45 z-10 pointer-events-none
        ├── Narrative Content: page-container relative z-20 h-full flex flex-col justify-between pt-20 pb-8 sm:pb-12
        │     ├── Middle Grid Stack (my-auto): grid grid-cols-1 w-full max-w-2xl
        │     │     ├── Act 1: col-start-1 row-start-1 flex flex-col items-start justify-center
        │     │     ├── Act 2: col-start-1 row-start-1 flex flex-col items-start justify-center
        │     │     └── Act 3: col-start-1 row-start-1 flex flex-col items-start justify-center
        │     └── Bottom Controls: flex items-center justify-between pt-6 border-t border-white/15
        │           ├── Left: Scroll Prompt ("Gulir untuk melanjutkan ↓")
        │           └── Right: Video Toggle ("Jeda video" / "Putar video")
Ticker Section: mounted directly below VideoStoryHero in normal flow
```

### 3.2 Typography & Editorial Token Contracts
- **Contrast Requirement**: All typography inside the pinned stage uses pure white (`text-white`), white with opacity (`text-white/70`, `text-white/50`), or accent amber (`text-amber-400`), meeting WCAG AA contrast (>= 4.5:1) against the dark scrim backdrop.
- **Headlines**:
  - Act 1: `font-serif text-5xl sm:text-7xl lg:text-8xl font-normal leading-[1.08] tracking-tight max-w-[14ch]`
  - Act 2: Eyebrow `font-mono text-xs uppercase tracking-[0.25em] text-white/60`, Title `font-serif text-6xl sm:text-8xl lg:text-9xl font-normal leading-[1.02] tracking-tight`, Subtitle `font-mono text-xs uppercase tracking-widest text-white/70`
  - Act 3: Headline `font-serif text-5xl sm:text-7xl lg:text-8xl font-normal leading-[1.1] tracking-tight max-w-[15ch]`
- **Inline Pyramid Table (Act 3)**:
  - Clean two-column monospace key-value grid:
    - `TOP`: `Frosted Citrus, Bergamot`
    - `HEART`: `White Floral, Rose Petal`
    - `BASE`: `Sandalwood, Tonka Bean, Warm Musk`
  - Separated by thin hairline dividers (`border-b border-white/15 py-2.5`).
- **Interactive Action Buttons**:
  - Acts 1, 2, and 3 Primary CTA:
    - `<InteractiveHoverButton href="/catalog" variant="amber">` ("Jelajahi Seluruh Koleksi")
  - Act 3 Secondary Editorial CTA:
    - `<Link href="/journal" className="rounded-full border border-white/30 px-6 py-3.5 font-mono text-xs uppercase tracking-wider text-white hover:border-white transition">` ("Lihat Perjalanan Wanginya")

### 3.3 Media Element Contract (`HeroVideoCanvas.tsx`)
```tsx
// Two stacked <video> layers cycling ['/images/hero/video_1.mp4', '/images/hero/video_2.mp4']
// with 1000ms CSS opacity crossfade ~0.9s before clip end and frame-0 poster fallback.
<video
  autoPlay={idx === 0}
  muted
  playsInline
  preload={idx === 0 || preloadSecond ? 'auto' : 'metadata'}
  poster={idx === 0 ? '/images/hero/hero-poster.jpg' : undefined}
  className="absolute inset-0 h-full w-full object-cover pointer-events-none brightness-[0.72] transition-opacity duration-1000 ease-in-out"
  aria-hidden="true"
>
  <source src={src} type="video/mp4" />
</video>
```

---

## 4. Failure Modes & Recovery Strategies

| Failure Scenario | Probability | Detection Mechanism | Recovery / Fallback Behavior |
| :--- | :--- | :--- | :--- |
| Video file not found (404) or slow network | High (during development / poor 4G) | Browser video `error` event & poster rendering | Poster image (`/images/hero/hero-poster.jpg`) serves as static backdrop; narrative and buttons remain fully functional. |
| iOS Low Power Mode / Data Saver blocks autoplay | Medium (common on battery saver) | `video.play()` rejection catch | Catch block updates UI toggle to show `Putar video` state with play icon; no console uncaught error; poster remains visible. |
| User rapid inertial scroll | High (mobile swipe flick) | Scroll progress clamping | Progress is bounded between `0.0` and `1.0`; opacity and translate interpolate synchronously via rAF without lag or frame skipping. |
| Window resize / orientation change | Medium (mobile device rotation) | Window `resize` listener | Dynamically re-measures `offsetTop` and `scrollHeight` via rAF to ensure progress bounds are accurate. |
| Hydration mismatch on initial render | Low (SSR vs Client) | React lifecycle hydration | Initial SSR renders Act 1 directly with static CSS; scroll calculations attach only after `useEffect` mount. |

---

## 5. Non-Goals

1. **No External Libraries**: Do not install or import `framer-motion`, `gsap`, `locomotive-scroll`, or external video players.
2. **No Dynamic CMS Binding for Hero Copy**: Editorial text remains statically curated for poetic cohesion, avoiding unnecessary database queries on homepage critical render path.
3. **No Dynamic CMS Binding for Hero Copy**: Editorial text remains statically curated for poetic cohesion, avoiding unnecessary database queries on homepage critical render path.
4. **No Audio Playback**: Video is strictly muted (`muted={true}`); no audio tracks or unmute controls are provided to prevent unexpected sound blares.

---

## 6. Verification Checklist & Acceptance Criteria

- [ ] `npm run drift:check` passes with zero violations (all files < 250 LOC, zero emojis).
- [ ] `npm test` passes with 40/40 tests (zero regressions across catalog, cart, and domain logic).
- [ ] `npm run build:check` succeeds with 30/30 static pages prerendered.
- [ ] Act 1, Act 2, and Act 3 smoothly transition as user scrolls down the `300vh` track with zero initial scroll lag and centered vertical alignment.
- [ ] Header operates as `fixed` on homepage and `sticky` on secondary routes without pushing hero down.
- [ ] Play/pause button in bottom-right reliably toggles video state.
- [ ] Fallback poster displays cleanly when video file is absent.
- [ ] `prefers-reduced-motion` suppresses transitions and pauses video.




