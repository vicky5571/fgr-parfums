# ADR-0056: Homepage Olfactory Guide Curation & Bilingual Settings (`/admin/journal/guide`)

- **Status:** Accepted & Implemented *(Navigation placement `/admin/journal/guide` superseded by [ADR-0057](0057-unified-backoffice-homepage-navigation.md))*
- **Date:** 2026-12-02
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0003, ADR-0016, ADR-0030, ADR-0041, ADR-0042, ADR-0043, ADR-0047, ADR-0051, ADR-0053, ADR-0055, ADR-0057

---

## 1. Context & Business Problem

The Homepage Olfactory Guide card (`src/components/home/OlfactoryGuideSection.tsx`, introduced in `ADR-0030`) currently operates as a semi-static showcase split into two columns:

1. **Left Editorial Intro Column (Hardcoded):** Eyebrow, serif heading, descriptive paragraph, and CTA pill label are read statically from `t.home.guide` in `src/lib/i18n/home.ts`, and the CTA `<Link href="/journal">` route is hardcoded in `OlfactoryGuideSection.tsx`. Non-engineering staff cannot update seasonal campaigns, localize messaging tweaks, or point the CTA to a featured article or custom internal destination without a code deploy.
2. **Right Curated Reading List (`01`–`03`, Algorithmic Only):** `HomePage` (`src/app/(storefront)/page.tsx`) resolves the list via `getCachedLiveArticles()` and `selectGuideArticles(articles, 3)` (`src/lib/journal-utils.ts`), which filters published articles and deterministically sorts by `GUIDE_CATEGORY_PRIORITY` (`OLFACTIVE_GUIDE > RITUAL > CRAFT > PROVENANCE`) and `publishedAt DESC`. Editors cannot hand-pick which specific 3 articles appear in slots `01`–`03` or override their homepage display order independently of publication timestamps.

### Architectural & Operational Constraints

- **7-Tab Header Budget (`AdminHeaderTabs.tsx`):** The backoffice primary navigation already holds 7 top-level tabs (`catalog`, `notes`, `vessels`, `journal`, `hero`, `highlights`, `users`), and `isJournal = pathname.startsWith('/admin/journal')` is already active for the journal domain. Adding an 8th top-level tab increases horizontal crowding on narrower laptop/tablet viewports.
- **SSOT File Ceiling (`src/types/index.ts`):** Currently `236` LOC against the `250` LOC cap enforced by `npm run drift:check`. New guide types must be modularized (`src/types/guide.ts` + thin re-export), mirroring `ADR-0055` (`src/types/highlight.ts`).
- **Static Storefront Preservation:** `/` (`HomePage`) must remain statically cached (`'use cache'` via `storefront-cache.ts`) with clean tag invalidation (`updateTag`) and graceful pre-migration resilience (`PGRST205` / `42P01` fallback) while supporting EN/ID language switching cleanly on the client.
- **Editorial Safety & Quick Entry:** Journal curators also need direct discovery from the public homepage (`AdminQuickEditButton`) and visibility inside `/admin/journal` (`JournalTable.tsx`) so deleting or unpublishing a pinned article is never done blindly.

## 2. Options Considered

### Option 1 (Selected): Contextual Sub-Route (`/admin/journal/guide`) + Single-Row Config Table (`public.olfactory_guide_settings`)

- Keep `AdminHeaderTabs.tsx` at 7 top-level tabs (`isJournal = pathname.startsWith('/admin/journal')` automatically highlights `JOURNAL` on `/admin/journal/guide`).
- Add contextual sub-navigation inside `/admin/journal` and `/admin/journal/guide` (`All Articles` ↔ `Homepage Guide 01–03`) plus `Guide 01..03` slot badges on rows inside `JournalTable.tsx`.
- Persist settings in a dedicated singleton table `public.olfactory_guide_settings` (`id SMALLINT PRIMARY KEY CHECK (id = 1)`) containing bilingual EN/ID intro fields (`eyebrow`, `heading`, `body`, `cta_label`), `cta_href`, and 3 indexed nullable `UUID` foreign keys (`slot_1_article_id`, `slot_2_article_id`, `slot_3_article_id` `REFERENCES public.journal_articles(id) ON DELETE SET NULL`); homepage visibility is derived automatically from whether at least 1 populated slot resolves to a published article (no manual `is_enabled` toggle).
- Surface a quick-edit entry (`AdminQuickEditButton` -> `/admin/journal/guide`) directly on `OlfactoryGuideSection.tsx` for authenticated admins.

### Option 2: New 8th Top-Level Tab (`/admin/guide`) + Generic JSONB / `UUID[]` Store

- Add an 8th top-level navigation item in `AdminHeaderTabs.tsx` separating guide curation from `/admin/journal`.
- Store left intro fields and curated article references inside a generic JSONB or `UUID[]` column.
- **Rejected:** Overcrowds `AdminHeaderTabs.tsx`, disconnects slot curation from the article authoring table where draft/publish/delete actions occur, and sacrifices PostgreSQL relational `ON DELETE SET NULL` referential integrity (`UUID[]` arrays cannot carry FK constraints).

### Option 3: `guide_slot_order` Column on `public.journal_articles` (Without Settings Table)

- Add a nullable `guide_slot_order` integer column directly onto `public.journal_articles` (`UNIQUE` per slot), keeping left intro text and CTA hardcoded in `src/lib/i18n/home.ts` and `OlfactoryGuideSection.tsx`.
- **Rejected:** Solves only half the request—staff still cannot edit the section eyebrow, heading, description, CTA label, or CTA target route without a developer deploy, and partial updates across multiple `journal_articles` rows introduce non-atomic swap races when swapping Slot 1 and Slot 2.

---

## 3. Deep Trade-Off Matrix

| Dimension | Option 1 (Sub-Route + `olfactory_guide_settings`) | Option 2 (8th Top Tab + JSONB / `UUID[]`) | Option 3 (Article Column Only) |
| :--- | :--- | :--- | :--- |
| **Business & Operational Continuity** | **High.** Editorial intro + 3 slots live in one form with live preview and EN/ID MyMemory translate; `JournalTable` badges warn before unpublishing/deleting pinned items; rollback is a single-row update. | **Medium.** Editors switch tabs between `/admin/journal` and `/admin/guide`; higher risk of stale IDs if articles are deleted without relational FK cascading. | **Low.** Cannot edit left intro text, toggle visibility, or change CTA route; multi-row swaps complicate editorial recovery. |
| **Engineering Cost & Complexity** | **Low–Moderate.** Mirrors proven `ADR-0055` (`highlight_slots`) patterns (`PGRST205`/`42P01` fallback, `src/types/guide.ts`, `updateTag`, `AdminQuickEditButton`); zero change to `AdminHeaderTabs.tsx`. | **Moderate.** Requires responsive resizing for 8 tabs in `AdminHeaderTabs.tsx` plus custom JSON schema migration & manual dangling-ID cleanup on article deletion. | **Low initial, high future rework.** Inevitably requires adding a separate singleton table later once copy/CTA edits are requested. |
| **Data Integrity & Performance** | **High.** 3 indexed nullable UUID FKs enforce referential integrity with `ON DELETE SET NULL`; atomic single-row `UPSERT` eliminates swap races; 1 tiny cached query paired with `journal` tag invalidation. | **Low–Medium.** No FK enforcement on `UUID[]`/JSONB IDs; dangling article references require runtime filtering and silent repair. | **Medium.** Unique constraint on `guide_slot_order` complicates atomic slot swaps (`UPDATE` collision mid-swap unless deferred constraints are added). |

## 4. Decision & Architectural Contracts

We adopt **Option 1**: contextual sub-route **`/admin/journal/guide`** inside the existing `JOURNAL` navigation domain backed by singleton table **`public.olfactory_guide_settings`**.

1. **Singleton Table with Relational FKs (`supabase/dashboard-bootstrap.sql` & dedicated migration):**
   - `public.olfactory_guide_settings` enforces `id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1)`.
   - Stores bilingual intro fields (`eyebrow_en`, `eyebrow_id`, `heading_en`, `heading_id`, `body_en`, `body_id`, `cta_label_en`, `cta_label_id`), `cta_href TEXT NOT NULL DEFAULT '/journal'`, `slot_1_article_id UUID NULL REFERENCES public.journal_articles(id) ON DELETE SET NULL`, `slot_2_article_id UUID NULL REFERENCES public.journal_articles(id) ON DELETE SET NULL`, `slot_3_article_id UUID NULL REFERENCES public.journal_articles(id) ON DELETE SET NULL`, and `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()` updated via the shared `update_updated_at_column()` trigger. Visibility requires no `is_enabled` flag: the section renders iff 1–3 curated slots resolve to published articles (`return null` when all 3 slots are `NULL` or unpublished).
   - Dedicated B-tree indexes cover each FK column (`slot_1_article_id`, `slot_2_article_id`, `slot_3_article_id`).
   - RLS grants public read access and restricts mutations to `COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin')`.
   - Idempotent migration seeds `id = 1` with the current EN/ID defaults from `src/lib/i18n/home.ts` and attempts slug-based slot pre-fill from seeded articles cleanly (`NULL` if absent).
2. **Modular Domain Types (`src/types/guide.ts` + SSOT re-export):**
   - Define `OlfactoryGuideSettings`, slot types, and loader metadata in `src/types/guide.ts` with a minimal re-export in `src/types/index.ts` (preserving the `< 250` LOC invariant checked by `npm run drift:check`).
3. **Static Caching, Invalidation & Pre-Migration Resilience (`src/lib/guide-data.ts`, `storefront-cache.ts`):**
   - Handle missing-table / post-migration lag errors (`PGRST205`, `42P01`) gracefully—mirroring `isMissingHighlightTableError` in `highlight-data.ts`—so `/` seamlessly renders `HOME_DICTIONARY` defaults + `selectGuideArticles(articles, 3)` before SQL execution.
   - Cache active settings inside `storefront-cache.ts` (`'use cache'` tagged `'olfactory-guide'`), and call `updateTag('olfactory-guide')` from both guide mutations and journal article publish/edit/delete mutations.
4. **Pure Validation & Storefront Rendering Contracts (`OlfactoryGuideSection.tsx`):**
   - Validate `ctaHref` with `sanitizeHeroHref` (from `src/lib/hero-utils.ts`), defaulting to `'/journal'`.
   - Enforce distinct article selection across slots `01`–`03` and ensure unpublished (`isPublished === false`) or deleted articles never render on `/`.
   - Bilingual copy fields resolve dynamically from active client locale (`en` / `id`) with `t.home.guide` dictionary fallback when blank.
   - Embed `AdminQuickEditButton` linking to `/admin/journal/guide` inside `OlfactoryGuideSection.tsx`.
5. **Backoffice Curation UX (`/admin/journal/guide` & `JournalTable.tsx`):**
   - Keep `AdminHeaderTabs.tsx` at 7 tabs (`isJournal = pathname.startsWith('/admin/journal')`).
   - Add shared sub-navigation between `All Articles` (`/admin/journal`) and `Homepage Guide 01–03` (`/admin/journal/guide`).
   - Provide live preview, EN/ID tabs + shared MyMemory auto-translation (`src/lib/mymemory-translate.ts`), and display `Guide 01`–`Guide 03` status badges inside `JournalTable.tsx`.

---

## 5. Consequences & Accepted Technical Debt

### Positive Consequences
- Full human editorial control over both the Olfactory Guide framing copy/CTA and exact `01`–`03` article ordering without code changes or redeploys.
- Zero regression to top-level backoffice header density (`AdminHeaderTabs.tsx` stays at 7 tabs) and zero SSOT bloat on `src/types/index.ts`.
- Strong relational integrity (`ON DELETE SET NULL`) prevents orphan article references if an article is removed.

### Negative Consequences & Accepted Debt
- **Fixed 3-Slot Cardinality:** Modeling slots as explicit columns (`slot_1_article_id`..`slot_3_article_id`) intentionally caps curation at 3 homepage slots. Expanding beyond 3 slots in the future would require adding columns or migrating slots to a normalized `olfactory_guide_slots` table.
- **Partial Language Fallbacks:** If an editor customizes `en` copy without translating `id` (until using the Auto-Translate button), Indonesian visitors either see the saved `id` text or static dictionary copy rather than auto-translated prose at request time.
- **Locked Behavioral Decisions (`Checkpoint 2`):** Partial curation (1–2 populated published slots) renders only those slots sequentially (`01..N`) without random algorithmic backfill (`selectGuideArticles` runs only when the table is unmigrated/`PGRST205`/`42P01`). Slot selectors restrict choices to published articles; unpublishing an already-pinned article hides it on `/` while keeping its slot FK intact with a clear Draft warning badge in backoffice UI. When all 3 slots are cleared (`NULL`), the homepage section automatically hides (`return null`), eliminating redundant manual visibility toggles.
