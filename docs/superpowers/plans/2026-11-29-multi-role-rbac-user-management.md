# Implementation Plan: Multi-Role RBAC (`superadmin` / `admin` / `customer`), `public.profiles` Sync, and User Management (`/admin/users`)

- **Date:** 2026-11-29
- **Status:** Complete
- **ADR:** [ADR-0043](../../adr/0043-multi-role-rbac-profiles-and-user-management.md)
- **Spec:** [2026-11-29-multi-role-rbac-user-management-design.md](../specs/2026-11-29-multi-role-rbac-user-management-design.md)
- **Plans Directory:** [README.md](README.md)

---

## Phased Execution Roadmap

### Phase 1: PostgreSQL Schema, Auth Sync Trigger & Multi-Admin RLS Migration
- [ ] Create `supabase/migrations/20261129000003_multi_role_rbac_and_profiles.sql` (`~150` LOC SQL):
  - Create idempotent `public.profiles` (`id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE`, `email TEXT NOT NULL`, `full_name TEXT`, `role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('superadmin', 'admin', 'customer'))`, `is_active BOOLEAN NOT NULL DEFAULT true`, `must_change_password BOOLEAN NOT NULL DEFAULT false`, `created_at TIMESTAMPTZ`, `updated_at TIMESTAMPTZ`) and indexes (`idx_profiles_role`, `idx_profiles_is_active`, `idx_profiles_email`).
  - Create `public.sync_profile_from_auth_user()` (`SECURITY DEFINER SET search_path = ''`) and `AFTER INSERT OR UPDATE ON auth.users` trigger, plus `BEFORE UPDATE ON public.profiles` using `public.update_updated_at_column()`.
  - Execute idempotent backfill from `auth.users` into `public.profiles`.
  - Rewrite backoffice RLS policies on `products`, `product_variants`, `fragrance_notes`, `product_notes`, `product_images`, `journal_articles`, `bespoke_vessels`, and `storage.objects` (`product-images`) from `= 'admin'` to `IN ('admin', 'superadmin')`.
  - Enable RLS on `public.profiles` (`SELECT` for own row or backoffice `'admin'`/`'superadmin'`; `REVOKE ALL` from `anon`; `GRANT SELECT` to `authenticated`).
- [ ] Update [supabase/dashboard-bootstrap.sql](../../supabase/dashboard-bootstrap.sql) to include `public.profiles`, the trigger, multi-role RLS (`IN ('admin', 'superadmin')`), and update the manual promotion comment snippet to `{"role":"superadmin"}`.
- **Verification Gate 1:** Review migration SQL & `dashboard-bootstrap.sql` against idempotency (`IF NOT EXISTS`, `DROP ... IF EXISTS`) and Postgres best practices (`SET search_path = ''`, `(SELECT auth.jwt()...)`).

### Phase 2: SSOT Domain Types, Pure RBAC Engine & Unit Tests (Test-First)
- [ ] Create `src/types/users.ts` (`~45` LOC): `USER_ROLES`, `UserRole`, `UserProfile`, `CreateUserInput`, `UpdateUserInput`, `UserMutationResult`.
- [ ] Re-export user types cleanly from [src/types/index.ts](../../src/types/index.ts) (`~242` LOC, `< 250`).
- [ ] Update [src/lib/supabase/roles.ts](../../src/lib/supabase/roles.ts) (`~50` LOC): `getUserRole`, `isBackofficeRole`, `isAdminAuthUser`, `isSuperAdminUser` supporting both `'admin'` and `'superadmin'` plus `banned_until` guard.
- [ ] Create `src/lib/user-management-utils.ts` (`~160` LOC): `canManageTargetUser`, `canResetTargetPassword`, `canChangeUserRole`, `canDeleteTargetUser`, `isLastActiveSuperAdmin`, `generateSecureTemporaryPassword` (Node `crypto.randomInt`, 16 chars mixed unambiguous set), `normalizeUserEmail`, `validateCreateUserInput`.
- [ ] Expand `tests/supabase-helpers.test.ts` and create `tests/user-management.test.ts` (`~140` LOC) covering `superadmin`/`admin`/`customer` hierarchy, peer-reset rejection, self-reset permission, last-`superadmin` guard, CSPRNG password entropy, and banned-user exclusion.
- **Verification Gate 2:** `node --experimental-strip-types --test tests/user-management.test.ts tests/supabase-helpers.test.ts` passes with `0` failures and `npm run drift:check` passes.

### Phase 3: Remove `/admin/setup` (`D2`) & Update Multi-Role Auth Guards
- [ ] Delete `src/app/admin/setup/page.tsx` and `src/components/admin/SetupForm.tsx`.
- [ ] Update [src/actions/auth.ts](../../src/actions/auth.ts) (`~110` LOC): remove `setupFirstAdminAction` and `checkAdminSetupStatus`; update `loginAdminAction` to verify active profile status (`profiles.is_active === true`), set `fgr_admin_role` cookie in offline mock mode, and update [src/lib/auth-state.ts](../../src/lib/auth-state.ts) cleanly.
- [ ] Update [src/app/admin/login/page.tsx](../../src/app/admin/login/page.tsx) (`~20` LOC) and [src/components/admin/LoginForm.tsx](../../src/components/admin/LoginForm.tsx) (`~80` LOC) removing `isSetupComplete` prop, `<Suspense>` DB probe, and `/admin/setup` link.
- [ ] Update [src/middleware.ts](../../src/middleware.ts) (`~68` LOC) and [src/components/common/AdminNavButton.tsx](../../src/components/common/AdminNavButton.tsx) (`~91` LOC) removing `/admin/setup` bypass and recognizing `'admin' | 'superadmin'`.
- [ ] Clean unused `setup` test assertions in `tests/admin-auth.test.ts` and update `admin-types.ts` / `admin-catalog.ts` auth/pages keys cleanly.
- **Verification Gate 3:** `npm run drift:check`, `npm test`, and `npx tsc --noEmit` compile with zero orphan `/admin/setup` references.

### Phase 4: User Management Store, Server Actions & EN/ID Localization
- [ ] Create `src/lib/users-data.ts` (`~210` LOC):
  - `resolveBackofficeActor()`: verifies live Supabase Auth user + live `public.profiles` `is_active === true` via `createAdminClient()`, or resolves mock actor via `fgr_admin_session` + `fgr_admin_role` cookies offline.
  - Supabase CRUD (`fetchUserProfiles`, `createSupabaseManagedUser`, `updateSupabaseManagedUser`, `resetSupabaseUserPassword`, `deleteSupabaseManagedUser`) using `supabaseAdmin.auth.admin.*`, `must_change_password` sync, and global session sign-out on reset/demotion/disable (skipped when resetting `'self'`).
  - Deterministic `memoryUsersStore` seeded with sample `superadmin`, `admin`, and `customer` entries for offline mode & testing.
- [ ] Create `src/actions/users.ts` (`~140` LOC): `'use server'` exports (`getAllUsersDirectoryAction`, `createManagedUserAction`, `updateManagedUserAction`, `resetUserPasswordAction`, `deleteManagedUserAction`) failing closed via `resolveBackofficeActor()` and enforcing strict RBAC + `isLastActiveSuperAdmin` + `revalidatePath('/admin/users')`.
- [ ] Add modular i18n dictionary slices (`ADR-0041`):
  - Create `src/lib/i18n/admin-users-types.ts` (`~65` LOC) and `src/lib/i18n/admin-users.ts` (`~160` LOC) with complete EN/ID parity.
  - Wire into [src/lib/i18n/admin-types.ts](../../src/lib/i18n/admin-types.ts), [src/lib/i18n/admin-catalog.ts](../../src/lib/i18n/admin-catalog.ts) (add `tabs.users`, `pages.users`; drop `pages.setup` & unused setup strings keeping `< 220` LOC), and [src/lib/i18n/admin.ts](../../src/lib/i18n/admin.ts).
- **Verification Gate 4:** `npm run drift:check` + `npx tsc --noEmit` + `tests/i18n.test.ts` key-parity verification.

### Phase 5: `/admin/users` UI Modules, Documentation Sync & Final Verification Gates
- [ ] Add `"Users"` tab inside [src/components/admin/AdminHeaderTabs.tsx](../../src/components/admin/AdminHeaderTabs.tsx) (`~46` LOC).
- [ ] Create `src/app/admin/users/page.tsx` (`~35` LOC): `<AdminHeaderTabs />`, `<AdminPageHeader section="users" />`, and `<Suspense>` loader mounting `<UserManagementClient />`.
- [ ] Build atomic Light/Dark token-compliant components (`ADR-0036`, zero emojis, `< 220` LOC each) under `src/components/admin/users/`:
  - `UserManagementClient.tsx` (`~200` LOC)
  - `UserDirectoryTable.tsx` (`~185` LOC)
  - `UserFormModal.tsx` (`~195` LOC)
  - `OneTimePasswordModal.tsx` (`~125` LOC — portaled to `document.body`, backdrop click disabled, readonly fallback input, Copy button, one-time visibility warning)
- [ ] Add end-to-end store/RBAC mutation assertions in `tests/user-management.test.ts` and `tests/i18n.test.ts`.
- [ ] Update `CHANGELOG.md` and `docs/SESSION_STATE.md` with post-deploy SQL execution checklist (run `20261129000003` migration in Supabase SQL Editor and promote initial account to `{"role":"superadmin"}`).
- **Verification Gate 5 (Mandatory):**
  - `npm run drift:check` (`✅ No drift detected`)
  - `npm test` (0 failures)
  - `npm run build:check` (`0` TypeScript/Next.js build errors, both unconfigured and with live `.env.local`)

---

## File Manifest & LOC Estimates

| File | Action | Target LOC (< 250) | Purpose |
| :--- | :--- | :--- | :--- |
| `supabase/migrations/20261129000003_multi_role_rbac_and_profiles.sql` | Create | ~150 SQL | `public.profiles`, `auth.users` sync trigger, backfill, `'superadmin'` RLS |
| `supabase/dashboard-bootstrap.sql` | Modify | ~540 SQL | Keep one-shot bootstrap aligned with `profiles` & `superadmin` snippet |
| `src/types/users.ts` | Create | ~45 | SSOT `UserRole`, `UserProfile`, create/update/reset contracts |
| `src/types/index.ts` | Modify | ~241 | Re-export `users.ts` types (`< 250` LOC) |
| `src/lib/supabase/roles.ts` | Modify | ~50 | Multi-role claims (`admin`, `superadmin`) + `banned_until` check |
| `src/lib/user-management-utils.ts` | Create | ~160 | Pure RBAC guards, `isLastActiveSuperAdmin`, CSPRNG temp password generator |
| `src/lib/users-data.ts` | Create | ~210 | Actor resolution, Supabase Admin CRUD + `memoryUsersStore` |
| `src/actions/users.ts` | Create | ~140 | Authenticated Server Actions enforcing RBAC + revalidation |
| `src/actions/auth.ts`, `src/lib/auth-state.ts`, `src/middleware.ts`, `AdminNavButton.tsx` | Modify | 30–120 | Remove setup flow, verify `is_active`, admit `superadmin` |
| `src/app/admin/setup/page.tsx`, `src/components/admin/SetupForm.tsx` | Delete | 0 | Remove `/admin/setup` route & signup UI (`D2`) |
| `src/app/admin/login/page.tsx`, `src/components/admin/LoginForm.tsx` | Modify | 20–80 | Remove `isSetupComplete` DB probe & `/admin/setup` link |
| `src/lib/i18n/admin-users-types.ts`, `admin-users.ts`, `admin-types.ts`, `admin-catalog.ts`, `admin.ts` | Create/Modify | 30–220 | Full EN/ID copy for `/admin/users` & modals |
| `src/components/admin/AdminHeaderTabs.tsx`, `src/app/admin/users/page.tsx` | Create/Modify | 35–48 | `"Users"` tab and `<Suspense>` page shell |
| `src/components/admin/users/*.tsx` (4 files) | Create | 125–200 | Directory table, toolbar, user form modal, one-time password popup |
| `tests/user-management.test.ts`, `tests/supabase-helpers.test.ts`, `tests/admin-auth.test.ts`, `tests/i18n.test.ts` | Create/Modify | 40–180 | Unit & dictionary parity tests |

---

## Risks & Mitigations

| Risk | Mitigation |
| :--- | :--- |
| **Deploying code before running migration `20261129000003` locks out `superadmin` writes** | Explicitly gate Vercel/production `superadmin` login behind SQL Editor execution checklist (`SESSION_STATE.md`); keep existing `'admin'` RLS active alongside `'superadmin'`. |
| **Exceeding `250 LOC` limit on `src/types/index.ts` (`239`) or `admin-catalog.ts` (`227`)** | Isolate types into `src/types/users.ts` and localization strings into `src/lib/i18n/admin-users.ts` + `admin-users-types.ts`. |
| **Accidental backdrop click closes `OneTimePasswordModal` before admin copies secret** | Disable backdrop dismissal on `OneTimePasswordModal`; require clicking explicit acknowledgement/close button and provide selectable plaintext fallback. |
| **Banned/demoted admin attempts mutation during stale JWT window (`<= 1h`)** | Call `auth.admin.signOut(userId, 'global')` on ban/demotion/reset **and** check live `public.profiles.is_active` inside `resolveBackofficeActor()` on every action. |
