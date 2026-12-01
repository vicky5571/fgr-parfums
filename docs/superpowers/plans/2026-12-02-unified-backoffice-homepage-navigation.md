# Implementation Plan: Unified Backoffice `HOMEPAGE` Tab Navigation

- **Date:** 2026-12-02
- **Status:** Completed & Verified
- **ADR:** [ADR-0057](../../adr/0057-unified-backoffice-homepage-navigation.md)
- **Spec:** [2026-12-02-unified-backoffice-homepage-navigation-design.md](../specs/2026-12-02-unified-backoffice-homepage-navigation-design.md)
- **Handover:** [handover-unified-backoffice-homepage-navigation.md](handover-unified-backoffice-homepage-navigation.md)
- **Plans Directory:** [README.md](README.md)

---

## 1. Exact File & Module Manifest (`<= 250` LOC Invariant)

| File Path | Action | Responsibility | Current -> Target LOC |
| :--- | :--- | :--- | :--- |
| [src/lib/i18n/admin-types.ts](../../../src/lib/i18n/admin-types.ts) | Modify | Replace `header.tabs.{hero,highlights}` with `homepage`, add `header.homepageSubNav` | `175 -> ~178 LOC` |
| [src/lib/i18n/admin-catalog.ts](../../../src/lib/i18n/admin-catalog.ts) | Modify | Supply EN/ID values for `tabs.homepage` & `homepageSubNav.{hero,highlights,guide}` | `114 -> ~122 LOC` |
| [src/lib/i18n/admin-ops-types.ts](../../../src/lib/i18n/admin-ops-types.ts) & [admin-journal.ts](../../../src/lib/i18n/admin-journal.ts) | Modify | Remove deprecated `subNavAll`/`subNavGuide` keys | `151 -> ~149, 133 -> ~129 LOC` |
| [src/components/admin/AdminHeaderTabs.tsx](../../../src/components/admin/AdminHeaderTabs.tsx) | Modify | Consolidate `7 -> 6` top tabs; highlight `HOMEPAGE` on `/admin/hero`, `/admin/highlights`, `/admin/guide` | `49 -> ~46 LOC` |
| `src/components/admin/HomepageSubNav.tsx` | Create | Render secondary horizontal switcher (`Hero Narrative` · `Highlights` · `Olfactory Guide`) above `<AdminPageHeader />` | `New -> ~42 LOC` |
| `src/app/admin/guide/page.tsx` | Create | Mount moved Guide curation studio with `<AdminHeaderTabs />` + `<HomepageSubNav active="guide" />` | `New -> ~46 LOC` |
| [src/app/admin/journal/guide/page.tsx](../../../src/app/admin/journal/guide/page.tsx) | Replace | 5-line Next.js `redirect('/admin/guide')` for legacy bookmark continuity | `45 -> ~5 LOC` |
| [src/app/admin/hero/page.tsx](../../../src/app/admin/hero/page.tsx) & [src/app/admin/highlights/page.tsx](../../../src/app/admin/highlights/page.tsx) | Modify | Mount `<HomepageSubNav active="hero" />` and `<HomepageSubNav active="highlights" />` above `<AdminPageHeader />` | `34 -> ~36, 53 -> ~55 LOC` |
| [src/app/admin/journal/page.tsx](../../../src/app/admin/journal/page.tsx) & [JournalSubNav.tsx](../../../src/components/admin/journal/JournalSubNav.tsx) | Modify & Delete | Remove `<JournalSubNav />` from `/admin/journal` and delete obsolete `JournalSubNav.tsx` | `33 -> ~31 LOC; Delete 41 LOC` |
| [OlfactoryGuideSection.tsx](../../../src/components/home/OlfactoryGuideSection.tsx) & [JournalTable.tsx](../../../src/components/admin/journal/JournalTable.tsx) | Modify | Update quick-edit `href` & clickable badge `href` from `/admin/journal/guide` -> `/admin/guide` | `141 & 192 LOC` |
| [src/actions/guide.ts](../../../src/actions/guide.ts) & [src/actions/journal.ts](../../../src/actions/journal.ts) | Modify | Update `revalidatePath('/admin/journal/guide')` -> `revalidatePath('/admin/guide')` | `73 & 86 LOC` |
| [tests/guide.test.ts](../../../tests/guide.test.ts) & [tests/i18n.test.ts](../../../tests/i18n.test.ts) | Modify | Update tests for 6 tabs, `tabs.homepage`, `homepageSubNav`, `href="/admin/guide"`, & legacy redirect | `255 -> ~265, 110 -> ~115 LOC` |

---

## 2. Dependency-Ordered Phases & Verification Gates

### Phase 1 — i18n Contracts, 6-Tab Header & Shared `HomepageSubNav`
- [x] **Step 1.1:** Update `src/lib/i18n/admin-types.ts` (`AdminMessages['header']`) replacing `tabs.{hero,highlights}` with `homepage: string` and adding `homepageSubNav: { hero: string; highlights: string; guide: string; }`. Update EN/ID values inside `src/lib/i18n/admin-catalog.ts`.
- [x] **Step 1.2:** Remove deprecated `subNavAll` & `subNavGuide` from `src/lib/i18n/admin-ops-types.ts` and `src/lib/i18n/admin-journal.ts`.
- [x] **Step 1.3:** Consolidate `src/components/admin/AdminHeaderTabs.tsx` to **6** tabs (`catalog`, `notes`, `vessels`, `journal`, `homepage -> /admin/hero`, `users`) matching `pathname.startsWith('/admin/hero') || pathname.startsWith('/admin/highlights') || pathname.startsWith('/admin/guide')` on `homepage`.
- [x] **Step 1.4:** Create `src/components/admin/HomepageSubNav.tsx` (`active: 'hero' | 'highlights' | 'guide'`, underline navigation strip).
- **Phase 1 Gate:** Verify `src/components/admin/AdminHeaderTabs.tsx`, `HomepageSubNav.tsx`, and `src/lib/i18n/*` stay `< 250` LOC.

### Phase 2 — Route Relocation, Redirect, Journal Cleanup & Cross-Link Sync
- [x] **Step 2.1:** Create `src/app/admin/guide/page.tsx` mounting `<AdminHeaderTabs />`, `<HomepageSubNav active="guide" />`, `<AdminPageHeader section="journalGuide" />`, and `<Suspense><AdminOlfactoryGuideContent /></Suspense>`. Note relative import depth (`../../../` instead of `../../../../`).
- [x] **Step 2.2:** Replace `src/app/admin/journal/guide/page.tsx` with 5-line `redirect('/admin/guide')`.
- [x] **Step 2.3:** Mount `<HomepageSubNav active="hero" />` on `src/app/admin/hero/page.tsx` and `<HomepageSubNav active="highlights" />` on `src/app/admin/highlights/page.tsx` directly below `<AdminHeaderTabs />`.
- [x] **Step 2.4:** Remove `<JournalSubNav active="articles" />` + its import from `src/app/admin/journal/page.tsx` and delete `src/components/admin/journal/JournalSubNav.tsx`.
- [x] **Step 2.5:** Update `href="/admin/journal/guide"` -> `href="/admin/guide"` in `src/components/home/OlfactoryGuideSection.tsx` and `src/components/admin/journal/JournalTable.tsx`, and update `revalidatePath('/admin/journal/guide')` -> `revalidatePath('/admin/guide')` in `src/actions/guide.ts` & `src/actions/journal.ts`.
- **Phase 2 Gate:** Run `npx tsc --noEmit` (`0` errors) and verify zero lingering clickable links to `/admin/journal/guide`.

### Phase 3 — Verification Tests, Non-Negotiable Quality Gates & Docs Sync
- [x] **Step 3.1:** Update `tests/i18n.test.ts` (replace `tabs.hero` / `tabs.highlights` assertions with `tabs.homepage` & `homepageSubNav.{hero,highlights,guide}` EN/ID checks) and `tests/guide.test.ts` (assert `tabMatches.length === 6`, `href="/admin/guide"` on `OlfactoryGuideSection.tsx`, `HomepageSubNav` integration across Hero/Highlights/Guide, and `/admin/journal/guide` `redirect('/admin/guide')` contract).
- [x] **Step 3.2 (Mandatory Gates):** Run `npm run drift:check`, `npm test`, and `npm run build:check`.
- [x] **Step 3.3:** Update `docs/SESSION_STATE.md`, `CHANGELOG.md`, `ADR-0057`, Spec, Plan, and Handover statuses to Implemented & Verified.

---

## 3. Risks & Mitigations
- **Import Path Depth on Moved Page (`admin/journal/guide/page.tsx` -> `admin/guide/page.tsx`):** Moving one folder up reduces relative imports from `../../../../` to `../../../`. Verified at compile time via `npx tsc --noEmit` in Phase 2 Gate.
- **Type-Check Window Around `subNavAll` Removal:** Removing `subNavAll`/`subNavGuide` in Step 1.2 while `JournalSubNav.tsx` still imports them temporarily breaks TS until Step 2.4 deletes `JournalSubNav.tsx`. Execute Steps 1.2 & 2.4 cleanly in one atomic implementation batch before running `tsc`.
- **Competing Pill Clutter:** Placing `HomepageSubNav` immediately below `AdminHeaderTabs` with a horizontal bottom-border tab bar preserves clean separation from inner `Act 01..03` and `Slot 01..04` workspace pills.
