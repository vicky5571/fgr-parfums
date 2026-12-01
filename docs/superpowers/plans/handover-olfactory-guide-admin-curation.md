# Handover: Homepage Olfactory Guide Curation & Bilingual Settings

- **Status:** Executed & Verified (`ADR-0056` Complete)
- **Date:** 2026-12-02
- **ADR:** [docs/adr/0056-olfactory-guide-admin-curation-and-settings.md](../../adr/0056-olfactory-guide-admin-curation-and-settings.md)
- **Spec:** [docs/superpowers/specs/2026-12-02-olfactory-guide-admin-curation-design.md](../specs/2026-12-02-olfactory-guide-admin-curation-design.md)
- **Plan:** [docs/superpowers/plans/2026-12-02-olfactory-guide-admin-curation.md](2026-12-02-olfactory-guide-admin-curation.md)
- **Refs:** ADR-0030, ADR-0041, ADR-0042, ADR-0043, ADR-0047, ADR-0051, ADR-0053, ADR-0055, ADR-0056

---

## 1. File Paths, Purpose & Explicit Do-Not-Touch List

### Target Files by Execution Order
1. `supabase/migrations/20261202000001_create_olfactory_guide_settings.sql` *(Create)* — Create singleton `public.olfactory_guide_settings` (`id = 1`), 3 FK indexes (`ON DELETE SET NULL`), trigger, hardened RLS, grants, & seed.
2. `supabase/dashboard-bootstrap.sql` & `supabase/seed.sql` *(Modify)* — Sync idempotent DDL, policies, REVOKE/GRANT grants, & seed row.
3. `src/types/guide.ts` *(Create)* & `src/types/index.ts` *(Modify, `236 -> ~246` LOC)* — Modular Olfactory Guide TypeScript contracts & SSOT re-exports.
4. `src/lib/guide-validation.ts`, `src/lib/guide-translate.ts`, `src/lib/guide-defaults.ts`, `src/lib/guide-resolver.ts`, `src/lib/guide-data.ts` *(Create)* — Normalization, `sanitizeHeroHref` validation, MyMemory helper, pure `Option A` resolver, badge mapper, fallback slug remapper, & dual-mode DB/memory CRUD (`PGRST205`/`42P01` resilience).
5. `src/lib/storefront-cache.ts` *(Modify)*, `src/actions/guide.ts` *(Create)*, `src/actions/journal.ts` *(Modify)* — Cached reader `getCachedOlfactoryGuideConfig()` + server mutations (`saveOlfactoryGuideAction`, `translateGuideCopyAction`) + `updateTag('olfactory-guide')` invalidation.
6. `src/lib/i18n/admin-pages.ts` *(Create)*, `src/lib/i18n/admin-catalog.ts` *(Modify, `233 -> ~135` LOC)*, `src/lib/i18n/admin-guide.ts` *(Create)*, `src/lib/i18n/{admin-types,admin-ops-types,admin-journal,admin,home}.ts` *(Modify)* — Split `pages` safely below 250 LOC + EN/ID copy for guide editor, sub-nav, table badges, & quick-edit ARIA label.
7. `src/app/(storefront)/page.tsx` & `src/components/home/OlfactoryGuideSection.tsx` *(Modify)* — Parallel cached fetch in `HomeEditorialSections`, dynamic EN/ID intro copy & `ctaHref`, `Option A` 0–3 visibility, `hideQuickEdit` prop, & `AdminQuickEditButton`.
8. `src/components/admin/journal/JournalSubNav.tsx` *(Create)*, `src/app/admin/journal/page.tsx` & `src/components/admin/journal/JournalTable.tsx` *(Modify)* — Contextual sub-navigation inside `JOURNAL` tab, clickable `Guide 01..03` / `Draft` warning badges, & delete confirmation notice.
9. `src/app/admin/journal/guide/page.tsx` & `src/components/admin/journal/{OlfactoryGuideEditorClient,GuideIntroFieldsPanel,GuideSlotsPanel}.tsx` *(Create)* — Modular curation studio UI reusing `<OlfactoryGuideSection hideQuickEdit />` as Live Preview.
10. `tests/guide.test.ts` *(Create)* + `tests/i18n.test.ts` / `tests/journal.test.ts` *(Modify as needed)* — Comprehensive verification suite.

### Explicit Do-Not-Touch List & Reasons
- **`src/components/admin/AdminHeaderTabs.tsx`:** Already matches `isJournal = pathname.startsWith('/admin/journal')`; do NOT add an 8th top-level tab (violates `ADR-0056` and crowds header layout).
- **`src/lib/journal-utils.ts` (`selectGuideArticles`):** Keep intact as the pre-migration fallback & archive helper cleanly tested by `tests/journal.test.ts`.
- **`src/app/(storefront)/page.tsx` static rendering (`○`):** NEVER call `cookies()` or `headers()` in `HomePage`; keep `getCachedOlfactoryGuideConfig()` and `getCachedLiveArticles()` strictly cookie-less inside `<Suspense>`.
- **`src/lib/hero-utils.ts` (`sanitizeHeroHref`) & `src/lib/mymemory-translate.ts` (`translateSegmentWithMyMemory`):** Reuse directly as shared primitives—do NOT duplicate URL sanitization or MyMemory fetch/quota code inside guide modules.
- **Destructive Article Sync on Draft Toggle:** NEVER overwrite/nullify `slot_1..3_article_id` in DB just because an editor marks an article as Draft; filter Drafts cleanly in `resolveGuideShowcaseArticles` and surface `Hidden (Draft)` indicators in backoffice UI.

## 2. Numbered Execution Order
1. Author `20261202000001_create_olfactory_guide_settings.sql` + sync `dashboard-bootstrap.sql` & `seed.sql` (Phase 1)
2. Create `src/types/guide.ts` & append re-exports to `src/types/index.ts` (Phase 1)
3. Build pure `guide-validation.ts`, `guide-translate.ts`, `guide-defaults.ts`, `guide-resolver.ts`, and dual-mode `guide-data.ts` (Phase 2)
4. Wire `storefront-cache.ts`, `src/actions/guide.ts`, & `src/actions/journal.ts` (`updateTag('olfactory-guide')`) (Phase 2)
5. Modularize `src/lib/i18n/admin-pages.ts` out of `admin-catalog.ts` & add guide/badge/quick-edit i18n keys (Phase 3)
6. Wire `HomeEditorialSections` (`page.tsx`) & update `OlfactoryGuideSection.tsx` + `AdminQuickEditButton` (Phase 3)
7. Create `JournalSubNav.tsx` & wire guide slot badges/warnings into `/admin/journal/page.tsx` & `JournalTable.tsx` (Phase 4)
8. Create `/admin/journal/guide/page.tsx` + `OlfactoryGuideEditorClient.tsx`, `GuideIntroFieldsPanel.tsx`, `GuideSlotsPanel.tsx` (Phase 4)
9. Write `tests/guide.test.ts`, run `npm run drift:check && npm test && npm run build:check`, and update `SESSION_STATE.md` & `CHANGELOG.md` (Phase 5)

---

## 3. Exact Change Instructions (Steps 1–5)

### Step 1 — SQL Migration & Schema Sync
1. Create `supabase/migrations/20261202000001_create_olfactory_guide_settings.sql` using the DDL/RLS/grants from Spec §1.4 (`id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1)`), replacing the placeholder `'...'` seed strings with the exact EN/ID strings currently in `src/lib/i18n/home.ts` (`lines 73–78` and `161–166`):
   ```sql
   'Olfactory Guide',
   'Panduan Olfaktori',
   'New to fine perfumery?',
   'Baru mengenal dunia parfum?',
   'Explore the difference between Eau de Parfum & Extrait, the fragrance pyramid structure, and the art of choosing a signature scent that melts seamlessly into your skin.',
   'Pelajari perbedaan Eau de Parfum & Extrait, struktur piramida aroma, serta seni memilih wangi yang paling menyatu dengan kulitmu.',
   'Open Fragrance Guide',
   'Buka Panduan Parfum',
   ```
   And resolve `slot_1..3` by slug: `'memilih-edp-vs-extrait'`, `'arsitektur-piramida-wewangian'`, `'seni-ritual-aplikasi-parfum'` (`ON CONFLICT (id) DO NOTHING`).
2. Sync identical DDL/index/trigger/RLS/grants/seed into `supabase/dashboard-bootstrap.sql` (following existing `public.highlight_slots` blocks at `lines 209–229`, `329`, `387–461`, `526–572`, `710–758`) and seed rows into `supabase/seed.sql` (after `line 304`).

### Step 2 — Create `src/types/guide.ts` & Thin Re-Export in `src/types/index.ts`
1. Create `src/types/guide.ts` with the exact interfaces from Spec §2.1 (`OLFACTORY_GUIDE_SLOT_NUMBERS`, `OlfactoryGuideSlotNumber`, `OlfactoryGuideLocaleCopy`, `OlfactoryGuideSlotIds`, `OlfactoryGuideConfig`, `OlfactoryGuideUpdateInput`, `OlfactoryGuideSaveResult`, `OlfactoryGuideTranslateInput`, `OlfactoryGuideTranslateResult`, `OlfactoryGuideLoadResult`).
2. **In `src/types/index.ts` (`lines 226–236`) — Current tail:**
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
   ```
   **Append** thin re-exports below line 236 (keeps `src/types/index.ts < 250` LOC):
   ```ts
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

### Step 3 — Pure Logic, Translation, Defaults & Dual-Mode Data Access
1. **Create `src/lib/guide-validation.ts`:**
   - Export `GUIDE_FIELD_LIMITS = { eyebrow: 40, heading: 90, body: 280, ctaLabel: 40 } as const`.
   - Reuse `sanitizeHeroHref` imported directly from `'./hero-utils.ts'` and `isValidUuid` from `'./supabase/ids.ts'`.
   - Implement `normalizeOlfactoryGuideInput(input: OlfactoryGuideUpdateInput, options?: { requireUuidSlots?: boolean })`: validates locale character limits, runs `sanitizeHeroHref(input.ctaHref)`, trims/nullifies `slot1ArticleId..slot3ArticleId`, rejects duplicate non-null IDs, and validates UUID syntax when `requireUuidSlots` is true.
   - Implement `mapDbRowToOlfactoryGuide(row: RawOlfactoryGuideRow): OlfactoryGuideConfig`.
2. **Create `src/lib/guide-translate.ts`:**
   - Mirror `src/lib/highlight-translate.ts` using `translateSegmentWithMyMemory` (`src/lib/mymemory-translate.ts`) over keys `['eyebrow', 'heading', 'body', 'ctaLabel']`.
3. **Create `src/lib/guide-defaults.ts` & `src/lib/guide-resolver.ts`:**
   - `guide-defaults.ts`: export `DEFAULT_GUIDE_SEED_SLUGS = ['memilih-edp-vs-extrait', 'arsitektur-piramida-wewangian', 'seni-ritual-aplikasi-parfum'] as const` and `buildDefaultOlfactoryGuideConfig()` deriving EN/ID copy cleanly from `HOME_DICTIONARY.{en,id}.guide`, `ctaHref: '/journal'`, and offline seed IDs `['art-konsentrasi-edp-extrait', 'art-piramida-wewangian', 'art-ritual-aplikasi']`.
   - `guide-resolver.ts`: export `resolveGuideShowcaseArticles({ config, articles, fromFallback })` (`Option A` exact behavior), `resolveGuideCopy(config, lang)`, `buildGuideSlotBadgeMap(config)`, and `remapFallbackGuideSlotsToEntities(config, articles)`.
4. **Create `src/lib/guide-data.ts`:**
   - Mirror `src/lib/highlight-data.ts`: `memoryGuideStore`, `memoryGuideSaved`, `isMissingGuideTableError(error)` (`PGRST205` / `42P01`), `loadOlfactoryGuideWithMeta()`, `getOlfactoryGuideWithStatus()`, and `saveOlfactoryGuideInDatabase()`.

### Step 4 — Cache Layer & Server Actions
1. **In `src/lib/storefront-cache.ts` (`lines 1–63`):** Import `loadOlfactoryGuideWithMeta` from `'./guide-data.ts'` and add:
   ```ts
   /** Cached cookie-less Olfactory Guide curation & bilingual intro reader. */
   export async function getCachedOlfactoryGuideConfig() {
     'use cache';
     cacheTag('olfactory-guide');
     return loadOlfactoryGuideWithMeta();
   }
   ```
2. **Create `src/actions/guide.ts`:** Mirror `src/actions/highlights.ts`:
   - `saveOlfactoryGuideAction(input)`: verify `resolveBackofficeActor()`, verify every non-null `slotNArticleId` exists in `fetchLiveArticles({ includeDrafts: true })` with `isPublished !== false`, call `saveOlfactoryGuideInDatabase(input)`, and on success call `updateTag('olfactory-guide')`, `revalidatePath('/')`, `revalidatePath('/admin/journal')`, and `revalidatePath('/admin/journal/guide')`.
   - `translateGuideCopyAction(input)`: verify `resolveBackofficeActor()`, delegate to `translateGuideCopyWithMyMemory(input)`.
3. **In `src/actions/journal.ts` (`lines 11–19`) — Current:**
   ```ts
   function revalidateAllJournalPaths() {
     updateTag('journal');
     updateTag('highlights');
     revalidatePath('/admin/journal');
     revalidatePath('/admin/highlights');
     revalidatePath('/journal');
     revalidatePath('/journal/[slug]', 'page');
     revalidatePath('/');
   }
   ```
   **Add** `updateTag('olfactory-guide');` and `revalidatePath('/admin/journal/guide');` inside `revalidateAllJournalPaths()`.

### Step 5 — Modularize `admin-pages.ts` & Add i18n Dictionaries
1. **Extract `pages` from `src/lib/i18n/admin-catalog.ts` (`233` LOC) into `src/lib/i18n/admin-pages.ts`** (keeping `admin-catalog.ts` ~`135` LOC) and add `journalGuide` inside `AdminPageSection` (`src/lib/i18n/admin-types.ts`) and `ADMIN_PAGES_DICTIONARY` (`admin-pages.ts`).
2. **Create `src/lib/i18n/admin-guide.ts`** (and export `AdminGuideMessages` via `admin-ops-types.ts` -> `guide: AdminGuideMessages` in `admin.ts`) covering intro labels, CTA route label + hint, MyMemory translate/undo/reset buttons, `Slot 01..03` controls, `migrationMissing` banner, and `0`-slot hidden notice.
3. **In `src/lib/i18n/admin-journal.ts` & `admin-ops-types.ts`:** Add `subNavAll`, `subNavGuide`, `guideBadge(slot)`, `guideDraftBadge(slot)`, and `deleteConfirmWithGuide(title, slot)` inside `journal`.
4. **In `src/lib/i18n/home.ts` (`lines 73–84` & `161–172`):** Add `editSectionAria: 'Edit Olfactory Guide section & curated articles'` (`en`) and `'Edit bagian Panduan Olfaktori & artikel pilihan'` (`id`) inside `guide`.

---

## 4. Exact Change Instructions (Steps 6–9)

### Step 6 — Storefront Homepage Integration (`page.tsx` & `OlfactoryGuideSection.tsx`)
1. **In `src/app/(storefront)/page.tsx` (`lines 1–39`) — Current:**
   ```tsx
   import { selectGuideArticles } from '../../lib/journal.ts';
   import {
     getCachedHeroActs,
     getCachedHighlightStories,
     getCachedLiveArticles,
   } from '../../lib/storefront-cache.ts';
   ...
   async function HomeEditorialSections() {
     const articles = await getCachedLiveArticles();
     const guideArticles = selectGuideArticles(articles, 3);
     const latestArticle = articles[0];

     return (
       <>
         {/* Beginner Olfactory Guide Section (Rhen-Inspired Dual-Canvas) */}
         <OlfactoryGuideSection articles={guideArticles} />

         {/* Editorial Teasers: Journal & Bespoke */}
         <EditorialTeasers latestArticle={latestArticle} />
       </>
     );
   }
   ```
   **Update** imports & `HomeEditorialSections`:
   - Remove `selectGuideArticles` import from `../../lib/journal.ts`; import `getCachedOlfactoryGuideConfig` from `../../lib/storefront-cache.ts` and `resolveGuideShowcaseArticles` from `../../lib/guide-resolver.ts`.
   - Load `[articles, guideMeta] = await Promise.all([getCachedLiveArticles(), getCachedOlfactoryGuideConfig()])`, resolve `guideArticles = resolveGuideShowcaseArticles({ config: guideMeta.config, articles, fromFallback: guideMeta.fromFallback })`, and render `<OlfactoryGuideSection articles={guideArticles} config={guideMeta.config} />`.
2. **In `src/components/home/OlfactoryGuideSection.tsx` (`lines 8–68`) — Current:**
   ```tsx
   interface OlfactoryGuideSectionProps {
     articles: JournalArticle[];
   }

   export function OlfactoryGuideSection({ articles }: OlfactoryGuideSectionProps) {
     const { t } = useLanguage();
     const guide = t.home.guide;

     if (articles.length === 0) return null;
   ...
                 <span className="block font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--accent)]">
                   {guide.eyebrow}
                 </span>
   ...
                 <Link
                   href="/journal"
   ...
                 >
                   {guide.cta}
                 </Link>
   ```
   **Replace with:**
   - Extend props: `interface OlfactoryGuideSectionProps { articles: JournalArticle[]; config?: OlfactoryGuideConfig; hideQuickEdit?: boolean; }`.
   - Destructure `{ lang, t } = useLanguage()`.
   - Resolve `const guideCopy: OlfactoryGuideLocaleCopy = config ? resolveGuideCopy(config, lang) : { eyebrow: t.home.guide.eyebrow, heading: t.home.guide.heading, body: t.home.guide.body, ctaLabel: t.home.guide.cta };` and `const ctaHref = config?.ctaHref || '/journal';`.
   - Add `<AdminQuickEditButton href="/admin/journal/guide" ariaLabel={t.home.guide.editSectionAria} variant="section" tone="surface" />` inline in a `<div className="flex items-start justify-between gap-4">` header wrapper next to the eyebrow/heading block when `!hideQuickEdit`.
   - Keep `articles.length === 0` returning `null`, look up category badge via `t.home.guide.categories[article.category] ?? article.category.replace(/_/g, ' ')`, and bind `<Link href={ctaHref}>{guideCopy.ctaLabel}</Link>` alongside `guideCopy.eyebrow`, `guideCopy.heading`, `guideCopy.body`.

### Step 7 — Journal Sub-Navigation & `JournalTable` Pinned Badges
1. **Create `src/components/admin/journal/JournalSubNav.tsx`:** Render accessible sub-navigation tabs cleanly below `AdminPageHeader` linking `All Articles` (`/admin/journal`) and `Homepage Guide 01–03` (`/admin/journal/guide`).
2. **In `src/app/admin/journal/page.tsx` (`lines 1–22`) — Current:**
   ```tsx
   async function AdminJournalContent() {
     const articles = await fetchLiveArticles({ includeDrafts: true });
     return <JournalTable articles={articles} />;
   }

   export default function AdminJournalPage() {
     return (
       <div className="flex flex-col gap-6">
         <AdminHeaderTabs />
         <AdminPageHeader section="journal" ctaHref="/admin/journal/new" />
         <Suspense fallback={<div className="h-64 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/50 animate-pulse" />}>
           <AdminJournalContent />
         </Suspense>
       </div>
     );
   }
   ```
   **Update:** Insert `<JournalSubNav active="articles" />` under `<AdminPageHeader />`. Inside `AdminJournalContent`, await `[articles, guideMeta] = await Promise.all([fetchLiveArticles({ includeDrafts: true }), getOlfactoryGuideWithStatus()])`, remap fallback slugs if `guideMeta.fromFallback`, build `guideSlotRecord = Object.fromEntries(buildGuideSlotBadgeMap(effectiveConfig))` (plain object across RSC -> Client boundary), and pass `<JournalTable articles={articles} guideSlots={guideSlotRecord} />`.
3. **In `src/components/admin/journal/JournalTable.tsx` (`lines 12–16`, `36–43`, `95–107`):**
   - Accept `guideSlots?: Record<string, OlfactoryGuideSlotNumber>` in `JournalTableProps`.
   - Look up `const guideSlot = guideSlots?.[article.id]`.
   - Beside the row title/slug block (`lines 95–107`), render clickable badge link `<Link href="/admin/journal/guide">` showing `j.guideBadge(guideSlot)` (or `j.guideDraftBadge(guideSlot)` when `!isPub`).
   - Inside `handleDelete(articleId, title)` (`lines 36–43`), check `guideSlots?.[articleId]` and use `j.deleteConfirmWithGuide(title, guideSlot)` when pinned.

### Step 8 — Backoffice Curation Studio `/admin/journal/guide`
1. **Create `src/app/admin/journal/guide/page.tsx` (~50 LOC):** Render `<AdminHeaderTabs />`, `<AdminPageHeader section="journalGuide" />`, `<JournalSubNav active="guide" />`, and `<Suspense>` loading `[getOlfactoryGuideWithStatus(), fetchLiveArticles({ includeDrafts: true })]` (applying `remapFallbackGuideSlotsToEntities` when `fromFallback`) -> `<OlfactoryGuideEditorClient />`.
2. **Create `src/components/admin/journal/OlfactoryGuideEditorClient.tsx` (< 210 LOC):** Coordinates draft `OlfactoryGuideUpdateInput`, EN/ID text handlers, slot selection/swap (`moveSlotUp`/`moveSlotDown`/`clearSlot`, auto-swap if picking sibling article or block duplicate cleanly), 1-step `undo` before `translateGuideCopyAction`, `Reset to Default`, missing-table SQL banner (`migrationMissing`), 0-published-slot hidden notice, `saveOlfactoryGuideAction`, and wrapped live preview using `<OlfactoryGuideSection articles={previewArticles} config={draftConfig} hideQuickEdit />` with `LanguageContext.Provider` override if testing EN/ID live.
3. **Create `src/components/admin/journal/GuideIntroFieldsPanel.tsx` & `src/components/admin/journal/GuideSlotsPanel.tsx` (< 150 LOC each):** Keep every component strictly under `250` LOC (`drift:check`).

### Step 9 — Automated Verification & Docs Close-Out
1. **Create `tests/guide.test.ts`:**
   - Validate `normalizeOlfactoryGuideInput`: field limits, `sanitizeHeroHref` (`/journal` OK, `https://evil.com` & `//evil` rejected), duplicate slot rejection, UUID check when `requireUuidSlots: true`.
   - Validate `resolveGuideShowcaseArticles`: `fromFallback: true` runs `selectGuideArticles`; `fromFallback: false` returns exact curated order for 1, 2, or 3 published items without algorithmic backfill; skips `Draft` articles cleanly; returns `[]` when all 3 slots empty/`Draft`.
   - Validate `buildGuideSlotBadgeMap`, `remapFallbackGuideSlotsToEntities`, and `translateGuideCopyWithMyMemory` (HTML entity decode + HTTP 429 quota protection).
   - Validate SSR output of `<OlfactoryGuideSection>` (`articles=[]` renders empty string, `config` copy overrides `t.home.guide`, custom `ctaHref` rendered).
2. Update `tests/i18n.test.ts` / `tests/journal.test.ts` if new keys need coverage.

---

## 5. Verification Gates & Acceptance Criteria Checklist

Execute ALL 3 mandatory commands before claiming implementation done:
```bash
npm run drift:check
npm test
npm run build:check
```

- [x] `supabase/migrations/20261202000001_create_olfactory_guide_settings.sql` + `dashboard-bootstrap.sql` + `seed.sql` complete and synced.
- [x] `src/types/guide.ts` + thin `src/types/index.ts` re-exports (`index.ts < 250` LOC).
- [x] All pure logic (`guide-validation.ts`, `guide-resolver.ts`, `guide-translate.ts`, `guide-data.ts`), cache (`getCachedOlfactoryGuideConfig`), and `updateTag('olfactory-guide')` wired.
- [x] `OlfactoryGuideSection.tsx` supports bilingual `config`, `ctaHref`, `Option A` visibility (`return null` on `0` articles), and `AdminQuickEditButton` -> `/admin/journal/guide`.
- [x] `AdminHeaderTabs.tsx` stays at 7 tabs; `/admin/journal` + `/admin/journal/guide` share `JournalSubNav`; `JournalTable.tsx` displays `Guide 01..03` / `Draft` badges & delete warning; `/admin/journal/guide` saves, translates, reorders, and live-previews cleanly.
- [x] `npm run drift:check` (`0` errors, all `src/` `<= 250` LOC), `npm test` (`0` failures), and `npm run build:check` (`○` `/` Static preserved) all verified.
