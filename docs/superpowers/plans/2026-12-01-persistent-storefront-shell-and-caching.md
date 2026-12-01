# Implementation Plan: Persistent Storefront Shell Layout, Native Pending Route Feedback & Layered Caching

- **Date:** 2026-12-01
- **Status:** Ready for Execution (`Checkpoint 3` Approved — Planning-Only Session)
- **ADR:** [ADR-0051](../../adr/0051-persistent-storefront-shell-pending-feedback-and-router-caching.md)
- **Spec:** [2026-12-01-persistent-storefront-shell-and-caching-design.md](../specs/2026-12-01-persistent-storefront-shell-and-caching-design.md)
- **Handover:** [handover-persistent-storefront-shell-and-caching.md](handover-persistent-storefront-shell-and-caching.md)
- **Plans Directory:** [README.md](README.md)

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. File Manifest & LOC Budget

| File Path | Action | Responsibility | Current -> Target LOC (< 250) |
| :--- | :--- | :--- | :--- |
| `src/lib/storefront-cache.ts` | Create | Cookie-less `'use cache'` + `cacheTag` public readers (`hero-acts`, `products`, `journal`, `notes`, `bespoke-vessels`), keeping `src/lib/*` pure for Node tests | `New -> ~65 LOC` |
| [src/actions/catalog.ts](../../../src/actions/catalog.ts) | Modify | Call `updateTag('products')` & `updateTag('notes')` inside `revalidateAllCatalogPaths()` | `121 -> ~123 LOC` |
| [src/actions/journal.ts](../../../src/actions/journal.ts) | Modify | Call `updateTag('journal')` inside `revalidateAllJournalPaths()` | `81 -> ~83 LOC` |
| [src/actions/notes.ts](../../../src/actions/notes.ts) | Modify | Call `updateTag('notes')` & `updateTag('products')` inside `revalidateAllNotePaths()` | `44 -> ~47 LOC` |
| [src/actions/bespoke-vessels.ts](../../../src/actions/bespoke-vessels.ts) | Modify | Call `updateTag('bespoke-vessels')` on vessel mutation | `21 -> ~23 LOC` |
| [next.config.ts](../../../next.config.ts) | Modify | Configure `experimental: { staleTimes: { dynamic: 60, static: 300 } }` (test `cachedNavigations` cleanly under build) | `26 -> ~34 LOC` |
| `src/components/common/NavLinkPending.tsx` | Create | Shared `useLinkStatus()` client indicator (`dock` hairline + pulse dot, `underline` glow, `120ms` reveal delay, zero emojis) | `New -> ~55 LOC` |
| [src/components/common/MobileBottomDock.tsx](../../../src/components/common/MobileBottomDock.tsx) | Modify | Embed `<NavLinkPending variant="dock" />` inside dock `<Link>` cells | `82 -> ~86 LOC` |
| [src/components/common/Header.tsx](../../../src/components/common/Header.tsx) | Modify | Auto-derive default `isFixed` & `showBackLink` from `usePathname()`, mount `<NavLinkPending variant="underline" />` inside desktop & drawer `<Link>`s | `220 -> ~224 LOC` |
| `src/components/common/StorefrontSurface.tsx` | Create | Pathname-reactive wrapper applying `min-h-screen flex flex-col storefront-aurora*` uniformly across pages & `loading.tsx` | `New -> ~35 LOC` |
| `src/app/(storefront)/layout.tsx` | Create | Persistent storefront shell (`StorefrontSurface` -> `<Header />`, `{children}`, `<SiteFooter />`) | `New -> ~22 LOC` |
| `src/app/(storefront)/loading.tsx` + route `loading.tsx` (`catalog`, `products/[slug]`, `journal`, `bespoke`) | Create (`5`) | Lightweight skeleton fallbacks rendered cleanly inside kept-alive header & bottom dock | `New -> ~18–35 LOC each` |
| `src/app/(storefront)/{page,catalog,products/[slug],bespoke,journal*,cart,login,account,reset-password}/page.tsx` | Move/Edit (`10`) | Move into `(storefront)` group, remove duplicate `<Header>`/`<SiteFooter>`, switch public reads to `storefront-cache.ts`, preserve `mb-20` spacing & adjusted relative imports | `24–112 -> ~18–106 LOC` |
| `src/lib/bespoke-draft-store.ts` | Create | Pure SSR-safe `sessionStorage` draft loader/sanitizer/saver (`fgr_bespoke_draft_v1`), reusing `isNoteAllowedInTier` & `resolveInitialVessel` | `New -> ~70 LOC` |
| [src/lib/bespoke-reducer.ts](../../../src/lib/bespoke-reducer.ts) | Modify | Add `{ type: 'RESTORE_STATE'; state: BespokeState }` reducer action | `106 -> ~110 LOC` |
| [src/components/bespoke/BespokeCoordinator.tsx](../../../src/components/bespoke/BespokeCoordinator.tsx) | Modify | Post-mount `useEffect` draft restore + session save keeping component `< 250 LOC` | `239 -> ~246 LOC` |
| `tests/storefront-navigation-cache.test.ts` | Create | Pure Node tests for `bespoke-draft-store` sanitization, `storefront-cache` isolation, `(storefront)/layout` structure, and `useLinkStatus` invariants | `New -> ~90 LOC` |

---

## 2. Dependency-Ordered Engineering Phases

### Phase 1: Node-Safe Server Cache Layer, Tag Invalidation & Router Cache
- [x] Create `src/lib/storefront-cache.ts` wrapping cookie-less public readers with `'use cache'` and `cacheTag(...)`.
- [x] Add `updateTag(...)` calls inside `src/actions/{catalog,journal,notes,bespoke-vessels}.ts`.
- [x] Configure `experimental.staleTimes` in `next.config.ts` (testing whether `cachedNavigations: true` builds cleanly alongside `cacheComponents: true`).
- **Verification Gate:** `npm test` (confirming `catalog.ts`/`journal.ts` still run in pure Node) + `npm run build:check`.

### Phase 2: Native Pending Feedback & Route-Aware `Header` Props
- [x] Create `src/components/common/NavLinkPending.tsx` (`useLinkStatus()`, `delay-100` fade, zero emojis).
- [x] Mount `<NavLinkPending variant="dock" />` inside `MobileBottomDock.tsx` `<Link>` cells.
- [x] Update `Header.tsx` to derive default `isFixed` & `showBackLink` from `usePathname()` and mount `<NavLinkPending variant="underline" />` inside desktop & drawer `<Link>`s (`<= 225` LOC).
- **Verification Gate:** `npm run drift:check` + `npm run build:check`.

### Phase 3: Persistent `(storefront)/layout.tsx` Shell, Route Move & Skeletons
- [x] Create `src/components/common/StorefrontSurface.tsx` + `src/app/(storefront)/layout.tsx`.
- [x] Create `(storefront)/loading.tsx` plus tailored lightweight skeletons (`catalog/loading.tsx`, `products/[slug]/loading.tsx`, `journal/loading.tsx`, `bespoke/loading.tsx`).
- [x] Move all `10` storefront routes into `src/app/(storefront)/`, drop duplicate `<Header />` / `<SiteFooter />` / `.storefront-aurora*` outer wrappers, transfer `mb-20` spacing where `<SiteFooter className="mt-20" />` was removed (`/cart`, `/products/[slug]`), update relative imports (`../` -> `../../`), and wire `storefront-cache.ts` calls cleanly.
- **Verification Gate:** `npm run build:check` (`tsc --noEmit` + all `40+` routes built with `/admin/*` & `/auth/callback` intact).

### Phase 4: `/bespoke` Session Draft Persistence, Automated Tests & Full QA
- [x] Create `src/lib/bespoke-draft-store.ts`, add `RESTORE_STATE` to `src/lib/bespoke-reducer.ts`, and wire post-mount hydration/persistence inside `src/components/bespoke/BespokeCoordinator.tsx` (`<= 246` LOC).
- [x] Author `tests/storefront-navigation-cache.test.ts`.
- [x] Run final verification gates: `npm run drift:check`, `npm test`, `npm run build:check`, plus live Slow-3G & cached transition checks via `npm run build && npm start` (automated gates verified; live Slow-3G browser check pending).

---

## 3. Risks & Mitigations

| Risk | Mitigation |
| :--- | :--- |
| Importing `next/cache` inside `catalog.ts`/`journal.ts` breaks `node --experimental-strip-types tests/` | Isolate `'use cache'` + `cacheTag` strictly inside `src/lib/storefront-cache.ts`; never import it from Node tests. |
| `useLinkStatus()` used outside `<Link>` never triggers `pending` | Keep `<NavLinkPending />` strictly rendered *inside* each `<Link>` in `Header.tsx` and `MobileBottomDock.tsx`. |
| `Header.tsx` (`220` LOC) or `BespokeCoordinator.tsx` (`239` LOC) breaches `250` LOC limit | Logic lives inside external `NavLinkPending.tsx` (`< 65` LOC) and `bespoke-draft-store.ts` (`< 75` LOC). |
| Reading `sessionStorage` during initial SSR render causes hydration mismatch on `/bespoke` | Initialize from `createInitialBespokeState(vessels)` identically on SSR/mount, restoring via post-mount `useEffect` + `RESTORE_STATE` after validating active notes & ready vessels. |
| `SiteFooter` `mt-20` removal shrinks space above footer on `/cart` & `/products/[slug]` | Add explicit `mb-20` onto `<main>` inside `(storefront)/cart/page.tsx` and `(storefront)/products/[slug]/page.tsx`. |

