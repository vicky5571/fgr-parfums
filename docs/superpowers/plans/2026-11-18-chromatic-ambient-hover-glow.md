# Implementation Plan: Chromatic Ambient Hover Glow

- **Date:** 2026-11-18
- **Status:** Approved
- **Refs:** ADR-0006, Spec-2026-11-18-chromatic-ambient-hover-glow-design.md

---

## Proposed Phases & Verification Gates

### Phase 1: Pure Color Logic & Unit Tests
- [ ] Add `getProductThemeColor(product: Product): string` to `src/lib/formatters.ts`.
- [ ] Add unit test assertions in `tests/formatters.test.ts` checking colors for each perfume line and fallback.
- [ ] Verification gate: `npm test` (0 failures).

### Phase 2: CSS Ambient Glow Architecture & Overflow Guard
- [ ] Add `.pcard-glow` rule in `src/app/globals.css` with `color-mix`, radial gradient, and 0.7s transition.
- [ ] Verify `html, body { overflow-x: clip; }` in `src/app/globals.css`.
- [ ] Verification gate: `npm run build:check`.

### Phase 3: ProductCard Component Integration
- [ ] Update `src/components/catalog/ProductCard.tsx`:
  - Wrap card in `relative isolation-isolate`.
  - Compute `themeColor = getProductThemeColor(product)`.
  - Add `<span className="pcard-glow" style={{ '--c': themeColor } as React.CSSProperties} aria-hidden="true" />`.
  - Ensure file stays < 110 LOC (< 250 LOC invariant).
- [ ] Verification gate: `npm run drift:check`.

### Phase 4: Full System Verification & Git Commit
- [ ] Run `npm run drift:check` (0 drift).
- [ ] Run `npm test` (all tests pass).
- [ ] Run `npm run build:check` (clean static generation).
- [ ] Update `docs/SESSION_STATE.md` and commit with conventional commit message.

---

## File Manifest & LOC Estimates
| File Path | Purpose | Estimated LOC | Invariant Target |
| :--- | :--- | :--- | :--- |
| `src/lib/formatters.ts` | Add `getProductThemeColor` | +30 LOC (Total ~85 LOC) | < 250 LOC |
| `src/app/globals.css` | Add `.pcard-glow` & overflow guard | +25 LOC (Total ~160 LOC) | < 250 LOC |
| `src/components/catalog/ProductCard.tsx` | Integrate glow span & isolate | +10 LOC (Total ~98 LOC) | < 250 LOC |
| `tests/formatters.test.ts` | Unit tests for theme color logic | +20 LOC (Total ~75 LOC) | < 250 LOC |

