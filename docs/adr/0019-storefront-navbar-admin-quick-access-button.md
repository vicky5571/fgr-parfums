# ADR 0019: Storefront Navbar Admin Quick-Access Navigation Button

- **Status:** Accepted
- **Date:** 2026-11-22
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0001, ADR-0003, ADR-0007, ADR-0016, ADR-0018

---

## 1. Context & Business Problem

The public storefront of FRG Parfume (`/`, `/catalog`, `/journal`, `/bespoke`) serves retail B2C fragrance buyers seeking discovery and ordering via WhatsApp, while the admin backoffice (`/admin`, `/admin/journal`) serves brand curators and store administrators managing stock, olfactory descriptions, and editorial essays.

Currently, these two environments are visually severed:
1. **Friction for Store Administrators**: An authenticated administrator browsing or inspecting product details or journal essays on the public storefront must manually re-type `/admin` in the browser address bar to return to the management backoffice.
2. **Preservation of Public Buyer Experience**: 99.9% of storefront visitors are retail customers who do not have accounts and checkout via WhatsApp without logging in. The storefront must not display any irrelevant admin controls or login widgets to anonymous customers.
3. **SSG / PPR Performance Invariant**: All public storefront pages are compiled as Static (`○ Static`) or Partial Prerendering (`◐ PPR`) pages. Checking admin session status must never force public storefront routes into dynamic request-time server rendering (`ƒ Dynamic`), which would impair TTFB, inflate hosting costs, and degrade Core Web Vitals (LCP, INP) for regular buyers.

---

## 2. Options Considered

### Option 1 (Selected): Client-Side Async Session Hook + Atomic `AdminNavButton`
A self-contained, client-side sub-component (`AdminNavButton.tsx`) mounted inside `Header.tsx`.
- **Mechanism**: The page remains 100% static SSG/PPR. After initial client mount, a lightweight effect inspects authentication status:
  - If Supabase environment is configured, reads session via client Supabase `supabase.auth.getSession()`.
  - In development/fallback mode, checks cookie `frg_admin_session=authenticated` via document cookie parser or lightweight session route.
  - If authenticated, renders a sleek, minimalist atelier pill button (`Backoffice ↗`) in the desktop utility cluster and an editorial link in the mobile drawer.
- **Visual Integration**: Conforms to `dynamicHero` states (ADR-0018) by adapting between translucent white glass on the homepage video hero and dark amber/neutral in standard storefront sections.

### Option 2: Dynamic Server Component Cookie Inspection via Root Layout
Read `cookies()` synchronously in `layout.tsx` or individual storefront pages and pass `isAdmin={boolean}` to `<Header />`.
- **Trade-offs**:
  - *Pros*: Zero layout shift on initial render for admins.
  - *Cons*: Catastrophic for public performance: reading dynamic cookies on every request strips static page generation from `/`, `/catalog`, `/journal`, forcing 100% dynamic server execution for all anonymous visitors.

### Option 3: Global Persistent Admin Auth Context Provider
Wrap the entire application tree in a top-level `AdminAuthProvider` React Context.
- **Trade-offs**:
  - *Pros*: Centralized session state accessible by any arbitrary component.
  - *Cons*: Violates YAGNI and adds substantial client runtime overhead (event listeners, context re-render risks, hydration penalty) across 99.9% of visitors who will never authenticate, solely to power a single button in the navbar.

---

## 3. Deep Trade-Off Matrix

| Evaluation Criteria | Option 1: Atomic Client Subcomponent [WINNER] | Option 2: Server Cookie Inspection | Option 3: Global Context Provider |
| :--- | :--- | :--- | :--- |
| **Public Storefront SSG / TTFB** | **100% Preserved (Zero Server Penalty)** | Severely Degraded (Forced Dynamic SSR) | Preserved (Client only) |
| **Main Thread CPU on Mobile** | **Zero for Anonymous (No Global Listeners)** | Zero (Computed on Server) | High (Global Context Execution) |
| **Cognitive Load & YAGNI** | **Minimal (1 isolated component, ~45 LOC)** | Low, but high architectural debt | High (Unnecessary abstraction) |
| **Multi-Route Invariant (< 250 LOC)** | **Header stays clean (< 230 LOC)** | Prop drill across all page routes | Bloats root layout / provider hierarchy |
| **Visual Polish & Hero Glass Adapt** | **Full (Context-aware tokens)** | Full | Full |

---

## 4. Decision: Option 1 — Client-Side Async Session Hook + Atomic `AdminNavButton`

We adopt Option 1. The admin quick-access button is implemented as an isolated client sub-component (`src/components/common/AdminNavButton.tsx`) consumed by `Header.tsx`.

### 4.1 Structural & Technical Contracts

1. **Subcomponent Isolation (`src/components/common/AdminNavButton.tsx`)**:
   - Keeps `Header.tsx` strictly under the 250 LOC architectural invariant.
   - Accepts visual styling props: `isHeroActive?: boolean` and `isMobileDrawer?: boolean`.
   - Manages internal `isAdmin: boolean` state initialized to `false` (guaranteeing SSR HTML parity with static prerender).
   - Verifies session asynchronously on mount using `supabase.auth.getSession()` or `document.cookie.includes('frg_admin_session=authenticated')`.

2. **Visual Contract (Haute Perfumery Atelier Aesthetic)**:
   - **Zero Emojis Invariant**: No lock or gear emojis. Uses text `Backoffice` and clean typographic arrow `↗`.
   - **Standard Storefront**: Small rounded pill (`rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-[10px] font-mono font-medium uppercase tracking-wider text-amber-400 hover:bg-amber-500/20 hover:border-amber-400 transition-colors`).
   - **Dynamic Hero Mode**: When `isHeroActive` is active, adopts translucent white glass (`border-white/20 bg-white/10 text-white/90 hover:bg-white/20 hover:text-white`).
   - **Mobile Drawer**: Formats as a distinct editorial link at the bottom of the navigation drawer with an accent border separator.

3. **Session Lifecycle & Security**:
   - The button is purely a navigation convenience for authenticated users.
   - Access to `/admin/*` remains strictly guarded by `src/middleware.ts` and Supabase RLS policies; visibility of the button grants no unauthorized access.

---

## 5. Failure & Edge-Case Behavior

| Failure Mode | System Behavior |
| :--- | :--- |
| Supabase Auth API offline / network lag | Defaults `isAdmin` to `false`; button remains hidden without breaking page render. |
| Admin logs out in another tab | Next navigation or refresh clears cookie/session; button disappears seamlessly. |
| Anonymous customer browsing | Session check returns null; button never renders; zero visual pollution. |
| Page hydration on slow mobile | Button mounts with subtle opacity fade; zero cumulative layout shift (CLS). |

---

## 6. Consequences

### Positive
- Store owners and curators can switch effortlessly between inspecting the public storefront and managing inventory in the backoffice.
- Public storefront routes remain 100% static, fast, and cacheable by CDN edge nodes.
- Preserves the `< 250 LOC` file invariant across `Header.tsx`.

### Accepted Trade-Offs / Debt
- A slight (~30-60ms) mounting delay before the button appears for authenticated administrators on initial page load while client session verification resolves.


