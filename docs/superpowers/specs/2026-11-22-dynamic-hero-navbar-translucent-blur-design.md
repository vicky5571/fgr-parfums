# Dynamic Hero Navbar Translucent Blur Specification

- **Date:** 2026-11-22
- **Status:** Superseded (2026-11-28 — Replaced by uniform `<Header isFixed />` theme-adaptive frosted navbar `bg-[var(--bg)]/85` / `text-[var(--ink)]` without `dynamicHero` dark override)
- **Refs:** ADR-0018, ADR-0002, ADR-0003, ADR-0007, ADR-0012, ADR-0015, ADR-0034

---

## 1. Executive Summary & Goals

This specification defines the architectural design, DOM styling tokens, scroll boundary detection, and visual state machine for the **Dynamic Hero Navbar Translucent Blur** in `src/components/common/Header.tsx`.

### Objectives
1. **Sensory Cinematic Immersion**: Replace the opaque 90% theme background (`bg-[var(--bg)]/90`) on the homepage with an ultra-refined, translucent frosted glass bar (`bg-black/25 backdrop-blur-md border-b border-white/10 text-white`) that seamlessly floats over the full-bleed video hero canvas.
2. **Dynamic Dual-State Adaptation**: Automatically transition between the hero glassmorphism mode and the standard theme mode as the user scrolls past the hero section threshold.
3. **Flawless Contrast Across All Color Themes**: Maintain luminous white typography and high-contrast controls when floating over the dark video hero, and smoothly transition to theme-appropriate ink (`text-[var(--ink)]`) in post-hero sections (particularly in Light Mode).
4. **Zero-Drift & Performance Guardrails**: Zero layout thrashing, rAF-throttled passive scroll listener, all files strictly `< 250 LOC`, zero emojis, and zero external animation libraries.

---

## 2. State Machine & State Transitions

### 2.1 State Transition Diagram

```mermaid
stateDiagram-v2
    [*] --> HeroGlass : Initial Page Load at y=0 (dynamicHero=true)
    [*] --> StandardTheme : Non-homepage route or dynamicHero=false
    HeroGlass --> StandardTheme : ScrollY >= heroThreshold (~200vh)
    StandardTheme --> HeroGlass : ScrollY < heroThreshold (~200vh)
```

### 2.2 Mathematical Boundary & Transition Conditions
Let $Y$ represent the instantaneous vertical scroll offset (`window.scrollY`) and $H$ represent the viewport height (`window.innerHeight`).
- For the `300vh` scrollytelling container (`VideoStoryHero`), the pinned viewport stage finishes unpinning when $Y$ reaches approximately $2.0 \times H$.
- Let $T_{\text{hero}} = 2.0 \times H$ represent the transition boundary.
- If $Y < T_{\text{hero}}$, `isOverHero = true` (Hero Glassmorphism active).
- If $Y \ge T_{\text{hero}}$, `isOverHero = false` (Standard Theme active).
- Transitions between states execute with CSS `transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]`.

---

## 3. Component Architecture & Styling Token Contracts

### 3.1 Header Component API (`src/components/common/Header.tsx`)
```typescript
interface HeaderProps {
  showBackLink?: boolean;
  isFixed?: boolean;
  dynamicHero?: boolean;
}
```

### 3.2 Visual Token Mapping

| Element | Hero Zone (`isOverHero = true`) | Standard Zone (`isOverHero = false`) |
| :--- | :--- | :--- |
| **Header Wrapper** | `bg-black/25 backdrop-blur-md border-b border-white/10 text-white` | `bg-[var(--bg)]/90 backdrop-blur-md border-b border-[var(--line)] text-[var(--ink)]` |
| **Brand Title ("FRG PARFUME")** | `text-white hover:text-white/80` | `text-[var(--ink)] hover:opacity-80` |
| **Haute Parfumerie Divider** | `border-l border-white/20 text-white/60` | `border-l border-[var(--line)] text-[var(--muted)]` |
| **Inactive Nav Links** | `text-white/70 hover:text-white` | `text-[var(--muted)] hover:text-[var(--ink)]` |
| **Active Nav Link Indicator** | `text-amber-500 bg-amber-500` | `text-amber-500 bg-amber-500` |
| **Cart Button Surface** | `border-white/20 bg-white/10 text-white hover:border-amber-400 hover:text-amber-400` | `border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)]` |
| **Mobile Menu Trigger** | `border-white/20 text-white hover:bg-white/10` | `border-[var(--line)] text-[var(--ink)] hover:bg-[var(--surface)]` |

### 3.3 Scroll Listener & Lifecycle Architecture
```typescript
const [isOverHero, setIsOverHero] = useState(dynamicHero);

useEffect(() => {
  if (!dynamicHero) return;

  let rafId: number | null = null;
  const updateScrollState = () => {
    if (rafId !== null) return;
    rafId = window.requestAnimationFrame(() => {
      const heroThreshold = window.innerHeight * 2.0;
      setIsOverHero(window.scrollY < heroThreshold);
      rafId = null;
    });
  };

  window.addEventListener('scroll', updateScrollState, { passive: true });
  window.addEventListener('resize', updateScrollState, { passive: true });
  updateScrollState();

  return () => {
    window.removeEventListener('scroll', updateScrollState);
    window.removeEventListener('resize', updateScrollState);
    if (rafId !== null) window.cancelAnimationFrame(rafId);
  };
}, [dynamicHero]);
```

---

## 4. Failure Modes & Edge-Case Handling

| Failure Scenario | Detection Mechanism | System Behavior |
| :--- | :--- | :--- |
| SSR / Client Hydration Mismatch | Initial state setup | Initial `isOverHero` state is seeded from `Boolean(dynamicHero)` so homepage SSR generates `bg-black/25 backdrop-blur-md text-white` by default, eliminating flash of light header. |
| Rapid inertial scroll / touch flick | rAF listener | Browser rAF throttle schedules updates on the next animation frame, preventing UI desynchronization or frame dropping during rapid swipes. |
| Window orientation / resize shift | Resize listener | `updateScrollState` recalculates `window.innerHeight * 2.0` on resize to ensure boundary stays aligned. |
| Non-homepage routes visited | `dynamicHero=false` | Listener does not attach; component operates in lightweight zero-overhead mode. |

---

## 5. Non-Goals

1. **No Non-Homepage Overhaul**: Catalog, Journal, Cart, and Bespoke routes remain strictly on their standard sticky theme header.
2. **No Heavy Animation Libraries**: Exclude Framer Motion or GSAP; use pure Tailwind CSS transition classes.
3. **No Unmount Memory Leaks**: All event listeners and animation frames must be strictly cleaned up in `useEffect` return callback.

---

## 6. Verification Checklist & Acceptance Criteria

- [ ] `Header.tsx` line count remains strictly `< 220 LOC` (well under the 250 LOC threshold).
- [ ] At scroll position $y = 0$ on homepage, navbar renders translucent black with backdrop blur (`bg-black/25 backdrop-blur-md`) and white text.
- [ ] Cinematic video hero is visible through the translucent navbar without opaque white blocking.
- [ ] Upon scrolling past $y \ge 2.0 \times \text{window.innerHeight}$, navbar transitions smoothly to standard theme header (`bg-[var(--bg)]/90 text-[var(--ink)]`).
- [ ] In Light Mode, navigation text is white over the hero video, and dark ink over white/cream post-hero sections.
- [ ] Non-homepage routes (`/catalog`, `/journal`, etc.) continue using the standard theme header without visual changes.
- [ ] `npm run drift:check` passes with zero violations (all files < 250 LOC, zero emojis).
- [ ] `npm test` passes with zero regressions.
- [ ] `npm run build:check` succeeds with clean static pre-rendering.



