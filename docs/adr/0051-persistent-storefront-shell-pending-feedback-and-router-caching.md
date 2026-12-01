# ADR-0051: Persistent Storefront Shell Layout, Native Pending Route Feedback & Layered Next.js Caching

- **Status:** Accepted (`Checkpoint 1` Approved — Option 1 Selected)
- **Date:** 2026-12-01
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0007, ADR-0015, ADR-0018, ADR-0019, ADR-0023, ADR-0025, ADR-0033, ADR-0041, ADR-0042, ADR-0047, ADR-0049, ADR-0050

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. Context & Business Problem

Following implementation of [ADR-0050](0050-mobile-masthead-and-floating-bottom-dock.md) (`Header.tsx`, `MobileBottomDock.tsx`), testing navigation between primary storefront routes (`/`, `/catalog`, `/journal`, `/bespoke`) surfaced two perceived latency and UX responsiveness issues:

1. **Zero Immediate Tap/Navigation Feedback:** On un-prefetched links or slower mobile networks (as well as lazy route compilation under `npm run dev`), tapping a tab on `<MobileBottomDock />` or `<Header />` gives zero immediate (`< 100ms`) visual acknowledgement until the target React Server Component payload streams in—causing buyers to wonder whether the tap registered.
2. **Repeated Chrome Unmounts & Uncached Public Queries:**
   - All `10` storefront pages mount `<Header />`, `<MobileBottomDock />`, and `<SiteFooter />` separately inside their individual `src/app/*/page.tsx` files rather than sharing a persistent layout (`(storefront)/layout.tsx`), forcing React to tear down and remount global navigation chrome cleanly on every route switch.
   - Under `next.config.ts` (`cacheComponents: true`, `partialPrefetching: true`), only `getHeroActs()` in [src/app/page.tsx](../../src/app/page.tsx) uses `'use cache'` (`cacheTag('hero-acts')` + `updateTag('hero-acts')` in [src/actions/hero.ts](../../src/actions/hero.ts)). Meanwhile public readers ([fetchLiveProducts](../../src/lib/catalog.ts), [fetchLiveProductBySlug](../../src/lib/catalog.ts), [fetchLiveArticles](../../src/lib/journal.ts), `fetchLiveArticleBySlug`, [getAllNotesWithUsage](../../src/lib/notes-data.ts), [getAllBespokeVessels](../../src/lib/bespoke-vessels.ts)) query Supabase uncached on every navigation inside `<Suspense>`, `experimental.staleTimes` / `cachedNavigations` remain unconfigured, and no `loading.tsx` skeletons exist.

### Operational & Memory Constraints
- **Reject Heavy DOM Keep-Alive:** Keeping previously visited routes alive simultaneously in hidden DOM (`display: none`) would hold dual `<video>` decoders (`HeroVideoCanvas`), intersection observers, `100dvh` scrollytelling listeners (`NoteStoryScrollytelling`), and `BrandManifesto` GPU layers concurrently in mobile RAM—risking iOS/Android tab crashes and serving stale stock availability (`IN_STOCK` / `OUT_OF_STOCK`, `docs/business-context.md`).
- **Strict Cache vs Cookie Separation (`ADR-0042`):** Only cookie-less public read helpers using `createPublicSupabaseClient()` may enter `'use cache'`; authenticated `/admin/*` callers (`useAuthClient: true`, `includeDrafts: true` invoking `cookies()`) must remain uncached dynamic SSR.
- **Invariants Preserved:** Strict `< 250 LOC` per TS/TSX file (`scripts/drift-check.ts`), zero emojis, zero external router/progress libraries.

---

## 2. Options Considered

### Option 1 (Chosen): Persistent `(storefront)/layout.tsx` Shell + `useLinkStatus()` Pending Feedback + Layered Next.js Caching (`'use cache'` & `staleTimes`)
- **Persistent Route-Group Layout (`src/app/(storefront)/layout.tsx`):** Move `<Header />` (auto-deriving `isFixed` on `/` and `showBackLink` on `/products/*`, `/cart`, `/account` via `usePathname()`), `<MobileBottomDock />`, and `<SiteFooter />` into a shared `(storefront)` layout keeping public URLs completely unchanged while isolating `/admin/*` ([AdminLayout](../../src/app/admin/layout.tsx)). Global navigation chrome stays continuously mounted across transitions while only route content swaps.
- **Native Zero-Dependency Pending UI (`useLinkStatus` + Route `loading.tsx`):** Use Next.js `16.4.6`'s built-in `useLinkStatus()` (`pending`) on dock & navbar links for `< 100ms` tactile feedback plus subtle loading state on navigation transitions, backed by optional lightweight route `loading.tsx` skeletons on un-prefetched dynamic paths.
- **Layered Caching Without DOM Bloat:** Wrap cookie-less public storefront queries in `'use cache'` with semantic `cacheTag`s invalidated deterministically by admin Server Actions via `updateTag()` (matching `src/actions/hero.ts`), paired with `experimental.staleTimes` / `experimental.cachedNavigations` in [next.config.ts](../../next.config.ts) so repeat switches replay cached client RSC payloads instantaneously while unmounting inactive `<video>`/parallax DOM cleanly. Optionally preserve `/bespoke` draft selections lightly in `sessionStorage`.

### Option 2: No Route-Group Layout Refactor — Per-Page `useLinkStatus()` + `'use cache'` / `staleTimes` Only
- Keep all `page.tsx` files in their current paths (`0` file moves or relative import shifts), adding `useLinkStatus()`, `'use cache'` + `updateTag()`, `staleTimes`, and per-route `loading.tsx` files that duplicate `<Header />` + `<SiteFooter />` wrappers.
- **Pros:** Zero route folder moves; accelerates Supabase/RSC responses cleanly.
- **Cons / Risks:** `<Header />` and `<MobileBottomDock />` still unmount and remount across cold route loads, causing micro-flashes on dock indicators and requiring duplicated chrome inside `loading.tsx` fallbacks.

### Option 3 (Rejected): Client DOM Keep-Alive Multi-Tab Wrapper (`display: none`)
- Keep all visited routes mounted inside a persistent client wrapper hidden via CSS `display: none`.
- **Pros:** Preserves exact DOM nodes and dev-mode renders at `0ms` toggle latency.
- **Cons / Risks:** Bloats mobile browser memory across concurrent `<video>` elements and scroll observers, freezes stale stock statuses after admin edits, fractures App Router scroll/URL/metadata contracts (`ADR-0007`), and triggers `100dvh` sticky relayout artifacts when toggling visibility.

---

## 3. Deep Trade-Off Matrix

| Evaluation Dimension | Option 1: Persistent `(storefront)` Shell + `useLinkStatus` + `'use cache'`/`staleTimes` **(Chosen)** | Option 2: Per-Page Chrome + `'use cache'`/`staleTimes` | Option 3: Client DOM Keep-Alive **(Rejected)** |
| :--- | :--- | :--- | :--- |
| **Perceived Responsiveness & Visual Continuity** | **Highest** — Chrome never unmounts; `< 100ms` pending feedback; instant Router Cache repeat switching | High repeat speed, micro-flash when header/dock unmounts on cold switch | Instant dev toggle, fragile relayouts when toggling hidden `100dvh` stages |
| **Mobile Memory, Battery & GPU Safety** | **Optimal** — Inactive `<video>` & parallax observers unmount cleanly on route leave | Optimal | Severe bloat (`HeroVideoCanvas` + `BrandManifesto` + `NoteStorySky` concurrent in RAM) |
| **Fresh Stock Accuracy & Mutation Coherence** | **Strong** — Public `'use cache'` tags invalidated via `updateTag()`, bounded client `staleTimes` | Strong | High risk of stale `IN_STOCK` / pricing across hidden tabs |
| **Engineering Cost & `< 250 LOC` Compliance** | **Clean** — One-time `(storefront)` grouping + small reusable `useLinkStatus` indicator; zero third-party deps | Avoids path moves, duplicates shell inside `loading.tsx` | High custom state/scroll synchronization complexity |

---

## 4. Decision & Architectural Contracts

We adopt **Option 1: Persistent `(storefront)/layout.tsx` Shell + Native `useLinkStatus()` Pending Feedback + Layered Next.js Caching (`'use cache'` & `staleTimes`)**.

1. **Shared Storefront Route Group (`src/app/(storefront)/layout.tsx`):**
   - Move public routes (`/`, `/catalog`, `/products/[slug]`, `/bespoke`, `/journal`, `/journal/[slug]`, `/cart`, `/login`, `/account`, `/reset-password`) into `src/app/(storefront)/...` without changing any URLs or affecting `/admin/*` or `/auth/callback`.
   - Render `<Header />` (`<MobileBottomDock />` sibling) and `<SiteFooter />` once in `(storefront)/layout.tsx`, with `Header.tsx` deriving default `isFixed` (`pathname === '/'`) and `showBackLink` (`pathname.startsWith('/products/') || pathname === '/cart' || pathname === '/account'`) cleanly from `usePathname()` while retaining optional explicit props.
2. **Immediate Pending Route Indicator (`useLinkStatus` + `loading.tsx`):**
   - Integrate Next.js `16.4.6` `useLinkStatus()` from `'next/link'` inside navigation link leaves across `<MobileBottomDock />` and `<Header />` to surface immediate pending visual feedback (`pending === true`, zero extra router state stores, auto-cleared when navigation completes or aborts).
   - Provide subtle skeleton `loading.tsx` fallbacks under `(storefront)` for cold un-prefetched dynamic loads while persistent chrome stays locked in place.
3. **Cookie-Less Public `'use cache'` + Admin `updateTag()` Coherence:**
   - Wrap public anonymous Supabase reads (`createPublicSupabaseClient()` only — never `createServerSupabaseClient()`/`cookies()`) cleanly with `'use cache'` and `cacheTag(...)` (`products`, `journal`, `notes`, `bespoke-vessels`, extending existing `hero-acts`), and invoke matching `updateTag(...)` alongside `revalidatePath(...)` inside [src/actions/catalog.ts](../../src/actions/catalog.ts), [journal.ts](../../src/actions/journal.ts), [notes.ts](../../src/actions/notes.ts), and [bespoke-vessels.ts](../../src/actions/bespoke-vessels.ts).
4. **Client Router Reuse (`next.config.ts`) & Optional `/bespoke` Draft Persistence:**
   - Configure Next.js client Router Cache (`experimental.staleTimes` / `experimental.cachedNavigations` where safe under `cacheComponents: true`) in [next.config.ts](../../next.config.ts) so repeat navigation serves cached lightweight RSC payloads instantaneously without DOM keep-alive.
   - Granular visual indicator treatment, exact `staleTimes` TTL seconds, `cachedNavigations` vs `staleTimes` compatibility verification, and `/bespoke` `sessionStorage` draft persistence boundaries are finalized in the companion Spec at **Checkpoint 2**.

---

## 5. Consequences & Accepted Technical Debt

### Positive
- Eliminates navbar/dock remounting across all storefront routes cleanly while preserving `/admin/*` isolation.
- Gives instant `< 100ms` tap acknowledgement via native `useLinkStatus()` and fast repeat switching via Router Cache + `'use cache'` without mobile `<video>` RAM bloat.

### Accepted Negative Consequences / Technical Debt
- Moving storefront routes into `src/app/(storefront)/` updates relative module import paths by one level (`../` -> `../../`) and requires verifying Next.js `stalePath` / sitemap / `revalidatePath` patterns (e.g. `revalidatePath('/products/[slug]', 'page')` remains URL-based).
- **Client Cache Lag Window:** Within the configured client `staleTimes` window, a user hopping between pages sees cached RSC data until expiry or reload, even if an admin updated stock seconds earlier in another session (`30–60s` bounded staleness accepted intentionally in exchange for instant repeat navigation).
- **Dev vs Prod Caching Difference:** Under `npm run dev`, lazy on-demand route compilation still runs on first unvisited route hit; true production repeat-switch timings must be benchmarked under `npm run build && npm start`.

