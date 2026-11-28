# Dynamic Hero Navbar Translucent Blur Implementation Plan

- **Date:** 2026-11-22
- **Status:** Superseded (2026-11-28 — Removed `dynamicHero` / scroll listener so `<Header isFixed />` stays theme-adaptive on homepage)
- **Spec:** `docs/superpowers/specs/2026-11-22-dynamic-hero-navbar-translucent-blur-design.md`
- **ADR:** `docs/adr/0018-dynamic-hero-navbar-translucent-blur-architecture.md`

---

## 1. Executive Roadmap & Phased Implementation Tasks

### Phase 1: Header Component API & Scroll Observer Engine
- [ ] Task 1.1: Update `src/components/common/Header.tsx` interface:
  - Add `dynamicHero?: boolean` to `HeaderProps`.
- [ ] Task 1.2: Implement `isOverHero` state & rAF scroll listener:
  - Initialize `isOverHero` with `Boolean(dynamicHero)`.
  - Attach passive window scroll and resize listeners when `dynamicHero` is true.
  - Calculate `heroThreshold = window.innerHeight * 2.0` inside `requestAnimationFrame`.
  - Clean up event listeners and animation frames on unmount.
- [ ] Task 1.3: Apply dynamic classes and child element styling:
  - Header container: `isHeroActive ? 'border-b border-white/10 bg-black/25 backdrop-blur-md text-white' : 'border-b border-[var(--line)] bg-[var(--bg)]/90 backdrop-blur-md text-[var(--ink)]'`.
  - Brand name: `isHeroActive ? 'text-white' : 'text-[var(--ink)]'`.
  - Haute Parfumerie divider: `isHeroActive ? 'border-white/20 text-white/60' : 'border-[var(--line)] text-[var(--muted)]'`.
  - Nav links: inactive links `isHeroActive ? 'text-white/70 hover:text-white' : 'text-[var(--muted)] hover:text-[var(--ink)]'`.
  - WA Ready badge: eliminated from navbar to declutter and preserve atelier luxury minimalism.
  - Cart button & Theme switcher: borders and icons adapt smoothly to both hero glass and theme ink.
  - Maintain file size invariant: `Header.tsx` < 200 LOC.

---

### Phase 2: Homepage Integration
- [ ] Task 2.1: Mount `dynamicHero` in `src/app/page.tsx`:
  - Update `<Header isFixed />` to `<Header isFixed dynamicHero />`.
- [ ] Task 2.2: Verify non-homepage routes (`/catalog`, `/journal`, `/cart`, `/bespoke`) remain strictly on their standard sticky theme styling.

---

### Phase 3: Verification & Documentation Handoff
- [ ] Task 3.1: Execute `npm run drift:check` (verify all files < 250 LOC and zero emojis).
- [ ] Task 3.2: Execute `npm test` (verify 44/44 tests pass with zero regressions).
- [ ] Task 3.3: Execute `npm run build:check` (verify 36/36 static pages prerender cleanly).
- [ ] Task 3.4: Produce `docs/superpowers/handover-dynamic-hero-navbar-translucent-blur.md`.
- [ ] Task 3.5: Update `docs/SESSION_STATE.md`.

---

## 2. File Manifest with LOC Estimates

| File Path | Action | Estimated LOC | Responsibility |
| :--- | :--- | :--- | :--- |
| `src/components/common/Header.tsx` | Modify | ~195 LOC | Add `dynamicHero` prop, rAF scroll listener, and dynamic glass/theme tokens |
| `src/app/page.tsx` | Modify | ~55 LOC | Mount `<Header isFixed dynamicHero />` |
| `docs/SESSION_STATE.md` | Modify | ~45 LOC | Track phase completion and verification gates |

---

## 3. Risks & Mitigations

| Risk | Impact | Mitigation Strategy |
| :--- | :--- | :--- |
| Flash of white header on initial SSR | Medium | Seed `isOverHero` initial state from `Boolean(dynamicHero)` so homepage SSR generates hero glass classes immediately. |
| Layout thrashing from scroll listener | High | Throttle scroll calculations using `requestAnimationFrame`; check only `window.scrollY < threshold` without DOM queries. |
| Invariant violation (`Header.tsx` > 250 LOC) | High | Concise conditional class mapping keeps additions under 25 LOC; file will remain around ~195 LOC. |
| Light mode illegibility in post-hero | High | Dynamic contrast ensures white text over dark video, switching cleanly to dark ink (`text-[var(--ink)]`) over light sections. |

---

## 4. Verification Checkpoints

1. Verify `npm run drift:check` passes with zero violations (all files < 250 LOC, zero emojis).
2. Verify `npm test` passes with 44/44 tests.
3. Verify `npm run build:check` succeeds with 36/36 static pages prerendered.
4. Verify at $y = 0$ on homepage, navbar renders translucent black glass with backdrop blur (`bg-black/25 backdrop-blur-md`).
5. Verify scrolling past $y \ge 2.0 \times \text{window.innerHeight}$ smoothly transitions navbar back to standard theme.


