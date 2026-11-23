# Implementation Plan: Multi-Planar Hybrid Kinetic Parallax Brand Manifesto

- **Status:** Pending Execution
- **Date:** 2026-11-23
- **Author:** Antigravity AI
- **Related ADR:** [ADR-0023: Multi-Planar Kinetic Parallax Brand Manifesto Architecture](../../adr/0023-hybrid-kinetic-parallax-brand-manifesto.md)
- **Related Spec:** [Hybrid Kinetic Parallax Manifesto Specification](../specs/2026-11-23-hybrid-kinetic-parallax-manifesto-design.md)

---

## 1. Overview & File Manifest

This plan details the phased execution sequence for upgrading `src/components/home/BrandManifesto.tsx` into a multi-planar kinetic scrollytelling section with floating physical artifact cards and sequential text illumination.

### File Manifest & LOC Budget
| File Path | Action | Role | Estimated LOC | Invariant Limit |
| :--- | :--- | :--- | :--- | :--- |
| `src/components/home/BrandManifesto.tsx` | Modify | Multi-planar kinetic scrollytelling manifesto component | ~205 LOC | < 250 LOC |
| `docs/SESSION_STATE.md` | Modify | Tracks planning completion and pickup instructions | ~120 LOC | < 250 LOC |

---

## 2. Phase 1: Multi-Planar DOM & Mathematical Refactoring

- [ ] **Task 1.1:** Add component refs: `watermarkRef`, `card1Ref`, `card2Ref`, `line1Ref`, `line2Ref`, `line3Ref`.
- [ ] **Task 1.2:** Implement kinetic line luminance calculation in the rAF scroll loop:
  - Line 1 progress $p_1$: transitions opacity and Y-drift between scroll progress 0.05 and 0.35.
  - Line 2 progress $p_2$: transitions opacity and Y-drift between scroll progress 0.25 and 0.55.
  - Line 3 progress $p_3$: transitions opacity and switches color to amber-400 between scroll progress 0.50 and 0.80.
- [ ] **Task 1.3:** Implement watermark transform: $(p - 0.5) \times -160\text{px}$ horizontally, $(p - 0.5) \times 50\text{px}$ vertically.
- [ ] **Task 1.4:** Implement floating cards differential transforms:
  - Card 1 (*Santalum Album*): $(p - 0.5) \times 150\text{px}$ downwards.
  - Card 2 (*Alembic Vessel*): $(p - 0.5) \times -170\text{px}$ upwards.
- [ ] **Task 1.5:** Implement dynamic astrolabe rotation: $\theta = p \times 40^\circ, s = 1 + p \times 0.08$.
- [ ] **Verification Gate 1:** Verify file exists and has `< 250 LOC`.

---

## 3. Phase 2: Mobile Viewport & Accessibility Hardening

- [ ] **Task 2.1: Mobile Breakpoint Rules**
  - Apply `hidden sm:block` or responsive positioning (`left-4 sm:left-14`, `right-4 sm:right-14`) on floating cards.
  - Constrain center typography with `max-w-xl sm:max-w-2xl` to ensure floating cards never obscure text.
- [ ] **Task 2.2: Accessibility Compliance**
  - Ensure `prefers-reduced-motion` completely resets all transform styles to zero.
  - Set default typography opacity to 100% when reduced motion is detected.
- [ ] **Task 2.3: Invariant Guard**
  - Verify `BrandManifesto.tsx` strictly satisfies `< 250 LOC` threshold.

---

## 4. Phase 3: Triple-Layer Verification & Handover

- [ ] **Task 3.1: Drift Check**
  - Run `npm run drift:check` and confirm 0 violations across all architectural invariants.
- [ ] **Task 3.2: Automated Test Suite**
  - Run `npm test` and verify 0 failures across all 53 test cases.
- [ ] **Task 3.3: Production Build Check**
  - Run `npm run build:check` and confirm clean TypeScript compilation and Next.js PPR build.
- [ ] **Task 3.4: Handover Documentation**
  - Create execution-ready handover guide: `docs/superpowers/handover-hybrid-kinetic-parallax-manifesto.md`.
  - Update `docs/SESSION_STATE.md` with completed plan and execution instructions.
