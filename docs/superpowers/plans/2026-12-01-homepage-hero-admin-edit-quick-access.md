# Implementation Plan: Homepage Scrollytelling Hero Admin Quick-Edit Button & Act Deep-Linking

- **Date:** 2026-12-01
- **Status:** Ready for Execution (`Checkpoint 3` Approved — Planning-Only Session)
- **ADR:** [ADR-0054](../../adr/0054-homepage-hero-admin-edit-quick-access.md)
- **Spec:** [2026-12-01-homepage-hero-admin-edit-quick-access-design.md](../specs/2026-12-01-homepage-hero-admin-edit-quick-access-design.md)
- **Handover:** [handover-homepage-hero-admin-edit-quick-access.md](handover-homepage-hero-admin-edit-quick-access.md)
- **Plans Directory:** [README.md](README.md)

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. Exact File & Module Manifest (< 250 LOC Invariant)

| File Path | Action | Responsibility | Current -> Target LOC |
| :--- | :--- | :--- | :--- |
| [src/components/common/AdminQuickEditButton.tsx](../../../src/components/common/AdminQuickEditButton.tsx) | Modify | Extend shipped `ADR-0053` primitive with `variant?: 'detail' \| 'section' \| 'hero' \| 'card'` & `tone?: 'surface' \| 'hero'` | `54 -> ~68 LOC` |
| [src/lib/i18n/home-highlights.ts](../../../src/lib/i18n/home-highlights.ts) | Modify | Add `editHeroActAria: (actNumber: HeroActId) => string` to `HomeMessages['hero']` | `134 -> ~136 LOC` |
| [src/lib/i18n/home.ts](../../../src/lib/i18n/home.ts) | Modify | Add EN & ID copy for `editHeroActAria` | `182 -> ~184 LOC` |
| [src/lib/hero-utils.ts](../../../src/lib/hero-utils.ts) | Modify | Export pure helper `parseHeroActParam(raw?: string \| string[]): HeroActId` | `100 -> ~107 LOC` |
| `src/components/home/HeroStoryActs.tsx` | Create | Extracted 3-Act headline stack mounting right-aligned `<AdminQuickEditButton variant="hero" tone="hero" />` per Act | `New -> ~115 LOC` |
| [src/components/home/VideoStoryHero.tsx](../../../src/components/home/VideoStoryHero.tsx) | Modify | Replace inline 3-Act stack (`lines 143–218`) with `<HeroStoryActs ... />` and drop unused imports | `244 -> ~162 LOC` |
| [src/app/admin/hero/page.tsx](../../../src/app/admin/hero/page.tsx) | Modify | Parse `searchParams.act` inside `<Suspense>` via `parseHeroActParam` and pass `initialActId` | `28 -> ~34 LOC` |
| [src/components/admin/hero/HeroEditorClient.tsx](../../../src/components/admin/hero/HeroEditorClient.tsx) | Modify | Accept `initialActId?: HeroActId` (`= 1`) to initialize `activeActId` | `230 -> ~231 LOC` |
| [tests/hero.test.ts](../../../tests/hero.test.ts) & [tests/product-edit-button.test.ts](../../../tests/product-edit-button.test.ts) | Modify | Test `parseHeroActParam`, EN/ID `editHeroActAria`, `HeroStoryActs` wiring, `VideoStoryHero` `< 250` LOC, SSR `false`, & static `/` | `+~45 LOC total` |

## 2. Dependency-Ordered Phases & Verification Gates

### Phase 1 — Shared Quick-Edit Primitive (`hero`), i18n & Pure Helper
- [x] **Step 1.1:** Extend shipped [`src/components/common/AdminQuickEditButton.tsx`](../../../src/components/common/AdminQuickEditButton.tsx) adding `variant = 'hero'` and `tone?: 'surface' | 'hero'` (`default 'surface'`), keeping Product & Journal callers untouched.
- [x] **Step 1.2:** Add `editHeroActAria: (actNumber: 1 | 2 | 3) => string` to `HomeMessages['hero']` (`src/lib/i18n/home-highlights.ts`) and `en`/`id` (`src/lib/i18n/home.ts`).
- [x] **Step 1.3:** Export `parseHeroActParam` from [`src/lib/hero-utils.ts`](../../../src/lib/hero-utils.ts).
- **Phase 1 Gate:** Run `node --experimental-strip-types --test tests/hero.test.ts` and `wc -l src/lib/hero-utils.ts src/lib/i18n/home-highlights.ts src/lib/i18n/home.ts` (`< 250` LOC).

### Phase 2 — Hero Strangler Extraction (`HeroStoryActs`) & Backoffice Deep-Link
- [x] **Step 2.1:** Create `src/components/home/HeroStoryActs.tsx` containing the 3-Act grid stack from `VideoStoryHero.tsx` (`lines 143–218`) with right-aligned `<AdminQuickEditButton variant="hero" tone="hero" href="/admin/hero?act=1|2|3" />` inside `flex w-full items-start justify-between gap-4` per Act.
- [x] **Step 2.2:** Slim [`src/components/home/VideoStoryHero.tsx`](../../../src/components/home/VideoStoryHero.tsx) (`244 -> ~162` LOC) to render `<HeroStoryActs ... />` and drop unused `Link` / `InteractiveHoverButton` imports.
- [x] **Step 2.3:** Update [`src/app/admin/hero/page.tsx`](../../../src/app/admin/hero/page.tsx) to parse `(await searchParams).act` inside `<Suspense>` and initialize [`HeroEditorClient.tsx`](../../../src/components/admin/hero/HeroEditorClient.tsx) (`230 -> ~231` LOC) with `initialActId = 1`.
- **Phase 2 Gate:** Run `npx tsc --noEmit` and check `wc -l src/components/home/HeroStoryActs.tsx src/components/home/VideoStoryHero.tsx src/components/admin/hero/HeroEditorClient.tsx` (`< 250` LOC each).

### Phase 3 — Contract Tests, Verification Gates & Docs Sync
- [x] **Step 3.1:** Add unit tests for `parseHeroActParam` and `editHeroActAria` (`tests/hero.test.ts`), plus structural/SSR tests for `HeroStoryActs.tsx`, `VideoStoryHero.tsx` (`applyActStyle` + `<HeroStoryActs`), `AdminQuickEditButton` `'hero'` tone, and static `/` (`tests/product-edit-button.test.ts`).
- [x] **Step 3.2 (Non-Negotiable Verification Gates):** Run `npm run drift:check`, `npm test`, and `npm run build:check` — verify `0` failures and confirm `/` stays `○` Static while `/admin/hero` stays `◐`.
- [x] **Step 3.3:** Update `docs/SESSION_STATE.md` and `CHANGELOG.md`.

## 3. Risks & Mitigations
- **Tone Regression on Shipped Product & Journal Buttons:** Adding dark-overlay classes directly inside `AdminQuickEditButton.tsx` could disturb light/dark theme contrast if not scoped to `tone`. *Mitigation:* Default `tone = 'surface'` preserves existing CSS variables cleanly, covered by regression checks in `tests/product-edit-button.test.ts`.
- **Tight `250` LOC Budget on `HeroEditorClient.tsx` (`230` LOC):** Adding > 19 lines to `HeroEditorClient.tsx` would trigger drift failure. *Mitigation:* Only modify 2 lines (`HeroEditorClientProps` + `initialActId = 1`), placing all URL parsing logic cleanly inside `src/lib/hero-utils.ts` and `src/app/admin/hero/page.tsx`.
- **Act Switching `applyActStyle` Visibility Leak:** If refs fail to attach to Act `div` roots in `HeroStoryActs.tsx`, inactive Act edit buttons would remain clickable or stack invisibly over Act 1. *Mitigation:* Forward `act1Ref`, `act2Ref`, `act3Ref` directly onto the outer Act `div` elements (`col-start-1 row-start-1`) inside `HeroStoryActs.tsx` and keep initial `opacity: 0, visibility: hidden, pointerEvents: none` on Acts 2 & 3.
