# ADR 0015: Full-Bleed Video Scrollytelling Hero Architecture

- **Status:** Accepted
- **Date:** 2026-11-21
- **Deciders:** User & OpenCode AI
- **Refs:** ADR-0002, ADR-0003, ADR-0004, ADR-0007, ADR-0009, ADR-0010, ADR-0012, ADR-0013, ADR-0014

---

## 1. Context & Business Problem

The current homepage hero (`HeroSection.tsx`) employs a static two-column grid (`Buat yang jalan sendiri.` headline on the left, geometric olfactive compass on the right). While functional, it presents three key brand and operational limitations:
1. **Lack of Cinematic Sensory Immersion**: As an artisanal Haute Parfumerie brand competing with modern editorial fragrance houses (e.g., Le Labo, Aesop, Rhen Atelier), static typography alone fails to evoke the physical atmosphere, bottle textures, and liquid essence of Indonesian raw materials.
2. **Disconnected Narrative Arc**: The transition from brand statement to product discovery currently requires scrolling down to a separate showcase section, missing an immediate opportunity to guide customers through a multi-stage emotional journey upon landing.
3. **Viewport Scale Deficiencies**: The existing hero is constrained within the standard container height, failing to provide the full-bleed, edge-to-edge cinematic canvas expected of modern luxury commerce flagships.

### Technical & Operational Constraints
- **Zero Heavy Animation Dependencies**: Must not introduce Framer Motion, GSAP, or external scrollytelling runtimes to protect bundle size and long-term architectural stability.
- **Mobile Autoplay Friction**: Mobile operating systems (iOS Safari, Android Chrome) strictly block autoplaying media under Low Power Mode or Data Saver conditions unless muted, playsinline, and accompanied by resilient image poster fallbacks.
- **Scroll & Viewport Reliability**: Height calculations must use dynamic viewport units (`100dvh`) to prevent layout jumping when mobile browser URL bars appear and collapse.
- **Accessibility & User Control**: Users must retain unambiguous manual controls to pause/resume background video playback, with automatic pause when `prefers-reduced-motion` is active.

---

## 2. Options Considered

### Option 1 (Selected): Scroll-Driven Pinning Track (Scrollytelling 240vh Container with Zero-Lag Header Alignment)
Wrap the hero in a calibrated scroll container (`h-[240vh] -mt-[65px] pt-[65px]`) containing a pinned sticky viewport (`sticky top-0 h-[100dvh] w-full overflow-hidden`).
- Calibrated to `240vh` (matching luxury fragrance flagship benchmarks such as Rhen Atelier's `240vh` scene), avoiding excessive dead scroll space.
- Header offset zero-lag fix: Pulling the container up by `-mt-[65px]` with matching top padding `pt-[65px]` ensures the container top sits precisely at viewport top ($y = 0$) upon page load. This eliminates the initial 65px regular static scroll delay before sticky pinning engages.
- A continuous background loop video is pinned in the background (`object-cover`).
- As the user scrolls vertically, scroll progress (`0.0` to `1.0`) is tracked via a passive `scroll` listener coupled with `requestAnimationFrame` and gated by `IntersectionObserver`.
- Three narrative story frames transition smoothly using pure CSS opacity and translate transforms:
  - **Frame 1 (Scroll 0.00 - 0.22)**: Brand Manifesto ("Wangi yang menyimpan ingatan.") + Dual CTAs + Scroll prompt. Solid $0.00 \le P < 0.08$, smoothly fading out $0.08 \le P < 0.22$.
  - **Frame 2 (Scroll 0.22 - 0.65)**: Featured Line / Fragrance Identity ("After Sunrise" / Eau de Parfum 50ml + evocative narrative). Fades in $0.22 \le P < 0.32$, solid $0.32 \le P < 0.55$, fades out $0.55 \le P < 0.65$.
  - **Frame 3 (Scroll 0.65 - 1.00)**: Olfactory Breakdown ("Dari citrus dingin sampai musk." + Inline Pyramid Top/Heart/Base + Discovery CTA). Fades in $0.65 \le P < 0.75$, solid $0.75 \le P \le 1.00$.
- Persistent interactive controls: Floating "Jeda video" / "Putar video" button in bottom right.

### Option 2: Time-Sequenced Editorial Slideshow (Single Viewport Autoplay Carousel)
Keep the hero at a rigid `100dvh` without expanding vertical page scroll depth.
- The background video loops continuously.
- The 3 story frames rotate automatically on an interval timer (e.g. 6 to 8 seconds per phase) with manual step dots.
- *Trade-offs*:
  - *Pros*: Does not lengthen page height or require users to scroll through 3 viewports.
  - *Cons*: Users reading at different speeds may experience content shifting prematurely; lacks the bespoke interactive agency of modern editorial scrollytelling.

### Option 3: Static Single-Frame Video Hero with Inline Modal/Tabs
Present only Frame 1 over the full-bleed video. Supplementary details (product narrative and pyramid) are moved into an interactive popover or deferred entirely to lower sections.
- *Trade-offs*:
  - *Pros*: Minimal DOM complexity, trivial state management.
  - *Cons*: Fails to provide the cohesive multi-chapter storytelling requested; underutilizes the cinematic medium.

---

## 3. Deep Trade-Off Matrix

| Evaluation Criteria | Option 1: Scroll-Driven Pinning [WINNER] | Option 2: Time-Sequenced Slideshow | Option 3: Static Single Frame |
| :--- | :--- | :--- | :--- |
| **Brand Stature & Luxury Impact** | **Very High (Cinematic, user-led)** | Moderate (Generic hero slider) | Low (Static video wallpaper) |
| **User Agency & Reading Pace** | **Full (Directly driven by scroll)** | Low (Paced by timer ticks) | None (Single static slice) |
| **Mobile & Touch Fluidity** | **High (Native inertial scroll)** | High (Swipe / touch) | High (Standard scroll) |
| **Runtime Performance** | **High (rAF + IntersectionObserver)** | High (setTimeout/interval) | Highest (Static DOM) |
| **Implementation Complexity** | **Moderate (Normalized scroll progress)** | Low (Timer state) | Very Low (Basic layout) |

---

## 4. Decision: Option 1 — Scroll-Driven Pinning Track

We adopt Option 1. The homepage hero is transformed into a full-bleed (100dvh x 100vw) video scrollytelling container.

### 4.1 Structural & Technical Contracts

1. **Component Scoping (`src/components/home/VideoStoryHero.tsx`)**:
   - Replaces the legacy `HeroSection.tsx` in `src/app/page.tsx`.
   - The outer wrapper has height `h-[240vh] relative -mt-[65px] pt-[65px]`, eliminating initial 65px header scroll lag.
   - Pinned inner stage: `sticky top-0 h-[100dvh] w-full overflow-hidden`.
   - Ambient dark scrim: `absolute inset-0 bg-black/45 z-10 pointer-events-none` ensuring WCAG AA contrast (>= 4.5:1) for all white serif and sans typography across dynamic video frames.

2. **Video Element & Playback Contracts**:
   - Tag: `<video autoPlay loop muted playsInline poster={posterUrl} className="absolute inset-0 h-full w-full object-cover z-0" />`.
   - Direct control ref allowing toggle between `paused` and `playing`.
   - Interactive control button in bottom-right corner:
     - Label: `Jeda video` (with pause icon `||` or subtle symbol) when playing; `Putar video` (with play icon `▶`) when paused.
     - Respects `prefers-reduced-motion`: pauses video playback immediately on detection.

3. **Scroll Computation Architecture**:
   - `IntersectionObserver` activates the scroll listener only when the `h-[240vh]` section is in or entering the viewport.
   - Passive scroll listener schedules updates via `requestAnimationFrame` calculating `progress = (scrollY - sectionTop) / (sectionHeight - viewportHeight)`, clamped between `0.0` and `1.0`.
   - Frame active ranges:
     - `Frame 1`: active when `progress < 0.22` (fades out between 0.08 - 0.22).
     - `Frame 2`: active when `progress >= 0.22 && progress < 0.65` (fades in 0.22 - 0.32, fades out 0.55 - 0.65).
     - `Frame 3`: active when `progress >= 0.65` (fades in 0.65 - 0.75, persists until unpin).

4. **Header Relationship**:
   - The global Header remains in the standard layout hierarchy with `bg-[var(--bg)]/90 backdrop-blur-md` and is NOT converted to an absolute transparent overlay, ensuring navigation clarity across all light and dark page states. Pulling the hero container with negative margin `-mt-[65px]` and matching padding `pt-[65px]` preserves full header accessibility and visual backdrop blur while letting the hero stage sit immediately flush at viewport top.

---

## 5. Failure & Edge-Case Behavior

| Failure Mode | System Behavior |
| :--- | :--- |
| Video file fails to load or 404 | Seamless static fallback: the high-resolution `poster` image renders continuously without layout jump or broken video UI. |
| Mobile Low Power Mode blocks autoplay | The video remains paused; the poster image serves as the background; the bottom-right button reflects `Putar video` state so users can tap to start playback manually. |
| User has `prefers-reduced-motion` enabled | Video is automatically paused; frame transitions switch to instant visibility transitions without translation/zoom motion. |
| Rapid inertial scroll | Frame state is directly derived from instantaneous scroll progress, preventing desynchronization or stuck frames. |

---

## 6. Consequences

### 6.1 Positive Consequences
- **Elevated Brand Identity**: Provides the authentic cinematic luxury presence observed on Rhen Atelier, immediately capturing user attention.
- **Progressive Discovery**: Naturally guides users from brand philosophy to product spotlight and olfactory notes before they even leave the hero section.
- **Architectural Health**: Implemented with pure React hooks and standard DOM APIs, maintaining strict zero-dependency and < 250 LOC invariants.

### 6.2 Accepted Trade-Offs
- Requires allocating an optimal MP4/WebM video asset (or temporary placeholder poster until the user uploads the actual video).
- Increases the initial vertical scroll footprint of the homepage by 1.4 viewports (calibrated 240vh total height, down from 300vh).



