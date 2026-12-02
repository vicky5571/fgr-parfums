# Implementation Plan: Editorial Teasers Curation & Bilingual Settings (`/admin/teasers`)

- **Date:** 2026-12-02
- **Status:** Completed & Verified
- **ADR:** [ADR-0058](../../adr/0058-editorial-teasers-admin-curation-and-settings.md)
- **Spec:** [2026-12-02-editorial-teasers-admin-curation-design.md](../specs/2026-12-02-editorial-teasers-admin-curation-design.md)
- **Handover:** [handover-editorial-teasers-admin-curation.md](handover-editorial-teasers-admin-curation.md)
- **Plans Directory:** [README.md](README.md)

---

## 1. Exact File & Module Manifest (`<= 250` LOC Invariant)

| File Path | Action | Responsibility | Current -> Target LOC |
| :--- | :--- | :--- | :--- |
| `supabase/migrations/20261202000002_create_editorial_teasers_settings.sql` | Create | Create singleton `public.editorial_teasers_settings` (`id = 1`), `featured_article_id` FK (`ON DELETE SET NULL`) + B-tree index, trigger, hardened RLS, grants, & seed matching `HOME_DICTIONARY.{en,id}.teasers` | `New SQL` |
| [supabase/dashboard-bootstrap.sql](../../../supabase/dashboard-bootstrap.sql) & [supabase/seed.sql](../../../supabase/seed.sql) | Modify | Sync DDL, indexes, trigger, RLS, grants/revokes, & initial seed row | `838 & 326 -> Sync` |
| `src/types/teasers.ts` | Create | Define `EditorialTeaserSectionSide`, `EditorialTeaserJournalLocaleCopy`, `EditorialTeaserBespokeLocaleCopy`, `EditorialTeasersLocaleCopy`, `EditorialTeasersConfig`, `EditorialTeasersUpdateInput`, `EditorialTeasersSaveResult`, `EditorialTeasersTranslateInput`, `EditorialTeasersTranslateResult`, `EditorialTeasersLoadResult` | `New -> 58 LOC` |
| [src/types/index.ts](../../../src/types/index.ts) | Modify | Compact multi-line `highlight.ts`/`guide.ts` re-exports onto single lines & export all `teasers.ts` types | `248 -> ~234 LOC` |
| `src/lib/teasers-validation.ts` & `src/lib/teasers-translate.ts` | Create | Limits (`40`/`90`/`280`/`40`), `sanitizeHeroHref` reuse for both CTA routes, `isValidUuid` check, DB row mapper, MyMemory translation via `mymemory-translate.ts` | `New -> ~130 & ~55 LOC` |
| `src/lib/teasers-defaults.ts`, `src/lib/teasers-resolver.ts`, `src/lib/teasers-data.ts` | Create | Client-safe defaults matching `HOME_DICTIONARY`, pure `resolveTeaserJournalArticle` (`Auto Latest` vs `Pinned Published` vs `Draft` safe fallback) & `resolveTeasersCopy`, dual-mode CRUD + `PGRST205`/`42P01` detection | `New -> ~65, ~60 & ~135 LOC` |
| [src/lib/storefront-cache.ts](../../../src/lib/storefront-cache.ts), `src/actions/teasers.ts`, [src/actions/journal.ts](../../../src/actions/journal.ts) | Create & Modify | Cached reader `getCachedEditorialTeasersConfig()` (`cacheTag('editorial-teasers')`), actions (`saveEditorialTeasersAction`, `translateTeasersCopyAction`), plus `updateTag('editorial-teasers')` & `revalidatePath('/admin/teasers')` inside `journal.ts` | `71 -> ~78, New ~65, 86 -> ~88 LOC` |
| `src/lib/i18n/admin-teasers.ts` *(Create)* & `admin-{types,catalog,pages,ops-types,journal}.ts`, `admin.ts`, `home.ts` | Create & Modify | Add `homepageSubNav.teasers`, `pages.editorialTeasers`, teaser studio copy, `JournalTable` teaser badges/warnings, & `home.teasers.editSectionAria` | `<= 195 LOC each` |
| [AdminHeaderTabs.tsx](../../../src/components/admin/AdminHeaderTabs.tsx) & [HomepageSubNav.tsx](../../../src/components/admin/HomepageSubNav.tsx) | Modify | Highlight `HOMEPAGE` when `pathname.startsWith('/admin/teasers')` & mount 4th tab `Editorial Teasers` -> `/admin/teasers` | `50 -> ~51 & 45 -> ~47 LOC` |
| [src/app/(storefront)/page.tsx](../../../src/app/(storefront)/page.tsx) & [EditorialTeasers.tsx](../../../src/components/home/EditorialTeasers.tsx) | Modify | Load `getCachedEditorialTeasersConfig()` in `HomeEditorialSections`; wire dynamic copy, `journalHref`/`bespokeHref`, `hideQuickEdit`, & `<AdminQuickEditButton variant="section" tone="surface" />` | `79 -> ~88 & 83 -> ~110 LOC` |
| [src/app/admin/journal/page.tsx](../../../src/app/admin/journal/page.tsx) & [JournalTable.tsx](../../../src/components/admin/journal/JournalTable.tsx) | Modify | Pass optional `pinnedTeaserArticleId` to render read-only `Teaser` / `Hidden (Draft)` badge pill & delete warning without affecting `Guide 01..03` badges | `31 -> ~38 & 192 -> ~215 LOC` |
| `src/app/admin/teasers/page.tsx` & `src/components/admin/teasers/{EditorialTeasersEditorClient,TeasersColumnsForm,TeasersSectionFields}.tsx` | Create | Modular `/admin/teasers` studio (`lg:grid-cols-2` Left/Right split, `ID` then `EN` groups, card-local MyMemory translate/undo, Live EN/ID Preview) | `~45, 247, 228, 184 LOC` |
| `tests/teasers.test.ts` *(Create)*, [tests/i18n.test.ts](../../../tests/i18n.test.ts), [tests/guide.test.ts](../../../tests/guide.test.ts) | Create & Modify | Unit, fallback, section-scoped MyMemory, structural Left/Right + `['id', 'en']` checks, & non-interference (`OlfactoryGuideSection` & `AdminQuickEditButton` untouched) | `~235 LOC` |

---

## 2. Dependency-Ordered Phases & Verification Gates

### Phase 1 — Database Schema, Seed Sync & Compact SSOT Types (*Foundation*)
- [x] **Step 1.1:** Create `supabase/migrations/20261202000002_create_editorial_teasers_settings.sql` creating `public.editorial_teasers_settings` (`id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1)`), nullable `featured_article_id UUID REFERENCES public.journal_articles(id) ON DELETE SET NULL`, `idx_editorial_teasers_settings_article_id`, trigger `update_updated_at_column()`, public read RLS + `admin`/`superadmin` insert/update RLS, grants/revokes, and initial seed (`featured_article_id = NULL`, exact EN/ID strings copied from `HOME_DICTIONARY.{en,id}.teasers`).
- [x] **Step 1.2:** Sync identical DDL, index, trigger, RLS, REVOKE/GRANT lines, and `INSERT ... ON CONFLICT (id) DO NOTHING` into `supabase/dashboard-bootstrap.sql` & `supabase/seed.sql`.
- [x] **Step 1.3:** Compact multi-line `highlight.ts`/`guide.ts` re-exports in `src/types/index.ts` (`248 -> ~234` LOC), create `src/types/teasers.ts`, and re-export all teaser types from `src/types/index.ts` (`<= 240` LOC).
- **Phase 1 Gate:** Run `wc -l src/types/index.ts src/types/teasers.ts` (`<= 250` LOC) and `npx tsc --noEmit`.

### Phase 2 — Validation, Translation, Resolver, Data Layer & Cache Sync (*Backend & Pure Logic*)
- [x] **Step 2.1:** Create `src/lib/teasers-validation.ts` (`TEASER_FIELD_LIMITS`, `normalizeEditorialTeasersInput` reusing `sanitizeHeroHref` + `isValidUuid`, `mapDbRowToEditorialTeasers`) and `src/lib/teasers-translate.ts` (`translateTeasersCopyWithMyMemory` reusing `translateSegmentWithMyMemory`).
- [x] **Step 2.2:** Create `src/lib/teasers-defaults.ts`, `src/lib/teasers-resolver.ts` (`resolveTeaserJournalArticle`, `resolveTeasersCopy`), and `src/lib/teasers-data.ts` (`loadEditorialTeasersWithMeta`, `getEditorialTeasersWithStatus`, `saveEditorialTeasersInDatabase`, `PGRST205`/`42P01` detection).
- [x] **Step 2.3:** Add `getCachedEditorialTeasersConfig()` (`'use cache'`, `cacheTag('editorial-teasers')`) in `src/lib/storefront-cache.ts`; create `src/actions/teasers.ts` (`saveEditorialTeasersAction` with `Published`-only check on explicit pin + `updateTag('editorial-teasers')`, `translateTeasersCopyAction`); add `updateTag('editorial-teasers')` & `revalidatePath('/admin/teasers')` inside `src/actions/journal.ts`.
- **Phase 2 Gate:** Run `npx tsc --noEmit` and check LOC counts (`<= 250`).

### Phase 3 — i18n, Navigation Extensions & Scoped Storefront `EditorialTeasers` (*Public `/`*)
- [x] **Step 3.1:** Add `homepageSubNav.teasers` (`admin-types.ts`, `admin-catalog.ts`), `pages.editorialTeasers` (`admin-pages.ts`), `admin-teasers.ts` -> `ops.teasers` (`admin-ops-types.ts`, `admin.ts`), `journal` teaser badges/warnings (`admin-journal.ts`), and `home.teasers.editSectionAria` (`home.ts`).
- [x] **Step 3.2:** Include `pathname.startsWith('/admin/teasers')` inside `isHomepage` (`AdminHeaderTabs.tsx`) and add 4th item `Editorial Teasers` -> `/admin/teasers` inside `HomepageSubNav.tsx`.
- [x] **Step 3.3:** Update `HomeEditorialSections` (`src/app/(storefront)/page.tsx`) to await `getCachedEditorialTeasersConfig()` alongside existing queries, resolve `featuredTeaserArticle = resolveTeaserJournalArticle(...)`, and update `EditorialTeasers.tsx` with dynamic copy/routes, `hideQuickEdit`, and `<AdminQuickEditButton href="/admin/teasers" variant="section" tone="surface" />`. Keep `OlfactoryGuideSection.tsx` & `AdminQuickEditButton.tsx` 100% untouched.
- **Phase 3 Gate:** Run `npx tsc --noEmit` and confirm zero edits to `OlfactoryGuideSection.tsx` & `AdminQuickEditButton.tsx`.

### Phase 4 — Backoffice Studio `/admin/teasers` & `JournalTable` Teaser Badge (*Admin UX*)
- [x] **Step 4.1:** Load `getEditorialTeasersWithStatus()` inside `/admin/journal/page.tsx` and pass `pinnedTeaserArticleId` into `JournalTable.tsx` to display clickable `Teaser` / `Hidden (Draft)` pill & delete warning without touching `Guide 01..03` badges.
- [x] **Step 4.2:** Create `src/app/admin/teasers/page.tsx` (`<AdminHeaderTabs />`, `<HomepageSubNav active="teasers" />`, `<AdminPageHeader section="editorialTeasers" />`, `<Suspense>`) + modular client components (`EditorialTeasersEditorClient.tsx`, `TeasersColumnsForm.tsx`, `TeasersSectionFields.tsx`) organizing fields by Left Card (`Olfactory Journal`) vs Right Card (`Bespoke Perfumery`), stacking `ID` before `EN`, isolating Auto-Translate/Undo per card, and reusing `<EditorialTeasers hideQuickEdit />` in Live EN/ID Preview.
- **Phase 4 Gate:** Run `npx tsc --noEmit` and verify all components stay `< 250` LOC.

### Phase 5 — Verification Tests, Non-Negotiable Quality Gates & Docs Sync
- [x] **Step 5.1:** Create `tests/teasers.test.ts` (validation limits, internal route sanitization, `Auto Latest` vs `Pinned Published` vs `Draft` fallback, MyMemory translate + 429 guard, structural checks proving `OlfactoryGuideSection.tsx` & `AdminQuickEditButton.tsx` untouched) and extend `tests/i18n.test.ts`.
- [x] **Step 5.2 (Mandatory Gates):** Execute `npm run drift:check`, `npm test`, and `npm run build:check` (`/` remains `○` Static, `/admin/teasers` builds cleanly as `◐` Dynamic).
- [x] **Step 5.3:** Update `docs/SESSION_STATE.md`, `CHANGELOG.md`, `ADR-0058`, Spec, Plan, & Handover statuses; remind operator to run `20261202000002_create_editorial_teasers_settings.sql` in Supabase Studio.

---

## 3. Risks & Mitigations
- **`src/types/index.ts` at `248/250` LOC:** Compacting existing multi-line type re-exports in Phase 1 reclaims ~16 lines so `drift:check` never trips `LOC_EXCEEDED`.
- **Pre-Migration SQL Timing (`PGRST205` / `42P01`):** Phase 2 fallback keeps `/` & `/admin/teasers` functional before running SQL migration, surfacing a clear setup alert in `/admin/teasers`.
- **Olfactory Guide Isolation:** Separate table, cache tag, server action, & sub-route ensure zero side effects on `OlfactoryGuideSection` or `/admin/guide`.
