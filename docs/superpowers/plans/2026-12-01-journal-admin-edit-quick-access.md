# Implementation Plan: Journal Quick-Edit Admin Button & Shared Polymorphic Primitive

- **Date:** 2026-12-01
- **Status:** Ready for Execution (`Checkpoint 3` Approved — Planning-Only Session)
- **ADR:** [ADR-0053](../../adr/0053-journal-admin-edit-quick-access.md)
- **Spec:** [2026-12-01-journal-admin-edit-quick-access-design.md](../specs/2026-12-01-journal-admin-edit-quick-access-design.md)
- **Handover:** [handover-journal-admin-edit-quick-access.md](handover-journal-admin-edit-quick-access.md)
- **Plans Directory:** [README.md](README.md)

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. Exact File & Module Manifest (< 250 LOC Invariant)

| File Path | Action | Responsibility | Current -> Target LOC |
| :--- | :--- | :--- | :--- |
| `src/components/common/AdminQuickEditButton.tsx` | Create | Polymorphic admin-only Pencil link (`detail` \| `section` \| `card`) consuming singleton `useIsBackofficeUser()` | `New -> ~56 LOC` |
| [src/components/product/AdminProductEditButton.tsx](../../../src/components/product/AdminProductEditButton.tsx) | Modify | Thin product adapter delegating to `AdminQuickEditButton` with `editProductAria` | `56 -> ~20 LOC` |
| [src/lib/i18n/journal-cart.ts](../../../src/lib/i18n/journal-cart.ts) | Modify | Add `editArticleAria: (title: string) => string` in `en` and `id` dictionaries | `162 -> ~166 LOC` |
| [src/components/journal/JournalArticleClient.tsx](../../../src/components/journal/JournalArticleClient.tsx) | Modify | Mount `<AdminQuickEditButton variant="section" />` aligned right beside `<h1>` | `127 -> ~136 LOC` |
| [src/components/journal/JournalFeedClient.tsx](../../../src/components/journal/JournalFeedClient.tsx) | Modify | Convert Featured & Archive rows to `<article>` + stretched title `<Link>` (`after:z-10`) + `<AdminQuickEditButton variant="card" />` (`z-20`) | `142 -> ~164 LOC` |
| [tests/product-edit-button.test.ts](../../../tests/product-edit-button.test.ts) | Modify | Update shared primitive/adapter assertions + add SSR & DOM contract tests for `/journal` & `/journal/[slug]` | `59 -> ~105 LOC` |

## 2. Dependency-Ordered Phases & Verification Gates

### Phase 1 — Shared Quick-Edit Primitive, Product Adapter & Journal i18n
- [x] **Step 1.1:** Create [`src/components/common/AdminQuickEditButton.tsx`](../../../src/components/common/AdminQuickEditButton.tsx) exporting `AdminQuickEditButton({ href, ariaLabel, variant = 'detail' })` using a variant lookup map (`'detail' | 'section' | 'card'`), `useIsBackofficeUser()`, `.touch-target`, Atelier tokens, and inline Pencil SVG.
- [x] **Step 1.2:** Refactor [`src/components/product/AdminProductEditButton.tsx`](../../../src/components/product/AdminProductEditButton.tsx) into a thin adapter delegating to `AdminQuickEditButton` (keeps `/products/[slug]` and `/catalog` callers unchanged).
- [x] **Step 1.3:** Add `editArticleAria: (title: string) => string` to [`src/lib/i18n/journal-cart.ts`](../../../src/lib/i18n/journal-cart.ts) (`en` and `id`).
- **Phase 1 Gate:** Verify TypeScript compiles cleanly with `npx tsc --noEmit` and confirm `wc -l src/components/common/AdminQuickEditButton.tsx src/components/product/AdminProductEditButton.tsx src/lib/i18n/journal-cart.ts` are each `< 250` LOC.

### Phase 2 — Journal Detail & Feed Stretched-Link Integration
- [x] **Step 2.1:** Update [`src/components/journal/JournalArticleClient.tsx`](../../../src/components/journal/JournalArticleClient.tsx) `<header>` so `<h1>` (`min-w-0 font-serif type-section-display leading-[1.1]`) and `<AdminQuickEditButton variant="section" />` sit inside `<div className="flex items-start justify-between gap-4">`.
- [x] **Step 2.2:** Convert both Featured Essay and Archive List cards in [`src/components/journal/JournalFeedClient.tsx`](../../../src/components/journal/JournalFeedClient.tsx) from outer `<Link>` elements into `<article className="group relative ...">` containers with `<Link className="after:content-[''] after:absolute after:inset-0 after:z-10 ...">` inside `<h2>`/`<h3>`, `relative z-[1]` on cover images & secondary typography, non-positioned text column containers (`lg:col-span-5` / `sm:col-span-8`), and `<AdminQuickEditButton variant="card" />` at `z-20`.
- **Phase 2 Gate:** Run `npx tsc --noEmit` and confirm `JournalArticleClient.tsx` + `JournalFeedClient.tsx` stay `< 250` LOC.

### Phase 3 — Contract Tests, Final Gates & Docs Sync
- [x] **Step 3.1:** Update [`tests/product-edit-button.test.ts`](../../../tests/product-edit-button.test.ts) so shared primitive assertions inspect `AdminQuickEditButton.tsx` + delegation from `AdminProductEditButton.tsx`, and add bilingual `editArticleAria`, SSR `data-admin="false"`, `JournalArticleClient`, and `JournalFeedClient` stretched-link / zero nested `<a>` assertions.
- [x] **Step 3.2:** Run targeted suite `node --experimental-strip-types --test tests/product-edit-button.test.ts` (expect `pass`, `0` failures).
- [x] **Step 3.3:** Update `docs/SESSION_STATE.md` and `CHANGELOG.md` marking `ADR-0053` implemented.
- [x] **Step 3.4 (Non-Negotiable Verification Gates):** Run `npm run drift:check`, `npm test`, and `npm run build:check` — verify `0` failures and `/journal`, `/journal/[slug]`, `/catalog`, `/products/[slug]` remain `○` Static.

## 3. Risks & Mitigations
- **Phase 1 Test Breakage Window:** Updating `AdminProductEditButton.tsx` in Phase 1 moves `<a target="_blank">` & SVG attributes into `AdminQuickEditButton.tsx`, causing existing assertions in `tests/product-edit-button.test.ts` to fail until Step 3.1 runs. *Mitigation:* Update the test assertion target immediately in Phase 3 (or right alongside Step 1.2) and verify `node --experimental-strip-types --test tests/product-edit-button.test.ts`.
- **Stretched-Link Positioning Trap in `JournalFeedClient`:** Adding `relative` to `lg:col-span-5` or `sm:col-span-8` would trap the `::after` overlay to only the right column, breaking clickability on cover images. *Mitigation:* Handover explicitly forbids positioning on column wrappers; add a static contract assertion in `tests/product-edit-button.test.ts` verifying outer `<article className="group relative ...">` and `</Link></h2>` / `</Link></h3>` strictly precede `<AdminQuickEditButton`.
- **Optical Vertical Misalignment on `.type-section-display`:** `variant="section"` uses `mt-0.5 sm:mt-1.5 lg:mt-2.5` matched to `leading-[1.1]` rather than `ProductDetailHeader`'s larger `.type-page-display` offsets. *Mitigation:* Visual verification by user on `/journal/seni-ritual-aplikasi-parfum` after implementation.
