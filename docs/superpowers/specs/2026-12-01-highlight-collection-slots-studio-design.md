# Specification: Curated Highlight Collection Slots Schema & Backoffice Studio

- **Date:** 2026-12-01
- **Status:** Implemented & Verified (`5159f20` + `6db2a34`) — Locked Contract
- **ADR:** [ADR-0055](../../adr/0055-highlight-collection-slots-studio.md)
- **Specs Directory:** [README.md](README.md)

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. Executive Summary, Scope & Database Schema

### In Scope
1. New Supabase PostgreSQL table `public.highlight_slots` (`1..4` slots) with FK links to `public.products` & `public.journal_articles`, FK indexes, `updated_at` trigger, hardened RLS (`app_metadata.role IN ('admin', 'superadmin')`), and idempotent slug-resolved seed in migration + `supabase/dashboard-bootstrap.sql`.
2. Modular SSOT domain contracts in `src/types/highlight.ts` (re-exported cleanly from `src/types/index.ts`, keeping `index.ts < 250` LOC).
3. Shared zero-key MyMemory helper (`src/lib/mymemory-translate.ts`) reused by `hero-translate.ts` and `highlight-translate.ts`.
4. Pure validation (`highlight-validation.ts`), live slot-to-product resolution (`highlight-data.ts`), `'use cache'` wrapper (`getCachedHighlightStories` in `storefront-cache.ts`), and `updateTag('highlights')` invalidation across Highlight, Catalog, and Journal actions.
5. Client-side bilingual showcase hydration (`HomePage`, `ProductHighlightShowcase`, `HighlightSlideStage`, `HighlightControls`), dynamic `01 / N` numbering when `1..4` slots are active, hiding `#highlight-showcase` cleanly in live mode when `0` active slots resolve, plus `<AdminQuickEditButton variant="detail" tone="hero" />` -> `/admin/highlights?slot=N` (`hideQuickEdit` in Preview).
6. Dedicated backoffice studio `/admin/highlights` (`HIGHLIGHTS` tab in `AdminHeaderTabs.tsx`), slot badge indicators in `CatalogTable.tsx`, and replacing the disconnected `"Feature in Highlight Collection"` checkbox in `BasicInfoFields.tsx` with a clear status + link banner to `/admin/highlights`.
7. Pure-Node unit, SSOT, cache, and SSR contract tests.

### Non-Goals
- No `> 4` slots in `#highlight-showcase`; no SQL column removal on `products.is_featured` (retained cleanly for catalog image `priority`).
- No per-product manual price/image upload duplication inside `highlight_slots` (price, variants, image, slug, and accords always resolve live from `products`).
- No dynamic `cookies()` inside public `src/app/(storefront)/page.tsx` (`○` Static preserved).

### SQL Schema (`supabase/migrations/20261201000001_create_highlight_slots.sql` & `supabase/dashboard-bootstrap.sql`)
```sql
CREATE TABLE IF NOT EXISTS public.highlight_slots (
  id SMALLINT PRIMARY KEY CHECK (id BETWEEN 1 AND 4),
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  journal_id UUID REFERENCES public.journal_articles(id) ON DELETE SET NULL,
  is_enabled BOOLEAN NOT NULL DEFAULT true,
  chapter_badge_en TEXT NOT NULL DEFAULT '',
  chapter_badge_id TEXT NOT NULL DEFAULT '',
  tagline_en TEXT NOT NULL DEFAULT '',
  tagline_id TEXT NOT NULL DEFAULT '',
  story_prose_en TEXT NOT NULL DEFAULT '',
  story_prose_id TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_highlight_slots_product_id ON public.highlight_slots(product_id);
CREATE INDEX IF NOT EXISTS idx_highlight_slots_journal_id ON public.highlight_slots(journal_id);

DROP TRIGGER IF EXISTS trg_highlight_slots_updated_at ON public.highlight_slots;
CREATE TRIGGER trg_highlight_slots_updated_at
  BEFORE UPDATE ON public.highlight_slots
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.highlight_slots ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public highlight slots readable by everyone" ON public.highlight_slots;
CREATE POLICY "Public highlight slots readable by everyone"
  ON public.highlight_slots FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Backoffice inserts highlight slots" ON public.highlight_slots;
CREATE POLICY "Backoffice inserts highlight slots"
  ON public.highlight_slots FOR INSERT TO authenticated
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

DROP POLICY IF EXISTS "Backoffice updates highlight slots" ON public.highlight_slots;
CREATE POLICY "Backoffice updates highlight slots"
  ON public.highlight_slots FOR UPDATE TO authenticated
  USING (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'))
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

REVOKE DELETE ON public.highlight_slots FROM anon, authenticated;
GRANT ALL ON public.highlight_slots TO service_role;
```
- **Idempotent Seed Lookup:** Inserts 4 initial slots resolving `product_id` and `journal_id` by existing `slug` (`sello-cendana`, `noir-mystique`, `crimson-amber`, `priyayi-heritage` -> `NULL` safely if product slug absent in fresh DB), setting `is_enabled` dynamically via `EXISTS (SELECT 1 FROM public.products p WHERE p.slug = s.product_slug)` with `ON CONFLICT (id) DO NOTHING`.

---

## 2. SSOT Types, Pure Logic & Server Actions

### 2.1 SSOT Types (`src/types/highlight.ts` + Re-Export in `src/types/index.ts`)
Keep `ProductHighlightStory` cleanly compatible with existing components and tests (`tests/catalog.test.ts:233`), adding optional bilingual & slot metadata:
```ts
export const HIGHLIGHT_SLOT_IDS = [1, 2, 3, 4] as const;
export type HighlightSlotId = (typeof HIGHLIGHT_SLOT_IDS)[number];

export interface HighlightLocaleCopy {
  chapterBadge: string;
  tagline: string;
  storyProse: string;
}

export interface HighlightSlotConfig {
  id: HighlightSlotId;
  productId: string | null;
  journalId: string | null;
  isEnabled: boolean;
  locales: Record<AppLanguage, HighlightLocaleCopy>;
  updatedAt?: string;
}

export interface HighlightSlotUpdateInput {
  id: HighlightSlotId;
  productId: string | null;
  journalId: string | null;
  isEnabled: boolean;
  locales: Record<AppLanguage, HighlightLocaleCopy>;
}

export interface HighlightSaveResult {
  success: boolean;
  data?: HighlightSlotConfig;
  error?: string;
}
```
Extend `ProductHighlightStory` in `src/types/index.ts` (or move + re-export if needed so `src/types/index.ts` stays `< 250` LOC) with optional `slotId?: HighlightSlotId` and `locales?: Record<AppLanguage, HighlightLocaleCopy>`.

### 2.2 Pure Validation, Product Copy Sync & Resolver (`highlight-validation.ts`, `highlight-resolver.ts`, `highlight-defaults.ts`, `highlight-data.ts`)
- **`HIGHLIGHT_FIELD_LIMITS`:** `chapterBadge: 48`, `tagline: 160`, `storyProse: 600`.
- **`parseHighlightSlotParam(raw?: string | string[]): HighlightSlotId`:** Safely parses `?slot=1..4`, defaulting to `1`.
- **`deriveProductDefaultCopy(product)` & `applyProductCopyToSlot(slot, product)`:** Extracts trimmed/capped `Short Tagline` (`product.tagline`) and `Full Description` (`product.description`) so choosing a fragrance automatically fills both `EN` & `ID` slot copy while preserving `chapterBadge` (or resets per-locale copy via **Reset to Default**).
- **`normalizeHighlightSlotUpdateInput(input)`:**
  - Enforces valid `id IN (1, 2, 3, 4)` and trims `chapterBadge`, `tagline`, `storyProse` per `AppLanguage` within character caps.
  - Validates `productId` / `journalId` as trimmed non-empty IDs or `null` (when live Supabase mode is configured, `saveHighlightSlotInDatabase` also requires valid UUIDs or `null`).
  - Rejects `isEnabled === true && productId === null` (`"Select an active fragrance before enabling this showcase slot."`).
- **`resolveLiveHighlightStories(slots, products, articles)` (in `src/lib/highlight-resolver.ts`):**
  - Keeps only slots with `slot.isEnabled === true` whose linked `productId` matches a live active product (`product.isActive === true`), ordered by `slot.id ASC`.
  - Sets `chapterNumber: \`0${visibleIndex + 1} / 0${visibleCount}\`` (dynamic denominator `N`!).
  - Derives live values from `product`: `slug`, `name`, `priceFormatted` (`formatRupiah(getStartingPrice(product.variants))`), `volumeLabel` (`Eau de Parfum · ${primarySize}`), `heroImage` / `thumbnailImage` (primary `product.images`), `accords` (`top + middle + base` first 3 unique notes joined by ` · `, or empty), and `ambientAccent = getProductThemeColor(product)` + paired dark canvas `ambientBg` derived deterministically via `deriveDarkCanvasFromAccent(ambientAccent)`.
  - Links `journalSlug` only if `slot.journalId` matches a `journal_articles` entry where `isPublished !== false`.
  - Resolves localized text per `en` and `id`: prefers trimmed `slot.locales[lang].chapterBadge` (defaulting to `CHAPTER ONE .. CHAPTER FOUR` / `BABAK SATU .. BABAK EMPAT`), `tagline` (fallback `product.tagline || ''`), and `storyProse` (fallback `product.description`).
- **Client/Server Isolation, Pre-Migration Detection & Dual-Mode Data (`highlight-defaults.ts`, `highlight-data.ts`):**
  - Keep synchronous `HIGHLIGHT_STORIES` (exported from `src/lib/highlight-defaults.ts` and re-exported by `highlight-data.ts` + `mock-data.ts` so client bundles avoid pulling `supabase/server.ts`) and `getHighlightStories()`.
  - Add `isMissingHighlightTableError` (`PGRST205` & `42P01`), `remapFallbackSlotsToEntities`, `getHighlightSlotConfigsWithStatus`, `getHighlightSlotConfigs`, `fetchLiveHighlightStories`, and `saveHighlightSlotInDatabase` with `memoryHighlightStore` fallback when Supabase is unconfigured (when Supabase IS configured and live rows exist with `0` active enabled slots, `fetchLiveHighlightStories()` returns `[]` so `#highlight-showcase` hides instead of rendering stale mock slugs; when `public.highlight_slots` is missing pre-migration, fallback slots remap cleanly by slug onto real DB UUIDs so non-UUID mock IDs never leak into `/admin/highlights`).

### 2.3 Shared Translation & Server Actions
- Extract `src/lib/mymemory-translate.ts` (`translateSegmentWithMyMemory`) from `src/lib/hero-translate.ts` so both `hero-translate.ts` and new `src/lib/highlight-translate.ts` share identical HTTP timeout, HTML entity decoding, and `MYMEMORY WARNING` / 429 guards.
- New Server Actions in `src/actions/highlights.ts`:
  - `saveHighlightSlotAction(input)` — RBAC guard (`resolveBackofficeActor` / `isBackofficeRole`), `saveHighlightSlotInDatabase`, then invalidates `updateTag('highlights')`, `revalidatePath('/')`, `revalidatePath('/admin/highlights')`, `revalidatePath('/admin')`.
  - `translateHighlightCopyAction({ from, to, copy })` — RBAC guard + MyMemory draft translation across `chapterBadge`, `tagline`, `storyProse`.
- Wire `updateTag('highlights')` into `revalidateAllCatalogPaths()` (`src/actions/catalog.ts`) and `revalidateAllJournalPaths()` (`src/actions/journal.ts`), and add `getCachedHighlightStories()` (`'use cache'`, `cacheTag('highlights')`, `'products'`, `'journal'`) in `src/lib/storefront-cache.ts`.

---

## 3. Storefront Showcase, Backoffice Studio UI & Verification

### 3.1 Public Storefront Showcase (`src/app/(storefront)/page.tsx` & `src/components/home/ProductHighlightShowcase.tsx`)
- **`HomePage`:** Moves `<ProductHighlightShowcase stories={stories} />` inside an async `<HomeHighlightsSection />` wrapped by `<Suspense>` calling `await getCachedHighlightStories()`, keeping `/` `○` Static (zero `cookies()`).
- **`ProductHighlightShowcase.tsx`:** If `propStories` is explicitly passed and `propStories.length === 0`, return `null` (hides empty showcase in live DB mode when zero active featured slots exist). Clamp `currentIndex` safely if slide count changes.
- **`HighlightSlideStage.tsx`:**
  - Read `const localized = story.locales?.[lang] ?? hl.stories[story.id];` so live database stories dynamically follow client-side `EN | ID` language switching!
  - Wrap `<h3>` (`min-w-0 max-w-[9ch] ...`) + optional `<AdminQuickEditButton href={`/admin/highlights?slot=${story.slotId}`} ariaLabel={hl.editHighlightAria(story.slotId)} variant="detail" tone="hero" />` (rendered only when `!hideQuickEdit && story.slotId`) inside `flex items-start justify-between gap-4`. Keep `heroImage` fallback if a selected product has zero images (display neutral Atelier gradient monogram block instead of broken Next/Image `src=""`).

### 3.2 Backoffice Studio (`/admin/highlights` + Catalog Integration)
- **`AdminHeaderTabs.tsx`:** Add 7th tab `{ href: '/admin/highlights', label: labels.highlights, active: pathname.startsWith('/admin/highlights') }`.
- **Modular Admin Components (`< 220` LOC each, reusing `Hero` patterns):**
  - `src/app/admin/highlights/page.tsx`: Reads `searchParams.slot` inside `<Suspense>` -> `parseHighlightSlotParam(...)`, loads `Promise.all([getHighlightSlotConfigsWithStatus(), fetchAdminProducts(), fetchLiveArticles({ includeDrafts: true })])`, remaps pre-migration fallback slots via `remapFallbackSlotsToEntities`, and renders `HighlightEditorClient`.
  - `src/components/admin/highlights/{HighlightEditorClient,HighlightSlotSelector,HighlightActionToolbar,HighlightPickerCard,HighlightLocaleColumn,HighlightPreviewPane}.tsx`: Slot `01..04` selector cards with active/archived/disabled indicators, top `migrationMissing` alert when `PGRST205` is active, product picker `<Select>` (auto-syncing `Short Tagline` & `Full Description` on selection change) + optional journal article `<Select>`, enable toggle, side-by-side `ID`/`EN` columns with per-column **Reset to Default** buttons (`deriveProductDefaultCopy`), `Auto-Translate ID -> EN` / `EN -> ID`, bottom inline `role="status"` feedback above **Save Slot & Publish**, and full-width **Live Showcase Preview** wrapping `<HighlightSlideStage hideQuickEdit />` in a `LanguageContext.Provider` override for `EN`/`ID`.
- **`CatalogTable.tsx` & `BasicInfoFields.tsx`:**
  - `AdminPage` passes highlight slots (`highlightSlots`) to `CatalogTable.tsx`, showing a gold pill badge (`Slot 01..04` clickable link to `/admin/highlights?slot=N`) alongside active products; removes zero-visibility guessing.
  - Replace the non-functional checkbox `"Feature in Highlight Collection"` in `BasicInfoFields.tsx` with a compact contextual notice / link (`"Manage Homepage Highlight Collection -> /admin/highlights"`) while preserving `isFeatured` field passthrough cleanly in `ProductFormCoordinator.tsx` (`catalog-mutations.ts`) so existing DB rows & `<Image priority>` behavior suffer zero regression.

### 3.3 Failure Modes, Edge Cases & Verification Checklist
| Scenario | Guaranteed Behavior |
| :--- | :--- |
| **Highlighted product archived (`is_active = false`) or deleted** | Hidden cleanly from `#highlight-showcase` on `/`; remaining visible slots renumber `01 / N .. N / N`; `/admin/highlights` displays an amber warning badge on that slot so staff can reassign a live fragrance. |
| **Linked journal article set to draft (`is_published = false`) or deleted** | Public slide hides `"Read its story ↗"` (`journalSlug = undefined`); essay link still preserved safely or cleared (`ON DELETE SET NULL`) without broken URLs. |
| **0 enabled active slots in live DB** | `#highlight-showcase` returns `null` rather than rendering fake mock products with broken `404` links. |
| **Offline / unconfigured Supabase** | Falls back deterministically to seeded mock `HighlightSlotConfig[]` backed by `MOCK_PRODUCTS`. |
| **Zero `Product` image fallback** | If chosen active product lacks `product_images`, stage renders an Atelier fallback surface cleanly without crashing `<Image>`. |

**Verification Gates:**
1. `node --experimental-strip-types --test tests/highlights.test.ts tests/catalog.test.ts` (`0` failures; includes `resolveLiveHighlightStories` with archived product/draft journal, empty live list, validation bounds, MyMemory error guards, and `parseHighlightSlotParam`).
2. `npm run drift:check` (`< 250` LOC on all files including `src/types/index.ts`, `HeroEditorClient.tsx`, `BasicInfoFields.tsx`, `CatalogTable.tsx`; zero emojis).
3. `npm test` -> `0` failures.
4. `npm run build:check` -> `tsc --noEmit && next build`, `/` remains `○` Static, `/admin/highlights` builds cleanly (`◐`).
