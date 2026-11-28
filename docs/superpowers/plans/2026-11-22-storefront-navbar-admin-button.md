# Implementation Plan: Storefront Navbar Admin Quick-Access Navigation Button

- **Date:** 2026-11-22
- **Status:** Complete (Updated 2026-11-28: `isHeroActive` removed following `ADR-0018` supersession; `AdminNavButton.tsx` 91 LOC, `Header.tsx` 181 LOC)
- **Spec:** docs/superpowers/specs/2026-11-22-storefront-navbar-admin-button-design.md
- **Refs:** ADR-0019

---

## 1. Overview & File Manifest

This plan details the phased execution to introduce an isolated, client-side admin quick-access navigation button in the public storefront navbar.

| Target File | Operation | LOC Target | Responsibility |
| :--- | :--- | :--- | :--- |
| `src/components/common/AdminNavButton.tsx` | Create | ~55 LOC | Self-contained client component for async session verification and rendering. |
| `src/components/common/Header.tsx` | Modify | < 235 LOC | Mounts `AdminNavButton` in desktop utility bar and mobile drawer. |

---

## 2. Phased Execution Tasks

### Phase 1: Component Scaffolding (`AdminNavButton.tsx`)
- [x] Task 1.1: Create `src/components/common/AdminNavButton.tsx`:
  - Declare client component with `'use client'`.
  - Accept `AdminNavButtonProps` (`isHeroActive?: boolean`, `isMobileDrawer?: boolean`).
  - Manage `isAdmin` state initialized to `false`.
  - In `useEffect`:
    - Check if Supabase client env vars are present; dynamically call `supabase.auth.getSession()` and subscribe to `onAuthStateChange`.
    - Fallback: check `document.cookie.includes('frg_admin_session=authenticated')`.
  - Render desktop variant:
    - Pill styling with amber accent (`border-amber-500/30 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20`).
    - Dynamic hero glass styling when `isHeroActive` is `true` (`border-white/20 bg-white/10 text-white hover:bg-white/20`).
    - Text: `Admin ↗` with `font-mono text-[10px] font-semibold uppercase tracking-wider`.
  - Render mobile drawer variant:
    - Dedicated full-width row with top separator line: `border-t border-[var(--line)] pt-3 text-amber-500 hover:text-amber-400`.

### Phase 2: Header Integration (`Header.tsx`)
- [x] Task 2.1: Import `AdminNavButton` into `src/components/common/Header.tsx`.
- [x] Task 2.2: Mount `<AdminNavButton isHeroActive={isHeroActive} />` inside the desktop utility cluster (placed between `ThemeSwitcher` and `Cart` link).
- [x] Task 2.3: Mount `<AdminNavButton isMobileDrawer />` inside the mobile drawer menu (placed right before or after cart drawer link).
- [x] Task 2.4: Validate that `Header.tsx` does not exceed 235 LOC.

### Phase 3: Verification & Invariant Enforcement
- [x] Task 3.1: Execute `npm run drift:check` — verify zero drift, SSOT adherence, and LOC constraints.
- [x] Task 3.2: Execute `npm test` — verify all 44 unit tests pass with zero errors.
- [x] Task 3.3: Execute `npm run build:check` — verify Next.js production build succeeds, and public pages (`/`, `/catalog`, `/journal`, `/bespoke`) retain static (`○`) or PPR (`◐`) status.
- [x] Task 3.4: Author execution-ready handover document `docs/superpowers/handover-storefront-navbar-admin-button.md`.


