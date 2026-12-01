# Implementation Plan: Homepage Olfactory Guide Curation & Bilingual Settings

- **Date:** 2026-12-02
- **Status:** Completed & Verified
- **ADR:** [ADR-0056](../../adr/0056-olfactory-guide-admin-curation-and-settings.md)
- **Spec:** [2026-12-02-olfactory-guide-admin-curation-design.md](../specs/2026-12-02-olfactory-guide-admin-curation-design.md)
- **Handover:** [handover-olfactory-guide-admin-curation.md](handover-olfactory-guide-admin-curation.md)
- **Plans Directory:** [README.md](README.md)

---

## 1. Exact File & Module Manifest (`<= 250` LOC Invariant)

| File Path | Action | Responsibility | Current -> Target LOC |
| :--- | :--- | :--- | :--- |
| `supabase/migrations/20261202000001_create_olfactory_guide_settings.sql` | Create | Create singleton `public.olfactory_guide_settings` (`id = 1`), 3 FK indexes (`ON DELETE SET NULL`), trigger, hardened RLS, slug-resolved seed | `New SQL` |
| [supabase/dashboard-bootstrap.sql](../../../supabase/dashboard-bootstrap.sql) & [supabase/seed.sql](../../../supabase/seed.sql) | Modify | Sync idempotent `public.olfactory_guide_settings` DDL, policies, grants/revokes, & initial seed row | `769 & 304 -> Sync` |
| `src/types/guide.ts` | Create | Define `OLFACTORY_GUIDE_SLOT_NUMBERS`, `OlfactoryGuideSlotNumber`, `OlfactoryGuideLocaleCopy`, `OlfactoryGuideConfig`, `OlfactoryGuideUpdateInput`, `OlfactoryGuideSaveResult`, `OlfactoryGuideTranslateInput`, `OlfactoryGuideTranslateResult`, `OlfactoryGuideLoadResult` | `New -> ~55 LOC` |
| [src/types/index.ts](../../../src/types/index.ts) | Modify | Re-export `OLFACTORY_GUIDE_SLOT_NUMBERS` & guide interfaces cleanly | `236 -> ~246 LOC` |
| `src/lib/guide-validation.ts` & `src/lib/guide-translate.ts` | Create | Field limits, `normalizeOlfactoryGuideInput` (uniqueness, `sanitizeHeroHref` reuse, UUID validation), DB row mapping, MyMemory translation via `mymemory-translate.ts` | `New -> ~135 & ~45 LOC` |
| `src/lib/guide-defaults.ts`, `src/lib/guide-resolver.ts`, `src/lib/guide-data.ts` | Create | Client-safe seed defaults matching `HOME_DICTIONARY`, pure `resolveGuideShowcaseArticles` (`Option A`), `resolveGuideCopy`, `buildGuideSlotBadgeMap`, `remapFallbackGuideSlotsToEntities`, plus Supabase/memory CRUD & `PGRST205`/`42P01` handling | `New -> ~60, ~75 & ~135 LOC` |
| [src/lib/storefront-cache.ts](../../../src/lib/storefront-cache.ts), `src/actions/guide.ts`, [src/actions/journal.ts](../../../src/actions/journal.ts) | Create & Modify | Cached reader `getCachedOlfactoryGuideConfig()` (`cacheTag('olfactory-guide')`), server actions (`saveOlfactoryGuideAction` with `Published`-only check, `translateGuideCopyAction`), plus `updateTag('olfactory-guide')` inside `journal.ts` | `63 -> ~70, New ~65, 84 -> ~86 LOC` |
| `src/lib/i18n/admin-pages.ts` *(Create)* & [src/lib/i18n/admin-catalog.ts](../../../src/lib/i18n/admin-catalog.ts) | Split & Modify | Extract `pages` out of `admin-catalog.ts` (`233` LOC ceiling) into `admin-pages.ts` and add `journalGuide` page spec cleanly | `New ~110, 233 -> ~135 LOC` |
| `src/lib/i18n/admin-guide.ts` *(Create)* & `admin-types.ts`, `admin-ops-types.ts`, `admin-journal.ts`, `admin.ts`, `home.ts` | Create & Modify | EN/ID copy for `/admin/journal/guide` editor, sub-nav links, `JournalTable` slot badges & delete warning, and `t.home.guide.editSectionAria` | `<= 185 LOC each` |
| [src/app/(storefront)/page.tsx](../../../src/app/(storefront)/page.tsx) & [OlfactoryGuideSection.tsx](../../../src/components/home/OlfactoryGuideSection.tsx) | Modify | Fetch `[getCachedLiveArticles(), getCachedOlfactoryGuideConfig()]` in `HomeEditorialSections`, render dynamic EN/ID intro copy & `ctaHref`, `hideQuickEdit` option, & `<AdminQuickEditButton variant="section" tone="surface" />` | `71 -> ~76 & 111 -> ~125 LOC` |
| `src/components/admin/journal/JournalSubNav.tsx`, [src/app/admin/journal/page.tsx](../../../src/app/admin/journal/page.tsx), [JournalTable.tsx](../../../src/components/admin/journal/JournalTable.tsx) | Create & Modify | Sub-navigation pill bar (`All Articles` / `Homepage Guide 01–03`), load guide slot badge map in `/admin/journal`, render clickable `Guide 01..03` / `Draft` badges & deletion warning | `New ~35, 22 -> ~42, 172 -> ~200 LOC` |
| `src/app/admin/journal/guide/page.tsx` & `src/components/admin/journal/{OlfactoryGuideEditorClient,GuideIntroFieldsPanel,GuideSlotsPanel}.tsx` | Create | Dedicated curation sub-route UI (`< 210` LOC per file) reusing `<OlfactoryGuideSection hideQuickEdit />` inside live preview panel | `~50, ~195, ~145, ~140 LOC` |
| `tests/guide.test.ts`, [tests/journal.test.ts](../../../tests/journal.test.ts), [tests/i18n.test.ts](../../../tests/i18n.test.ts) | Create & Modify | Automated tests covering validation, duplicate/draft guards, `Option A` 0–3 visibility, `PGRST205` fallback & remap, MyMemory handling, SSR HTML contract, & i18n parity | `~260 LOC` |

## 2. Dependency-Ordered Phases & Verification Gates

### Phase 1 — Database Schema, Seed & Modular SSOT Types (*Foundation*)
- [x] **Step 1.1:** Create `supabase/migrations/20261202000001_create_olfactory_guide_settings.sql` defining `public.olfactory_guide_settings` (`id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1)`), EN/ID intro columns, `cta_href`, 3 nullable FK columns (`slot_1_article_id`, `slot_2_article_id`, `slot_3_article_id` `REFERENCES public.journal_articles(id) ON DELETE SET NULL`), FK B-tree indexes, `update_updated_at_column()` trigger, hardened RLS (`SELECT` public; `INSERT`/`UPDATE` `app_metadata.role IN ('admin', 'superadmin')`), grants/revokes, and idempotent seed row populated from `HOME_DICTIONARY.{en,id}.guide` + slug lookups (`memilih-edp-vs-extrait`, `arsitektur-piramida-wewangian`, `seni-ritual-aplikasi-parfum`).
- [x] **Step 1.2:** Sync identical DDL, indexes, trigger, RLS, REVOKE/GRANT lists, and seed `INSERT ... ON CONFLICT (id) DO NOTHING` into `supabase/dashboard-bootstrap.sql` and seed rows into `supabase/seed.sql`.
- [x] **Step 1.3:** Create `src/types/guide.ts` and add thin re-exports in `src/types/index.ts` (keeping `src/types/index.ts < 250` LOC).
- **Phase 1 Gate:** Run `wc -l src/types/index.ts src/types/guide.ts` (`< 250` LOC) and `npx tsc --noEmit`.

### Phase 2 — Domain Logic, MyMemory Translation, Data Loader & Cache Invalidation (*Backend & Pure Helpers*)
- [x] **Step 2.1:** Create `src/lib/guide-validation.ts` (`GUIDE_FIELD_LIMITS`, `normalizeOlfactoryGuideInput` reusing `sanitizeHeroHref`, duplicate-slot rejection, `isValidUuid` check, `mapDbRowToOlfactoryGuide`) and `src/lib/guide-translate.ts` (`translateGuideCopyWithMyMemory` reusing `translateSegmentWithMyMemory`).
- [x] **Step 2.2:** Create `src/lib/guide-defaults.ts` (client-safe seed defaults from `HOME_DICTIONARY.{en,id}.guide` + `DEFAULT_GUIDE_SEED_SLUGS`), `src/lib/guide-resolver.ts` (`resolveGuideShowcaseArticles`, `resolveGuideCopy`, `buildGuideSlotBadgeMap`, `remapFallbackGuideSlotsToEntities`), and `src/lib/guide-data.ts` (`loadOlfactoryGuideWithMeta`, `getOlfactoryGuideWithStatus`, `saveOlfactoryGuideInDatabase`, `PGRST205`/`42P01` handling + memory store).
- [x] **Step 2.3:** Add `getCachedOlfactoryGuideConfig()` (`'use cache'`, `cacheTag('olfactory-guide')`) to `src/lib/storefront-cache.ts`; create `src/actions/guide.ts` (`saveOlfactoryGuideAction` enforcing `resolveBackofficeActor()` + `Published`-only check for non-null slots + `updateTag('olfactory-guide')`, `translateGuideCopyAction`); update `revalidateAllJournalPaths()` in `src/actions/journal.ts` to call `updateTag('olfactory-guide')` & `revalidatePath('/admin/journal/guide')`.
- **Phase 2 Gate:** Run `npx tsc --noEmit` and check LOC counts across new `src/lib/guide-*.ts` & `src/actions/guide.ts`.

### Phase 3 — i18n Modularization & Storefront Integration (*Public Homepage `/`*)
- [x] **Step 3.1:** Split `pages` dictionary slice from `src/lib/i18n/admin-catalog.ts` (`233` LOC) into `src/lib/i18n/admin-pages.ts` and spread back into `ADMIN_CORE_DICTIONARY` before adding `journalGuide` page titles/subtitles (`admin-types.ts` + `admin-pages.ts`).
- [x] **Step 3.2:** Create `src/lib/i18n/admin-guide.ts` (wire into `admin-ops-types.ts` and `admin.ts`), add `journalSubNav` & `guideBadge` / `guideDraftBadge` / `deleteConfirmWithGuide` to `src/lib/i18n/admin-journal.ts`, and add `editSectionAria` inside `t.home.guide` (`src/lib/i18n/home.ts`).
- [x] **Step 3.3:** Update `HomeEditorialSections` in `src/app/(storefront)/page.tsx` to load `[getCachedLiveArticles(), getCachedOlfactoryGuideConfig()]` in parallel and pass resolved `articles` + `config` into `OlfactoryGuideSection.tsx`.
- [x] **Step 3.4:** Update `OlfactoryGuideSection.tsx` to accept optional `config?: OlfactoryGuideConfig` and `hideQuickEdit?: boolean`, resolve `guideCopy = config ? resolveGuideCopy(config, language) : t.home.guide`, bind `href={config?.ctaHref || '/journal'}`, return `null` on `0` articles, and render `<AdminQuickEditButton href="/admin/journal/guide" ariaLabel={t.home.guide.editSectionAria} variant="section" tone="surface" />`.
- **Phase 3 Gate:** Run `npx tsc --noEmit` and confirm `wc -l src/lib/i18n/*.ts src/components/home/OlfactoryGuideSection.tsx` (`< 250` LOC each).

### Phase 4 — Backoffice Sub-Route `/admin/journal/guide` & `JournalTable` Awareness (*Admin UX*)
- [x] **Step 4.1:** Create `src/components/admin/journal/JournalSubNav.tsx` (`All Articles` <-> `Homepage Guide 01–03`). Update `src/app/admin/journal/page.tsx` to render `<JournalSubNav active="articles" />`, load `[articles, guideMeta]`, and pass `guideSlots={buildGuideSlotBadgeMap(effectiveConfig)}` into `<JournalTable />`.
- [x] **Step 4.2:** Update `src/components/admin/journal/JournalTable.tsx` to show `Guide 01..03` pill badges (and `Hidden (Draft)` warning styling if `!isPub`), plus append guide-slot warning to delete confirmation prompt when `guideSlot` is set.
- [x] **Step 4.3:** Create `src/app/admin/journal/guide/page.tsx` (`<Suspense>` server loader with `remapFallbackGuideSlotsToEntities` when `fromFallback`) + modular client components: `OlfactoryGuideEditorClient.tsx`, `GuideIntroFieldsPanel.tsx`, `GuideSlotsPanel.tsx`, reusing `<OlfactoryGuideSection articles={previewArticles} config={draftConfig} hideQuickEdit />` as the Live Homepage Preview.
- **Phase 4 Gate:** Run `npx tsc --noEmit` and verify every admin component is `< 250` LOC.

### Phase 5 — Verification Tests, Non-Negotiable Quality Gates & Docs Sync
- [x] **Step 5.1:** Create `tests/guide.test.ts` testing: input normalization, `ctaHref` sanitization via `sanitizeHeroHref`, duplicate-slot rejection, `UUID` check, `resolveGuideShowcaseArticles` `Option A` (`0`, `1`, `2`, `3` published slots, draft skipping without backfill, `fromFallback` algorithmic behavior), `buildGuideSlotBadgeMap`, `remapFallbackGuideSlotsToEntities`, MyMemory translate mocks, and SSR/component invariants for `OlfactoryGuideSection` (`hideQuickEdit` / `0` articles). Update `tests/i18n.test.ts`.
- [x] **Step 5.2 (Mandatory Gates):** Execute `npm run drift:check`, `npm test`, and `npm run build:check` (`/` remains `○` Static, `/admin/journal/guide` builds cleanly as `◐` Dynamic).
- [x] **Step 5.3:** Update `docs/SESSION_STATE.md`, `CHANGELOG.md`, `ADR-0056` status (`Accepted & Implemented`), Spec status, Plan checkboxes, and Handover status; notify operator to run `supabase/migrations/20261202000001_create_olfactory_guide_settings.sql` in Supabase SQL Editor.

---

## 3. Risks & Mitigations
- **LOC Ceiling Breach in `admin-catalog.ts` (`233` LOC) or `types/index.ts` (`236` LOC):** Addressed proactively in Phase 1 (`src/types/guide.ts`) and Phase 3 (`src/lib/i18n/admin-pages.ts`) before inserting new symbols/keys.
- **Pre-Migration SQL Timing Gap (`PGRST205` / `42P01`):** Handled in Phase 2 (`loadOlfactoryGuideWithMeta` + `saveOlfactoryGuideInDatabase`) so `/` falls back seamlessly and `/admin/journal/guide` guides the operator to execute the migration SQL.
- **Draft Unpublish Race Without Data Loss:** Keeping slot FKs in DB on Draft toggle while filtering them in `resolveGuideShowcaseArticles` and flagging them with `Hidden (Draft)` badges prevents accidental curation loss and stale homepage links.
