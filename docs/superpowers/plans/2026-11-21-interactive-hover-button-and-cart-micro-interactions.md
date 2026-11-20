# Implementation Plan: Interactive Hover Button and Cart Micro-Interactions

- **Status:** Implemented & Verified
- **Date:** 2026-11-21
- **Refs:** ADR-0014, Spec `docs/superpowers/specs/2026-11-21-interactive-hover-button-and-cart-micro-interactions-design.md`

---

## 1. Execution Phases

### Phase 1: Polymorphic Component Construction (`src/components/ui/InteractiveHoverButton.tsx`)
- [x] Build polymorphic signature supporting Next.js `<Link>` via `href` or native `<button>`.
- [x] Implement 8px dot expansion with `scale-[100.8]` (300ms ease-out).
- [x] Implement smooth translation transitions for initial label and hover overlay with Lucide-identical SVG arrow.
- [x] Define token variants: `amber`, `default`, and `accent`.
- **Gate:** Type check & LOC check (< 150 LOC).

### Phase 2: Hero & Callout Integration
- [x] Mount `<InteractiveHoverButton href="/catalog" variant="amber">` on "Jelajahi Katalog" in `src/components/catalog/HeroSection.tsx`.
- [x] Mount `<InteractiveHoverButton href="/catalog" variant="default">` on collection callout in `src/app/page.tsx`.
- **Gate:** `npm run build:check` passing.

### Phase 3: Header Cart Action Upgrade (`src/components/common/Header.tsx`)
- [x] Upgrade cart button to 44px circular touch action (`h-11 w-11 rounded-full`).
- [x] Add corner count badge with `9+` ceiling.
- [x] Implement client-side hydration guard (`mounted && totalCount > 0`) to eliminate flash of `0`.
- **Gate:** `npm run build:check` passing.

### Phase 4: Verification
- [x] `npm run drift:check` → No drift detected.
- [x] `npm test` → 40/40 tests pass.
- [x] `npm run build:check` → 30/30 pages prerender successfully.
- [x] Zero emojis in all touched files.

---

## 2. File Manifest

| File | Action | LOC |
| :--- | :--- | :--- |
| `src/components/ui/InteractiveHoverButton.tsx` | new | 125 |
| `src/components/catalog/HeroSection.tsx` | edit | 70 |
| `src/app/page.tsx` | edit | 52 |
| `src/components/common/Header.tsx` | edit | 185 |

---

## 3. Verification Checklist

- [x] Interactive hover expansion functions cleanly in browser.
- [x] Zero hydration errors or mismatch warnings during SSR prerendering.
- [x] Zero package dependencies required.
- [x] Zero emojis present in touched components.
- [x] All files strictly < 250 LOC.

