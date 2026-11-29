# Specification: Multi-Role RBAC (`superadmin` / `admin` / `customer`), `public.profiles` Sync, and User Management (`/admin/users`)

- **Date:** 2026-11-29
- **Status:** Implemented
- **ADR:** [ADR-0043](../../adr/0043-multi-role-rbac-profiles-and-user-management.md)
- **Specs Directory:** [README.md](README.md)

---

## 1. Executive Summary

This specification defines the database schema, role-based access control (RBAC) engine, authentication cleanup, and `/admin/users` User Management interface implementing **Option 1** (`ADR-0043`):

1. **Remove `/admin/setup` (`D2`):** Eliminate the unauthenticated setup route, `SetupForm.tsx`, and `checkAdminSetupStatus()` (`listUsers()` probe on `/admin/login`), keeping initial `'superadmin'` bootstrapping strictly inside Supabase Dashboard / SQL (`supabase/dashboard-bootstrap.sql`).
2. **Three-Tier Role Hierarchy (`'superadmin' | 'admin' | 'customer'`):** Extend backoffice authentication, `src/middleware.ts`, `AdminNavButton.tsx`, and all Postgres/Storage RLS policies so `'superadmin'` and `'admin'` operate the backoffice while `'customer'` accounts are ready for future storefront registration (`auth.users`) with zero backoffice write privileges.
3. **`public.profiles` Trigger Sync & Hardened RLS:** Maintain a queryable directory projection (`public.profiles`) automatically synced from `auth.users` via a `SECURITY DEFINER` Postgres trigger while keeping immutable `app_metadata.role` (`raw_app_meta_data`) as the single authoritative authorization claim.
4. **In-App `/admin/users` & One-Time CSPRNG Password Modal:** Provide full user management under a new `"Users"` admin tab where existing passwords are **never readable**, temporary/reset passwords are generated server-side via Node CSPRNG, shown **once** inside a copyable modal with save-and-share warning, and strictly bounded by lower-tier + self RBAC + last-`superadmin` protection.

---

## 2. State Machine, RBAC Hierarchy & Access Control Matrix

### 2.1 Authentication State Machine (`/admin/**` & Future Customer Readiness)

| Actor State | Auth Claim (`app_metadata.role` + `is_active`) | `/admin/login` Behavior | `/admin/**` Route Guard (`middleware.ts`) | Storefront `AdminNavButton` | Backoffice RLS & Server Mutations |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Anonymous Visitor** | None | Renders login form directly (static-safe, no setup check) | Redirects `/admin/*` (except `/admin/login`) -> `/admin/login` | Hidden (`null`) | Public active/published catalog/journal/notes/vessels `SELECT` only |
| **Customer (or Inactive/Banned)** | `role = 'customer'` OR `is_active = false` | `loginAdminAction` rejects with `signOut()` + localized error | Redirects to `/admin/login` | Hidden (`null`) | Denied write access & draft/archived reads; own `profiles` `SELECT` only |
| **Admin** | `role = 'admin'` AND `is_active = true` | Signs in -> redirects `/admin` | Allowed across `/admin/**` | Visible (`Admin ↗`) | Full catalog, notes, vessels, journal, upload, and `customer` + `self` password reset |
| **Superadmin** | `role = 'superadmin'` AND `is_active = true` | Signs in -> redirects `/admin` | Allowed across `/admin/**` | Visible (`Admin ↗`) | Full backoffice access + unrestricted user governance (except deleting/demoting last active `superadmin`) |

### 2.2 Server-Enforced User Management Permission Matrix (`/admin/users`)

Every Server Action in `src/actions/users.ts` MUST resolve the caller (`actor`) on the server and enforce this exact matrix before touching Supabase Auth or `public.profiles`:

| Operation | Actor: `superadmin` | Actor: `admin` | Actor: `customer` / Unauthenticated | Guard / Invariant |
| :--- | :--- | :--- | :--- | :--- |
| **View Directory (`listUsers`)** | Allowed (all roles) | Allowed (`customer`, `admin`, `superadmin` visible; peer/higher rows badged **View Only**) | Rejected (`401 / Unauthorized`) | Requires `isBackofficeRole(actor)` AND `actorProfile.isActive === true` |
| **Create User** | Can assign `'customer'`, `'admin'`, or `'superadmin'` | Can assign `'customer'` only (server rejects `'admin'`/`'superadmin'`) | Rejected | Always creates `email_confirm: true` with `app_metadata: { role }` |
| **Edit `fullName`** | Allowed for all targets | Allowed for `'customer'` and `'self'` only; **forbidden** for peer `'admin'` or `'superadmin'` | Rejected | Updates `user_metadata.full_name` (triggers `profiles` sync) |
| **Change `role`** | Allowed for all targets **except** demoting the last active `superadmin` | **Forbidden** (cannot change any role, including own or `'customer'`) | Rejected | Server calls `isLastActiveSuperAdmin()` before `superadmin` demotion; revokes target refresh sessions (`signOut(id, 'global')`) |
| **Activate / Deactivate (`isActive`)** | Allowed for all targets **except** deactivating `'self'` or the last active `superadmin` | Allowed for `'customer'` only | Rejected | Sets `profiles.is_active` + `auth.admin.updateUserById(..., { ban_duration })` + `signOut(id, 'global')` when disabling |
| **Reset / Generate New Password** | Allowed for `'customer'`, `'admin'`, `'superadmin'` (including `'self'`) | Allowed for **`'customer'`** and **`'self'`** only; **forbidden** for peer `'admin'` or `'superadmin'` | Rejected | Never reads old password; writes new 16-char CSPRNG password, sets `must_change_password = true`, revokes sessions if `targetId !== actor.id`, returns plaintext **once** |
| **Hard Delete User** | Allowed for `'customer'`, `'admin'`, or non-last `'superadmin'`; blocked for `'self'` and last active `'superadmin'` | **Forbidden** (deactivation only for `'customer'`) | Rejected | `auth.admin.deleteUser(targetId)` cascades to `public.profiles` (`ON DELETE CASCADE`) |

---

## 3. PostgreSQL Schema, Auth Sync Trigger & Hardened RLS

Migration file: `supabase/migrations/20261129000003_multi_role_rbac_and_profiles.sql` (also synced identically into `supabase/dashboard-bootstrap.sql`).

### 3.1 `public.profiles` Table & Indexes
```sql
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('superadmin', 'admin', 'customer')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  must_change_password BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_is_active ON public.profiles(is_active);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);
```

### 3.2 Hardened `auth.users` Sync Trigger (`SET search_path = ''`) & Backfill
- Trigger helper `public.sync_profile_from_auth_user()` runs `SECURITY DEFINER SET search_path = ''` on `AFTER INSERT OR UPDATE ON auth.users`:
  - Extracts `role` via `CASE WHEN COALESCE(NEW.raw_app_meta_data ->> 'role', 'customer') IN ('superadmin', 'admin', 'customer') THEN COALESCE(NEW.raw_app_meta_data ->> 'role', 'customer') ELSE 'customer' END`.
  - Extracts `full_name` from `NULLIF(BTRIM(COALESCE(NEW.raw_user_meta_data ->> 'full_name', '')), '')`.
  - Computes `is_active` from `(NEW.banned_until IS NULL OR NEW.banned_until <= pg_catalog.now())`.
  - Executes idempotent `INSERT INTO public.profiles (...) ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email, full_name = COALESCE(EXCLUDED.full_name, public.profiles.full_name), role = EXCLUDED.role, is_active = EXCLUDED.is_active, updated_at = pg_catalog.now()`.
- Attach `update_updated_at_column()` trigger (`BEFORE UPDATE ON public.profiles`) already hardened in migration `20261129000002`.
- Execute idempotent `INSERT INTO public.profiles ... SELECT ... FROM auth.users ON CONFLICT (id) DO UPDATE ...` backfill at migration run so any pre-existing admin account appears immediately.

### 3.3 Updated RLS Policies Across Backoffice Tables & `public.profiles`
- Update every existing admin policy (`products`, `product_variants`, `fragrance_notes`, `product_notes`, `product_images`, `journal_articles`, `bespoke_vessels`, and `storage.objects` bucket `'product-images'`) from `= 'admin'` to:
  ```sql
  COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin')
  ```
- Enable RLS and configure explicit grants on `public.profiles`:
  - `GRANT SELECT ON public.profiles TO authenticated;` (no `anon` access to `public.profiles`; `REVOKE ALL ON TABLE public.profiles FROM anon;`).
  - `SELECT` policy `"Users read own profile"`: `FOR SELECT TO authenticated USING ((SELECT auth.uid()) = id)`.
  - `SELECT` policy `"Backoffice read all profiles"`: `FOR SELECT TO authenticated USING (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'))`.
  - All `INSERT` / `UPDATE` / `DELETE` operations on `public.profiles` are intentionally omitted from `anon`/`authenticated` policies so user provisioning and role escalation **only** occur via `auth.users` triggers or server-verified `createAdminClient()` (`service_role`).

---

## 4. SSOT Domain Types & Pure Logic Signatures

### 4.1 `src/types/users.ts` (Re-Exported via `src/types/index.ts` `< 250 LOC`)
```ts
export const USER_ROLES = ['superadmin', 'admin', 'customer'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export interface UserProfile {
  id: string;
  email: string;
  fullName: string | null;
  role: UserRole;
  isActive: boolean;
  mustChangePassword: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateUserInput {
  email: string;
  fullName?: string;
  role: UserRole;
  autoGeneratePassword: boolean;
  manualPassword?: string;
}

export interface UpdateUserInput {
  userId: string;
  fullName?: string;
  role?: UserRole;
  isActive?: boolean;
}

export interface UserMutationResult {
  success: boolean;
  data?: UserProfile;
  generatedPassword?: string; // Returned strictly ONCE in-memory on create(autoGenerate) or reset; never persisted
  error?: string;
}
```

### 4.2 Role Normalization & Pure RBAC Helpers (`src/lib/supabase/roles.ts` & `src/lib/user-management-utils.ts`)
- **`src/lib/supabase/roles.ts` (< 60 LOC):**
  - `export function getUserRole(user?: SupabaseAuthUserLike | null): UserRole | null` — returns `'superadmin' | 'admin' | 'customer' | null` from `app_metadata.role`.
  - `export function isBackofficeRole(role?: string | null): boolean` — returns `role === 'admin' || role === 'superadmin'`.
  - `export function isAdminAuthUser(user?: SupabaseAuthUserLike | null): boolean` — backward-compatible name returning `isBackofficeRole(getUserRole(user))` AND verifying user is not banned (`!banned_until` or `banned_until <= now` when supplied).
  - `export function isSuperAdminUser(user?: SupabaseAuthUserLike | null): boolean` — strictly checks `getUserRole(user) === 'superadmin'`.
- **`src/lib/user-management-utils.ts` (< 180 LOC, pure testable module):**
  - `canManageTargetUser(actorRole: UserRole, actorId: string, targetRole: UserRole, targetId: string): boolean` (`superadmin`: true for all; `admin`: true only when `targetRole === 'customer'`).
  - `canResetTargetPassword(actorRole: UserRole, actorId: string, targetRole: UserRole, targetId: string): boolean` (`actorId === targetId` always allowed for backoffice roles; `superadmin`: all targets; `admin`: `targetRole === 'customer'` or `targetId === actorId`).
  - `canChangeUserRole(actorRole: UserRole): boolean` (`actorRole === 'superadmin'`).
  - `canDeleteTargetUser(actorRole: UserRole, actorId: string, targetId: string): boolean` (`actorRole === 'superadmin' && actorId !== targetId`).
  - `isLastActiveSuperAdmin(profiles: UserProfile[], targetId: string): boolean` — counts active `'superadmin'` profiles (`role === 'superadmin' && isActive`) excluding `targetId` (`count === 0` if target itself is an active `'superadmin'`).
  - `generateSecureTemporaryPassword(length = 16): string` — pure server CSPRNG generator (`crypto.randomInt`) guaranteeing uppercase, lowercase, digit, and safe symbol characters from unambiguous charset (`length >= 12`).
  - `normalizeUserEmail(email: string): string` (`trim().toLowerCase()`) + `validateCreateUserInput(input: CreateUserInput): { valid: boolean; error?: string }`.

---

## 5. Server Action, Data Access & Auth Contracts

### 5.1 Auth Cleanup (`D2`: Removing `/admin/setup`)
- Delete `src/app/admin/setup/page.tsx` and `src/components/admin/SetupForm.tsx`.
- In `src/actions/auth.ts`: remove `setupFirstAdminAction` and `checkAdminSetupStatus` (`listUsers()` probe); retain `loginAdminAction` and `logoutAdminAction`.
  - In live Supabase mode: `loginAdminAction` verifies `signInWithPassword({ email, password })`, enforces `isAdminAuthUser(data.user)` (`'admin' | 'superadmin'`), and verifies `profiles.is_active === true` (if inactive/banned, calls `signOut()` and rejects).
  - In offline fallback mode (`!isSupabaseConfigured()`): checks `password.length >= 8`, sets `frg_admin_session=authenticated` cookie plus `frg_admin_role` cookie (`'admin'` if normalized email matches an `'admin'` record in `memoryUsersStore`, otherwise `'superadmin'`).
- In `src/app/admin/login/page.tsx`: remove `<Suspense>` + `LoginFormSection` DB call and render `<LoginForm />` directly (`LoginForm.tsx` removes `isSetupComplete` prop & `/admin/setup` link).
- In `src/middleware.ts`: bypass only `/admin/login` (remove `/admin/setup`); verify `isAdminAuthUser(user)` (`'admin' | 'superadmin'`) or `frg_admin_session=authenticated`.

### 5.2 Server Actions & Actor Guard (`src/actions/users.ts` & `src/lib/users-data.ts`)
- **`resolveBackofficeActor()` (`src/lib/users-data.ts`):**
  - Live mode: calls `createServerSupabaseClient().auth.getUser()`, verifies `isAdminAuthUser(user)`, queries `public.profiles` via `createAdminClient()` for caller's live `role` & `is_active`, returning `null` if missing or inactive (`is_active === false` denies banned tokens immediately even before JWT expiry).
  - Offline mode: verifies `frg_admin_session === 'authenticated'` cookie and resolves actor from `memoryUsersStore` + `frg_admin_role` cookie.
- **Data Functions & Server Actions (`src/actions/users.ts` — all call `resolveBackofficeActor()` first, fail closed):**
  1. `getAllUsersDirectoryAction(): Promise<{ success: boolean; data?: UserProfile[]; actor?: { id: string; role: UserRole }; error?: string }>`
  2. `createManagedUserAction(input: CreateUserInput): Promise<UserMutationResult>`:
     - Enforces `actor.role === 'superadmin' || input.role === 'customer'`.
     - Password resolved server-side: `generateSecureTemporaryPassword(16)` if `autoGeneratePassword`, else `input.manualPassword` validated `>= 8` chars.
     - Calls `supabaseAdmin.auth.admin.createUser({ email, password, email_confirm: true, app_metadata: { role: input.role }, user_metadata: { full_name: input.fullName ?? null } })`.
     - Ensures `public.profiles` updates `must_change_password: input.autoGeneratePassword`.
     - Calls `revalidatePath('/admin/users')` and returns `generatedPassword` **only when `autoGeneratePassword === true`**.
  3. `updateManagedUserAction(input: UpdateUserInput): Promise<UserMutationResult>`:
     - Loads target profile; enforces `canManageTargetUser` (for `fullName`/`isActive`) and `canChangeUserRole` (for `role`).
     - Guards: blocks `actor.id === target.id && input.isActive === false`; blocks `isLastActiveSuperAdmin()` on `role !== 'superadmin'` or `isActive === false`.
     - Updates `supabaseAdmin.auth.admin.updateUserById(targetId, { app_metadata, user_metadata, ban_duration: isActive ? 'none' : '876000h' })`, explicitly syncs `public.profiles`, and calls `supabaseAdmin.auth.admin.signOut(targetId, 'global')` when demoting/disabling.
  4. `resetUserPasswordAction(userId: string): Promise<UserMutationResult>`:
     - Loads target profile; enforces `canResetTargetPassword(actor.role, actor.id, target.role, target.id)`.
     - Generates 16-char CSPRNG password, calls `supabaseAdmin.auth.admin.updateUserById(userId, { password })`, sets `must_change_password = true` (when resetting others or self via generator), calls `supabaseAdmin.auth.admin.signOut(userId, 'global')` **only if `userId !== actor.id`**, and returns `{ success: true, data: updatedProfile, generatedPassword }`.
  5. `deleteManagedUserAction(userId: string): Promise<{ success: boolean; error?: string }>`:
     - Enforces `canDeleteTargetUser(actor.role, actor.id, userId)` AND `!isLastActiveSuperAdmin(allProfiles, userId)`.
     - Calls `supabaseAdmin.auth.admin.deleteUser(userId)` (`ON DELETE CASCADE` removes `public.profiles`), revalidates `/admin/users`.

---

## 6. UI & Modular Component Architecture (`< 250 LOC`, `ADR-0036`, `ADR-0041`)

- **Navigation (`AdminHeaderTabs.tsx`):** Add fifth tab `{ href: '/admin/users', label: labels.users, active: pathname.startsWith('/admin/users') }`.
- **Route (`src/app/admin/users/page.tsx` < 50 LOC):** Renders `<AdminHeaderTabs />`, `<AdminPageHeader section="users" />`, and `<Suspense>` loading `getAllUsersDirectoryAction()` -> `<UserManagementClient />`.
- **Atomic UI Components (`src/components/admin/users/`, all `<= 220 LOC`):**
  1. `UserManagementClient.tsx`: Toolbar (email/name search, role filter pills, status filter, `"+ Add User"` CTA), actor summary banner, coordinates `UserDirectoryTable`, `UserFormModal`, and `OneTimePasswordModal`.
  2. `UserDirectoryTable.tsx`: Columns (`User`, `Role`, `Status`, `Created`, `Actions`). Displays `You` badge on `actor.id`, `Temp PW` pill when `mustChangePassword`, semantic badges (`--gold-*` superadmin, `--info-*` admin, `--surface` customer, `--ok-*` active, `--danger-*` inactive), and renders only actions allowed by actor RBAC (non-manageable rows for `admin` display a subtle `"View Only"` label).
  3. `UserFormModal.tsx`: Portaled to `document.body`; creates user (`email`, `fullName`, role selector filtered by actor role, checkbox `"Auto-generate secure password"` checked by default) or edits profile (`fullName`, role for `superadmin`, `isActive`).
  4. `OneTimePasswordModal.tsx`: Portaled to `document.body`; **no backdrop-click dismissal** (requires clicking explicit `"Done / I Have Saved This"` close button so admins never lose the one-time secret accidentally). Renders target email, high-contrast monospace password box (`select` on click), `"Copy Password"` button (`navigator.clipboard.writeText` with inline `"Copied"` feedback + readable fallback text box), and explicit warning that closing permanently hides the password.
- **Localization & Theme Compliance:** Add typed EN/ID strings in `src/lib/i18n/admin-users.ts` integrated cleanly with `admin-types.ts`, `admin-catalog.ts`, and `admin.ts`, using CSS variables (`--bg`, `--surface`, `--line`, `--control-line`, `--gold*`, `--ok-*`, `--danger-*`, `--info-*`) and zero emojis (`scripts/drift-check.ts`).

---

## 7. Failure & Recovery Modes

| Failure / Edge Case | Deterministic System Behavior |
| :--- | :--- |
| **`admin` sends forged Server Action to reset peer `admin`, edit `superadmin`, or create `'admin'`** | Server Action checks `canManageTargetUser` / `canResetTargetPassword` / role constraint and returns `{ success: false, error }` before calling `supabaseAdmin`. |
| **Attempt to demote, deactivate, or delete the last active `'superadmin'`** | Blocked deterministically by `isLastActiveSuperAdmin()` check; returns explicit error preventing total system lockout. |
| **Admin accidentally closes `OneTimePasswordModal` before copying password** | Plaintext password is gone permanently by design (never persisted). Admin simply clicks `"Reset Password"` again to issue a fresh 16-char CSPRNG password immediately. |
| **Banned/demoted user still holds an unexpired JWT cookie (`<= 1h`)** | `signOut(userId, 'global')` revokes refresh tokens; additionally, `resolveBackofficeActor()` queries live `profiles.is_active` and `role` on every Server Action mutation, blocking banned users on the very next server check. |
| **Browser blocks `navigator.clipboard.writeText` (insecure context or strict mobile WebView)** | Visible read-only selectable text input displays the full generated password cleanly for manual select-and-copy. |
| **Supabase Auth user created outside app (Dashboard SQL) missing trigger backfill** | Migration backfill statement syncs existing `auth.users` into `public.profiles`; `listUsers` / `resolveBackofficeActor` rely on synced `public.profiles`. |
| **Local dev / CI tests run with Supabase env vars unset** | Deterministic `memoryUsersStore` supports full read/create/edit/reset/delete + unit assertions in `tests/user-management.test.ts` and `tests/admin-auth.test.ts`. |

---

## 8. Acceptance Criteria, Non-Goals & Verification Checklist

### Acceptance Criteria
1. Visiting `/admin/setup` returns 404 (route deleted); `/admin/login` displays zero `"Set Up Initial Admin"` links and compiles without calling `auth.admin.listUsers()`.
2. Users with `app_metadata.role = 'superadmin'` OR `'admin'` (and `is_active = true`) can sign into `/admin`, manage catalog/notes/vessels/journal, upload storage images, and see `AdminNavButton` on storefront; `'customer'` users are blocked at `/admin/login`, `middleware.ts`, and all Supabase RLS write/draft policies.
3. Creating a user with auto-generate ON, or clicking Reset Password on an allowed target, returns a non-empty >= 12-char CSPRNG password **once** in `OneTimePasswordModal`, never stored in `public.profiles` or readable later, and invalidates existing target sessions when resetting another account.
4. `admin` role attempts (via UI or direct Server Action call) to create `'admin'`/`'superadmin'`, edit/deactivate/delete/reset peer `'admin'` or `'superadmin'` accounts fail with explicit authorization errors, while `'customer'` management and `'self'` password reset succeed.
5. `superadmin` attempts to delete/deactivate/demote themselves or the last remaining active `'superadmin'` fail cleanly.

### Verification Checklist
- `npm run drift:check` -> `✅ No drift detected` (all files `< 250 LOC`, zero emojis, SSOT verified).
- `npm test` -> All existing tests (`91`) + new RBAC/password-generator/profile tests pass with `0` failures.
- `npm run build:check` -> `tsc --noEmit && next build` succeeds cleanly with `0` TypeScript/build errors.
- Consolidated `supabase/dashboard-bootstrap.sql` remains synced with migration `20261129000003_multi_role_rbac_and_profiles.sql`.
