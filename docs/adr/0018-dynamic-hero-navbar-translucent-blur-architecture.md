# ADR 0018: Dynamic Hero Navbar Translucent Blur Architecture

- **Status:** Superseded in part by Light Atelier Header Parity (2026-11-28) — `dynamicHero` removed so fixed homepage navbar follows active theme variables uniformly (`<Header isFixed />`)
- **Date:** 2026-11-22
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0002, ADR-0003, ADR-0007, ADR-0012, ADR-0015

---

## 1. Context & Business Problem

The homepage hero section employs a full-bleed cinematic video scrollytelling canvas (`VideoStoryHero.tsx`) set against an evocative dark background and dark scrim overlay. To integrate navigation seamlessly, the global `<Header isFixed />` sits fixed at the top of the viewport (`fixed top-0 left-0 right-0 z-30`).

However, the current Header uses a standard opaque theme background:
```tsx
bg-[var(--bg)]/90 backdrop-blur-md border-b border-[var(--line)]
```
This presents three key visual and architectural limitations:
1. **Visual Obstruction of Full-Bleed Media**: In Light Mode, `var(--bg)` is a solid eggshell cream (`#F9F8F6`). At 90% opacity, the navbar creates a stark, opaque white block that abruptly obscures the top 65px of the dark cinematic video. Even in Dark Mode, a 90% solid background creates a harsh horizontal division rather than a floating luxury glass overlay.
2. **Severed Edge-to-Edge Immersion**: The solid bottom hairline (`border-b border-[var(--line)]`) visibly slices across the video canvas before scrolling even begins.
3. **Contrast Dilemma Across Light and Dark Modes**: While floating over the dark video hero, navigation typography and icons must be luminous white (`text-white`). However, once the user scrolls down into standard content sections (especially in Light Mode), those same elements must transition back to theme ink (`text-[var(--ink)]`) to remain legible against light backgrounds.

### Technical & Operational Constraints
- **Zero Layout Thrashing**: Scroll position tracking must not trigger forced reflows or heavy calculations inside scroll loops.
- **Universal Route Integrity**: Non-homepage routes (`/catalog`, `/journal`, `/cart`, `/bespoke`) must remain unaffected and retain standard sticky theme header styling.
- **Strict File Invariants**: `src/components/common/Header.tsx` must remain strictly `< 250 LOC`.
- **Zero Flash of Unstyled Content (FOUC)**: Initial server-side rendering must initialize in the hero state when on the homepage, preventing visual jumps during client hydration.

---

## 2. Options Considered

### Option 1 (Selected): Dynamic Dual-State Hero Observer (Scroll/Intersection Dual Mode)
Add an optional prop `dynamicHero?: boolean` to `Header.tsx`, activated on the homepage (`<Header isFixed dynamicHero />`).
- **State Architecture**: Tracks `isOverHero` state via a passive window scroll listener throttled with `requestAnimationFrame` (or an `IntersectionObserver` observing a sentinel marker at the hero's terminus).
- **Hero Zone State (`isOverHero = true`)**:
  - Background: `bg-black/25 backdrop-blur-md`
  - Border: `border-b border-white/10` (or `border-transparent` at `scrollY = 0`)
  - Typography & Brand: Pure luminous white (`text-white`), muted accents `text-white/70`, nav links `hover:text-white`
  - Theme Switcher & Cart Icons: Bordered in `border-white/20 text-white hover:border-amber-400`
- **Standard Post-Hero State (`isOverHero = false`)**:
  - Smooth 300ms CSS transition (`transition-all duration-300`) restores the standard theme styling:
  - `bg-[var(--bg)]/90 backdrop-blur-md border-b border-[var(--line)] text-[var(--ink)]`

### Option 2: Static Unified Frosted Glass Navbar (Permanent Dark Translucent)
Fix the homepage navbar permanently to `backdrop-blur-xl bg-neutral-950/40 text-white border-b border-white/10` throughout the entire homepage scroll length.
- *Trade-offs*:
  - *Pros*: Zero JavaScript listeners, zero state variables.
  - *Cons*: Severe contrast clash in Light Mode once user scrolls into white/cream sections (`ProductHighlightShowcase`, `BrandManifesto`); a dark frosted strip looks out of place over a light background.

### Option 3: CSS Scroll-Driven Animation (`animation-timeline: scroll()`)
Bind the navbar background and text color to CSS `@keyframes` driven natively by browser scroll timelines.
- *Trade-offs*:
  - *Pros*: Runs directly on the compositor thread without JS state updates.
  - *Cons*: Partial browser support in older iOS Safari versions; requires duplicate CSS color variables and complex fallback logic.

---

## 3. Deep Trade-Off Matrix

| Evaluation Criteria | Option 1: Dynamic Dual-State [WINNER] | Option 2: Static Glass | Option 3: CSS Scroll-Driven |
| :--- | :--- | :--- | :--- |
| **Visual Luxury & Brand Stature** | **Highest (Adaptive, seamless)** | Low in Light Mode | High (Compositor animation) |
| **Light & Dark Mode Compatibility** | **100% Legible across all themes** | Fails in Light Mode | Requires dual CSS variables |
| **Cross-Browser Reliability** | **Universal (rAF scroll listener)** | Universal | Fragmented (Safari iOS lag) |
| **Implementation Complexity** | **Low (~25 LOC addition to Header)** | Lowest (CSS only) | Moderate (Experimental CSS) |
| **Non-Homepage Isolation** | **Complete (Gated by dynamicHero prop)**| Complete | Complete |

---

## 4. Decision: Option 1 — Dynamic Dual-State Hero Observer

We adopt Option 1. The homepage navigation bar is enhanced with a dynamic dual-state hero observer that delivers an ultra-refined, translucent frosted glass backdrop (`bg-black/25 backdrop-blur-md`) when traversing the cinematic video hero, transitioning seamlessly back to the standard theme bar when crossing into lower content sections.

### 4.1 Structural & Technical Contracts

1. **Header Component API (`src/components/common/Header.tsx`)**:
   ```typescript
   interface HeaderProps {
     showBackLink?: boolean;
     isFixed?: boolean;
     dynamicHero?: boolean;
   }
   ```
2. **Scroll Zone Detection Architecture**:
   - When `dynamicHero` is true, an effect registers a passive scroll listener:
     ```typescript
     const heroThreshold = window.innerHeight * 2.2; // Traversing the 300vh hero
     setIsOverHero(window.scrollY < heroThreshold);
     ```
   - Optimized via `requestAnimationFrame` to eliminate unnecessary re-renders.
   - Cleans up event listeners on unmount.

3. **Styling Invariants**:
   - Wrapper:
     ```tsx
     <header
       className={`${
         isFixed ? 'fixed left-0 right-0' : 'sticky'
       } top-0 z-30 transition-all duration-300 ${
         isHeroActive
           ? 'border-b border-white/10 bg-black/25 backdrop-blur-md text-white'
           : 'border-b border-[var(--line)] bg-[var(--bg)]/90 backdrop-blur-md text-[var(--ink)]'
       }`}
     >
     ```
   - Nav Links:
     - Active link retains amber gold accent (`text-amber-500`).
     - Inactive links: `text-white/70 hover:text-white` when in hero; `text-[var(--muted)] hover:text-[var(--ink)]` post-hero.
   - Cart Button & Icons:
     - Border and icon fill adapt dynamically to maintain WCAG AA contrast against both dark video canvas and light editorial canvas.
   - Navbar Indicator Invariant:
     - The passive "WA Ready" badge has been eliminated from the navbar to declutter the atelier navigation bar, keeping focus exclusively on navigation links, theme switcher, admin quick-access, and the primary cart action.

---

## 5. Failure & Edge-Case Behavior

| Failure Scenario | System Behavior |
| :--- | :--- |
| Client hydration delay / SSR | Default `isOverHero` state initializes to `true` on homepage to match initial `scrollY = 0`, preventing a white flash during SSR. |
| Rapid inertial scroll / touch fling | rAF throttle continuously clamps state; transitions synchronously at the hero boundary without flickering. |
| Non-homepage routes visited | `dynamicHero` defaults to `false`; header operates in standard sticky theme mode without scroll listeners. |
| User resizes window / orientation shift | Resize listener re-evaluates `window.innerHeight * 2.2` threshold to maintain accurate boundary alignment. |

---

## 6. Consequences

### 6.1 Positive Consequences
- **Editorial Brand Elegance**: Eliminates the jarring opaque header bar over the video hero, achieving flagship luxury parity with reference houses like Rhen Atelier.
- **Flawless Contrast Across All Themes**: Guarantees optimal text legibility in both Light and Dark modes at all scroll depths.
- **Zero Drift & File Health**: Header implementation remains well under the 250 LOC threshold with zero new dependencies.

### 6.2 Accepted Trade-Offs
- Adds a small passive scroll listener on the homepage (mitigated with rAF throttling and immediate unmount cleanup).

---

## Amendment (2026-11-28): Superseded in Favor of Uniform Theme-Adaptive Fixed Navbar

- Following Light Atelier theme parity refinement (`ADR-0034`), forcing the fixed homepage navbar dark (`bg-black/60 text-white`) over `VideoStoryHero` conflicted visually with Light Atelier mode (`#FAF8F5` / `#141210`) when users already browse `/catalog` and post-hero sections with a warm frosted ivory bar (`bg-[var(--bg)]/85 backdrop-blur-md text-[var(--ink)] border-b border-[var(--line)]`).
- Consequently, `dynamicHero`, `isOverHero`, `isHeroActive`, and the `useEffect` scroll listener were removed from [src/app/page.tsx](../../src/app/page.tsx), [src/components/common/Header.tsx](../../src/components/common/Header.tsx) (`181` LOC), and [src/components/common/AdminNavButton.tsx](../../src/components/common/AdminNavButton.tsx) (`91` LOC).
- The homepage now renders `<Header isFixed />`, giving zero scroll listeners, zero hydration transitions, warm frosted ivory glass over the hero in Light Mode, and frosted obsidian glass (`bg-black/85`) over the hero in Dark Mode.



