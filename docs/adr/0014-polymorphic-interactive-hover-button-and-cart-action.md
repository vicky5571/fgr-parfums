# ADR 0014: Polymorphic Interactive Hover Button and Header Cart Micro-Interactions

- **Status:** Accepted
- **Date:** 2026-11-21
- **Deciders:** User & OpenCode AI
- **Refs:** ADR-0003, ADR-0008, ADR-0009, ADR-0012

---

## 1. Context & Business Problem

Micro-interactions are critical in luxury digital ateliers to provide tactile feedback and delight without adding cognitive friction.
Two specific micro-interaction needs emerged in FGR Parfums:
1. **Interactive Call-to-Action Buttons**: The primary "Jelajahi Katalog" hero CTA and full collection callout required an engaging, signature interaction (inspired by MagicUI's dot-expansion interaction).
2. **Header Cart Action Button**: In ADR-0008, client-side WhatsApp bundle cart was introduced. However, the initial cart button was a thin pill that flashed a jarring `0` count badge during server prerendering before client hydration, and had a suboptimal touch target size on mobile.

### Technical & Architectural Constraints
- **Zero External Dependencies**: The repository does not install `lucide-react` or `@/lib/utils` (`cn`), and must avoid package bloat.
- **Zero Emojis**: Invariant strictly forbids unicode emoji glyphs (e.g. `🛒` or `➡️`).
- **Polymorphism Requirement**: Buttons must seamlessly support both Next.js SPA prefetching (`<Link href="...">`) and standard button clicks (`<button onClick="...">`).
- **Hydration Safety**: Cart counters stored in `localStorage` must not trigger Next.js / React hydration mismatches or layout shifts.

---

## 2. Options Considered

### Option 1 (Selected): Custom Polymorphic Component with Token Variants & Hydration-Gated Badge
- **Interactive Hover Button (`InteractiveHoverButton.tsx`)**:
  - Implements polymorphic rendering: if `href` prop is present, renders Next.js `<Link>`; otherwise renders native `<button>`.
  - Signature interaction: an 8px circular dot scales via `group-hover:scale-[100.8]` (300ms ease-out) to fill the pill, while initial label translates right and fades out, and hover label with inline SVG arrow translates smoothly into place.
  - Token variants: `amber` (gold luxury accent for hero CTA), `default` (monochrome ink/bg for catalog callouts), `accent` (violet).
  - Uses native Lucide-identical inline SVG paths (zero dependencies).
- **Header Cart Action (`Header.tsx`)**:
  - Replaces the thin pill with an ergonomic 44px circular action button.
  - Implements corner badge with `9+` count ceiling.
  - Badge is gated behind `isHydrated && totalCount > 0`, completely eliminating the `0` count flash during SSR prerendering.
- *Trade-offs*:
  - *Pros*: Zero external dependencies, zero hydration mismatches, strict zero-emoji enforcement, fully reusable across pages.
  - *Cons*: Required custom implementation rather than pasting unadapted MagicUI code.

### Option 2: External Library Installation (`shadcn add @magicui/interactive-hover-button`)
Install the upstream MagicUI component, including `lucide-react` and `clsx`/`tailwind-merge`.
- *Trade-offs*:
  - *Pros*: Out-of-the-box code snippets.
  - *Cons*: Breaks project's Tailwind v4 token system (`bg-background` and `bg-primary` do not exist), adds external dependencies, and lacks polymorphic Link support.

### Option 3: Static Button Styles (No Micro-Interactions)
Keep simple hover color transitions without the expanding dot or corner badge.
- *Trade-offs*:
  - *Pros*: Simpler CSS.
  - *Cons*: Misses an opportunity for high-leverage brand polish and tactile user delight.

---

## 3. Trade-Off Matrix

| Criteria | Option 1: Polymorphic Token-Aware [WINNER] | Option 2: Upstream MagicUI | Option 3: Static Buttons |
| :--- | :--- | :--- | :--- |
| **Zero Dependencies** | **100% (Native SVG, React 19)** | No (Needs lucide-react) | Yes |
| **Next.js SPA Prefetching** | **Supported via href prop** | No (button element only) | Manual Link |
| **Hydration Safety** | **Gated (zero flash / 0 errors)** | Unguarded | Unguarded |
| **FGR Token Integration** | **Native (amber, ink, accent)** | Class mismatch | Manual |
| **File Length Constraint** | **125 LOC (< 250 LOC)** | Variable | Short |

---

## 4. Decision: Option 1 — Custom Polymorphic Component with Token Variants

We adopt Option 1. The component is implemented at `src/components/ui/InteractiveHoverButton.tsx` (125 LOC) and integrated into `HeroSection.tsx` and `page.tsx`.

### 4.1 Interface Contract
```typescript
export type InteractiveHoverButtonVariant = 'default' | 'amber' | 'accent';

export interface InteractiveHoverButtonProps {
  href?: string;
  variant?: InteractiveHoverButtonVariant;
  children: React.ReactNode;
  className?: string;
  onClick?: (e: React.MouseEvent<HTMLElement>) => void;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  'aria-label'?: string;
}
```

### 4.2 Variant Styling Map
- `amber`: Border `border-amber-500/40 hover:border-amber-500`, dot `bg-amber-500`, hover text `text-neutral-950 font-semibold`.
- `default`: Border `border-[var(--line)] hover:border-[var(--ink)]`, dot `bg-[var(--ink)]`, hover text `text-[var(--bg)]`.
- `accent`: Border `border-[var(--line)] hover:border-[var(--accent)]`, dot `bg-[var(--accent)]`, hover text `text-[var(--bg)]`.

### 4.3 Header Cart Circular Action
In `src/components/common/Header.tsx`:
- Button size: `h-11 w-11 rounded-full border border-[var(--line)] bg-[var(--surface)]`.
- Icon: Minimalist line shopping bag SVG (`h-4 w-4`).
- Badge: `absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-amber-500 px-1 font-mono text-[9px] font-bold text-black`.
- State guard: Badge renders only when `mounted && totalCount > 0`.

---

## 5. Failure & Edge-Case Behavior

| Condition | System Behavior |
| :--- | :--- |
| `href` provided without `onClick` | Renders Next.js `<Link>` for fast client-side navigation. |
| `disabled` prop set to true | Sets `disabled:pointer-events-none disabled:opacity-50` and suppresses all hover animations. |
| Cart empty on initial visit | Badge is completely absent from DOM; no jarring `0` or layout flicker. |
| Cart count > 9 items | Badge displays `9+` to maintain circular geometry without text overflow. |

---

## 6. Consequences

### 6.1 Positive Consequences
- **Zero-Dependency Delight**: Delivers high-polish micro-interactions without expanding `node_modules` or adding runtime bundle bloat.
- **Strict Invariant Adherence**: Zero emojis used, all files strictly < 250 LOC.
- **Hydration Safe**: Zero SSR-client reconciliation errors across Turbopack prerenders.

### 6.2 Accepted Trade-Offs
- The `group-hover:scale-[100.8]` class relies on a fixed 8px dot diameter; if the dot size is changed, the scale multiplier must be adjusted proportionally.



