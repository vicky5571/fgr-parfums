# ADR-0043: Multi-Role RBAC (`superadmin` / `admin` / `customer`), `public.profiles` Sync, and User Management (`/admin/users`)

- **Status:** Accepted
- **Date:** 2026-11-29
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0001, ADR-0016, ADR-0019, ADR-0036, ADR-0041, ADR-0042

---

<!-- Sections added incrementally per file-first, content-second protocol -->

## 1. Context & Business Problem

Under `ADR-0042`, FGR Parfums migrated production data persistence, Storage uploads, and backoffice security to Supabase Auth using immutable JWT `app_metadata.role = 'admin'` claims. Preparing the platform for both internal staff governance and upcoming public customer accounts exposes four structural gaps in `ADR-0042`:

1. **Single-Role Admin Lock-In (`'admin'` only):** [src/lib/supabase/roles.ts](../../src/lib/supabase/roles.ts) (`isAdminAuthUser()`) and all hardened RLS/Storage policies ([20261129000002_harden_admin_rls_and_search_path.sql](../../supabase/migrations/20261129000002_harden_admin_rls_and_search_path.sql)) strictly require `role = 'admin'`. Adding a `'superadmin'` tier for owner governance or `'customer'` accounts for future public storefront signups (`register`/`login`) requires clear multi-role hierarchy across middleware, TypeScript helpers, and Postgres RLS.
2. **Legacy `/admin/setup` Bootstrap Risk & Login Overhead:** [checkAdminSetupStatus()](../../src/actions/auth.ts) executes `supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1 })` on every `/admin/login` load inside `<Suspense>`, and `/admin/setup` unlocks self-service admin registration whenever `auth.users` has `0` users. For a multi-role system with future customers and provisioned staff, exposing an unauthenticated setup page creates unnecessary exposure and prevents static rendering of `/admin/login`.
3. **Missing Queryable User Directory (`public.profiles`):** Supabase Auth stores users inside `auth.users`, whose Admin REST API (`auth.admin.listUsers()`) lacks indexed SQL search, role/status filtering, and direct foreign-key joins for future customer features (saved bespoke formulas, orders).
4. **Password Visibility & Reset Governance:** Administrators and superadmins must never read existing plaintext user/staff passwords (`auth.users` hashes), yet require a controlled **Reset / Generate New Password** action that produces a high-entropy temporary password displayed **once** in a dismissible copy modal for out-of-band delivery—without allowing peer-level account hijacking (`admin` resetting another `admin`) or locking out the final `superadmin`.

---

## 2. Options Considered

### Option 1 (Chosen): `public.profiles` Trigger Sync + Strict Lower-Tier & Self RBAC (`superadmin` > `admin` > `customer`) + Remove `/admin/setup`
- Create `public.profiles` (`id`, `email`, `full_name`, `role`, `is_active`, `must_change_password`, `created_at`, `updated_at`) automatically synced from `auth.users` via a hardened `SECURITY DEFINER` Postgres trigger while keeping immutable `auth.users.raw_app_meta_data.role` (`app_metadata.role`) as the authoritative JWT authorization claim.
- Update RLS and `src/lib/supabase/roles.ts` to treat `('admin', 'superadmin')` as backoffice roles, remove `/admin/setup`, provision the initial `superadmin` once via Supabase Dashboard / SQL, and build `/admin/users` backed by strict server-side hierarchy: `superadmin` manages `customer` / `admin` / other `superadmin` accounts (blocking demotion/ban/deletion of the last active `superadmin`), while `admin` manages `'customer'` accounts + `'self'` password reset only.
- Password resets generate a CSPRNG password server-side, update `auth.admin.updateUserById`, revoke active refresh sessions, and return the plaintext secret **once** in a UI modal without storing it.

### Option 2: Direct `auth.admin.*` API Only (No `public.profiles` Table) + Strict Lower-Tier & Self RBAC
- Keep all users solely in `auth.users` and have `/admin/users` call `supabaseAdmin.auth.admin.listUsers()` directly.
- **Pros:** Smaller SQL migration initially (only updates RLS policies for `'superadmin'`).
- **Cons / Risks:** In-memory pagination via Auth REST API breaks SQL search, sorting, and filtering at scale; leaves no relational `public` profile row (`full_name`, status flags, future WhatsApp defaults/saved formulas) once customer registration opens.

### Option 3: `public.profiles` + Peer-Level Management & Password Reset Allowed
- Identical schema and UI to Option 1, except server actions allow `"<= own role"` resets/mutations (`admin` can reset passwords and manage peer `admin` accounts).
- **Pros:** Literal peer flexibility when colleagues forget passwords.
- **Cons / Risks:** High privilege-abuse and audit-repudiation hazard—any `admin` can generate a new password for a peer `admin`, view the one-time password modal, and log in impersonating that colleague. Violates least privilege (`superadmin` exists specifically to govern `admin` accounts).

---

## 3. Deep Trade-Off Matrix

| Evaluation Dimension | Option 1: `profiles` Sync + Strict Lower/Self RBAC (Chosen) | Option 2: Auth Admin REST Only | Option 3: Peer-Level Reset Allowed |
| :--- | :--- | :--- | :--- |
| **Business & Operational Continuity** | **Highest** — Searchable directory, removes `/admin/setup` friction, ready for customer signup | Poor once customer base grows past 1 page | Moderate operational risk between peer staff |
| **Engineering Cost & `< 250 LOC` Compliance** | **Moderate** — Clean migration + `src/types/users.ts` + modular `/admin/users/*` slices `< 250 LOC` | Lower initial SQL, messy in-memory filter pagination | Same code size as Option 1 |
| **Security & Data Integrity** | **Strongest** — Immutable `app_metadata.role` JWT claims, zero peer takeover, last-`superadmin` guard | Weak relational auditability; stale JWT revocation still needed | Vulnerable to peer account hijacking & audit spoofing |

---

## 4. Decision & Architectural Contracts

We adopt **Option 1**:

1. **SSOT Domain Types & Role Helpers (`src/types/users.ts`, `src/lib/supabase/roles.ts`):**
   - Author `USER_ROLES = ['superadmin', 'admin', 'customer'] as const`, `UserRole`, `UserProfile`, and management input/result contracts inside `src/types/users.ts` (re-exported via [src/types/index.ts](../../src/types/index.ts) to stay strictly `< 250 LOC`).
   - Normalize authorization helpers in [src/lib/supabase/roles.ts](../../src/lib/supabase/roles.ts):
     - `isBackofficeRole(user)` / updated `isAdminAuthUser(user)`: accepts `'admin'` or `'superadmin'` from `app_metadata.role` (and rejects inactive/banned sessions).
     - `isSuperAdminUser(user)`: strictly checks `'superadmin'`.
     - Pure server/UI guard helpers `canManageTargetRole(actorRole, targetRole)` and `canResetTargetPassword(actorRole, actorId, targetRole, targetId)` enforcing strict lower-tier + self hierarchy (`admin` cannot alter or reset peer `admin` or `superadmin` accounts).

2. **PostgreSQL `public.profiles` Table, Auth Sync Trigger & Updated RLS:**
   - Create `public.profiles` (`id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE`, `email TEXT NOT NULL`, `full_name TEXT`, `role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('superadmin', 'admin', 'customer'))`, `is_active BOOLEAN NOT NULL DEFAULT true`, `must_change_password BOOLEAN NOT NULL DEFAULT false`, `created_at TIMESTAMPTZ`, `updated_at TIMESTAMPTZ`) with indexes on `(role)`, `(is_active)`, and `(email)`.
   - Attach an `AFTER INSERT OR UPDATE` trigger on `auth.users` (`SECURITY DEFINER SET search_path = ''`) that mirrors `email`, `raw_user_meta_data ->> 'full_name'`, and `COALESCE(raw_app_meta_data ->> 'role', 'customer')` into `public.profiles`, plus an idempotent backfill for pre-existing `auth.users` rows.
   - Update all backoffice & `storage.objects` (`product-images`) RLS policies from `= 'admin'` to `IN ('admin', 'superadmin')`.
   - Enable RLS on `public.profiles` (`SELECT` for own row or active `'admin'`/`'superadmin'`; mutations performed via server actions invoking `createAdminClient()` **only after** explicit server session + hierarchy verification so `app_metadata`, `auth.users` ban state, session revocation, and `public.profiles` remain atomically coordinated).

3. **Removal of `/admin/setup` (`D2`) & Static `/admin/login`:**
   - Delete `src/app/admin/setup/page.tsx`, [SetupForm.tsx](../../src/components/admin/SetupForm.tsx), `setupFirstAdminAction`, and `checkAdminSetupStatus` (`auth.admin.listUsers` probe on `/admin/login`).
   - Update [supabase/dashboard-bootstrap.sql](../../supabase/dashboard-bootstrap.sql) promotion snippet to document `'superadmin'` assignment (`{"role":"superadmin"}`) for initial project setup.

4. **`/admin/users` Backoffice UI, One-Time CSPRNG Password Modal & Offline Mock Fallback:**
   - Add a `"Users"` tab inside [AdminHeaderTabs.tsx](../../src/components/admin/AdminHeaderTabs.tsx) and build `/admin/users` (`page.tsx` with `<Suspense>`) plus modular `< 250 LOC` subcomponents (user directory table, create/edit user modal, one-time password display modal with clipboard copy + manual readonly input + close confirmation notice) using shared Light/Dark tokens (`ADR-0036`), EN/ID localization (`ADR-0041`), and zero emojis.
   - Generate temporary/reset passwords exclusively server-side using Node CSPRNG (`crypto`), persist via `supabaseAdmin.auth.admin` (`updateUserById` / `createUser`), revoke active sessions (`auth.admin.signOut(userId, 'global')`) on password reset, role change, or deactivation, block modification/deletion of the last remaining active `'superadmin'`, and never store or log plaintext passwords.
   - Mirror user/RBAC CRUD in a deterministic in-memory fallback store (`offline` mode when Supabase is unconfigured) so unit tests and local UI development operate identically without live env vars.

---

## 5. Consequences & Accepted Technical Debt

### Positive
- Clean three-tier hierarchy (`superadmin` > `admin` > `customer`) ready for upcoming storefront customer registration (`/register` & `/login`) while preventing peer-`admin` account hijacking or accidental `superadmin` lockout.
- Removes the public `/admin/setup` surface and eliminates the redundant `auth.admin.listUsers` call from `/admin/login`.
- Keeps plaintext passwords completely unreadable (`auth.users` salted hashes only), issuing CSPRNG one-time credentials solely in the interactive reset/creation modal response.

### Accepted Negative Consequences / Technical Debt
- Client storefront routes for customer `/register`, customer `/login`, and user self-service password change UI remain out of scope until their dedicated storefront auth feature; until then, admin-reset passwords are delivered out-of-band (e.g., WhatsApp/chat).
- Synchronizing dual storage (`auth.users.raw_app_meta_data` + `public.profiles`) relies on server actions updating `auth.admin` first so the Postgres trigger keeps `public.profiles.role` consistent; direct external SQL edits to `auth.users` also trigger sync automatically.
- All file invariants (`< 250 LOC` per module, `src/types/users.ts` SSOT split) continue to require decomposition as `/admin/users` features expand.
