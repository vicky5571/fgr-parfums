# Implementation Plan: Multi-Planar Hybrid Kinetic Parallax Brand Manifesto

- **Status:** Complete (Amended 2026-12-04)
- **Date:** 2026-11-23
- **Author:** Antigravity AI
- **Related ADR:** [ADR-0023: Multi-Planar Kinetic Parallax Brand Manifesto Architecture](../../adr/0023-hybrid-kinetic-parallax-brand-manifesto.md)
- **Related Spec:** [Hybrid Kinetic Parallax Manifesto Specification](../specs/2026-11-23-hybrid-kinetic-parallax-manifesto-design.md)

---

## 1. Overview & File Manifest

This plan details the phased execution sequence for upgrading `src/components/home/BrandManifesto.tsx` into a multi-planar kinetic scrollytelling section with floating physical artifact cards and sequential text illumination.

### File Manifest & LOC Budget
| File Path | Action | Role | Estimated LOC | Actual LOC | Invariant Limit |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `src/components/home/BrandManifesto.tsx` | Modify | Multi-planar kinetic scrollytelling manifesto component (`ADR-0023` amended) | ~205 LOC | 184 LOC | < 250 LOC |
| `docs/SESSION_STATE.md` | Modify | Tracks planning completion and pickup instructions | ~120 LOC | ~140 LOC | < 250 LOC |

---

## 2. Phase 1: Multi-Planar DOM & Mathematical Refactoring

- [x] **Task 1.1:** Add component refs: `watermarkRef`, `card1Ref`, `card2Ref`, `line1Ref`, `line2Ref`, `line3Ref`.
- [x] **Task 1.2:** Implement kinetic line luminance calculation in the rAF scroll loop:
  - Line 1 progress $p_1$: transitions opacity and Y-drift between scroll progress 0.05 and 0.35.
  - Line 2 progress $p_2$: transitions opacity and Y-drift between scroll progress 0.25 and 0.55.
  - Line 3 progress $p_3$: transitions opacity and switches color to amber-400 between scroll progress 0.50 and 0.80.
- [x] **Task 1.3:** Implement watermark transform: $(p - 0.5) \times -160\text{px}$ horizontally, $(p - 0.5) \times 50\text{px}$ vertically.
- [x] **Task 1.4:** Implement floating cards differential transforms:
  - Card 1 (*Santalum Album*): $p \times (0.45 \times H_{\text{section}})$ downwards from top.
  - Card 2 (*Alembic Vessel*): $-p \times (0.45 \times H_{\text{section}})$ upwards from bottom.
- [x] **Task 1.5:** Implement dynamic astrolabe rotation: $\theta = p \times 40^\circ, s = 1 + p \times 0.08$.
- [x] **Verification Gate 1:** Verify file exists and has `< 250 LOC`.

---

## 3. Phase 2: Mobile Viewport & Accessibility Hardening

- [x] **Task 2.1: Mobile Breakpoint Rules**
  - Apply `hidden sm:block` or responsive positioning (`left-4 sm:left-14`, `right-4 sm:right-14`) on floating cards.
  - Constrain center typography with `max-w-xl sm:max-w-2xl` to ensure floating cards never obscure text.
- [x] **Task 2.2: Accessibility Compliance**
  - Ensure `prefers-reduced-motion` completely resets all transform styles to zero.
  - Set default typography opacity to 100% when reduced motion is detected.
- [x] **Task 2.3: Invariant Guard**
  - Verify `BrandManifesto.tsx` strictly satisfies `< 250 LOC` threshold.

---

## 4. Phase 3: Triple-Layer Verification & Handover

- [x] **Task 3.1: Drift Check**
  - Run `npm run drift:check` and confirm 0 violations across all architectural invariants.
- [x] **Task 3.2: Automated Test Suite**
  - Run `npm test` and verify 0 failures across all 53 test cases.
- [x] **Task 3.3: Production Build Check**
  - Run `npm run build:check` and confirm clean TypeScript compilation and Next.js PPR build.
- [x] **Task 3.4: Handover Documentation**
  - Create execution-ready handover guide: `docs/superpowers/handover-hybrid-kinetic-parallax-manifesto.md`.
  - Update `docs/SESSION_STATE.md` with completed plan and execution instructions.

---

## 5. Phase 4: Scroll Rendering & GPU Fill-Rate Optimization (Penyebab 2 & 3 Fix)

- [x] **Task 4.1: Eliminate React State Re-Rendering on Scroll**
  - Remove `const [progress, setProgress] = useState(0)` from `src/components/home/BrandManifesto.tsx`.
  - Introduce `progressBarRef = useRef<HTMLDivElement>(null)` and mutate width directly in rAF loop (`progressBarRef.current.style.width = ...`).
  - Guarantee 0 React component re-renders during active scroll.
- [x] **Task 4.2: GPU Fill-Rate & Backdrop Blur Reduction**
  - Replace `backdrop-blur-xl` with `backdrop-blur-sm` and high-density `bg-neutral-900/85` on both moving artifact cards.
  - Mitigate GPU framebuffer copy passes by ~75%.
- [x] **Task 4.3: Verification Gate**
  - Confirm `BrandManifesto.tsx` remains strictly `< 250 LOC`.
  - Confirm `npm run drift:check`, `npm test`, and `npm run build:check` pass cleanly.

---

## 6. Phase 5 (2026-12-04 Amendment): Remove Floating Artifact Cards

- [x] **Task 5.1: Remove Cards & Restore Natural Typography Measure (`src/components/home/BrandManifesto.tsx`)**
  - Remove `card1Ref` (*Santalum Album*) and `card2Ref` (*72-Hour Aging / Batch #01*) DOM blocks, refs, and rAF `travelDist` transforms.
  - Keep corner micro-marginalia (`metaRightRef`, `metaLeftRef`) inside `hidden ... md:grid lg:contents` containers cleanly aligned on tablet/desktop while preserving mobile cleanliness.
  - Remove `lg:max-w-md xl:max-w-2xl` / `lg:max-w-md xl:max-w-xl` card-avoidance squeeze on `blockquote` (`max-w-3xl`) and `p` (`max-w-xl`).
- [x] **Task 5.2: Prune Dead CSS & i18n Keys**
  - Remove `--manifesto-travel`, `@keyframes manifesto-card-{down,up}`, and `.manifesto-card-{down,up}` rules in `src/app/globals.css`.
  - Remove unused `card1*` and `card2*` keys from `src/lib/i18n/home-highlights.ts` and `src/lib/i18n/home.ts`.
- [x] **Task 5.3: Regression Contract & Full Gates**
  - Add negative regression assertion in `tests/mobile-nav.test.ts` banning `manifesto-card-|Santalum Album|card1Ref|card2Ref`.
  - Run `npx eslint`, `npm run drift:check`, `npm test`, and `npm run build:check` (`0` errors, `/` `○` Static).
