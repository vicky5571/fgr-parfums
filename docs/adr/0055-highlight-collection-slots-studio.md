# ADR-0055: Curated Highlight Collection Slots Schema & Backoffice Studio (`/admin/highlights`)

- **Status:** Accepted & Implemented (`Checkpoint 1` Approved — Option 1 Shipped `5159f20` + `6db2a34`)
- **Date:** 2026-12-01
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0006, ADR-0009, ADR-0040, ADR-0041, ADR-0042, ADR-0043, ADR-0047, ADR-0051

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. Context & Business Problem

Under [ADR-0009](0009-homepage-cinematic-product-highlight-showcase.md), the homepage showcase (`#highlight-showcase`, [ProductHighlightShowcase.tsx](../../src/components/home/ProductHighlightShowcase.tsx)) displays curated fragrance chapters (`01 / 04`..`04 / 04`) with bilingual storytelling copy, pricing, notes/accords, atmospheric colors, and optional journal article links (`Read its story`). However, [HomePage](../../src/app/(storefront)/page.tsx) calls synchronous hardcoded `getHighlightStories()` ([src/lib/highlight-data.ts](../../src/lib/highlight-data.ts)) overlaid by static EN/ID prose in [home-highlights.ts](../../src/lib/i18n/home-highlights.ts). Meanwhile, the `"Feature in Highlight Collection"` checkbox (`products.is_featured`) inside `/admin/products/[id]/edit` ([BasicInfoFields.tsx](../../src/components/admin/form/BasicInfoFields.tsx)) only affects `priority` image loading on `/catalog` and has **zero effect** on Homepage Highlights.

This architectural split creates four operational failures:
1. **Placebo Admin Control & Broken Storefront Links:** Toggling `isFeatured`, editing prices/images, or archiving products in `/admin` never updates `#highlight-showcase`, causing stale prices (`Rp 189.000` vs `Rp 195.000`) and potential `404` links when live catalogs differ from mock fixtures.
2. **Zero Visibility & Cardinality Controls:** [CatalogTable.tsx](../../src/components/admin/CatalogTable.tsx) shows no featured status; an unconstrained boolean allows `0` or `> 4` products while [HighlightControls.tsx](../../src/components/home/HighlightControls.tsx) enforces a 4-slot layout (`grid-cols-2 lg:grid-cols-4`, `0${index + 1}`) and needs explicit ordering (`Slot 01..04`).
3. **Bilingual Narrative & Journal Linking Gap:** `Product` stores single-language copy, whereas the showcase requires paired EN/ID editorial storytelling and optional article links (`journal_articles`).
4. **Strict Architectural Invariants:** [src/types/index.ts](../../src/types/index.ts) is at `243/250` LOC (requiring separate `src/types/highlight.ts` extraction), all `src/` modules must stay `< 250` LOC, `/` must remain `○` Static via cookie-less `'use cache'` ([ADR-0051](0051-persistent-storefront-shell-pending-feedback-and-router-caching.md)), and database RLS must enforce `'admin' | 'superadmin'` write authorization ([ADR-0042](0042-production-supabase-integration-and-hardened-rls.md), [ADR-0043](0043-multi-role-rbac-profiles-and-user-management.md)).

---

## 2. Options Considered

### Option 1 (Chosen): Fixed 4-Slot `public.highlight_slots` Table + `/admin/highlights` Studio (Hero Twin Pattern, `ADR-0047`)
- **Database Schema (`public.highlight_slots`):** Add fixed-slot table (`id SMALLINT PRIMARY KEY CHECK (id BETWEEN 1 AND 4)`, mirroring `bespoke_vessels` & `hero_acts`) storing `product_id UUID REFERENCES public.products(id) ON DELETE SET NULL`, `journal_id UUID REFERENCES public.journal_articles(id) ON DELETE SET NULL`, `is_enabled BOOLEAN NOT NULL DEFAULT true`, bilingual showcase fields (`chapter_badge_en/id`, `tagline_en/id`, `story_prose_en/id`), optional `hero_image_override` / `ambient_accent` override, and `updated_at TIMESTAMPTZ`. Index FK columns (`product_id`, `journal_id`) and enforce public `SELECT` + backoffice `('admin', 'superadmin')` RLS policies with `REVOKE DELETE`.
- **Live Join Resolution (`src/lib/highlight-data.ts` & `src/lib/storefront-cache.ts`):** Storefront reads enabled slots joined with active live products (`products.is_active = true`) and published journals (`journal_articles.is_published = true`). All commerce facts (`slug`, `name`, starting `priceFormatted`, `volumeLabel`, `heroImage`, `accords`, default glow via `getProductThemeColor`) are derived dynamically from live catalog records so prices and links never drift. Archived/deleted products drop cleanly from public output without `404` links.
- **Admin UI (`/admin/highlights` + Catalog Indicator):** Add `HIGHLIGHTS` tab in [AdminHeaderTabs.tsx](../../src/components/admin/AdminHeaderTabs.tsx) mirroring `/admin/hero`: Slot 01–04 selector tabs, active Product dropdown (with archived-product warning banner), optional Journal dropdown, optional accent color/image selector, side-by-side EN/ID narrative editor with zero-key MyMemory draft auto-translate, and Live Preview using `<HighlightSlideStage />`. Add slot badge indicator in [CatalogTable.tsx](../../src/components/admin/CatalogTable.tsx) and eliminate conflicting placebo checkbox UX in [BasicInfoFields.tsx](../../src/components/admin/form/BasicInfoFields.tsx).
- **Pros:** Enforces `1–4` cardinality and explicit `01..04` sequencing; preserves bilingual EN/ID editorial prose; 1-screen management with live visual preview; live catalog prices/images/links never go stale; FK `ON DELETE SET NULL` prevents broken relations.
- **Cons / Risks:** Requires running a new SQL migration (`public.highlight_slots` + `dashboard-bootstrap.sql`); adds a 7th tab in `AdminHeaderTabs.tsx`.

### Option 2: Zero-Migration Live-Sync from Existing `products.is_featured` Flag
- Keep database schema unchanged. On `/`, filter active `products` where `isFeatured === true` (capped at `4`), auto-deriving copy directly from single-language `product.tagline` & `product.description`, matching journal via `relatedProductSlugs`, and adding a `Featured (N/4)` toggle column inside `CatalogTable.tsx`.
- **Pros:** Zero SQL migration; fast rollout with smallest change set.
- **Cons / Risks:** No explicit Babak 01–04 ordering (falls back to `created_at DESC`); loses bilingual `EN`/`ID` narrative fidelity (`description` shows in one language across both toggles); lacks centralized live preview studio.

### Option 3: Extend `public.products` with `highlight_slot` Column (Inside Product Form)
- Add nullable unique `highlight_slot` (`1..4`) directly onto `public.products` and edit highlight copy inside `ProductFormCoordinator.tsx`.
- **Cons / Risks:** Scatters showcase curation across N product edit pages without side-by-side chapter management or live stage preview; mixes homepage marketing concerns into catalog master tables.

---

## 3. Deep Trade-Off Matrix

| Evaluation Dimension | Option 1: `highlight_slots` + `/admin/highlights` **(Chosen)** | Option 2: Existing `products.is_featured` Live-Sync | Option 3: `highlight_slot` on `public.products` |
| :--- | :--- | :--- | :--- |
| **Business & Operational Continuity** | **Highest** — 1 central showcase studio with Slot 01–04 ordering, bilingual editorial prose, live preview, & zero `404` risk | Fast to deploy, weak editorial workflow (no ordering, no EN/ID parity, split edits) | Medium (enforces order, no live preview studio) |
| **Engineering Cost & `< 250 LOC` Hygiene** | **Clean Modularity** — Mirrors `hero_acts` (`src/types/highlight.ts`, `highlight-validation.ts`, thin coordinator slices `< 250` LOC) | Minimal code, high editorial limitation | Bloats `ProductFormCoordinator.tsx` / `Product` SSOT |
| **Data Integrity, Security & Performance** | **Strong** — PostgreSQL FK constraints + FK indexes + `app_metadata` RLS + cookie-less `'use cache'` (`products`, `highlights`, `journal`) keeping `/` `○` Static | Same caching safety, no DB ordering constraint (`> 4` risk) | Nullable unique constraint complexity in CRUD |

---

## 4. Decision & Architectural Contracts

We adopt **Option 1: Fixed 4-Slot `public.highlight_slots` Table + `/admin/highlights` Studio**.

1. **SSOT Domain Types (`src/types/highlight.ts` -> re-exported from [src/types/index.ts](../../src/types/index.ts)):**
   - Author slot configuration types (`HighlightSlotId = 1 | 2 | 3 | 4`, `HighlightLocaleCopy`, `HighlightSlotConfig`, `HighlightSlotUpdateInput`) in a dedicated type file so `src/types/index.ts` stays `< 250` LOC.
2. **PostgreSQL `public.highlight_slots` Schema & RLS (`supabase/migrations/20261201000001_create_highlight_slots.sql` + [dashboard-bootstrap.sql](../../supabase/dashboard-bootstrap.sql)):**
   - Fixed rows `id SMALLINT PRIMARY KEY CHECK (id BETWEEN 1 AND 4)` with nullable FK `product_id UUID REFERENCES public.products(id) ON DELETE SET NULL`, `journal_id UUID REFERENCES public.journal_articles(id) ON DELETE SET NULL`, `is_enabled BOOLEAN`, EN/ID text fields (`chapter_badge_*`, `tagline_*`, `story_prose_*`), `updated_at` trigger, and indexes `idx_highlight_slots_product_id` / `idx_highlight_slots_journal_id`.
   - Idempotent slug-resolved seed sets `is_enabled` dynamically via `EXISTS (SELECT 1 FROM public.products p WHERE p.slug = s.product_slug)` so missing demo products start cleanly disabled (`product_id = NULL, is_enabled = false`).
   - RLS: public `SELECT` (`TO anon, authenticated` `USING (true)`), backoffice `INSERT` / `UPDATE` (`TO authenticated` requiring `COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin')`), `REVOKE DELETE`.
3. **Client/Server Module Split, Storefront Live Resolution & Caching (`src/lib/highlight-{defaults,validation,resolver,data}.ts` & [storefront-cache.ts](../../src/lib/storefront-cache.ts)):**
   - Isolate client-safe seeded constants (`highlight-defaults.ts`) and pure live join resolution (`highlight-resolver.ts`) from server/Supabase CRUD (`highlight-data.ts`) so client bundles (`ProductHighlightShowcase.tsx`, `HighlightPreviewPane.tsx`, `mock-data.ts`) never pull `supabase/server.ts` (`next/headers`).
   - Detect both Postgres `42P01` and PostgREST `PGRST205` missing-table responses (`isMissingHighlightTableError`), remap pre-migration fallback slots onto real DB UUIDs (`remapFallbackSlotsToEntities`), and expose `getCachedHighlightStories()` (`'use cache'`, `cacheTag('highlights', 'products', 'journal')`).
   - Save/delete/toggle actions across highlights (`saveHighlightSlotAction`), catalog (`src/actions/catalog.ts`), and journal (`src/actions/journal.ts`) call `updateTag('highlights')` alongside existing tags so `/` stays `○` Static while syncing immediately on product price/image/status edits.
4. **Backoffice Studio (`/admin/highlights`) & Product-Detail Copy Sync:**
   - Add `HIGHLIGHTS` tab in `AdminHeaderTabs.tsx`, backed by modular `< 220` LOC components (`HighlightEditorClient`, `HighlightSlotSelector`, `HighlightActionToolbar`, `HighlightPickerCard`, `HighlightLocaleColumn`, `HighlightPreviewPane`) with zero-key MyMemory draft translation (`mymemory-translate.ts`) and full-width `HighlightSlideStage` preview (`LanguageContext.Provider` override).
   - Map `tagline_*` / `story_prose_*` UI fields to **Short Tagline** & **Full Description** (`160` / `600` char caps), automatically syncing from selected `Product` detail (`applyProductCopyToSlot`) while preserving `chapterBadge` and providing a per-locale **Reset to Default** button (`deriveProductDefaultCopy`).
   - Replace the disconnected `"Feature in Highlight Collection"` checkbox in [BasicInfoFields.tsx](../../src/components/admin/form/BasicInfoFields.tsx) with a Studio action link (retaining `isFeatured` pass-through in `ProductFormCoordinator.tsx`) and display clickable `Slot 01..04` pills inside [CatalogTable.tsx](../../src/components/admin/CatalogTable.tsx).

---

## 5. Consequences & Accepted Technical Debt
- **Positive:** Resolves the non-functional Highlight checkbox bug completely; guarantees 100% live synchronization of price, image, variants, notes, and active status; empowers bilingual `EN`/`ID` curation and chapter sequencing in one screen with live preview.
- **Negative / Accepted Technical Debt:**
  - Introduces a new Supabase migration (`public.highlight_slots`) that must be executed in the live Supabase SQL Editor (and kept idempotent in `dashboard-bootstrap.sql`).
  - Reuses public MyMemory free translation tier (`ADR-0047`), inheriting daily IP rate limits and requiring curator review before saving.
