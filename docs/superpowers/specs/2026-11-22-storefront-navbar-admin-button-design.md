# Technical Specification: Storefront Navbar Admin Quick-Access Navigation Button

- **Date:** 2026-11-22
- **Status:** Draft
- **Refs:** ADR-0001, ADR-0003, ADR-0007, ADR-0016, ADR-0018, ADR-0019

---

## 1. Executive Summary & User Experience Flow

This specification defines the engineering contracts, visual state machine, and session detection logic for the Storefront Navbar Admin Quick-Access Navigation Button. The component enables authenticated store administrators and fragrance curators to navigate seamlessly from any public storefront page (`/`, `/catalog`, `/journal`, `/bespoke`) directly into the management backoffice (`/admin`), without exposing administrative controls to anonymous retail buyers or sacrificing static site caching (SSG/PPR).

### 1.1 UX Flow & Persona Interactions

```
+---------------------------------------------------------------------------------+
|                                 VISITOR REQUEST                                 |
+---------------------------------------------------------------------------------+
                                         |
                                         v
+---------------------------------------------------------------------------------+
|                       Static Page Delivered from Edge/CDN                       |
|               (Zero SSR cookie overhead, 100% Cache Hit for all users)          |
+---------------------------------------------------------------------------------+
                                         |
                                         v
+---------------------------------------------------------------------------------+
|                       Client-Side Session Detection (Mount)                     |
|           Checks Supabase Auth getSession() & document.cookie fallback          |
+---------------------------------------------------------------------------------+
                         /                               \
                        v                                 v
        [Session: Authenticated Admin]            [Session: Anonymous / Customer]
                        |                                         |
                        v                                         v
+-----------------------------------------------+   +-----------------------------+
|    Renders "Admin ↗" Button in Navbar        |   |      Renders null           |
|  - Desktop: Amber pill next to Cart/Theme     |   |   (Zero layout shift,       |
|  - Hero: Translucent white glass pill         |   |    clean buyer storefront)  |
|  - Mobile: Drawer link with border separator  |   +-----------------------------+
+-----------------------------------------------+
```

---

## 2. Component Architecture & State Machine

### 2.1 File & Module Allocation
- **New Atomic Component**: `src/components/common/AdminNavButton.tsx` (~50 LOC).
  - Isolated from `Header.tsx` to preserve the `< 250 LOC` file invariant across navigation coordinators.
  - Exported as a self-contained, typed React client component.
- **Consumer Component**: `src/components/common/Header.tsx` (remains ~230 LOC).
  - Mounts `<AdminNavButton isHeroActive={isHeroActive} />` in the desktop right-hand utility bar.
  - Mounts `<AdminNavButton isMobileDrawer isHeroActive={false} />` in the mobile drawer menu.

### 2.2 Visual State Machine & Token Mapping

| Context & Mode | Container Styling Tokens | Typography & Icon Tokens | Hover & Focus State |
| :--- | :--- | :--- | :--- |
| **Desktop: Standard Storefront** | `rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 shadow-sm` | `font-mono text-[10px] font-semibold uppercase tracking-wider text-amber-400` | `hover:border-amber-400 hover:bg-amber-500/20 active:scale-95 transition-all` |
| **Desktop: Dynamic Hero (ADR-0018)** | `rounded-full border border-white/20 bg-white/10 backdrop-blur-md px-3 py-1` | `font-mono text-[10px] font-semibold uppercase tracking-wider text-white/90` | `hover:border-white/40 hover:bg-white/20 hover:text-white active:scale-95 transition-all` |
| **Mobile: Navigation Drawer** | `border-t border-[var(--line)] pt-3 flex items-center justify-between` | `font-mono text-xs uppercase tracking-wider text-amber-500 font-semibold` | `hover:text-amber-400 transition-colors` |

---

## 3. Data Contracts & Session Verification

### 3.1 Interface Definition (`AdminNavButtonProps`)

```typescript
export interface AdminNavButtonProps {
  isHeroActive?: boolean;
  isMobileDrawer?: boolean;
}
```

### 3.2 Asynchronous Session Check Flow
1. **Initial Mount**: `isAdmin` state initialized to `false`. Renders nothing to avoid SSR hydration mismatches against static HTML.
2. **Detection Logic**:
   - Checks if Supabase credentials exist (`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
   - If configured, dynamically imports `createClient` from `src/lib/supabase/client.ts` and calls `supabase.auth.getSession()`.
   - If session exists and user is valid, sets `setIsAdmin(true)`.
   - In offline/mock development mode, inspects `document.cookie` for `frg_admin_session=authenticated`. If present, sets `setIsAdmin(true)`.
3. **Multi-Tab Sync**:
   - Listens to `supabase.auth.onAuthStateChange((event, session) => ...)` to update state if admin logs in or logs out in another tab without page reload.

---

## 4. Security Invariants & Failure Handling

| Invariant / Failure Mode | Guarantee & Mitigation |
| :--- | :--- |
| **Zero Unauthorized Access** | The button is solely a UX navigation accelerator pointing to `/admin`. All `/admin/*` routes remain hard-guarded by `src/middleware.ts` and Supabase RLS. |
| **Zero Server-Side Degradation** | No `cookies()` call in Server Components; all storefront routes remain static SSG/PPR. |
| **Network Timeout on Supabase Auth** | Catches errors silently; leaves `isAdmin` as `false`. Public page rendering is never blocked or crashed. |
| **Zero Emoji Constraint** | Complies with the Haute Parfumerie aesthetic constraint (ADR-0003); uses text `Admin` and unicode arrow `↗`. |

---

## 5. Acceptance Criteria

- [ ] `AdminNavButton.tsx` is implemented under `src/components/common/` (< 70 LOC).
- [ ] Displays `Admin ↗` pill button on desktop utility cluster when admin is logged in.
- [ ] Displays `Admin ↗` item with accent divider inside the mobile drawer when admin is logged in.
- [ ] Renders `null` when visitor is anonymous or non-admin with zero layout shift.
- [ ] Seamlessly switches styling tokens when `dynamicHero` is active on `/` (`border-white/20 bg-white/10 text-white`).
- [ ] `Header.tsx` remains strictly under 240 LOC (< 250 LOC invariant).
- [ ] `npm run drift:check` passes with 0 drift.
- [ ] `npm test` passes with 44/44 tests.
- [ ] `npm run build:check` compiles with 0 errors and all public routes retain static (`○`) or PPR (`◐`) status.



