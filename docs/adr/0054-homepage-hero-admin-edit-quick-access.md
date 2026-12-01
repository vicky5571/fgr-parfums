# ADR-0054: Homepage Scrollytelling Hero Admin Quick-Edit Button & Act Deep-Linking

- **Status:** Accepted (`Checkpoint 1` Approved — Act-Aware Title-Aligned Quick-Edit)
- **Date:** 2026-12-01
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0014, ADR-0015, ADR-0019, ADR-0041, ADR-0047, ADR-0049, ADR-0050, ADR-0051, ADR-0052, ADR-0053

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. Context & Business Problem

Authenticated `admin` and `superadmin` curators previewing the live 3-Act scrollytelling hero on the homepage (`/`, [VideoStoryHero.tsx](../../src/components/home/VideoStoryHero.tsx)) currently lack a quick-edit shortcut beside each Act's title matching Products (`ADR-0052`) and Journal (`ADR-0053`). Four structural constraints govern this extension:
1. **Strict `250` LOC Ceiling (`drift-check.ts`):** `VideoStoryHero.tsx` is already `244` LOC; adding edit controls inline across Acts 1–3 would breach the invariant.
2. **Dark Video Stage Contrast:** Unlike theme-adaptive storefront cards/headers, the Hero stage stays permanently `bg-black text-white` over dark photography/video and an ambient `bg-black/45` scrim in both Light and Dark themes.
3. **3-Act Scroll Architecture Without Re-Renders:** `VideoStoryHero.tsx` animates three overlapping Acts (`col-start-1 row-start-1`) in `requestAnimationFrame` via direct DOM mutations (`applyActStyle`) with zero scroll state re-renders, while [HeroEditorClient.tsx](../../src/components/admin/hero/HeroEditorClient.tsx) defaults hardcoded to `activeActId = 1` without parsing `?act=1|2|3`.
4. **Static Homepage Prerendering (`ADR-0019` / `ADR-0051`):** Homepage `/` ([page.tsx](../../src/app/(storefront)/page.tsx)) must stay `○` Static (zero `cookies()`, zero dynamic headers).

---

## 2. Options Considered

### Option 1A (Initial Baseline): Single Button Beside `PAUSE VIDEO ||` + Active-Act Tracking
- Keep one `<AdminQuickEditButton />` in the bottom-right `hero-footer-bar` beside `PAUSE VIDEO ||`, syncing `activeAct` (`1|2|3`) on scroll to open `/admin/hero?act=${activeAct}`.
- **Cons:** Deviates from the "beside title, align right" placement established across Products and Journal, and requires React scroll state updates or manual DOM href rewriting during `requestAnimationFrame`.

### Option 1B (Chosen — User Direction): Title-Aligned Per-Act Button (`align right`) + Dark-Overlay Style + `?act=1|2|3` Deep-Link
- Apply the Strangler Pattern to [`VideoStoryHero.tsx`](../../src/components/home/VideoStoryHero.tsx) (`244` LOC), extracting the 3-Act grid stack into [`HeroStoryActs.tsx`](../../src/components/home/HeroStoryActs.tsx) (`< 125` LOC) so both files stay comfortably under `250` LOC.
- Place `<AdminQuickEditButton>` (`href="/admin/hero?act=1|2|3"`, translucent dark-overlay contrast styling matching Hero scrim) aligned to the right edge of `.page-container` beside each Act's heading row (`w-full flex items-start justify-between gap-4`, with `max-w-2xl` / `max-w-[16ch]` constraining the headline width) inside `act1Ref`, `act2Ref`, `act3Ref`.
- Because `applyActStyle` already controls each Act container's `opacity`, `translate3d`, `visibility`, and `pointer-events` (`opacity > 0.5 ? 'auto' : 'none'`), each Act's button fades seamlessly with its title with zero React scroll re-renders and zero overlapping click capture from hidden Acts.
- Update [`src/app/admin/hero/page.tsx`](../../src/app/admin/hero/page.tsx) and [`HeroEditorClient.tsx`](../../src/components/admin/hero/HeroEditorClient.tsx) to parse `?act=1|2|3` inside the existing `<Suspense>` boundary and open directly to that Act tab.
- **Pros:** Matches "beside title, align right" visual grammar across Product, Catalog, Journal, and Hero; deep-links to the exact Act on screen; zero scroll re-renders; `VideoStoryHero.tsx` shrinks below `160` LOC; `/` stays `○` Static.
- **Cons / Risks:** Adds a subtle translucent button at the right edge of `.page-container` opposite the left-aligned `max-w-2xl` title column over the video stage; extends shipped `AdminQuickEditButton.tsx` ([ADR-0053](0053-journal-admin-edit-quick-access.md), `54` LOC) with a dark-overlay appearance mode (`tone`).

### Option 2: Minimal Static Shortcut Without `?act=` Deep-Link
- Always link to `/admin/hero` without modifying `/admin/hero/page.tsx` or `HeroEditorClient.tsx`.
- **Cons:** Curators viewing Act 2 or Act 3 on `/` always land on Act 1 in backoffice and have to switch tabs manually.

---

## 3. Deep Trade-Off Matrix

| Criteria | Option 1A (Footer Utility Button) | Option 1B (Title-Aligned Per-Act + `?act=`) [WINNER] | Option 2 (Static `/admin/hero`) |
| :--- | :--- | :--- | :--- |
| **Visual Consistency (Title Right)** | Low (bottom bar, away from heading) | **High** (right-aligned beside Act 1/2/3 titles) | Low/Med |
| **Editorial Efficiency (`?act=N`)** | High (needs scroll state tracking) | **High** (zero scroll state; URL baked per Act) | Low (always lands Act 1) |
| **Runtime Scroll Performance** | Slight cost (`activeAct` React state) | **Zero overhead** (`applyActStyle` handles visibility) | **Zero overhead** |
| **Code Health (< 250 LOC Invariant)** | Requires footer extraction | **Clean Strangler extraction** (`HeroStoryActs.tsx`) | Requires extraction |
| **Static Storefront Safety (`○`)** | Preserved (`useIsBackofficeUser`) | **Preserved** (`useIsBackofficeUser` singleton) | Preserved |

---

## 4. Decision & Architectural Contracts

1. **Shared Primitive Dark-Overlay Mode ([src/components/common/AdminQuickEditButton.tsx](../../src/components/common/AdminQuickEditButton.tsx), per `ADR-0053`):**
   - Extend `AdminQuickEditButton` props cleanly with optional `tone?: 'surface' | 'hero'` (default `'surface'`) alongside `variant?: 'detail' | 'section' | 'hero' | 'card'`.
   - `'hero'` styling blends with the dark video scrim and `PAUSE VIDEO ||` button (`border-white/25 bg-black/45 text-white/85 backdrop-blur-sm hover:border-white/70 hover:bg-black/65 hover:text-white`) rather than bright parchment `--surface` tokens.
2. **Strangler Decomposition ([VideoStoryHero.tsx](../../src/components/home/VideoStoryHero.tsx) & `src/components/home/HeroStoryActs.tsx`):**
   - Extract the 3-Act JSX stack from `VideoStoryHero.tsx` (`244` LOC -> `< 160` LOC) into `HeroStoryActs.tsx` (`< 125` LOC), passing `act1`, `act2`, `act3`, and refs (`act1Ref`, `act2Ref`, `act3Ref`) unchanged so `updateActs` & `applyActStyle` operate identically on DOM nodes without React scroll re-renders.
   - Inside each Act (`grid.w-full`), wrap the Act heading (`Act 1 h1` & `Act 2 h2` with `max-w-2xl`, `Act 3 h2` with `max-w-[16ch]`) + `<AdminQuickEditButton href={`/admin/hero?act=${actId}`} tone="hero" ... />` in `flex w-full items-start justify-between gap-4` so the button aligns to `.page-container`'s right edge. Keep Act 2's eyebrow above Act 2's `<h2>` row.
3. **Bilingual Hero Edit Label ([src/lib/i18n/home-highlights.ts](../../src/lib/i18n/home-highlights.ts) & [src/lib/i18n/home.ts](../../src/lib/i18n/home.ts)):**
   - Add `editHeroActAria: (actNumber: 1 | 2 | 3) => string` (`EN`: `Edit Hero Act ${actNumber} in backoffice`, `ID`: `Edit Hero Act ${actNumber} di backoffice`) inside `HomeMessages['hero']`.
4. **Act-Aware Backoffice Entry ([src/app/admin/hero/page.tsx](../../src/app/admin/hero/page.tsx) & [HeroEditorClient.tsx](../../src/components/admin/hero/HeroEditorClient.tsx)):**
   - `AdminHeroContent` reads `searchParams: Promise<{ act?: string }>`, parses `'1' | '2' | '3'` safely via pure helper (`parseHeroActParam` defaulting to `1` for missing/invalid values), and passes `initialActId` to `HeroEditorClient` (within `<Suspense>` so route shell remains `◐ Partial Prerender` and `HeroEditorClient.tsx` stays `<= 235` LOC).
5. **Boundaries Preserved:** `/` ([page.tsx](../../src/app/(storefront)/page.tsx)) never reads cookies/headers/searchParams and stays `○` Static; background `.mp4` / poster scrollytelling assets remain untouched.

---

## 5. Consequences & Accepted Technical Debt
- **Positive:** Complete visual & workflow parity across Storefront Catalog, Product Detail, Journal, and Homepage Hero ("Pencil right beside title"); direct landing on Act 1/2/3 in `/admin/hero`; breaks `VideoStoryHero.tsx` out of the `244/250` LOC danger zone; zero runtime scroll performance penalty.
- **Negative / Accepted Technical Debt:** Extends shared `src/components/common/AdminQuickEditButton.tsx` (`54 -> ~68` LOC, shipped in `ADR-0053`) cleanly via a `tone` prop; `Router Cache` (`ADR-0051` `staleTimes.static: 300`) still requires reload/re-navigation on the original `/` tab after saving Copy in the `/admin/hero` tab.
