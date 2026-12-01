# Specification: Persistent Storefront Shell Layout, Native Pending Route Feedback & Layered Caching

- **Date:** 2026-12-01
- **Status:** Approved Scope (`Checkpoint 2`) — Locked Contract
- **ADR:** [ADR-0051](../../adr/0051-persistent-storefront-shell-pending-feedback-and-router-caching.md)
- **Specs Directory:** [README.md](README.md)

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. Executive Summary & Locked Scope

This specification locks the architecture for [ADR-0051](../../adr/0051-persistent-storefront-shell-pending-feedback-and-router-caching.md): keeping the storefront navigation shell persistently mounted across page switches, displaying immediate native pending loading indicators (`useLinkStatus` + route skeletons), caching public storefront server reads (`'use cache'` + `cacheTag` / `updateTag`) alongside Next.js client Router Cache (`experimental.staleTimes` + compatible router caching), and persisting unfinished `/bespoke` buyer selections safely across navigations via `sessionStorage`—without keeping heavy DOM pages mounted in hidden memory.

### 1.1 In-Scope Deliverables
1. **Persistent Storefront Route-Group Shell (`src/app/(storefront)/layout.tsx`):**
   - Move the `10` storefront pages (`/`, `/catalog`, `/products/[slug]`, `/bespoke`, `/journal`, `/journal/[slug]`, `/cart`, `/login`, `/account`, `/reset-password`) into `src/app/(storefront)/...` without changing any URL paths or moving `/admin/**` / `/auth/callback` / root `layout.tsx` / `globals.css`.
   - Render `<Header />` (and its sibling `<MobileBottomDock />`) plus `<SiteFooter />` inside `(storefront)/layout.tsx` wrapped in `min-h-screen flex flex-col bg-[var(--bg)] text-[var(--ink)] transition-colors`.
   - Update [Header.tsx](../../../src/components/common/Header.tsx) (`<= 225` LOC) to auto-derive default `isFixed` (`pathname === '/'`) and `showBackLink` (`pathname.startsWith('/products/') || pathname === '/cart' || pathname === '/account'`) via `usePathname()`.
   - Remove per-page `<Header />` and `<SiteFooter />` duplicates from all `10` storefront `page.tsx` modules, preserving per-route spacing (`mb-20` on `/cart` & `/products/[slug]` where `<SiteFooter className="mt-20" />` was used) and `.storefront-aurora*` surface styling cleanly.
2. **Native Pending Navigation Indicators (`useLinkStatus` + `loading.tsx`):**
   - Extract shared helper `src/components/common/NavLinkPending.tsx` (`< 65` LOC) encapsulating Next.js `useLinkStatus()` cleanly as `<Link>` descendant UI (`120ms` CSS reveal delay prevents distracting flashes on `0ms` cached hits):
     - On `<MobileBottomDock />`: tapped pill shows subtle glowing gold top hairline / mini spinner pulse + border accent while `pending === true`.
     - On desktop `<Header />` links: tapped nav link illuminates an animated gold hairline (`scale-x-100 animate-pulse`) while `pending === true`.
   - Add clean `(storefront)/loading.tsx` (plus tailored lightweight `catalog/loading.tsx`, `products/[slug]/loading.tsx`, `journal/loading.tsx`, `bespoke/loading.tsx`) so un-prefetched navigations show immediate skeleton feedback inside the kept-alive Header + Dock frame.
3. **Node-Test-Safe `'use cache'` Public Reads & `updateTag()` Coherence:**
   - Create `src/lib/storefront-cache.ts` (`< 90` LOC) housing `'use cache'` wrappers calling cookie-less functions (`getHeroActs`, `fetchLiveProducts`, `fetchLiveProductBySlug`, `fetchLiveArticles`, `fetchLiveArticleBySlug`, `getAllNotesWithUsage`, `getAllBespokeVessels`) with explicit semantic tags (`hero-acts`, `products`, `journal`, `notes`, `bespoke-vessels`), leaving pure `src/lib/*` modules free of `next/cache` imports so `node --experimental-strip-types tests/*.test.ts` runs untouched.
   - Add matching `updateTag(...)` invalidation calls cleanly inside existing revalidation helpers in [src/actions/catalog.ts](../../../src/actions/catalog.ts), [journal.ts](../../../src/actions/journal.ts), [notes.ts](../../../src/actions/notes.ts), and [bespoke-vessels.ts](../../../src/actions/bespoke-vessels.ts) (matching existing `updateTag('hero-acts')` in [src/actions/hero.ts](../../../src/actions/hero.ts)).
4. **Client Router Reuse ([next.config.ts](../../../next.config.ts)):**
   - Add `experimental: { staleTimes: { dynamic: 60, static: 300 } }` (plus verify/adopt `cachedNavigations: true` cleanly if `next build` passes cleanly alongside `cacheComponents: true`).
5. **Lightweight `/bespoke` Formula Draft Persistence (`sessionStorage`):**
   - Add pure SSR-safe `src/lib/bespoke-draft-store.ts` (`< 75` LOC, storage key `fgr_bespoke_draft_v1`), `RESTORE_STATE` action in [src/lib/bespoke-reducer.ts](../../../src/lib/bespoke-reducer.ts) (`< 125` LOC), and post-mount `useEffect` hydration/save in [src/components/bespoke/BespokeCoordinator.tsx](../../../src/components/bespoke/BespokeCoordinator.tsx) (`<= 246` LOC, strictly `< 250`).

### 1.2 Explicit Non-Goals
- Client DOM keep-alive routing (`display: none` hidden pages).
- Caching authenticated routes (`/account`, `/login`, `/admin/**`) or SSR `cookies()` flows.
- External router/spinner npm dependencies (`nprogress`, etc.) or SQL/RLS schema edits.

---

## 2. State Machine, Cache Boundaries & Lifecycle Contracts

### 2.1 Link Pending & Route Transition State Machine

| Transition Phase | Trigger / Condition | UI Behavior (`Header` & `MobileBottomDock`) | Content Slot Behavior |
| :--- | :--- | :--- | :--- |
| **`IDLE`** | `pending === false` | Active route shows solid `--gold-strong` (`dock`) / `--gold` (`desktop`); others neutral `--muted`. | Active storefront page rendered. |
| **`FAST_SWITCH (< 120ms)`** | Tapped route already cached in Next Client Router Cache (`staleTimes`) or `0ms` prefetched | CSS `transition-delay: 120ms` keeps pending spinner hidden so instant `0ms` transitions never flicker. | New page commits immediately with zero Header/Dock unmount. |
| **`PENDING_NETWORK (>= 120ms)`** | Un-prefetched or streaming route (`pending === true`) | Tapped link's `<NavLinkPending />` fades in gold shimmer hairline & subtle pulse icon (`opacity-100`). | Route `loading.tsx` skeleton renders cleanly between fixed/sticky `<Header />` and `<SiteFooter />`. |
| **`COMMITTED / ABORTED`** | New RSC resolves or user taps different tab | Next.js `useLinkStatus()` resets previous link `pending -> false` automatically (zero stuck indicators). | Active highlight shifts smoothly to new `pathname`. |

### 2.2 Cache & Freshness Boundary Matrix (`cacheComponents: true`)

| Reader / Surface | Cache Directive | Tag(s) | Admin Write Invalidation | Client Reuse (`staleTimes`) |
| :--- | :--- | :--- | :--- | :--- |
| Hero Acts (`getCachedHeroActs`) | `'use cache'` | `hero-acts` | `updateTag('hero-acts')` (`actions/hero.ts`) | `300s` (static/cached segment) |
| Catalog Products & Slug (`getCachedLiveProducts`, `getCachedLiveProductBySlug`) | `'use cache'` | `products` | `updateTag('products')` (`actions/catalog.ts`, `actions/notes.ts`) | `60s` (`dynamic`) / `300s` (`static`) |
| Journal Feed & Slug (`getCachedLiveArticles`, `getCachedLiveArticleBySlug`) | `'use cache'` | `journal` | `updateTag('journal')` (`actions/journal.ts`) | `60s` / `300s` |
| Master Notes (`getCachedPublicNotesWithUsage`) | `'use cache'` | `notes` | `updateTag('notes')` + `updateTag('products')` (`actions/notes.ts`, `actions/catalog.ts`) | `60s` |
| Bespoke Vessels (`getCachedBespokeVessels`) | `'use cache'` | `bespoke-vessels` | `updateTag('bespoke-vessels')` (`actions/bespoke-vessels.ts`) | `60s` |
| `/account`, `/login`, `/reset-password`, `/admin/*` | **NEVER cached** (`cookies()`) | N/A | Immediate live dynamic SSR | Default uncached auth guard |

> **Critical Invariant — Zero `next/cache` Inside Unit-Tested `src/lib/` Modules:** Unit tests run directly via `node --experimental-strip-types --test tests/**/*.test.ts`. Placing `'use cache'` wrappers strictly in `src/lib/storefront-cache.ts` preserves zero runtime failures in Node tests while allowing `(storefront)/**` pages & `generateMetadata` / `generateStaticParams` to benefit cleanly. Note also that `catalog.ts` `getCachedLiveProductBySlug(slug)` can share a per-product tag `products` + `product-${slug}` (or unified `'products'`). Using unified tags (`'products'`, `'journal'`, `'notes'`, `'bespoke-vessels'`, `'hero-acts'`) is simple, deterministic, and guarantees catalog + note-alias consistency!

---

## 3. Component, Routing & Caching Specifications

### 3.1 Route Group Layout & Header Adaptation

#### A. Shared Layout (`src/app/(storefront)/layout.tsx`, `< 45` LOC)
```tsx
import React from 'react';
import { Header } from '../../components/common/Header.tsx';
import { SiteFooter } from '../../components/common/SiteFooter.tsx';
import { StorefrontSurface } from '../../components/common/StorefrontSurface.tsx';

export default function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <StorefrontSurface>
      <Header />
      <div className="flex-1 flex flex-col">{children}</div>
      <SiteFooter />
    </StorefrontSurface>
  );
}
```
1. **`StorefrontSurface` (`src/components/common/StorefrontSurface.tsx`, `< 40` LOC):** Uses `usePathname()` cleanly on mount/navigation to apply `"min-h-screen bg-[var(--bg)] text-[var(--ink)] flex flex-col transition-colors storefront-aurora ..."` plus the exact per-route modifier (`storefront-aurora-catalog`, `-product`, `-journal`, `-article`, `-cart`, `-bespoke`) matching existing CSS custom property origins (`ADR-0033`), so **even `loading.tsx` skeletons** inherit the matching radial background!
2. **Header Props Auto-Resolution (`src/components/common/Header.tsx`, `<= 225` LOC):**
   - `showBackLink`: defaults cleanly to `pathname.startsWith('/products/') || pathname === '/cart' || pathname === '/account'`.
   - `isFixed`: defaults cleanly to `pathname === '/'`.
   - Allows optional overrides (`showBackLink?: boolean`, `isFixed?: boolean`) for standalone callers or tests.
   - Desktop nav links AND expanded mobile drawer `<Link>` items include `<NavLinkPending variant="underline" />` cleanly.
3. **Migrated Routes (URL paths preserved 1:1):**
   - `src/app/(storefront)/page.tsx` (`/`) — keeps `<main className="w-full pb-24">` + `<ApothecaryTicker />` below `VideoStoryHero`.
   - `src/app/(storefront)/catalog/page.tsx` (`/catalog`) — keeps `<ApothecaryTicker />` + `<main className="w-full pb-24">`.
   - `src/app/(storefront)/products/[slug]/page.tsx` (`/products/[slug]`) — keeps `<main className="page-container py-8 sm:py-12 mb-20">`.
   - `src/app/(storefront)/bespoke/page.tsx` (`/bespoke`) — keeps `<ApothecaryTicker />` + `<main className="w-full pb-20">`.
   - `src/app/(storefront)/journal/page.tsx` (`/journal`) & `journal/[slug]/page.tsx` — keeps `<ApothecaryTicker />`.
   - `src/app/(storefront)/cart/page.tsx` (`/cart`) — keeps `<main className="page-container py-8 sm:py-12 mb-20">`.
   - `src/app/(storefront)/login/page.tsx`, `account/page.tsx`, `reset-password/page.tsx` — keep `flex-1` main blocks inside `<div className="flex-1 flex flex-col">`.

### 3.2 Native Pending Indicators (`src/components/common/NavLinkPending.tsx`, `< 65` LOC)

Uses `useLinkStatus()` from `'next/link'` rendered directly inside `<Link>` elements (no manual click/route listeners that risk leaking state):
1. **`NavLinkPending({ variant: 'dock' | 'underline' })`:**
   - **Delayed Visibility (`delay-150` / `opacity` transition):** When `pending === false`, returns subtle un-obtrusive DOM (`opacity-0`) so `0ms` Router Cache transitions never flash spinners. When `pending === true`, reveals cleanly after `~120ms` (`transition-opacity duration-150 delay-100 opacity-100`).
   - **`'dock'` variant (`MobileBottomDock.tsx`):** Renders a thin `h-0.5` pulsing gold top hairline (`inset-x-2 top-0.5 rounded-full bg-[var(--gold)] animate-pulse`) inside the tapped 4-column pill plus a micro pulsing dot (`h-1.5 w-1.5 rounded-full bg-[var(--gold-strong)]`).
   - **`'underline'` variant (`Header.tsx`):** Expands a pulsing `h-0.5` gold bottom hairline (`bg-[var(--gold)] animate-pulse`) under the tapped desktop link or subtle trailing dot inside the mobile drawer item.
   - Zero emojis (`drift-check.ts` compliant); uses pure geometric Tailwind/CSS primitives + `aria-hidden="true"`.

### 3.3 Lightweight Skeletons (`loading.tsx`)
Create clean, theme-aware Atelier pulse skeletons matching `.page-container`:
- `src/app/(storefront)/loading.tsx` (generic editorial header bar + grid pulse fallback matching `.page-container py-12`)
- Tailored concise skeletons inside `catalog/loading.tsx`, `products/[slug]/loading.tsx`, `journal/loading.tsx`, and `bespoke/loading.tsx` (each `< 35` LOC) so un-prefetched dynamic navigations show structure matching the target route rather than a blank canvas.

### 3.4 Server Cache (`src/lib/storefront-cache.ts`, `< 90` LOC) & Admin Action Invalidation
```typescript
// src/lib/storefront-cache.ts
import { cacheTag } from 'next/cache';
import { getHeroActs } from './hero-data.ts';
import { fetchLiveProducts, fetchLiveProductBySlug } from './catalog.ts';
import { fetchLiveArticles, fetchLiveArticleBySlug } from './journal.ts';
import { getAllNotesWithUsage } from './notes-data.ts';
import { getAllBespokeVessels } from './bespoke-vessels.ts';

export async function getCachedHeroActs() { 'use cache'; cacheTag('hero-acts'); return getHeroActs(); }
export async function getCachedLiveProducts() { 'use cache'; cacheTag('products'); return fetchLiveProducts(); }
export async function getCachedLiveProductBySlug(slug: string) { 'use cache'; cacheTag('products'); return fetchLiveProductBySlug(slug); }
export async function getCachedLiveArticles() { 'use cache'; cacheTag('journal'); return fetchLiveArticles(); }
export async function getCachedLiveArticleBySlug(slug: string) { 'use cache'; cacheTag('journal'); return fetchLiveArticleBySlug(slug); }
export async function getCachedPublicNotesWithUsage() { 'use cache'; cacheTag('notes'); return getAllNotesWithUsage(); }
export async function getCachedBespokeVessels() { 'use cache'; cacheTag('bespoke-vessels'); return getAllBespokeVessels(); }
```
- **Invalidation Updates:**
  - [src/actions/catalog.ts](../../../src/actions/catalog.ts): add `updateTag('products'); updateTag('notes');` inside `revalidateAllCatalogPaths()`.
  - [src/actions/journal.ts](../../../src/actions/journal.ts): add `updateTag('journal');` inside `revalidateAllJournalPaths()`.
  - [src/actions/notes.ts](../../../src/actions/notes.ts): add `updateTag('notes'); updateTag('products');` inside `revalidateAllNotePaths()`.
  - [src/actions/bespoke-vessels.ts](../../../src/actions/bespoke-vessels.ts): add `updateTag('bespoke-vessels');` alongside `revalidatePath('/bespoke')`.

### 3.5 Client Router Reuse (`next.config.ts`)
```ts
experimental: {
  staleTimes: {
    dynamic: 60,
    static: 300,
  },
},
```
*(Verify during `npm run build:check` whether enabling `cachedNavigations: true` alongside `cacheComponents: true` yields clean static/PPR prerenders across all `40+` routes; if experimental flag introduces prerender/build regression, retain `staleTimes` + `'use cache'` only and record decision cleanly.)*

### 3.6 `/bespoke` Draft Persistence (`src/lib/bespoke-draft-store.ts`, `< 75` LOC)
1. **Key & Storage:** `BESPOKE_DRAFT_STORAGE_KEY = 'fgr_bespoke_draft_v1'` in `window.sessionStorage` (tab-scoped, clears naturally when session closes, zero clutter in persistent `localStorage`).
2. **Post-Mount Hydration (`RESTORE_STATE` action in `bespoke-reducer.ts`):**
   - `BespokeCoordinator` initializes identically on SSR & first client paint (`createInitialBespokeState(vessels)` — zero hydration mismatch!).
   - Inside a post-mount `useEffect` (run once when `vessels` & `activeNotes` load), `readBespokeDraft(activeNotes, vessels)` safely parses & sanitizes any stored draft:
     - Filters `topNotes`, `heartNotes`, `baseNotes` strictly to active notes still allowed in their tier.
     - Falls back gracefully if the saved `vesselId` / `vesselSize` is now `isAvailable === false` in `/admin/vessels`.
     - Clamps `step` (`1..4`) and `maxReachedStep` cleanly so step validation invariants hold (`Step 3` unreachable unless at least 1 Top, 1 Heart, 1 Base note remain valid).
   - Subsequent state transitions persist `{ step, maxReachedStep, formula }` via `saveBespokeDraft(state)`.

---

## 4. Failure, Hydration & Edge-Case Recovery Matrix

| Edge Case / Failure | System Contract & Recovery |
| :--- | :--- |
| **User taps `/catalog` then immediately taps `/journal` before `/catalog` arrives** | Next.js aborts prior transition; `useLinkStatus()` automatically sets `/catalog` `pending -> false` and `/journal` `pending -> true` cleanly. Zero stuck spinners. |
| **Route completes in `< 120ms` from Router Cache** | `delay-100` fade prevents visual flash; new page swaps straight inside persistent Header + Dock frame. |
| **Admin marks `Santalum Album` inactive (`isBespokeActive = false`) or vessel `OUT_OF_STOCK` while buyer browsed away** | Returning to `/bespoke` fetches fresh cached notes/vessels (`updateTag('notes')` / `updateTag('bespoke-vessels')`); `readBespokeDraft()` strips inactive notes, clamps `step <= 2`, and switches out-of-stock vessels cleanly to an available slot. |
| **`sessionStorage` disabled / corrupted JSON (Private Browsing)** | `bespoke-draft-store.ts` catches storage/JSON errors silently and leaves standard initial `/bespoke` state active. |
| **`npm test` imports `catalog.ts` / `journal.ts` under pure Node** | Pure `src/lib/` fetchers contain zero `next/cache` imports; `src/lib/storefront-cache.ts` isolates `'use cache'` + `cacheTag` cleanly at app runtime boundary. |
| **Authenticated admin routes (`/admin/*`) or `/account`** | Isolated completely outside `(storefront)/layout.tsx`; `cookies()` dynamic auth pages never enter `storefront-cache.ts`. |

---

## 5. Verification & Acceptance Criteria Checklist

- [ ] `npm run drift:check` passes (`✅ No drift detected`; `Header.tsx`, `MobileBottomDock.tsx`, `BespokeCoordinator.tsx`, `NavLinkPending.tsx`, `StorefrontSurface.tsx`, `storefront-cache.ts`, `bespoke-draft-store.ts` all strictly `< 250 LOC`, zero emojis).
- [ ] `npm test` passes with `0` failures (all existing tests + dedicated pure Node tests covering `bespoke-draft-store`, `Header` auto-route props, `(storefront)` shell & `useLinkStatus` source contracts).
- [ ] `npm run build:check` (`tsc --noEmit` + `next build`) succeeds cleanly across all `40+` compiled routes with `cacheComponents: true` intact.
- [ ] Production verification (`npm run build && npm start`) across Mobile (`375×812`) & Desktop (`1280×800`):
  - `<Header />` & `<MobileBottomDock />` do not unmount or flicker when navigating `/ -> /catalog -> /journal -> /bespoke -> /cart`.
  - Simulated Slow 3G (`Chrome DevTools`) triggers subtle `useLinkStatus` pending feedback + `loading.tsx` skeleton cleanly without layout jump.
  - Second toggle across `/ <-> /catalog <-> /bespoke` renders immediately (`0ms` Router Cache hit) while keeping `/bespoke` formula choices intact and releasing Hero video buffers cleanly.

