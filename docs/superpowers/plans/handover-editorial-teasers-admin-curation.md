# Handover: Editorial Teasers Curation & Bilingual Settings (`/admin/teasers`)

- **Status:** Executed & Verified (`ADR-0058` Complete)
- **Date:** 2026-12-02
- **ADR:** [docs/adr/0058-editorial-teasers-admin-curation-and-settings.md](../../adr/0058-editorial-teasers-admin-curation-and-settings.md)
- **Spec:** [docs/superpowers/specs/2026-12-02-editorial-teasers-admin-curation-design.md](../specs/2026-12-02-editorial-teasers-admin-curation-design.md)
- **Plan:** [docs/superpowers/plans/2026-12-02-editorial-teasers-admin-curation.md](2026-12-02-editorial-teasers-admin-curation.md)
- **Refs:** ADR-0016, ADR-0041, ADR-0042, ADR-0043, ADR-0047, ADR-0051, ADR-0053, ADR-0055, ADR-0056, ADR-0057, ADR-0058

---

## 1. File Paths, Purpose & Explicit Do-Not-Touch List

### Target Files by Execution Order
1. `supabase/migrations/20261202000002_create_editorial_teasers_settings.sql` *(Create)* — Singleton `public.editorial_teasers_settings` (`id = 1`), `featured_article_id` FK (`ON DELETE SET NULL`) + B-tree index, trigger, hardened RLS, grants, & seed.
2. `supabase/dashboard-bootstrap.sql` & `supabase/seed.sql` *(Modify)* — Sync identical DDL, indexes, trigger, policies, grants/revokes, & initial seed row.
3. `src/types/teasers.ts` *(Create)* & `src/types/index.ts` *(Modify, `248 -> ~234` LOC)* — Modular Teasers contracts & compacted SSOT re-exports.
4. `src/lib/teasers-validation.ts`, `src/lib/teasers-translate.ts`, `src/lib/teasers-defaults.ts`, `src/lib/teasers-resolver.ts`, `src/lib/teasers-data.ts` *(Create)* — Validation (`sanitizeHeroHref` reuse), MyMemory translate, seed defaults, pure article/copy resolver, & dual-mode DB/memory CRUD (`PGRST205`/`42P01`).
5. `src/lib/storefront-cache.ts` *(Modify)*, `src/actions/teasers.ts` *(Create)*, `src/actions/journal.ts` *(Modify)* — Cached reader `getCachedEditorialTeasersConfig()` + actions + `updateTag('editorial-teasers')` invalidation.
6. `src/lib/i18n/admin-teasers.ts` *(Create)* + `admin-{types,catalog,pages,ops-types,journal}.ts`, `admin.ts`, `home.ts` *(Modify)* — EN/ID copy for `/admin/teasers`, 4th sub-nav tab, `JournalTable` teaser badges, & quick-edit ARIA label.
7. `src/components/admin/AdminHeaderTabs.tsx` & `src/components/admin/HomepageSubNav.tsx` *(Modify)* — Include `/admin/teasers` under `HOMEPAGE` tab & add 4th switcher tab.
8. `src/app/(storefront)/page.tsx` & `src/components/home/EditorialTeasers.tsx` *(Modify)* — Wire `getCachedEditorialTeasersConfig()`, dynamic EN/ID copy & routes, `hideQuickEdit`, & `<AdminQuickEditButton variant="section" tone="surface" />`.
9. `src/app/admin/journal/page.tsx` & `src/components/admin/journal/JournalTable.tsx` *(Modify)* — Surface read-only `Teaser` / `Hidden (Draft)` badge pill & delete confirmation warning.
10. `src/app/admin/teasers/page.tsx` & `src/components/admin/teasers/{EditorialTeasersEditorClient,TeasersColumnsForm,TeasersSectionFields}.tsx` *(Create)* — Section-first studio UI (`Left Card` | `Right Card`, `ID` then `EN`, card-local MyMemory translate/undo, Live EN/ID Preview).
11. `tests/teasers.test.ts` *(Create)* + `tests/i18n.test.ts` *(Modify)* — Full verification & strict non-interference assertions.

### Explicit Do-Not-Touch List (`ADR-0058` Option 3 Isolation Guarantee)
- **`src/components/home/OlfactoryGuideSection.tsx`, `src/app/admin/guide/page.tsx`, `src/lib/guide-*.ts`, `public.olfactory_guide_settings`:** Zero edits! Leaving Olfactory Guide 100% untouched was explicitly required by the user.
- **`src/components/common/AdminQuickEditButton.tsx`, `HeroStoryActs.tsx`, `HighlightSlideStage.tsx`, `ProductDetailHeader.tsx`, `ProductCard.tsx`, `JournalArticleClient.tsx`, `JournalFeedClient.tsx`:** Zero edits to quick-edit button styling or existing mounts! Only `EditorialTeasers.tsx` adds `<AdminQuickEditButton />`.
- **`src/components/home/BrandManifesto.tsx`:** Static manifesto section remains unchanged.
- **`src/lib/hero-utils.ts` (`sanitizeHeroHref`) & `src/lib/mymemory-translate.ts` (`translateSegmentWithMyMemory`):** Reuse directly—do NOT copy-paste URL checks or MyMemory logic.

## 2. Numbered Execution Order
1. Author `20261202000002_create_editorial_teasers_settings.sql` + sync `dashboard-bootstrap.sql` & `seed.sql` (Phase 1)
2. Create `src/types/teasers.ts` & compact `src/types/index.ts` re-exports (`248 -> ~234` LOC) (Phase 1)
3. Build `teasers-validation.ts`, `teasers-translate.ts`, `teasers-defaults.ts`, `teasers-resolver.ts`, `teasers-data.ts` (Phase 2)
4. Wire `storefront-cache.ts`, `src/actions/teasers.ts`, & `src/actions/journal.ts` (Phase 2)
5. Add i18n copy (`admin-teasers.ts` + updates), update `AdminHeaderTabs.tsx` & `HomepageSubNav.tsx`, & wire `HomeEditorialSections` + `EditorialTeasers.tsx` (Phase 3)
6. Wire `pinnedTeaserArticleId` into `admin/journal/page.tsx` & `JournalTable.tsx`, & build `/admin/teasers` studio UI (Phase 4)
7. Create `tests/teasers.test.ts`, update `tests/i18n.test.ts`, run `npm run drift:check && npm test && npm run build:check`, and sync `SESSION_STATE.md` & `CHANGELOG.md` (Phase 5)

---

## 3. Exact Change Instructions (Steps 1–4)

### Step 1 — SQL Migration & Schema Sync
1. Create `supabase/migrations/20261202000002_create_editorial_teasers_settings.sql` using DDL/RLS/grants from Spec §1.4 (`id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1)`, nullable `featured_article_id UUID REFERENCES public.journal_articles(id) ON DELETE SET NULL`, `idx_editorial_teasers_settings_article_id`), replacing placeholder `'...'` seed strings verbatim from `src/lib/i18n/home.ts` (`lines 86–97` & `175–186`):
   - `featured_article_id = NULL` (`Auto: Latest Published Article`)
   - `journal_eyebrow`: `'Olfactory Journal'` / `'Jurnal Olfaktori'`
   - `journal_fallback_title`: `'Botanical Stories of the Archipelago'` / `'Narasi Bahan Mentah Nusantara'`
   - `journal_fallback_excerpt`: `'Deep explorations into heirloom sandalwood sourcing, aged patchouli maceration, and the architecture of scent pyramids.'` / `'Eksplorasi mendalam mengenai asal-usul kayu cendana, maserasi minyak nilam, dan panduan piramida wewangian.'`
   - `journal_cta_label`: `'Open journal archive'` / `'Buka arsip jurnal'`, `journal_cta_href`: `'/journal'`
   - `bespoke_eyebrow`: `'Private Atelier'` / `'Layanan Privat'`
   - `bespoke_title`: `'Bespoke Perfumery'` / `'Bespoke Perfumery'`
   - `bespoke_body`: `'Collaborate directly with our master perfumers to compose an original, small-batch signature scent crafted exclusively for you.'` / `'Konsultasi eksklusif bersama master perfumer kami untuk merancang formula aroma pribadi yang diciptakan khusus hanya untuk Anda.'`
   - `bespoke_cta_label`: `'Explore bespoke service'` / `'Pelajari layanan bespoke'`, `bespoke_cta_href`: `'/bespoke'`
2. Sync DDL, index, trigger, RLS, REVOKE/GRANT lines (mirroring `olfactory_guide_settings` blocks in `supabase/dashboard-bootstrap.sql` at `lines 232–255`, `357`, `421–505`, `573–618`, `808+`), and `INSERT ... ON CONFLICT (id) DO NOTHING` into `supabase/seed.sql` (after `line 326`).

### Step 2 — Create `src/types/teasers.ts` & Compact `src/types/index.ts`
1. Create `src/types/teasers.ts` with the interfaces from Spec §2.1 (`EditorialTeaserSectionSide`, `EditorialTeaserJournalLocaleCopy`, `EditorialTeaserBespokeLocaleCopy`, `EditorialTeasersLocaleCopy`, `EditorialTeasersConfig`, `EditorialTeasersUpdateInput`, `EditorialTeasersSaveResult`, `EditorialTeasersTranslateInput`, `EditorialTeasersTranslateResult`, `EditorialTeasersLoadResult`).
2. **In `src/types/index.ts` (`lines 226–248`, currently `248/250` LOC) — Current tail:**
   ```ts
   export { HIGHLIGHT_SLOT_IDS } from './highlight.ts';
   export type {
     HighlightSlotId,
     HighlightLocaleCopy,
     HighlightSlotConfig,
     HighlightSlotUpdateInput,
     HighlightSaveResult,
     HighlightTranslateInput,
     HighlightTranslateResult,
     ProductHighlightStory,
   } from './highlight.ts';
   export { OLFACTORY_GUIDE_SLOT_NUMBERS } from './guide.ts';
   export type {
     OlfactoryGuideSlotNumber,
     OlfactoryGuideLocaleCopy,
     OlfactoryGuideSlotIds,
     OlfactoryGuideConfig,
     OlfactoryGuideUpdateInput,
     OlfactoryGuideSaveResult,
     OlfactoryGuideTranslateInput,
     OlfactoryGuideTranslateResult,
     OlfactoryGuideLoadResult,
   } from './guide.ts';
   ```
   **Compact onto single lines + append `teasers.ts` re-exports (`<= 235` LOC total):**
   ```ts
   export { HIGHLIGHT_SLOT_IDS } from './highlight.ts';
   export type { HighlightSlotId, HighlightLocaleCopy, HighlightSlotConfig, HighlightSlotUpdateInput, HighlightSaveResult, HighlightTranslateInput, HighlightTranslateResult, ProductHighlightStory } from './highlight.ts';
   export { OLFACTORY_GUIDE_SLOT_NUMBERS } from './guide.ts';
   export type { OlfactoryGuideSlotNumber, OlfactoryGuideLocaleCopy, OlfactoryGuideSlotIds, OlfactoryGuideConfig, OlfactoryGuideUpdateInput, OlfactoryGuideSaveResult, OlfactoryGuideTranslateInput, OlfactoryGuideTranslateResult, OlfactoryGuideLoadResult } from './guide.ts';
   export type { EditorialTeaserJournalLocaleCopy, EditorialTeaserBespokeLocaleCopy, EditorialTeasersLocaleCopy, EditorialTeasersConfig, EditorialTeasersUpdateInput, EditorialTeasersSaveResult, EditorialTeasersTranslateInput, EditorialTeasersTranslateResult, EditorialTeasersLoadResult } from './teasers.ts';
   ```

### Step 3 — Pure Logic, Translation, Defaults & Dual-Mode Data Layer
1. **`src/lib/teasers-validation.ts`:**
   - `TEASER_FIELD_LIMITS = { eyebrow: 40, title: 90, body: 280, ctaLabel: 40 } as const`.
   - Reuse `sanitizeHeroHref` (`hero-utils.ts`) for both `journalCtaHref` and `bespokeCtaHref`, and `isValidUuid` (`supabase/ids.ts`) for non-null `featuredArticleId`.
   - Export `normalizeEditorialTeasersInput` & `mapDbRowToEditorialTeasers`.
2. **`src/lib/teasers-translate.ts`:** Translate via shared `translateSegmentWithMyMemory` (`mymemory-translate.ts`) supporting optional `section?: 'journal' | 'bespoke'` (4 fields strictly for that card while keeping the opposite side unchanged, or all 8 if omitted), returning `{ success: false, rateLimited }` without touching other fields on HTTP 429 or timeout.
3. **`src/lib/teasers-defaults.ts` & `src/lib/teasers-resolver.ts`:**
   - `buildDefaultEditorialTeasersConfig()` reads EN/ID strings from `HOME_DICTIONARY.{en,id}.teasers`, `featuredArticleId: null`, `journalCtaHref: '/journal'`, `bespokeCtaHref: '/bespoke'`.
   - `resolveTeaserJournalArticle({ config, articles, fromFallback })` filters `isPublished !== false`, returns pinned article if found (`!fromFallback && config.featuredArticleId`), else returns `articles[0]`.
   - `resolveTeasersCopy(config, lang)` falls back per blank field to `HOME_DICTIONARY[lang].teasers`.
4. **`src/lib/teasers-data.ts`:** Mirror `guide-data.ts` (`memoryTeasersStore`, `isMissingTeasersTableError` checking `PGRST205`/`42P01`, `loadEditorialTeasersWithMeta()`, `getEditorialTeasersWithStatus()`, `saveEditorialTeasersInDatabase()`).

### Step 4 — Cache Layer & Server Actions
1. **In `src/lib/storefront-cache.ts`:** Import `loadEditorialTeasersWithMeta` and add `getCachedEditorialTeasersConfig()` (`'use cache'`, `cacheTag('editorial-teasers')`).
2. **Create `src/actions/teasers.ts`:** Enforce `resolveBackofficeActor()`, verify explicit non-null `featuredArticleId` resolves to `isPublished !== false` in `fetchLiveArticles({ includeDrafts: true })`, call `saveEditorialTeasersInDatabase`, run `updateTag('editorial-teasers')`, `revalidatePath('/')`, `revalidatePath('/admin/teasers')`, `revalidatePath('/admin/journal')`. Expose `translateTeasersCopyAction` similarly.
3. **In `src/actions/journal.ts` (`lines 11–21`) — Current:**
   ```ts
   function revalidateAllJournalPaths() {
     updateTag('journal');
     updateTag('highlights');
     updateTag('olfactory-guide');
     revalidatePath('/admin/journal');
     revalidatePath('/admin/guide');
     revalidatePath('/admin/highlights');
     revalidatePath('/journal');
     revalidatePath('/journal/[slug]', 'page');
     revalidatePath('/');
   }
   ```
   **Add** `updateTag('editorial-teasers');` and `revalidatePath('/admin/teasers');` cleanly inside `revalidateAllJournalPaths()` (do NOT change `updateTag('olfactory-guide')` or `/admin/guide`).

---

## 4. Exact Change Instructions (Steps 5–7)

### Step 5 — i18n, Navigation Tabs & Storefront Integration (`/`)
1. **i18n Updates (`<= 215` LOC each):**
   - `src/lib/i18n/admin-types.ts`: add `'editorialTeasers'` to `AdminPageSection` (`lines 8–21`) and `teasers: string` to `header.homepageSubNav` (`lines 167–171`).
   - `src/lib/i18n/admin-catalog.ts`: add `teasers: 'Editorial Teasers'` (`en`, line 25) and `teasers: 'Sorotan Editorial'` (`id`, line 83) inside `header.homepageSubNav`.
   - `src/lib/i18n/admin-pages.ts`: add `editorialTeasers` (`EN: { title: 'Homepage Editorial Teasers', subtitle: 'Manage bilingual copy, featured Journal pin, and CTA links for the Journal & Private Atelier footer section on /.' }`, `ID: { title: 'Sorotan Editorial Beranda', subtitle: 'Kelola narasi bilingual, pin artikel Jurnal utama, serta rute CTA untuk bagian Jurnal & Layanan Privat di beranda /.' }`).
   - `src/lib/i18n/admin-teasers.ts` *(Create)* -> wire into `AdminOpsMessages` (`teasers: AdminTeasersMessages` in `admin-ops-types.ts` & `admin.ts`): labels for EN/ID columns, Auto Latest vs Pin selector, MyMemory translate/undo/reset, SQL missing banner, Draft warning banner, Save CTA.
   - `src/lib/i18n/admin-journal.ts` & `admin-ops-types.ts`: add `teaserBadge`, `teaserDraftBadge`, `deleteConfirmWithTeaser(title)` inside `journal`.
   - `src/lib/i18n/home.ts` (`lines 86–97` & `175–186`): add `editSectionAria: 'Edit Editorial Teasers section (Journal & Bespoke)'` (`en`) and `'Edit bagian Sorotan Editorial (Jurnal & Bespoke)'` (`id`) inside `teasers`.
2. **In `src/components/admin/AdminHeaderTabs.tsx` (`lines 18–22`) — Current:**
   ```tsx
     const isHomepage =
       pathname.startsWith('/admin/hero') ||
       pathname.startsWith('/admin/highlights') ||
       pathname.startsWith('/admin/guide');
   ```
   **Add** `|| pathname.startsWith('/admin/teasers')` inside `isHomepage` (stays at 6 top-level tabs).
3. **In `src/components/admin/HomepageSubNav.tsx` (`lines 7–19`) — Current:**
   ```tsx
   interface HomepageSubNavProps {
     active: 'hero' | 'highlights' | 'guide';
   }
   ...
     const items = [
       { key: 'hero' as const, href: '/admin/hero', label: labels.hero },
       { key: 'highlights' as const, href: '/admin/highlights', label: labels.highlights },
       { key: 'guide' as const, href: '/admin/guide', label: labels.guide },
     ];
   ```
   **Extend** union to `'hero' | 'highlights' | 'guide' | 'teasers'` and append `{ key: 'teasers' as const, href: '/admin/teasers', label: labels.teasers }`.
4. **In `src/app/(storefront)/page.tsx` (`lines 26–47`) — Current:**
   ```tsx
   async function HomeEditorialSections() {
     const [articles, guideMeta] = await Promise.all([
       getCachedLiveArticles(),
       getCachedOlfactoryGuideConfig(),
     ]);
     ...
     const latestArticle = articles[0];

     return (
       <>
         {/* Beginner Olfactory Guide Section (Rhen-Inspired Dual-Canvas) */}
         <OlfactoryGuideSection articles={guideArticles} config={guideMeta.config} />

         {/* Editorial Teasers: Journal & Bespoke */}
         <EditorialTeasers latestArticle={latestArticle} />
       </>
     );
   }
   ```
   **Update** (leaving `<OlfactoryGuideSection ... />` completely unchanged!):
   - Await `[articles, guideMeta, teasersMeta] = await Promise.all([getCachedLiveArticles(), getCachedOlfactoryGuideConfig(), getCachedEditorialTeasersConfig()])`.
   - Compute `featuredTeaserArticle = resolveTeaserJournalArticle({ config: teasersMeta.config, articles, fromFallback: teasersMeta.fromFallback })`.
   - Render `<EditorialTeasers latestArticle={featuredTeaserArticle} config={teasersMeta.config} />`.
5. **In `src/components/home/EditorialTeasers.tsx` (`lines 9–83`) — Current:**
   ```tsx
   interface EditorialTeasersProps {
     latestArticle?: JournalArticle;
   }
   ...
   export function EditorialTeasers({ latestArticle }: EditorialTeasersProps) {
     const { t } = useLanguage();
     const teasers = t.home.teasers;
   ...
           {/* Journal */}
           <div className="flex flex-col justify-between gap-10 py-10 lg:py-14 lg:pr-12">
             <div>
               <span className={EYEBROW_CLASS}>{teasers.journalEyebrow}</span>
   ```
   **Update** props to `{ latestArticle?: JournalArticle; config?: EditorialTeasersConfig; hideQuickEdit?: boolean; }`, resolve `copy = resolveTeasersCopy(config, lang)` (falling back to `t.home.teasers`), bind `journalHref = config?.journalCtaHref || '/journal'` and `bespokeHref = config?.bespokeCtaHref || '/bespoke'`, and wrap the 2-column `grid ... border-y` container inside `<div className="relative">` with the outer top-right quick-edit slot:
   ```tsx
   {!hideQuickEdit && (
     <div className="absolute right-0 bottom-full mb-3">
       <AdminQuickEditButton
         href="/admin/teasers"
         ariaLabel={teasers.editSectionAria}
         variant="section"
         tone="surface"
       />
     </div>
   )}
   ```

### Step 6 — Backoffice Studio `/admin/teasers` & `JournalTable` Teaser Pill
1. **In `src/app/admin/journal/page.tsx` (`lines 9–19`):** Load `teasersMeta = getEditorialTeasersWithStatus()` in `Promise.all` alongside `[articles, guideMeta]`, compute `pinnedTeaserArticleId = teasersMeta.fromFallback ? null : teasersMeta.config.featuredArticleId`, and pass `pinnedTeaserArticleId={pinnedTeaserArticleId}` to `<JournalTable />`.
2. **In `src/components/admin/journal/JournalTable.tsx` (`lines 12–17`, `37–44`, `105–116`):** Accept optional `pinnedTeaserArticleId?: string | null`. Leave `guideSlot` rendering completely intact; when `pinnedTeaserArticleId === article.id`, render a second clickable pill `<Link href="/admin/teasers">` displaying `j.teaserBadge` (or `j.teaserDraftBadge` when `!isPub`), and include teaser notice in `handleDelete` when `isPinnedTeaser`.
3. **Create `src/app/admin/teasers/page.tsx`, `src/components/admin/teasers/EditorialTeasersEditorClient.tsx`, `src/components/admin/teasers/TeasersColumnsForm.tsx`, & `src/components/admin/teasers/TeasersSectionFields.tsx`:** Keep each file `<= 250` LOC (`EditorialTeasersEditorClient` `247`, `TeasersColumnsForm` `228`, `TeasersSectionFields` `184`), arranged side-by-side (`lg:grid-cols-2`) by Left Card (`Journal` pin + translate/undo + `ID` then `EN` + route) vs Right Card (`Bespoke` translate/undo + `ID` then `EN` + route), reusing `<EditorialTeasers latestArticle={previewArticle} config={draftConfig} hideQuickEdit />` inside Live EN/ID Preview.

### Step 7 — Automated Tests & Docs Sync
1. **Create `tests/teasers.test.ts`:**
   - Validate `TEASER_FIELD_LIMITS`, `sanitizeHeroHref` rejection on external/`//` URLs, & `UUID` checks.
   - Validate `resolveTeaserJournalArticle`: `fromFallback: true` -> `articles[0]`; `featuredArticleId: null` -> `articles[0]`; valid published pin -> pinned article; pinned Draft article -> graceful fallback to `articles[0]`; 0 articles -> `undefined` (fallback title/excerpt rendered).
   - Validate `translateTeasersCopyWithMyMemory` (entity decode + HTTP 429 guard).
   - Validate SSR output & structural guarantees: `EditorialTeasers.tsx` renders `<AdminQuickEditButton href="/admin/teasers"` cleanly (`hideQuickEdit` suppresses it), `AdminHeaderTabs.tsx` stays at 6 tabs with `/admin/teasers`, `HomepageSubNav.tsx` has 4 items, and **`OlfactoryGuideSection.tsx` & `AdminQuickEditButton.tsx` contain zero teaser references**.
2. **Update `tests/i18n.test.ts`:** Assert `homepageSubNav.teasers`, `pages.editorialTeasers.title`, `ops.teasers.saveBtn`, and `home.teasers.editSectionAria` in both EN and ID.

---

## 5. Verification Gates & Acceptance Criteria Checklist

```bash
npm run drift:check
npm test
npm run build:check
```

- [x] `public.editorial_teasers_settings` created & synced into `dashboard-bootstrap.sql` & `seed.sql` (`featured_article_id = NULL` default).
- [x] `OlfactoryGuideSection.tsx`, `src/app/admin/guide/page.tsx`, `src/lib/guide-*.ts`, `public.olfactory_guide_settings`, and `AdminQuickEditButton.tsx` remain **100% untouched**.
- [x] `EditorialTeasers.tsx` uses bilingual config, dynamic CTA routes, `Auto Latest` vs Pinned article resolution, and renders existing `<AdminQuickEditButton variant="section" tone="surface" />` -> `/admin/teasers`.
- [x] `/admin/teasers` studio accessible via 4th `HOMEPAGE` sub-tab (`HomepageSubNav.tsx`) with Live EN/ID Preview, MyMemory translate, Undo, Reset Defaults, & `JournalTable.tsx` `Teaser` pill.
- [x] `npm run drift:check` (`src/types/index.ts <= 250` LOC, zero drift), `npm test` (`0` failures), and `npm run build:check` (`○` `/` Static preserved, `/admin/teasers` `◐` Dynamic) all pass.
