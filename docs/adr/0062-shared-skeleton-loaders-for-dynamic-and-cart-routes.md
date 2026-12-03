# ADR-0062: Shared Shape-Matched Skeleton Loaders for Dynamic Storefront, Cart & Backoffice Routes

- **Status:** Accepted & Implemented (Option 1 — Priority 1 + Priority 2)
- **Date:** 2026-12-03
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0045, ADR-0046, ADR-0049, ADR-0051, ADR-0057, ADR-0059, ADR-0060

---

## 1. Context & Business Problem

Under [ADR-0051](0051-persistent-storefront-shell-pending-feedback-and-router-caching.md), FGR Parfums enabled `cacheComponents: true` (`experimental.staleTimes` + `'use cache'`), consolidated storefront navigation inside `(storefront)/layout.tsx`, and added five route `loading.tsx` skeletons (`(storefront)`, `catalog`, `bespoke`, `journal`, `products/[slug]`). Auditing the live application across both static (`○`) and dynamic (`◐`) routes reveals four concrete loading-state gaps:

1. **Dynamic Collector Routes Fall Back to a Mismatched 3-Card Catalog Grid:** `/account` ([account/page.tsx](../../src/app/(storefront)/account/page.tsx)), `/login` ([login/page.tsx](../../src/app/(storefront)/login/page.tsx)), `/reset-password` ([reset-password/page.tsx](../../src/app/(storefront)/reset-password/page.tsx)), and `/cart` ([cart/page.tsx](../../src/app/(storefront)/cart/page.tsx)) lack dedicated `loading.tsx` files, so un-prefetched navigations flash [src/app/(storefront)/loading.tsx](../../src/app/(storefront)/loading.tsx)'s 3-column storefront card grid before streaming a flat `h-52` or `h-96` `<Suspense>` box—producing Cumulative Layout Shift (CLS).
2. **`/cart` Hydration Text Placeholder:** [CartView.tsx](../../src/components/cart/CartView.tsx#L24-L32) renders a pulsing `"Loading..."` label (`min-h-[360px]`) during client `localStorage` hydration instead of matching its 7/5 2-column bag layout.
3. **Zero Route Skeleton Coverage Across 13 Dynamic `/admin/*` Pages:** Every `/admin/*` page executes authenticated Supabase queries on every request (`◐`), yet `src/app/admin/loading.tsx` does not exist and every admin `page.tsx` renders only a single flat `h-64` or `h-96` `animate-pulse` `<Suspense>` box below `<AdminHeaderTabs />` and `<AdminPageHeader />`.
4. **Duplicated JSX & Missing Reduced-Motion Accessibility:** `ProductDetailSkeleton` JSX is duplicated verbatim across [products/[slug]/loading.tsx](../../src/app/(storefront)/products/[slug]/loading.tsx) and [products/[slug]/page.tsx](../../src/app/(storefront)/products/[slug]/page.tsx#L36-L54), while inner `<Suspense>` fallbacks across `/account`, `/login`, `/reset-password`, `/products/[slug]`, `CartView`, and `/admin/*` omit `motion-reduce:animate-none` and `aria-hidden="true"`. Meanwhile, static `'use cache'` storefront pages (`/`, `/catalog`, `/bespoke`, `/journal`) already prerender at build time (`○`) and do not warrant heavy custom inner-skeleton rewrites (`YAGNI`).

---

## 2. Options Considered

### Option 1 (Selected): Shared Shape-Matched Skeleton Primitives + Aligned Route `loading.tsx` Files (`Priority 1 + Priority 2`)
- **Shared Storefront & Auth Primitives:** Extract compact, SSR-safe skeleton primitives (`AccountPortalSkeleton`, `AuthCardSkeleton` / `AuthFormBodySkeleton`, `CartSkeleton`, `ProductDetailSkeleton`), each enforcing `aria-hidden="true"` and `motion-reduce:animate-none`, and reuse them across both route `loading.tsx` (`account`, `login`, `reset-password`, `cart`, `products/[slug]`) and inner `<Suspense>` / `CartView` `!isHydrated` slots.
- **Consolidated Backoffice Skeletons (`YAGNI`):** Add one `src/app/admin/loading.tsx` rendering `<AdminWorkspaceSkeleton />` (tab pills + page header bar + table skeleton), plus two shared inner `<Suspense>` shapes (`AdminTableSkeleton` for Catalog, Journal, Notes, Vessels, Users; `AdminEditorSkeleton` for Hero, Highlights, Guide, Teasers, Settings, and Product/Journal forms) across all 13 dynamic admin pages.
- **Leave Static/Cached Storefront Pages Untouched:** Keep `/`, `/catalog`, `/bespoke`, and `/journal` inner `<Suspense>` fallbacks unchanged.

### Option 2: Add Route `loading.tsx` Files + Deduplicate `ProductDetailSkeleton` Only (Leave Inner `<Suspense>` Boxes As-Is)
- Add `account/loading.tsx`, `login/loading.tsx`, `cart/loading.tsx`, `admin/loading.tsx`, extract `ProductDetailSkeleton`, and upgrade `CartView`'s hydration state without modifying existing `<Suspense fallback>` blocks on `/account`, `/login`, `/reset-password`, or the 13 `/admin/*` pages.
- **Pros:** Zero edits to the 13 admin `page.tsx` files.
- **Cons / Risks:** Under Next.js 16 `cacheComponents: true` (PPR), static route shells stream immediately and render their inner `<Suspense>` holes—leaving users on `/account`, `/login`, `/reset-password`, and `/admin/*` staring at flat single `h-52`/`h-64`/`h-96` rectangles without `motion-reduce:animate-none`.

### Option 3: Custom CSS Shimmer Keyframes (`globals.css`) + 13 Bespoke Per-Page Admin Skeletons
- Add a global gradient shimmer `@keyframes` rule in `globals.css` and write separate custom skeleton files mirroring every single admin sub-route (`/admin/hero`, `/admin/highlights`, `/admin/settings`, etc.) plus every static storefront section.
- **Pros:** Highest pixel parity per sub-screen.
- **Cons / Risks:** High maintenance bloat (`13+` skeleton files that drift whenever admin layouts evolve) and unnecessary complexity (`YAGNI`) for backoffice tooling.

---

## 3. Deep Trade-Off Matrix

| Evaluation Dimension | Option 1: Shared Primitives + Aligned `loading.tsx` & `<Suspense>` **(Selected)** | Option 2: `loading.tsx` Only (Keep Flat `<Suspense>` Boxes) | Option 3: Custom CSS Shimmer + 13 Per-Page Admin Skeletons |
| :--- | :--- | :--- | :--- |
| **Perceived Continuity & CLS Prevention** | **Highest** — `loading.tsx` and PPR `<Suspense>` holes share identical shape-matched layouts | Moderate — `loading.tsx` -> flat `<Suspense>` -> live content still jumps | High visual parity, excess CSS & layout coupling |
| **Maintainability & `YAGNI` / `< 250 LOC`** | **Optimal** — `1` source of truth per shape (`ProductDetail`, `Account`, `Auth`, `Cart`, `AdminTable`, `AdminEditor`), zero CSS keyframe bloat | Minimal diff, keeps duplicated/inaccessible inner fallbacks | Poor — `13+` admin skeletons drift on UI tweaks |
| **Accessibility (`prefers-reduced-motion`) & Cache Safety** | **Strong** — Uniform `aria-hidden="true"` + `motion-reduce:animate-none`; `0` `cookies()` imports, `0` `cacheComponents` regressions | Leaves inner `<Suspense>` blocks missing `motion-reduce` | Same accessibility if carefully applied everywhere |

---

## 4. Decision & Architectural Contracts

We adopt **Option 1**: **Shared Shape-Matched Skeleton Primitives + Aligned Route `loading.tsx` Files (`Priority 1 + Priority 2`)**.

1. **Zero-Dependency, Server-Safe Presentational Primitives (`src/components/skeletons/`):**
   - Group shared skeleton components under `src/components/skeletons/` (pure presentational JSX with zero `cookies()`, zero `'use client'`, zero external dependencies, `0` emojis, and strict `<= 250` LOC per file).
   - Every skeleton root MUST use `animate-pulse motion-reduce:animate-none` and `aria-hidden="true"`, using existing Atelier CSS tokens (`--surface`, `--line`, `--bg`) so Light/Dark mode transitions seamlessly without extra `@keyframes` CSS.
2. **Outer Shell vs. Inner `<Suspense>` Alignment (Zero Double-Header / Zero CLS):**
   - **Storefront Dynamic & Auth Routes:**
     - `AccountPortalSkeleton`: used inside `src/app/(storefront)/account/loading.tsx` (wrapped in `<main className="page-container flex-1 py-10 sm:py-14">`) and as `<Suspense fallback>` in `account/page.tsx`.
     - `AuthFormBodySkeleton` & `AuthCardSkeleton`: `AuthFormBodySkeleton` serves as `<Suspense fallback>` inside `login/page.tsx` and `reset-password/page.tsx` (matching tab strip + inputs + CTA below `<LoginCardHeader />` / `<ResetCardHeader />`), while `AuthCardSkeleton` wraps header bars + `AuthFormBodySkeleton` for `login/loading.tsx` and `reset-password/loading.tsx`.
     - `CartSkeleton`: used in `src/app/(storefront)/cart/loading.tsx` (wrapped in `<main className="page-container py-8 sm:py-12 mb-20">`) and in `CartView.tsx` during `!isHydrated` client `localStorage` hydration (2-column 7/5 layout).
     - `ProductDetailSkeleton`: extracted once from `products/[slug]/page.tsx` and imported identically by `products/[slug]/loading.tsx` and `products/[slug]/page.tsx`.
   - **Backoffice (`/admin/*`):**
     - `src/app/admin/loading.tsx` renders `<AdminWorkspaceSkeleton />` inside `AdminLayout`'s `<main>` (tab bar pills + page header bar + `<AdminTableSkeleton />`).
     - All 13 `/admin/*/page.tsx` files reuse `<AdminTableSkeleton />` (Catalog, Journal, Notes, Vessels, Users) or `<AdminEditorSkeleton />` (Hero, Highlights, Guide, Teasers, Settings, Product & Journal new/edit forms) inside `<Suspense fallback>` below `<AdminHeaderTabs />` and `<AdminPageHeader />`.
3. **Strict Static Route Preservation (`ADR-0051`):**
   - Public `'use cache'` pages (`/`, `/catalog`, `/bespoke`, `/journal`, `/journal/[slug]`) retain their existing `loading.tsx` and inner `<Suspense>` fallbacks unchanged.

---

## 5. Consequences & Flagged Technical Debt

### Positive Consequences
- Eliminates jarring `loading.tsx` -> `<Suspense>` -> live UI layout jumps across all dynamic collector and staff routes (`/account`, `/login`, `/reset-password`, `/cart`, `/admin/*`).
- Deduplicates `ProductDetailSkeleton` and consolidates 13 dynamic admin routes around 2 shared skeleton patterns (`YAGNI`).
- Enforces `motion-reduce:animate-none` and `aria-hidden="true"` consistently across all Priority 1 & Priority 2 loading placeholders.

### Accepted Negative Consequences / Flagged Technical Debt
- **`/cart` Empty-Bag Hydration Trade-Off:** If a user navigates directly to `/cart` with `0` items stored in `localStorage`, the brief `!isHydrated` render tick displays the 2-column `CartSkeleton` before switching to `<CartEmptyState />` (because `localStorage` item count is unknown during static SSR).
- **Generic 2-Shape Admin Coverage:** Special-purpose editors (`/admin/hero`, `/admin/settings`, `/admin/highlights`) share `<AdminEditorSkeleton />` rather than bespoke per-editor skeletons; if any editor introduces a markedly different multi-pane layout later, a dedicated skeleton can be swapped into its `<Suspense fallback>` independently.
- **Pre-Existing Static Storefront Inner Boxes Untouched:** Inner `<Suspense>` rectangles in `page.tsx`, `catalog/page.tsx`, `bespoke/page.tsx`, `journal/page.tsx`, and `journal/[slug]/page.tsx` still lack `motion-reduce:animate-none` (Priority 3, explicitly deferred out of scope).



