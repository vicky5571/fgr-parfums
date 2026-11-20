# Spec: Interactive Hover Button and Cart Micro-Interactions Design

- **Status:** Approved
- **Date:** 2026-11-21
- **Refs:** ADR-0014, ADR-0008, ADR-0009

---

## 1. Executive Summary

This specification establishes the contracts, visual mechanics, and state boundaries for tactile micro-interactions on FRG Parfume:
1. **Interactive Hover Button (`InteractiveHoverButton.tsx`)**: A polymorphic, zero-dependency expansion component that adapts MagicUI's signature dot-expansion interaction to FRG design tokens.
2. **Header Cart Action (`Header.tsx`)**: An ergonomic 44px circular shopping action with an SSR-safe, hydration-gated badge counter.

---

## 2. Interactive Hover Button Specification

### 2.1 Component API Contract (`src/components/ui/InteractiveHoverButton.tsx`)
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

### 2.2 Visual Morphing Mechanics
- **Default State**:
  - Pill container: `group relative inline-flex w-auto items-center justify-center overflow-hidden rounded-full border bg-[var(--bg)] px-7 py-3 font-semibold text-sm text-[var(--ink)]`.
  - Leading Dot: `h-2 w-2 rounded-full` positioned left of the label.
  - Initial Label: Inline block with normal opacity.
  - Hover Overlay: Absolute inset layer with duplicate label and inline SVG arrow, translated `translate-x-12` with `opacity-0`.
- **Active Hover State (`group-hover`)**:
  - The leading dot scales up with `scale-[100.8]` (300ms ease-out), expanding from its origin to completely flood the pill interior.
  - The initial label translates right (`translate-x-12`) and fades out (`opacity-0`).
  - The hover overlay translates from `translate-x-12` to `translate-x-0` and fades in (`opacity-100`).
  - The duplicate label and trailing SVG arrow (`<path d="M5 12h14M12 5l7 7-7 7" />`) render in maximum contrast text color.

### 2.3 Token Variants
| Variant | Dot & Fill Color | Border Styling | Hover Text Color | Focus Visible |
| :--- | :--- | :--- | :--- | :--- |
| `amber` | `bg-amber-500` | `border-amber-500/40 hover:border-amber-500` | `text-neutral-950 font-semibold` | `outline-amber-500` |
| `default` | `bg-[var(--ink)]` | `border-[var(--line)] hover:border-[var(--ink)]` | `text-[var(--bg)] font-semibold` | `outline-[var(--ink)]` |
| `accent` | `bg-[var(--accent)]` | `border-[var(--line)] hover:border-[var(--accent)]` | `text-[var(--bg)] font-semibold` | `outline-[var(--accent)]` |

---

## 3. Header Cart Action Specification

### 3.1 Layout & Touch Target Geometry (`src/components/common/Header.tsx`)
- **Dimensions**: Fixed 44px circular action button (`h-11 w-11 rounded-full border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-hover)]`).
- **Iconography**: Clean line shopping bag SVG (`viewBox="0 0 24 24"`, stroke width 1.8, zero emojis).
- **Badge Anatomy**:
  - Position: `absolute -right-0.5 -top-0.5`.
  - Dimensions: `h-[18px] min-w-[18px] rounded-full px-1`.
  - Palette: `bg-amber-500 text-black font-mono text-[9px] font-bold`.
  - Content Format: Displays numerical count up to 9; displays `'9+'` when total count exceeds 9 items.

### 3.2 Hydration Guard & Zero-Flash Contract
To eliminate layout shifts (CLS) and the flash of `0` during SSR:
```typescript
const [mounted, setMounted] = useState(false);
useEffect(() => { setMounted(true); }, []);

// Render guard:
{mounted && totalCount > 0 && (
  <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-amber-500 px-1 font-mono text-[9px] font-bold leading-none text-black animate-in fade-in zoom-in-75 duration-200">
    {totalCount > 9 ? '9+' : totalCount}
  </span>
)}
```

---

## 4. Architectural Invariants

- **Zero Emojis**: Strictly enforced across button copy, badges, and icon elements.
- **Zero Package Bloat**: Uses native SVG icons instead of installing `lucide-react`.
- **LOC Limits**: `InteractiveHoverButton.tsx` (125 LOC) and `Header.tsx` (185 LOC) strictly remain < 250 LOC.
- **Polymorphic Safety**: Uses Next.js `<Link>` when `href` is defined to enable instant client-side route prefetching.

---

## 5. Acceptance Criteria

- [x] `InteractiveHoverButton` renders as Next.js `<Link>` when `href` is passed.
- [x] Leading dot expands smoothly on hover with `scale-[100.8]` (300ms ease-out).
- [x] Initial label slides right and fades out while duplicate label and SVG arrow slide into place.
- [x] Token variants `amber`, `default`, and `accent` render with guaranteed high-contrast text.
- [x] Hero section "Jelajahi Katalog" uses `InteractiveHoverButton` with `variant="amber"`.
- [x] Header cart button provides 44px circular touch target and corner badge with `9+` ceiling.
- [x] Cart badge is hidden during SSR prerender, eliminating the flash of `0`.
- [x] Zero drift detected, 40/40 tests pass, and Next.js Turbopack build succeeds.

---

## 6. Verification Results

- `npm run drift:check` → No drift detected (0 violations).
- `npm test` → 40/40 tests pass (0 failures).
- `npm run build:check` → Static page generation (30/30) succeeds with 0 errors.


