# Full-Bleed Video Scrollytelling Hero Specification

- **Date:** 2026-11-21
- **Status:** Approved
- **Refs:** ADR-0015, ADR-0002, ADR-0003, ADR-0004, ADR-0007, ADR-0009, ADR-0012, ADR-0013, ADR-0014

---

## 1. Executive Summary & Goals

This specification details the architecture, state machine, layout geometry, and fallback resilience for the **Full-Bleed Video Scrollytelling Hero** on the FRG Parfume homepage (`src/app/page.tsx`).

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
    Act1 --> Act2 : Scroll Progress >= 0.22
    Act2 --> Act1 : Scroll Progress < 0.18
    Act2 --> Act3 : Scroll Progress >= 0.65
    Act3 --> Act2 : Scroll Progress < 0.58
    Act3 --> ShowcaseBelow : Scroll Progress > 1.0 (Unpins stage)
```

### 2.2 Mathematical State Ranges & Guard Conditions

Let $P$ represent the normalized scroll progress within the container:
$$P = \frac{\text{scrollY} - \text{offsetTop}}{\text{containerHeight} - \text{viewportHeight}}$$
Clamped strictly to $[0.0, 1.0]$. Container height is calibrated to $240\text{vh}$ ($140\text{vh}$ scroll distance).

| Act | Visible Range ($P$) | In-Transition Range | Out-Transition Range | Visual State |
| :--- | :--- | :--- | :--- | :--- |
| **Act 1: Brand** | $0.00 \le P < 0.22$ | Instant at load | $0.08 \le P < 0.22$ | Opacity $1 \to 0$, $Y$-translate $0 \to -16\text{px}$ |
| **Act 2: Spotlight** | $0.22 \le P < 0.65$ | $0.22 \le P < 0.32$ | $0.55 \le P < 0.65$ | Opacity $0 \to 1 \to 0$, $Y$-translate $16\text{px} \to 0 \to -16\text{px}$ |
| **Act 3: Pyramid** | $0.65 \le P \le 1.00$ | $0.65 \le P < 0.75$ | Persists until unpin | Opacity $0 \to 1$, $Y$-translate $16\text{px} \to 0$ |

### 2.3 Media Playback State Machine
- `playbackStatus`: `'PLAYING' | 'PAUSED'`
- Trigger 1: User clicks "Jeda video" $\to$ sets video to `paused`, button changes to "Putar video" (`▶`).
- Trigger 2: User clicks "Putar video" $\to$ calls `video.play().catch(...)`, button changes to "Jeda video" (`||`).
- Trigger 3: System detects `prefers-reduced-motion: reduce` $\to$ sets video to `paused`, disables opacity/translate animations, shows instant active text state.

---

## 3. Layout Geometry & DOM Contracts

### 3.1 Structural Geometry
```
Outer Track: relative w-full h-[240vh] -mt-[65px] pt-[65px] (zero header-offset scroll lag)
  └── Pinned Stage: sticky top-0 h-[100dvh] w-full overflow-hidden
        ├── Video Element: absolute inset-0 w-full h-full object-cover z-0
        ├── Dark Scrim: absolute inset-0 bg-black/45 z-10 pointer-events-none
        ├── Narrative Content: absolute inset-0 z-20 flex flex-col justify-between py-12 px-[var(--page-gutter)]
        │     ├── Top Area: Spacer / alignment
        │     ├── Middle Area: Act Frames (Act 1, Act 2, Act 3 overlaid absolutely)
        │     └── Bottom Area:
        │           ├── Left: Scroll Prompt ("Gulir untuk melanjutkan ↓")
        │           └── Right: Video Toggle ("Jeda video" / "Putar video")
        └── Bottom Hairline: absolute bottom-0 left-0 right-0 h-px bg-[var(--line)] z-20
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
  - Act 1 Dual CTAs:
    - Primary: `<InteractiveHoverButton href="/catalog" variant="amber">` ("Kenali Koleksi")
    - Secondary: `<Link href="/journal" className="rounded-full border border-white/30 px-6 py-3.5 font-mono text-xs uppercase tracking-wider text-white hover:border-white transition">` ("Baca Cerita Wewangian")
  - Act 3 Single CTA:
    - `<InteractiveHoverButton href="/catalog" variant="amber">` ("Lihat Perjalanan Wanginya")

### 3.3 Media Element Contract
```tsx
<video
  ref={videoRef}
  autoPlay
  loop
  muted
  playsInline
  poster={posterSrc}
  className="absolute inset-0 h-full w-full object-cover z-0 pointer-events-none"
  aria-hidden="true"
>
  <source src="/videos/hero-story.mp4" type="video/mp4" />
</video>
```

---

## 4. Failure Modes & Recovery Strategies

| Failure Scenario | Probability | Detection Mechanism | Recovery / Fallback Behavior |
| :--- | :--- | :--- | :--- |
| Video file not found (404) or slow network | High (during development / poor 4G) | Browser video `error` event & poster rendering | Poster image (`/images/products/sello-cendana-01.jpeg`) serves as static backdrop; narrative and buttons remain fully functional. |
| iOS Low Power Mode / Data Saver blocks autoplay | Medium (common on battery saver) | `video.play()` rejection catch | Catch block updates UI toggle to show `Putar video` state with play icon; no console uncaught error; poster remains visible. |
| User rapid inertial scroll | High (mobile swipe flick) | Scroll progress clamping | Progress is bounded between `0.0` and `1.0`; opacity and translate interpolate synchronously via rAF without lag or frame skipping. |
| Window resize / orientation change | Medium (mobile device rotation) | Window `resize` listener | Dynamically re-measures `offsetTop` and `scrollHeight` via rAF to ensure progress bounds are accurate. |
| Hydration mismatch on initial render | Low (SSR vs Client) | React lifecycle hydration | Initial SSR renders Act 1 directly with static CSS; scroll calculations attach only after `useEffect` mount. |

---

## 5. Non-Goals

1. **No External Libraries**: Do not install or import `framer-motion`, `gsap`, `locomotive-scroll`, or external video players.
2. **No Dynamic CMS Binding for Hero Copy**: Editorial text remains statically curated for poetic cohesion, avoiding unnecessary database queries on homepage critical render path.
3. **No Header Transparency Mutator**: Header remains cleanly decoupled as sticky backdrop-blur element with independent route navigation.
4. **No Audio Playback**: Video is strictly muted (`muted={true}`); no audio tracks or unmute controls are provided to prevent unexpected sound blares.

---

## 6. Verification Checklist & Acceptance Criteria

- [ ] `npm run drift:check` passes with zero violations (all files < 250 LOC, zero emojis).
- [ ] `npm test` passes with 40/40 tests (zero regressions across catalog, cart, and domain logic).
- [ ] `npm run build:check` succeeds with 30/30 static pages prerendered.
- [ ] Act 1, Act 2, and Act 3 smoothly transition as user scrolls down the `240vh` track with zero initial scroll lag.
- [ ] Play/pause button in bottom-right reliably toggles video state.
- [ ] Fallback poster displays cleanly when video file is absent.
- [ ] `prefers-reduced-motion` suppresses transitions and pauses video.




