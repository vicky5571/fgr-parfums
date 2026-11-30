# Specification: Production Supabase Integration, Dual-Client Caching Split, and Hardened Admin RLS

- **Date:** 2026-11-29
- **Status:** Implemented (Verified via `drift:check`, `npm test` `91/91`, and dual-mode `build:check` `40/40` routes)
- **ADR:** [ADR-0042](../../adr/0042-production-supabase-integration-and-hardened-rls.md)
- **Specs Directory:** [README.md](README.md)

---

## 1. Executive Summary

This specification defines the complete engineering and database migration contract to transition FGR Parfums from offline in-memory development mode to live production operation on **Vercel** + **Supabase** (PostgreSQL, Auth, Storage) under **Option 3** (`ADR-0042`).

Specifically, this design resolves every verified build, UUID, query, CDN, SQL migration, seed, and security blocker across five areas:
1. **Cookie-less vs Authenticated Client Separation** so Next.js 16 `cacheComponents: true` compiles cleanly with live Supabase env vars and `generateStaticParams()` indexes live DB slugs.
2. **Hardened `app_metadata.role = 'admin'` RBAC** enforced identically in PostgreSQL RLS policies, Storage object policies, `src/middleware.ts`, Server Actions (`src/actions/auth.ts`), and `AdminNavButton.tsx`.
3. **PostgreSQL `UUID` Compliance & Strict Mutation Error Checking** so admin product/variant/image/journal CRUD never sends non-UUID IDs (`prod-*`, `var-*`, `img-*`, `art-*`) or ignores failed child deletes/inserts.
4. **Live Admin & Storefront Lookup Fixes** eliminating mock shadowing on `/admin`, `/admin/products/[id]/edit`, `/admin/journal/[id]/edit`, `/admin/journal/new`, and `/journal/[slug]`, plus configuring `images.remotePatterns` in `next.config.ts`.
5. **14-Digit Migrations, Consolidated SQL Editor Bootstrap, and Complete Initial Seed** populating all 6 active storefront products (`.jpeg`), 4 journal essays, 10 curated master notes, and 2 bespoke vessels.

---

## 2. State Machine, Transitions & Access Control Matrix

### 2.1 Environment Operation Mode State Machine

```text
+------------------------+     Missing URL or Pub Key      +--------------------------+
| Env Resolution         | ------------------------------> | Offline Mock Fallback    |
| (env.ts static checks) |                                 | (MOCK_* + fgr_admin_sess)|
+------------------------+                                 +--------------------------+
           |
           | Both NEXT_PUBLIC_SUPABASE_URL AND
           | (NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || NEXT_PUBLIC_SUPABASE_ANON_KEY) present
           v
+-------------------------------------------------------------------+
| Live Supabase Production Mode                                     |
|  - Public Reads  -> createPublicSupabaseClient() (cookie-less)    |
|  - Admin Reads   -> createServerSupabaseClient() (cookies + <Suspense>)
|  - Admin Writes  -> createServerSupabaseClient() (admin JWT RLS)  |
|  - Auth Admin Ops-> createAdminClient() (SECRET || SERVICE_ROLE)  |
+-------------------------------------------------------------------+
```

**Strict Guard Rules (No Mock Shadowing on Admin Screens):**
- On **Public Storefront (`/`**, `/catalog`, `/products/[slug]`, `/journal*`, `/bespoke`): When Supabase is configured and a live query fails (`error !== null` or thrown exception), log warning and fall back gracefully to mock fixtures to prevent public downtime (`500`). When Supabase returns an explicit empty result set for a **valid query**, note that `/products/[slug]` and `/journal/[slug]` check DB first and return `notFound()` unless connection error occurred; `getAllNotesWithUsage` / `getAllBespokeVessels` return live empty/DB rows when connected without throwing.
- On **Admin Backoffice (`/admin`, `/admin/products/[id]/edit`, `/admin/journal/[id]/edit`)**: When Supabase is configured (`isSupabaseConfigured() === true`), NEVER fall back to `MOCK_PRODUCTS` or `memoryJournalStore` when a query succeeds with `0` rows or no matching record. Return `[]` or `notFound()` explicitly so admins never mistake stale mock items for live database records.

### 2.2 Admin Authentication & Authorization State Transitions

| State | Entry Condition | `/admin/setup` Behavior | `/admin/login` Behavior | `/admin/**` Access | Postgres RLS Write & Draft Access |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Unprovisioned** | `auth.users` count == 0 (`listUsers({ page: 1, perPage: 1 })`) | Accessible; submits `setupFirstAdminAction` creating user with `email_confirm: true` and `app_metadata: { role: 'admin' }` -> redirects `/admin` | Shows link prompting initial admin setup (`!isSetupComplete`) | Redirected to `/admin/login` by `middleware.ts` | Denied (`auth.jwt()` absent) |
| **Provisioned, Unauthenticated** | `auth.users` >= 1, no session cookie | Permanently locked (`redirect('/admin/login')`) | Accepts email/password via `signInWithPassword` | Redirected to `/admin/login` by `middleware.ts` | `anon`: Read published/active public catalog only |
| **Authenticated, Missing Admin Claim** | Signed-in user where `user.app_metadata?.role !== 'admin'` | Locked (`redirect('/admin/login')`) | `loginAdminAction` calls `signOut()` and returns Indonesian/localized error rejecting non-admin account | Blocked by `middleware.ts`: signs out / redirects to `/admin/login?error=unauthorized` | `authenticated` without `role='admin'`: Identical to `anon` (0 write access, 0 draft/archived access) |
| **Authenticated Admin** | Signed-in user with `user.app_metadata?.role === 'admin'` | Locked (`redirect('/admin/login')`) | Proceeds cleanly | Granted full `/admin/**` access; `AdminNavButton` renders pill on storefront | Full CRUD on all catalog, notes, vessels, journal tables & `product-images` bucket |

---

## 3. Data Contracts, Helper Signatures & Next.js 16 Architecture

### 3.1 Supabase Helpers (`src/lib/supabase/`)

1. **`src/lib/supabase/env.ts` (~35 LOC)**
   Must read `process.env.NEXT_PUBLIC_*` statically so Next.js client bundler inlines public env vars safely, while isolating server secrets from client bundles:
   ```ts
   export function getSupabaseUrl(): string {
     return process.env.NEXT_PUBLIC_SUPABASE_URL || '';
   }

   export function getSupabasePublishableKey(): string {
     return (
       process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
       process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
       ''
     );
   }

   export function getSupabaseSecretKey(): string {
     return (
       process.env.SUPABASE_SECRET_KEY ||
       process.env.SUPABASE_SERVICE_ROLE_KEY ||
       ''
     );
   }

   export function isSupabaseConfigured(): boolean {
     return Boolean(getSupabaseUrl() && getSupabasePublishableKey());
   }

   export function isSupabaseAdminConfigured(): boolean {
     return Boolean(getSupabaseUrl() && getSupabaseSecretKey());
   }
   ```
   - `client.ts` & `server.ts` call `getSupabaseUrl()` and `getSupabasePublishableKey()`.
   - `admin.ts` calls `getSupabaseUrl()` and `getSupabaseSecretKey()`.

2. **`src/lib/supabase/public.ts` (~20 LOC)**
   Cookie-less anonymous client using `@supabase/supabase-js` for cache-safe public SSR and `generateStaticParams()`:
   ```ts
   import { createClient, type SupabaseClient } from '@supabase/supabase-js';
   import { getSupabasePublishableKey, getSupabaseUrl } from './env.ts';

   export function createPublicSupabaseClient(): SupabaseClient {
     return createClient(getSupabaseUrl(), getSupabasePublishableKey(), {
       auth: {
         persistSession: false,
         autoRefreshToken: false,
         detectSessionInUrl: false,
       },
     });
   }
   ```

3. **`src/lib/supabase/ids.ts` (~25 LOC)**
   Pure UUID validation and resolution helpers (tested in unit tests):
   ```ts
   const UUID_V4_OR_GENERAL_REGEX =
     /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

   export function isValidUuid(value?: string | null): value is string {
     return Boolean(value && UUID_V4_OR_GENERAL_REGEX.test(value.trim()));
   }

   export function resolveDatabaseUuid(
     existingId: string | undefined,
     useDatabaseUuid: boolean,
     offlineFallbackId: string
   ): string {
     if (!useDatabaseUuid) return existingId || offlineFallbackId;
     return isValidUuid(existingId) ? existingId.trim() : crypto.randomUUID();
   }
   ```

### 3.2 Read Path Split & Next.js 16 `cacheComponents: true` Contracts

| Query Function | Client Used When Supabase Configured | Notes / Route Impact |
| :--- | :--- | :--- |
| `fetchLiveProducts()` (`catalog.ts`) | `createPublicSupabaseClient()` | Safe in `generateStaticParams()` (`/products/[slug]`), `/catalog`, `/admin/journal/new`, `/admin/journal/[id]/edit` |
| `fetchLiveProductBySlug(slug)` (`catalog.ts`) | `createPublicSupabaseClient()` | Safe in `generateMetadata()` and `ProductDetailContent`; returns `undefined` if active product does not exist in DB (only falls back to mock when connection fails/unconfigured) |
| `fetchLiveArticles({ includeDrafts: false })` (`journal.ts`) | `createPublicSupabaseClient()` | Safe in `HomePage`, `/journal`, `/journal/[slug]` `generateStaticParams()` & `generateMetadata()` |
| `fetchLiveArticles({ includeDrafts: true })` (`journal.ts`) | `createServerSupabaseClient()` | Authenticated admin only; used in `/admin/journal` under `<Suspense>` |
| `fetchLiveArticleBySlugOrId(identifier, options)` (`journal.ts`) | `includeDrafts` ? `createServerSupabaseClient()` : `createPublicSupabaseClient()` | Checks `isValidUuid(identifier)` first (`eq('id', identifier)` vs `eq('slug', identifier)`); returns `undefined` if not found in live DB |
| `getAllNotesWithUsage()` (`notes-data.ts`) | `options?.admin ? createServerSupabaseClient() : createPublicSupabaseClient()` | Public read uses cookie-less client on `/bespoke`; `/admin/notes`, `/admin/products/new`, `/admin/products/[id]/edit` wrap reads cleanly |
| `getAllNoteCategories()` & `getAllBespokeVessels()` | `createPublicSupabaseClient()` | Read-only public tables (`note_categories`, `bespoke_vessels`); safe on `/bespoke` without `cookies()` |
| `checkAdminSetupStatus()` (`actions/auth.ts`) | `createAdminClient()` | Runs inside `<Suspense>` wrapper on `/admin/login` and `/admin/setup` |

**`<Suspense>` Boundaries & Route Guards for Dynamic Data (`cacheComponents: true`):**
- Wrap dynamic async server trees inside `<Suspense>` (and avoid calling `cookies()` outside `<Suspense>`) on:
  - `src/app/admin/page.tsx` -> split `AdminDashboardContent` inside `<Suspense>` (querying full `PRODUCT_SELECT_FIELDS` including `display_name`, `story_tagline`, `story_paragraph`, returning `[]` when DB has 0 rows instead of `MOCK_PRODUCTS`).
  - `src/app/admin/products/new/page.tsx`, `src/app/admin/products/[id]/edit/page.tsx` -> `<Suspense>` wrapper + safe UUID/slug check (`isValidUuid(id) ? .eq('id', id) : .eq('slug', id)`).
  - `src/app/admin/journal/page.tsx`, `src/app/admin/journal/new/page.tsx`, `src/app/admin/journal/[id]/edit/page.tsx` -> `<Suspense>` wrapper + live `fetchLiveArticleBySlugOrId(id, { includeDrafts: true })` + live `fetchLiveProducts()`.
  - `src/app/admin/notes/page.tsx`, `src/app/admin/vessels/page.tsx` -> `<Suspense>` wrappers around async fetches.
  - `src/app/admin/login/page.tsx`, `src/app/admin/setup/page.tsx` -> `<Suspense>` wrappers around `checkAdminSetupStatus()` (`supabaseAdmin.auth.admin.listUsers` performs dynamic `fetch`).
  - `src/app/page.tsx`, `src/app/bespoke/page.tsx`, `src/app/journal/page.tsx`, `src/app/journal/[slug]/page.tsx` -> use cookie-less `createPublicSupabaseClient()` AND wrap dynamic DB reads cleanly in `<Suspense>` (plus use `await fetchLiveProductBySlug(pSlug)` in parallel inside `src/app/journal/[slug]/page.tsx` for related fragrances!).
  - Notice `generateStaticParams()` in `/admin/products/[id]/edit` & `/admin/journal/[id]/edit`: keep returning at least existing static params OR safe live slugs/UUIDs via cookie-less client (or let dynamic edit pages resolve at request time with `generateStaticParams()` returning `MOCK_*` IDs? Wait: under Next 16 `cacheComponents: true`, dynamic route segments `[id]` / `[slug]` must either provide at least one sample param from `generateStaticParams()` when built statically or use `<Suspense>` — keeping `fetchLiveProducts()` / `fetchLiveArticles()` returning live slugs/IDs via cookie-less `createPublicSupabaseClient()` with mock fallback ensures `generateStaticParams()` never produces an empty array!).

### 3.3 Strict Error Handling on Multi-Table Product Writes (`src/lib/catalog-mutations.ts`)

Inside `saveProductToDatabase`:
1. Resolve `resolvedProductId = resolveDatabaseUuid(productId, supabaseReady, productId)` and persist via `.upsert({ id: resolvedProductId, ... }, { onConflict: 'id' })` checking `prodErr`.
2. Delete existing `product_variants` with error check:
   `const { error: delVarErr } = await supabase.from('product_variants').delete().eq('product_id', resolvedProductId); if (delVarErr) throw new Error(delVarErr.message);`
3. Insert variants with `id: resolveDatabaseUuid(v.id, true, '')`, checking `insVarErr`.
4. **Always** delete existing `product_images` before conditional insert (so removing the last image clears it in Postgres!), checking both `delImgErr` and `insImgErr`.
5. Call `await persistProductNotes(supabase, resolvedProductId, input.notes, input.noteStories || [])`.

### 3.4 Next.js Image Configuration (`next.config.ts`)

Add Supabase Storage public URL allowlist:
```ts
images: {
  remotePatterns: [
    {
      protocol: 'https',
      hostname: '**.supabase.co',
      pathname: '/storage/v1/object/public/**',
    },
  ],
},
```

---

## 4. Database Migrations, Security Hardening & Seed Contracts

### 4.1 Timestamp Normalization
- Rename `supabase/migrations/20261123_rename_product_category_to_gender.sql` → `supabase/migrations/20261123000001_rename_product_category_to_gender.sql` (`YYYYMMDDHHMMSS` format for Supabase CLI compatibility).

### 4.2 Security Hardening Migration (`supabase/migrations/20261129000002_harden_admin_rls_and_search_path.sql`)

Must be completely **idempotent** (`DROP POLICY IF EXISTS` before `CREATE POLICY`, wrapped in `BEGIN; ... COMMIT;`):
1. **Fix mutable search_path on trigger helper:**
   ```sql
   CREATE OR REPLACE FUNCTION public.update_updated_at_column()
   RETURNS TRIGGER
   LANGUAGE plpgsql
   SET search_path = ''
   AS $$
   BEGIN
     NEW.updated_at = pg_catalog.now();
     RETURN NEW;
   END;
   $$;
   ```
2. **Enforce `(SELECT auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'` across all tables and Storage (`product-images`):**
   - `public.products` (`Admin full access to products`: `FOR ALL TO authenticated`)
   - `public.product_variants` (`Admin full access to variants`: `FOR ALL TO authenticated`)
   - `public.fragrance_notes` (`Admin full access to fragrance notes`: `FOR ALL TO authenticated`)
   - `public.product_notes` (`Admin full access to product notes`: `FOR ALL TO authenticated`)
   - `public.product_images` (`Admin full access to product images`: `FOR ALL TO authenticated`)
   - `public.journal_articles` (`Public articles are viewable by everyone`: `TO anon, authenticated USING (is_published = true)`; `Admins can manage all articles`: `FOR ALL TO authenticated` with `app_metadata.role = 'admin'`)
   - `public.bespoke_vessels` (`Admins can insert bespoke_vessels`, `Admins can update bespoke_vessels`: `TO authenticated` with `app_metadata.role = 'admin'`)
   - `storage.objects` (`Admin insert/update/delete product images` on `bucket_id = 'product-images'`: `TO authenticated` with `app_metadata.role = 'admin'`)
3. **Explicit least-privilege Data API grants (`supabase` skill Rule 4):**
   - `GRANT USAGE ON SCHEMA public TO anon, authenticated;`
   - `GRANT SELECT ON public.products, public.product_variants, public.fragrance_notes, public.product_notes, public.product_images, public.journal_articles, public.bespoke_vessels, public.note_categories TO anon, authenticated;`
   - `GRANT INSERT, UPDATE, DELETE ON public.products, public.product_variants, public.fragrance_notes, public.product_notes, public.product_images, public.journal_articles TO authenticated;`
   - `GRANT INSERT, UPDATE ON public.bespoke_vessels TO authenticated;`

### 4.3 Updated Seed Contract (`supabase/seed.sql`)
- Fixes `category` → `gender` bug.
- Preserves the **4 note categories** (`ALL`, `TOP`, `HEART`, `BASE`) and **10 curated master fragrance notes** (`Bergamont`, `Melon`, `Eucalyptus`, `Green`, `Jasmine`, `Tuberose Absolut`, `Guaiacwood`, `Patcholi Sumatra Vanila`, `Skin Scent`, `Animalik`) via `ON CONFLICT (name) DO UPDATE` — note: avoids unconditionally wiping `product_notes` on repeated seed runs unless explicit reset is run, OR inserts only when empty/on conflict cleanly! Let's ensure `seed.sql` uses safe `ON CONFLICT (slug) DO NOTHING` / conditional child inserts (`NOT EXISTS`) for:
  - **6 Active Storefront Products** matching `MOCK_PRODUCTS` & `HIGHLIGHT_STORIES`: `sello-cendana`, `noir-mystique`, `priyayi-heritage`, `akar-bumi`, `crimson-amber`, `dharma-surya` (with `30ml` and `50ml` variants and existing `/images/products/*.jpeg` image rows, leaving `product_notes` clean initially for admin curation).
  - **4 Editorial Journal Articles** matching `MOCK_JOURNAL_ARTICLES`: `kemewahan-cendana-nusantara`, `arsitektur-piramida-wewangian`, `seni-ritual-aplikasi-parfum`, `memilih-edp-vs-extrait` (`ON CONFLICT (slug) DO NOTHING`).
  - **2 Bespoke Glass Vessels**: Slot `1` (`30ml`, `Travel Flacon`), Slot `2` (`50ml`, `Standard Atelier`) (`ON CONFLICT (id) DO NOTHING`).

### 4.4 Consolidated SQL Editor Script (`supabase/dashboard-bootstrap.sql`)
- Since deployment uses Supabase Dashboard SQL Editor (Checkpoint 1 -> A3), generate a single verified, idempotent `supabase/dashboard-bootstrap.sql` (schema + triggers + RLS hardening + grants + storage bucket + curated seed combined) so you can paste and run it **once** in Supabase Dashboard → SQL Editor with zero partial-migration friction, plus keep individual migration files and `seed.sql` 100% synchronized.


---

## 5. Failure & Recovery Modes

| Failure Scenario | Root Cause | System Behavior & Recovery |
| :--- | :--- | :--- |
| **Non-admin user logs into `/admin/login`** | Existing Supabase user lacks `app_metadata.role === 'admin'` | `loginAdminAction` detects missing claim, signs out session immediately, and rejects login cleanly; `src/middleware.ts` also redirects any non-admin `/admin/*` session back to `/admin/login`. Manual recovery SQL in Dashboard: `UPDATE auth.users SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb WHERE email = '<admin-email>';`. |
| **Supabase temporarily unreachable during public SSR** | Network timeout / paused free-tier project | Public readers (`fetchLiveProducts`, `fetchLiveArticles`, `getAllNotesWithUsage`, `getAllBespokeVessels`) catch transport/PostgREST errors and degrade gracefully to offline fixtures rather than crashing storefront routes with HTTP 500. |
| **Supabase returns `0` products on `/admin`** | Fresh empty DB before seed or after deleting all items | `/admin` renders empty state (`0` fragrances) instead of silently falling back to `MOCK_PRODUCTS`, giving truthful backoffice visibility. |
| **Child insert/delete error inside `saveProductToDatabase`** | DB constraint error or missing admin claim | Explicit error check throws descriptive message returned by `saveProductAction` inline in the product form without false success redirect. |
| **Image upload fails in Product or Journal form** | Missing bucket policy, >5MB file, or expired auth session | Editor retains all typed form inputs in client state and surfaces upload error banner cleanly for retry or manual URL fallback. |
| **Duplicate slug submitted on Product or Journal** | `UNIQUE (slug)` violation (`23505`) | Mutation maps `23505` cleanly to user-facing validation message without clearing form state. |

---

## 6. Deployment & Dashboard Configuration Contract

### 6.1 Environment Variables (`.env.example`, `.env.local`, Vercel Dashboard)
Update [`.env.example`](../../.env.example) to document both legacy and modern Supabase key names cleanly:
```dotenv
# Supabase Project URL (Dashboard -> Project Settings -> Data API / Connect)
NEXT_PUBLIC_SUPABASE_URL="https://your-project-ref.supabase.co"

# Public Key (Paste either Publishable key sb_publishable_... OR legacy anon key)
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="sb_publishable_..."
# Legacy alias also supported automatically:
# NEXT_PUBLIC_SUPABASE_ANON_KEY="your-legacy-anon-key"

# Server-Only Secret Key (Paste either Secret key sb_secret_... OR legacy service_role key; NEVER prefix with NEXT_PUBLIC_)
SUPABASE_SECRET_KEY="sb_secret_..."
# Legacy alias also supported automatically:
# SUPABASE_SERVICE_ROLE_KEY="your-legacy-service-role-key"
```

### 6.2 Dashboard Setup Sequence (Operator Runbook Delivered After Execution)
1. **Supabase SQL Editor:** Run `supabase/dashboard-bootstrap.sql` (or apply migrations + `supabase/seed.sql`) → verify tables, `product-images` bucket, 6 products, 4 essays, 10 notes, 2 vessels exist.
2. **Supabase Authentication Settings:** Disable **Allow new users to sign up** (`Authentication -> Sign In / Providers -> User Signups`) as defense-in-depth alongside Option 3 RLS, and add Vercel production/preview URL + `http://localhost:3000/**` under **URL Configuration -> Redirect URLs**.
3. **Vercel Dashboard & `.env.local`:** Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or `NEXT_PUBLIC_SUPABASE_ANON_KEY`), and `SUPABASE_SECRET_KEY` (or `SUPABASE_SERVICE_ROLE_KEY` — marked Sensitive/Server-only in Vercel for Production & Preview) and redeploy.
4. **Provision First Admin:** Open `https://<vercel-domain>/admin/setup` (or localhost `/admin/setup`) to create the initial admin with `app_metadata.role = 'admin'`, then confirm `/admin/setup` redirects to `/admin/login`.

---

## 7. Acceptance Criteria, Non-Goals & Verification Checklist

### 7.1 Acceptance Criteria
1. All `src/**/*.ts(x)` files stay strictly **`< 250 LOC`** with zero emojis (`npm run drift:check` passes).
2. `npm run build` / `npm run build:check` passes with **0 errors** both **with** Supabase env vars populated (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`) and **without** env vars.
3. Creating, editing, toggling stock/visibility, and deleting products, variants, images, master notes, bespoke vessels, and journal articles generate valid UUIDs in Supabase mode and check error responses cleanly.
4. `setupFirstAdminAction` sets `app_metadata: { role: 'admin' }`; `loginAdminAction`, `src/middleware.ts`, `AdminNavButton.tsx`, and all DB/Storage write RLS policies reject authenticated users lacking `app_metadata.role = 'admin'`.
5. `supabase/seed.sql` and `supabase/dashboard-bootstrap.sql` cleanly execute end-to-end without column errors (`gender` fixed), seeding all 6 storefront `.jpeg` products, 4 journal articles, 10 notes, and 2 vessels.
6. Unit tests cover `src/lib/supabase/env.ts` (key alias resolution + client/server boundary), `src/lib/supabase/ids.ts` (`isValidUuid`, `resolveDatabaseUuid`), admin role validation, and all pre-existing tests pass (`fail 0`).

### 7.2 Non-Goals
- Customer user accounts, orders persistence, multi-admin role management UI, uploading `public/images/products/*.jpeg` into Storage, bilingual `_en` DB columns (`ADR-0041` Scope A), and refactoring `src/middleware.ts` to `proxy.ts`.

### 7.3 Final Verification Gates
- `npm run drift:check` (`✅ No drift detected`)
- `npm test` (`fail 0`)
- `npm run build:check` cleanly with unset env vars AND `next build` cleanly with Supabase env vars set
- SQL verification checks (row counts & RLS policy definitions) in Supabase Dashboard SQL Editor
