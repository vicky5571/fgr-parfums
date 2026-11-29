# Implementation Plan: Production Supabase Integration, Dual-Client Caching Split, and Hardened Admin RLS

- **Date:** 2026-11-29
- **Status:** Completed (`91/91` tests, `drift:check`, dual-mode `build:check` `40/40` routes passed)
- **ADR:** [ADR-0042](../../adr/0042-production-supabase-integration-and-hardened-rls.md)
- **Spec:** [2026-11-29-production-supabase-integration-design.md](../specs/2026-11-29-production-supabase-integration-design.md)
- **Plans Directory:** [README.md](README.md)

---

## Phased Execution Roadmap

### Phase 1: Supabase Environment Helpers, Dual-Client Split, UUID Utilities & Image CDN
- [x] Create `src/lib/supabase/env.ts` (`~35` LOC): unified static `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SECRET_KEY || SUPABASE_SERVICE_ROLE_KEY`, plus `isSupabaseConfigured()` and `isSupabaseAdminConfigured()`.
- [x] Create `src/lib/supabase/public.ts` (`~20` LOC): cookie-less anonymous `createPublicSupabaseClient()` using `@supabase/supabase-js` (`persistSession: false`, safe in `generateStaticParams()` and public SSR).
- [x] Create `src/lib/supabase/ids.ts` (`~25` LOC): pure `isValidUuid()` and `resolveDatabaseUuid()`.
- [x] Update `src/lib/supabase/client.ts` (`~12` LOC), `src/lib/supabase/server.ts` (`~32` LOC), `src/lib/supabase/admin.ts` (`~22` LOC) to import from `env.ts`.
- [x] Update `next.config.ts` (`~26` LOC) with `images.remotePatterns` for `https://**.supabase.co/storage/v1/object/public/**`.
- [x] Update `.env.example` (`~22` LOC) documenting Publishable/Anon & Secret/Service-Role variables.
- **Verification Gate 1:** `npm run drift:check` and TypeScript compile check (`npx tsc --noEmit`).

### Phase 2: SQL Migrations, Hardened `app_metadata` RLS, Real Catalog Seed & Dashboard Bootstrap
- [x] Rename `supabase/migrations/20261123_rename_product_category_to_gender.sql` → `supabase/migrations/20261123000001_rename_product_category_to_gender.sql`.
- [x] Create `supabase/migrations/20261129000002_harden_admin_rls_and_search_path.sql` (`~140` LOC SQL):
  - Harden `public.update_updated_at_column()` with `SET search_path = ''` and `pg_catalog.now()`.
  - Rewrite admin RLS policies on `products`, `product_variants`, `fragrance_notes`, `product_notes`, `product_images`, `journal_articles`, `bespoke_vessels`, and `storage.objects` (`product-images` bucket) to require `(SELECT auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'`.
  - Add explicit least-privilege `GRANT` statements for `anon` and `authenticated`.
- [x] Fix & update `supabase/seed.sql` (`~220` LOC SQL): `gender` column fix, **6 current storefront products** (`Sello Cendana`, `Noir Mystique`, `Priyayi Heritage`, `Akar Bumi`, `Crimson Amber`, `Dharma Surya` with existing `.jpeg` paths + `30ml`/`50ml` variants), **4 journal articles**, **10 master fragrance notes**, and **2 bespoke vessels**.
- [x] Generate idempotent consolidated `supabase/dashboard-bootstrap.sql` (schema + triggers + RLS hardening + grants + storage bucket + curated seed in one copy-paste script for Supabase Dashboard SQL Editor).
- **Verification Gate 2:** SQL syntax/structure review against `supabase` & `supabase-postgres-best-practices` rules (`search_path`, `(SELECT auth.jwt()...)`, `ON CONFLICT`, `gender` vs `category`).

### Phase 3: Hardened Auth Enforcement, Public Read Switch & UUID Mutation Safety
- [x] Update `src/actions/auth.ts` (`~195` LOC): pass `app_metadata: { role: 'admin' }` on first admin creation, reject non-admin accounts cleanly on login, use `env.ts` helpers.
- [x] Update `src/middleware.ts` (`~75` LOC): enforce `user.app_metadata?.role === 'admin'` and use `env.ts` helpers.
- [x] Update `src/components/common/AdminNavButton.tsx` (`~95` LOC): check `session?.user?.app_metadata?.role === 'admin'` + `env.ts` helpers.
- [x] Update `src/components/admin/form/ImageUploader.tsx` (`~198` LOC) & `src/components/admin/journal/JournalFormCoordinator.tsx` (`~240` LOC) to check `isSupabaseConfigured()` via `env.ts` (keeping `< 250` LOC).
- [x] Switch public read queries to `createPublicSupabaseClient()` and distinguish DB error/unconfigured vs valid empty DB in:
  - `src/lib/catalog.ts` (`~135` LOC)
  - `src/lib/journal.ts` (`~150` LOC) — add `fetchLiveArticleBySlugOrId()` using `isValidUuid()`.
  - `src/lib/notes-data.ts` (`~235` LOC)
  - `src/lib/note-categories.ts` (`~36` LOC)
  - `src/lib/bespoke-vessels.ts` (`~176` LOC)
- [x] Fix UUID creation & error checks in `src/actions/catalog.ts` (`~120` LOC), `src/lib/catalog-mutations.ts` (`~230` LOC), and `src/lib/journal-mutations.ts` (`~155` LOC).
- **Verification Gate 3:** `npm run drift:check` (`< 250` LOC everywhere) + `npm test`.

### Phase 4: Next.js 16 `cacheComponents: true` `<Suspense>` Boundaries & Admin Query Parity
- [x] Wrap dynamic/DB SSR subtrees in `<Suspense>` across:
  - `src/app/page.tsx` (`~58` LOC)
  - `src/app/bespoke/page.tsx` (`~55` LOC)
  - `src/app/journal/page.tsx` (`~38` LOC)
  - `src/app/journal/[slug]/page.tsx` (`~70` LOC) — load live related products via `fetchLiveProductBySlug()`.
  - `src/app/admin/page.tsx` (`~60` LOC) — `<Suspense>`, full `PRODUCT_SELECT_FIELDS`, truthful `[]` when DB has 0 rows.
  - `src/app/admin/login/page.tsx` (`~28` LOC) & `src/app/admin/setup/page.tsx` (`~32` LOC) — `<Suspense>` around `checkAdminSetupStatus()`.
  - `src/app/admin/notes/page.tsx` (`~38` LOC), `src/app/admin/vessels/page.tsx` (`~35` LOC) — `<Suspense>` around async loaders.
  - `src/app/admin/products/new/page.tsx` (`~28` LOC), `src/app/admin/products/[id]/edit/page.tsx` (`~95` LOC) — `<Suspense>` + safe `isValidUuid(id)` query without mock shadow.
  - `src/app/admin/journal/page.tsx` (`~30` LOC), `src/app/admin/journal/new/page.tsx` (`~28` LOC), `src/app/admin/journal/[id]/edit/page.tsx` (`~70` LOC) — `<Suspense>`, live `fetchLiveArticleBySlugOrId()`, live `fetchLiveProducts()`, no mock shadow.
- **Verification Gate 4:** `npm run drift:check`, `npm test`, `npm run build:check` (unconfigured) AND `next build` with Supabase env vars set (`NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` + `SUPABASE_SECRET_KEY`).

### Phase 5: Automated Unit Tests, Docs Sync & Deployment Runbook
- [x] Add `tests/supabase-helpers.test.ts` testing `env.ts` (`PUBLISHABLE_KEY`/`ANON_KEY`, `SECRET_KEY`/`SERVICE_ROLE_KEY`), `isValidUuid`, `resolveDatabaseUuid`, and role helper behavior.
- [x] Re-run full verification gates (`npm run drift:check`, `npm test`, `npm run build:check` with and without env vars).
- [x] Update `CHANGELOG.md` and `docs/SESSION_STATE.md` with exact handoff and step-by-step Supabase Dashboard SQL Editor + Auth + Vercel Dashboard configuration checklist.

---

## File Manifest & LOC Estimates

| File | Action | Target LOC (< 250) | Purpose |
| :--- | :--- | :--- | :--- |
| `src/lib/supabase/env.ts` | Create | ~35 | Shared Publishable/Anon & Secret/Service-Role env helpers |
| `src/lib/supabase/public.ts` | Create | ~20 | Cookie-less anon client for public SSR & `generateStaticParams` |
| `src/lib/supabase/ids.ts` | Create | ~25 | `isValidUuid` & `resolveDatabaseUuid` |
| `src/lib/supabase/client.ts` | Modify | ~12 | Consume `env.ts` |
| `src/lib/supabase/server.ts` | Modify | ~32 | Consume `env.ts` |
| `src/lib/supabase/admin.ts` | Modify | ~22 | Consume `env.ts` (`getSupabaseSecretKey`) |
| `next.config.ts` | Modify | ~26 | Allow `https://**.supabase.co/storage/v1/object/public/**` |
| `.env.example` | Modify | ~22 | Document Publishable/Secret + legacy key aliases |
| `supabase/migrations/20261123000001_rename_product_category_to_gender.sql` | Rename | 16 | Normalize 14-digit CLI timestamp |
| `supabase/migrations/20261129000002_harden_admin_rls_and_search_path.sql` | Create | ~140 SQL | `app_metadata.role = 'admin'` RLS, grants, `search_path = ''` |
| `supabase/seed.sql` | Modify | ~220 SQL | Fix `gender`, 6 storefront `.jpeg` products, 4 essays, 10 notes, 2 vessels |
| `supabase/dashboard-bootstrap.sql` | Create | ~390 SQL | Consolidated idempotent script for Supabase SQL Editor |
| `src/actions/auth.ts` | Modify | ~195 | Set & enforce `app_metadata.role = 'admin'` |
| `src/middleware.ts` | Modify | ~75 | Enforce `app_metadata?.role === 'admin'` + `env.ts` |
| `src/components/common/AdminNavButton.tsx` | Modify | ~95 | Check `app_metadata?.role === 'admin'` + `env.ts` |
| `src/lib/catalog.ts`, `journal.ts`, `notes-data.ts`, `note-categories.ts`, `bespoke-vessels.ts` | Modify | 36–235 | Public cookie-less client + live admin lookups |
| `src/actions/catalog.ts`, `src/lib/catalog-mutations.ts`, `src/lib/journal-mutations.ts` | Modify | 120–230 | `crypto.randomUUID()`, child `.error` checks, image clearing |
| `src/app/**/page.tsx` (storefront & admin routes) | Modify | 28–120 | `<Suspense>` boundaries & non-shadowing DB queries |
| `tests/supabase-helpers.test.ts` | Create | ~85 | Unit tests for env aliases, UUID helpers, role checks |

---

## Risks & Mitigations
- **Next.js 16 Prerender Cache Traps:** Verified only by executing `next build` with Supabase env vars set in Phase 4/5 (not solely unconfigured builds).
- **LOC Overflow Guard:** Using shared `env.ts` and `ids.ts` offsets added lines inside `notes-data.ts`, `catalog-mutations.ts`, and `JournalFormCoordinator.tsx`; verified via `npm run drift:check`.
- **Admin Lockout if User Already Exists:** Document SQL promotion one-liner in `dashboard-bootstrap.sql` & final runbook in case an Auth user was created manually prior to `/admin/setup`.

