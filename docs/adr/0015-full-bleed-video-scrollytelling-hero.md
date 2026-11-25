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

### Option 1 (Selected): Scroll-Driven Pinning Track (Scrollytelling 300vh Container with Decoupled Fixed Navbar)
Wrap the hero in a calibrated scroll container (`h-[300vh]`) containing a pinned sticky viewport (`sticky top-0 h-[100dvh] w-full overflow-hidden`).
- Calibrated to `300vh` ($200\text{vh}$ scroll travel / $\sim 1600\text{px}$), providing a luxurious, generous narrative progression across 3 chapters without feeling rushed or trapped.
- Decoupled Fixed Navbar: Homepage Header is rendered with `isFixed` (`position: fixed top-0 left-0 right-0 z-30`), removing it from the normal document flow ($0\text{px}$ document space). This eliminates all negative margin hacks (`-mt`) and parent padding traps (`pt`), allowing the sticky child to start at exact $y = 0$ with zero-delay locking from the very first scroll pixel.
- A continuous background loop video is pinned in the background (`object-cover`).
- Shared Grid Cell Stacking: All 3 narrative acts reside in the exact same physical grid cell (`col-start-1 row-start-1`) with `visibility: hidden/visible` and `opacity` toggles, completely eliminating vertical layout jumps and reflow during transitions.
- Vertical Centering: The shared grid container employs `my-auto` with `justify-center items-start` per act, perfectly centering the narrative copy vertically between the fixed navbar and the bottom indicator bar.
- As the user scrolls vertically, scroll progress (`0.0` to `1.0`) is tracked via a passive `scroll` listener coupled with `requestAnimationFrame`.
- Three narrative story frames transition smoothly using pure CSS opacity and translate transforms:
  - **Frame 1 (Scroll 0.00 - 0.38)**: Brand Manifesto ("Wangi yang menyimpan ingatan.") + "Jelajahi Seluruh Koleksi" CTA (href="/catalog") + Scroll prompt. Solid $0.00 \le P < 0.22$, smoothly fading out $0.22 \le P < 0.38$.
  - **Frame 2 (Scroll 0.28 - 0.76)**: Featured Line / Fragrance Identity ("After Sunrise" / Eau de Parfum 50ml + evocative narrative + "Jelajahi Seluruh Koleksi" CTA). Fades in $0.28 \le P < 0.44$, solid $0.44 \le P < 0.62$, fades out $0.62 \le P < 0.76$.
  - **Frame 3 (Scroll 0.70 - 1.00)**: Olfactory Breakdown ("Dari citrus dingin sampai musk." + Inline Pyramid Top/Heart/Base + "Jelajahi Seluruh Koleksi" CTA + "Lihat Perjalanan Wanginya" Journal CTA href="/journal"). Fades in $0.70 \le P < 0.84$, solid $0.84 \le P \le 1.00$ until smooth unpinning into Apothecary Ticker.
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

1. **Component Scoping (`src/components/home/VideoStoryHero.tsx` & `src/components/home/HeroVideoCanvas.tsx`)**:
   - Replaces the legacy `HeroSection.tsx` in `src/app/page.tsx`.
   - The outer wrapper has height `h-[300vh] relative`, providing 200vh of smooth scroll travel.
   - Pinned inner stage: `sticky top-0 h-[100dvh] w-full overflow-hidden`.
   - Dual-video background stage extracted to `HeroVideoCanvas.tsx` (< 140 LOC) to preserve the `< 250 LOC` invariant on `VideoStoryHero.tsx`.
   - Ambient dark scrim: `absolute inset-0 bg-black/45 z-10 pointer-events-none` ensuring WCAG AA contrast (>= 4.5:1) for all white serif and sans typography across dynamic video frames.
   - Content layout: Pinned stage content layer (`pt-20 pb-8 sm:pb-12`) holds a single CSS Grid (`col-start-1 row-start-1 my-auto`) ensuring acts stay vertically centered between navbar and bottom controls with zero vertical jumping.

2. **Video Element & Playback Contracts**:
   - Dual stacked `<video>` layers in `HeroVideoCanvas.tsx` alternating `/images/hero/video_1.mp4` and `/images/hero/video_2.mp4` with `autoPlay` (clip 1), `muted`, `playsInline`, `poster="/images/hero/hero-poster.jpg"` (frame 0 extracted from `video_1.mp4`), and a `1000ms` CSS opacity crossfade triggered ~0.9s before each clip ends.
   - Direct `isPlaying` control synchronized across both `<video>` refs.
   - Interactive control button in bottom-right corner:
     - Label: `Jeda video` (with pause icon `||` or subtle symbol) when playing; `Putar video` (with play icon `▶`) when paused.
     - Respects `prefers-reduced-motion`: pauses video playback immediately on detection.

3. **Scroll Computation Architecture**:
   - Passive scroll listener schedules updates via `requestAnimationFrame` calculating `progress = -rect.top / (containerHeight - viewportHeight)`, clamped between `0.0` and `1.0`.
   - Frame active ranges:
     - `Frame 1`: active when `progress < 0.38` (holds full 0.00 - 0.22, fades out 0.22 - 0.38).
     - `Frame 2`: active when `progress >= 0.28 && progress < 0.76` (fades in 0.28 - 0.44, holds full 0.44 - 0.62, fades out 0.62 - 0.76).
     - `Frame 3`: active when `progress >= 0.70` (fades in 0.70 - 0.84, holds full 0.84 - 1.00 until unpin).

4. **Header Relationship**:
   - The global Header on the homepage is rendered as `<Header isFixed />` (`position: fixed top-0 left-0 right-0 z-30 bg-[var(--bg)]/90 backdrop-blur-md`). This removes Header from normal document flow ($0\text{px}$ document space), completely eliminating negative margin hacks (`-mt-[65px]`) and parent padding traps (`pt-[65px]`). The hero stage starts flush at $y = 0$, achieving immediate zero-delay locking from the very first scroll pixel. Other pages retain the standard `sticky top-0` layout. Ticker (`<ApothecaryTicker />`) is positioned directly below the hero.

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
- Increases the initial vertical scroll footprint of the homepage by 2.0 viewports (300vh total height / 200vh travel) to provide an unhurried, luxury narrative pacing.



