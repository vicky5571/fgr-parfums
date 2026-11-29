# ADR-0042: Production Supabase Integration, Dual-Client Caching Split, and Hardened `app_metadata` Admin RLS

- **Status:** Accepted
- **Date:** 2026-11-29
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0001, ADR-0010, ADR-0016, ADR-0019, ADR-0024, ADR-0028, ADR-0029, ADR-0031, ADR-0032, ADR-0037, ADR-0038, ADR-0040, ADR-0041

---

## 1. Context & Business Problem

FRG Parfume operates in dual-mode: falling back to in-memory TypeScript fixtures when Supabase environment variables are absent, and querying live Supabase (PostgreSQL, Auth, Storage) once configured. While local development works against in-memory fixtures, moving to production with an active Vercel deployment and a live Supabase project exposes **5 verified architectural blockers**:

1. **Next.js 16 `cacheComponents: true` Build Failure & Dynamic `cookies()` Contention:** Public storefront fetchers ([catalog.ts](../../src/lib/catalog.ts), [journal.ts](../../src/lib/journal.ts), [notes-data.ts](../../src/lib/notes-data.ts), [note-categories.ts](../../src/lib/note-categories.ts), [bespoke-vessels.ts](../../src/lib/bespoke-vessels.ts)) currently instantiate [createServerSupabaseClient()](../../src/lib/supabase/server.ts) (which invokes `cookies()` from `next/headers`). Verified against `next build` with Supabase env vars populated: `/bespoke` exits build with an uncached-data prerender error, `generateStaticParams()` in `/products/[slug]` and `/journal/[slug]` catches `cookies()` errors and falls back to mock slugs, and `/`, `/journal`, and `/admin/*` trigger the same `cookies()` prerender violations.
2. **PostgreSQL `UUID` Type Rejections (`22P02`) on Writes:** Tables `products`, `product_variants`, `product_images`, and `journal_articles` define `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`, whereas create paths generate prefixed string IDs (`prod-...`, `var-...`, `img-...`, `art-...`) in [src/actions/catalog.ts](../../src/actions/catalog.ts), [catalog-mutations.ts](../../src/lib/catalog-mutations.ts), and [journal-mutations.ts](../../src/lib/journal-mutations.ts). In addition, child table writes skip `.error` verification and leave orphaned images when empty arrays are saved.
3. **Broken Admin Edit Lookups & Silent Mock Fallbacks:** [admin/journal/[id]/edit/page.tsx](../../src/app/admin/journal/%5Bid%5D/edit/page.tsx) matches mock fixtures first and queries live DB by `slug` instead of UUID `id` (`JournalTable` links with `article.id`), causing 404s on live articles; [admin/products/[id]/edit/page.tsx](../../src/app/admin/products/%5Bid%5D/edit/page.tsx) runs `.or('id.eq.${id},slug.eq.${id}')` (which errors on Postgres `UUID` columns when passed non-UUID slugs); [admin/page.tsx](../../src/app/admin/page.tsx) displays `MOCK_PRODUCTS` whenever DB has 0 products; and related-product helpers in `/journal/[slug]` and `/admin/journal/*` query mock-only `getAllProducts()` / `getProductBySlug()`.
4. **Next.js Image Optimization & Supabase API Key Compatibility:** [next.config.ts](../../next.config.ts) lacks `images.remotePatterns` for `*.supabase.co` public storage objects uploaded by product and journal editors, and inline env checks across 20+ modules check only `NEXT_PUBLIC_SUPABASE_ANON_KEY` / `SUPABASE_SERVICE_ROLE_KEY` rather than supporting Supabase's newer `Publishable` (`sb_publishable_...`) and `Secret` (`sb_secret_...`) keys cleanly alongside legacy keys.
5. **Migration Naming, Seed Drift & Broad `authenticated` RLS Trust:**
   - `20261123_rename_product_category_to_gender.sql` uses an 8-digit prefix instead of the 14-digit `YYYYMMDDHHMMSS_` convention expected by Supabase CLI.
   - `supabase/seed.sql` inserts into deleted column `category` instead of `gender`, references missing `.svg` assets instead of `public/images/products/*.jpeg`, and omits the active storefront catalog & 3 remaining journal essays.
   - Existing RLS write policies trust any `authenticated` user (`auth.uid() IS NOT NULL` or `USING (true)` on `journal_articles`), creating privilege-escalation risk if public auth signups are ever enabled in Supabase Dashboard.

---

## 2. Options Considered

### Option 1: Dual-Client Public/Auth Split + Full Schema, UUID, Admin & Storage Alignment
- Introduce a cookie-less `createPublicSupabaseClient()` for public `SELECT` queries alongside cookie-backed `createServerSupabaseClient()` for admin reads/mutations, generate `crypto.randomUUID()` IDs, fix admin edit/empty-DB handling, configure `images.remotePatterns`, fix `seed.sql` and migration naming, and rely on disabling public Signups in Supabase Auth.
- *Pros:* Preserves `cacheComponents: true` static/PPR caching (`ADR-0019`), minimal complexity, fast deployment.
- *Cons / Risks:* Write RLS remains open to any `authenticated` session; accidental signup enablement or future non-admin auth features would grant backoffice write access.

### Option 2: Force Request-Time Dynamic SSR Everywhere (Disable `cacheComponents` or `connection()`)
- Keep `createServerSupabaseClient()` (`cookies()`) for all queries and either remove `cacheComponents: true` or force dynamic rendering across routes.
- *Pros:* Single server client constructor everywhere.
- *Cons / Risks:* Breaks `ADR-0019` & `ADR-0041` static storefront edge performance, forces serverless execution on Vercel per anonymous shopper visit, and prevents `generateStaticParams()` from pre-rendering live database slugs.

### Option 3 (Selected): Dual-Client Public/Auth Split + Hardened `app_metadata` Admin Role Claims in All RLS Policies
- Adopt the full dual-client (`createPublicSupabaseClient` vs cookie-backed `createServerSupabaseClient`), `<Suspense>` admin boundary, `crypto.randomUUID()`, `next/image` CDN allowlist, centralized key env helper (`Publishable`/`Anon` + `Secret`/`Service Role`), and 6-product / 4-essay / 10-note / 2-vessel seed alignment, **plus** harden every RLS write policy, storage write policy, middleware guard, and login/setup flow on immutable `app_metadata.role = 'admin'`.
- *Pros:* Preserves `ADR-0019` storefront performance while enforcing database-level defense-in-depth authorization (`security-rls-basics`, `security-rls-performance`), protecting write operations and unpublished drafts/archived products even if public auth features are introduced later.
- *Cons / Risks:* Requires a hardening RLS migration, passing `app_metadata: { role: 'admin' }` during `/admin/setup`, and promoting any manually created Dashboard auth user with an explicit SQL update before first login.


---

## 3. Deep Trade-Off Matrix

| Evaluation Dimension | Option 1: Dual-Client Only | Option 2: Force Dynamic SSR | Option 3: Dual-Client + `app_metadata` Admin RLS **(Selected)** |
| :--- | :--- | :--- | :--- |
| **Business & Operational Continuity** | High fast storefront; requires manually disabling Supabase signups to stay safe | Slower storefront; serverless invocation on every shopper load | **Highest** — Instant storefront + full rollbackable SQL + immune to accidental public signup exposure |
| **Engineering Cost & `< 250 LOC` Compliance** | Low-Moderate refactor | Lowest client split, high architecture regression (`ADR-0019`) | **Moderate** — Shared `src/lib/supabase/env.ts` actually shrinks boilerplate across 20+ files |
| **Security & Data Integrity (`supabase-postgres-best-practices`)** | Relies on role membership alone (`auth.uid() IS NOT NULL` BOLA/role trap) | Same RLS weakness as Option 1 | **Strict Defense-in-Depth** — `(SELECT auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'` cached once per query + `update_updated_at_column()` `SET search_path = ''` + `crypto.randomUUID()` |

---

## 4. Decision & Architectural Contracts

We adopt **Option 3**:

1. **Dual Server Client Split & Centralized Env Helper (`src/lib/supabase/`):**
   - `src/lib/supabase/env.ts`: Single helper exporting static env reads supporting both `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || NEXT_PUBLIC_SUPABASE_ANON_KEY` and server-only `SUPABASE_SECRET_KEY || SUPABASE_SERVICE_ROLE_KEY`.
   - `src/lib/supabase/public.ts`: Cookie-less `createPublicSupabaseClient()` using `@supabase/supabase-js` (`persistSession: false`) for public read queries (`fetchLiveProducts`, `fetchLiveProductBySlug`, `fetchLiveArticles` when `!includeDrafts`, `getAllNotesWithUsage`, `getAllNoteCategories`, `getAllBespokeVessels`) — safe in `generateStaticParams()`, `<Suspense>`, and `revalidatePath()` invalidation (`ADR-0019` preserved).
   - `src/lib/supabase/server.ts`: Cookie-backed `createServerSupabaseClient()` retained strictly for `/admin/**` server reads and authenticated mutations, paired with `<Suspense>` boundaries across `/admin/*`, `/bespoke`, `/`, and `/journal*` pages to satisfy Next.js 16 `cacheComponents: true`.
2. **Hardened `app_metadata.role = 'admin'` Auth & RLS (`supabase/migrations/20261129000002_harden_admin_rls_and_search_path.sql`):**
   - Rewrite admin policies across `products`, `product_variants`, `fragrance_notes`, `product_notes`, `product_images`, `journal_articles`, `bespoke_vessels`, and `storage.objects` (`product-images`) using `(SELECT auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'` (never user-editable `user_metadata`), harden `public.update_updated_at_column()` with `SET search_path = ''` and `pg_catalog.now()`, and ensure least-privilege `GRANT SELECT` / DML grants.
   - Update `setupFirstAdminAction` ([src/actions/auth.ts](../../src/actions/auth.ts)) to assign `app_metadata: { role: 'admin' }`, enforce `app_metadata?.role === 'admin'` inside `loginAdminAction`, `src/middleware.ts`, and `AdminNavButton.tsx`, and document the Dashboard SQL promotion snippet if an admin account is created manually outside `/admin/setup`.
3. **UUID Generation, Strict Admin Edit Queries & Image CDN Config:**
   - Replace `prod-*`, `var-*`, `img-*`, and `art-*` synthetic strings with `crypto.randomUUID()` when writing to Supabase (`offline` mock mode preserves readable mock IDs), verify `.error` on every variant/image child operation, and handle empty `images` arrays cleanly.
   - Fix `/admin/products/[id]/edit`, `/admin/journal/[id]/edit`, `/admin/journal/new`, `/admin`, and `/journal/[slug]` to query Supabase cleanly (checking UUID format before `.eq('id', ...)` vs `.eq('slug', ...)`, never shadowing Supabase with `MOCK_*` fixtures when Supabase is enabled).
   - Add `images.remotePatterns` (`https://*.supabase.co/storage/v1/object/public/**`) to [next.config.ts](../../next.config.ts).
4. **Canonical 14-Digit Migrations, Consolidated SQL Bootstrap & Real Catalog Seed:**
   - Normalize `20261123_rename_product_category_to_gender.sql` → `20261123000001_rename_product_category_to_gender.sql` and fix [supabase/seed.sql](../../supabase/seed.sql) (`gender` column, idempotent seeding of all **6 storefront showcase products** with existing `.jpeg` assets in `public/images/products/`, **4 journal articles**, **10 master fragrance notes**, and **2 bespoke vessels**), plus provide a consolidated SQL Editor script for manual Dashboard execution.

---

## 5. Consequences & Accepted Technical Debt

### Positive
- Eliminates Next.js 16 `cacheComponents: true` build crashes while keeping public storefront pages fast and edge-cacheable.
- Protects all catalog, journal, bespoke vessel, and storage writes at the database layer via immutable `app_metadata.role = 'admin'`.
- Aligns Supabase schema, `seed.sql`, storage image rendering, and admin edit flows cleanly with zero runtime dependencies added.

### Accepted Negative Consequences / Technical Debt
- Administrators created directly in the Supabase Auth Dashboard UI (bypassing `/admin/setup`) require setting `raw_app_meta_data` (`{"role":"admin"}`) once via SQL before accessing `/admin`.
- Mock-only fallback remains active in development when Supabase env vars are unset; when Supabase env vars are set and an empty table is returned, `/admin` accurately displays `0` items rather than phantom mock data (storefront public routes retain mock fallback only on connection/config error).
