# Execution Handover: Multi-Role RBAC (`superadmin` / `admin` / `customer`), `public.profiles` Sync, and User Management (`/admin/users`)

**Date:** 2026-11-29  
**Target:** Implement `ADR-0043` Option 1 — remove `/admin/setup` (`D2`), extend RLS & auth guards to `'admin' | 'superadmin'`, add `public.profiles` synced via `auth.users` trigger, and build `/admin/users` with strict lower-tier + self RBAC and CSPRNG one-time generated password copy modal.  
**ADR:** [docs/adr/0043-multi-role-rbac-profiles-and-user-management.md](../adr/0043-multi-role-rbac-profiles-and-user-management.md)  
**Spec:** [docs/superpowers/specs/2026-11-29-multi-role-rbac-user-management-design.md](specs/2026-11-29-multi-role-rbac-user-management-design.md)  
**Plan:** [docs/superpowers/plans/2026-11-29-multi-role-rbac-user-management.md](plans/2026-11-29-multi-role-rbac-user-management.md)  

---

## 1. Exact File Paths & One-Line Purpose

### Files to Create
| File Path | Action | Purpose |
| :--- | :--- | :--- |
| `supabase/migrations/20261129000003_multi_role_rbac_and_profiles.sql` | Create | Add `public.profiles`, `auth.users` sync trigger, backfill, `'superadmin'` RLS policies, and grants. |
| `src/types/users.ts` | Create | SSOT `USER_ROLES`, `UserRole`, `UserProfile`, `CreateUserInput`, `UpdateUserInput`, `UserMutationResult`. |
| `src/lib/user-management-utils.ts` | Create | Pure RBAC hierarchy guards, `isLastActiveSuperAdmin()`, 16-char CSPRNG password generator, validators. |
| `src/lib/users-data.ts` | Create | Live `resolveBackofficeActor()`, Supabase `createAdminClient()` user CRUD, and `memoryUsersStore` fallback. |
| `src/actions/users.ts` | Create | Fail-closed Server Actions (`getAllUsersDirectoryAction`, create, update, reset password, delete). |
| `src/lib/i18n/admin-users-types.ts` | Create | Strongly typed `AdminUsersMessages` contract for `/admin/users` EN/ID localization. |
| `src/lib/i18n/admin-users.ts` | Create | English (`en`) and Indonesian (`id`) copy dictionary for User Management table & modals. |
| `src/app/admin/users/page.tsx` | Create | `/admin/users` RSC shell with `<AdminHeaderTabs />`, `<AdminPageHeader section="users" />`, and `<Suspense>`. |
| `src/components/admin/users/UserManagementClient.tsx` | Create | Search/role/status filters, CTA, actor summary, and modal orchestration (`< 220` LOC). |
| `src/components/admin/users/UserDirectoryTable.tsx` | Create | Responsive table with role/status/Temp-PW badges and RBAC-gated action controls (`< 200` LOC). |
| `src/components/admin/users/UserFormModal.tsx` | Create | Portaled create/edit user dialog supporting auto-generated or manual initial password (`< 200` LOC). |
| `src/components/admin/users/OneTimePasswordModal.tsx` | Create | Portaled single-display CSPRNG secret popup (`backdrop` close disabled, Copy + readonly fallback) (`< 140` LOC). |
| `tests/user-management.test.ts` | Create | Unit tests for RBAC permissions, last-`superadmin` guard, CSPRNG entropy, validators & mock mutations. |

### Existing Files to Modify / Delete
| File Path | Action | Purpose |
| :--- | :--- | :--- |
| `supabase/dashboard-bootstrap.sql` | Modify | Align consolidated SQL Editor script with `public.profiles`, trigger, `'superadmin'` RLS, and promotion comment. |
| `src/types/index.ts` | Modify | Re-export `src/types/users.ts` symbols while staying `< 250` LOC (`239 -> ~242`). |
| `src/lib/supabase/roles.ts` | Modify | Accept `'admin' \| 'superadmin'`, add `getUserRole()`, `isBackofficeRole()`, `isSuperAdminUser()`, `banned_until` check. |
| `src/app/admin/setup/page.tsx` | Delete | Remove legacy `/admin/setup` route (`D2`). |
| `src/components/admin/SetupForm.tsx` | Delete | Remove legacy initial setup form (`D2`). |
| `src/actions/auth.ts` | Modify | Remove `checkAdminSetupStatus` & `setupFirstAdminAction`; verify `profiles.is_active` on live login; set `fgr_admin_role` in mock mode. |
| `src/lib/auth-state.ts` | Modify | Remove `_devSetupComplete`, `isDevSetupDone()`, and `setDevSetupDone()`. |
| `src/app/admin/login/page.tsx` | Modify | Remove `checkAdminSetupStatus()` and `<Suspense>` wrapper so login renders statically. |
| `src/components/admin/LoginForm.tsx` | Modify | Remove `isSetupComplete` prop and `/admin/setup` footer link. |
| `src/middleware.ts` | Modify | Remove `/admin/setup` public bypass (`isAdminAuthUser()` already picks up `'admin' \| 'superadmin'`). |
| `src/components/common/AdminNavButton.tsx` | Modify | Reuses updated `isAdminAuthUser()` so both `'admin'` and `'superadmin'` see `Admin ↗`. |
| `src/components/admin/AdminHeaderTabs.tsx` | Modify | Add fifth `"Users"` (`/admin/users`) tab. |
| `src/lib/i18n/admin-types.ts`, `admin-catalog.ts`, `admin.ts` | Modify | Add `tabs.users`, `pages.users`, and `users`; drop `pages.setup` & unused setup auth keys. |
| `tests/admin-auth.test.ts`, `tests/supabase-helpers.test.ts`, `tests/i18n.test.ts` | Modify | Update auth/role assertions for `superadmin`/`admin`/`customer` and drop removed setup helpers. |

---

## 2. Explicit "Do Not Touch" List

1. **Public Storefront Catalog / Bespoke / Journal / Cart Read Paths (`src/lib/catalog.ts`, `journal.ts`, `notes-data.ts`, `note-categories.ts`, `bespoke-vessels.ts`, `src/lib/supabase/public.ts`):** Must stay cookie-less (`createPublicSupabaseClient()`) so Next.js 16 `cacheComponents: true` and `ADR-0019` static/PPR caching stay intact.
2. **Existing Admin CRUD Flows (`src/actions/catalog.ts`, `journal.ts`, `notes.ts`, `bespoke-vessels.ts`, `ImageUploader.tsx`, `JournalFormCoordinator.tsx`):** These stay on `createServerSupabaseClient()` + Supabase Storage browser uploads, which automatically gain `'superadmin'` support once SQL RLS policies widen to `IN ('admin', 'superadmin')`.
3. **WhatsApp Checkout & Business Order Model (`src/lib/whatsapp.ts`, `src/components/cart/*`, `src/components/bespoke/*`):** Customer `/register`, customer `/login`, `/account`, and self-service change-password UI are explicitly **deferred** out of scope for this handover.
4. **Root Layout Providers (`src/app/layout.tsx`):** Never wrap storefront in a global Supabase Auth context listener (`ADR-0019`).
5. **Hard Drift Invariants (`scripts/drift-check.ts`):** Never exceed `250` lines in any `.ts`/`.tsx` file under `src/`, never introduce emoji characters anywhere in `src/`, and never bypass `src/types/index.ts` SSOT.

---

## 3. Phase 1 & Phase 2 — Database Schema, SSOT Types & Pure RBAC Logic

### Step 3.1 — Create `supabase/migrations/20261129000003_multi_role_rbac_and_profiles.sql`
Create this idempotent migration:
- **`public.profiles` table + indexes:** `id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE`, `email TEXT NOT NULL`, `full_name TEXT`, `role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('superadmin', 'admin', 'customer'))`, `is_active BOOLEAN NOT NULL DEFAULT true`, `must_change_password BOOLEAN NOT NULL DEFAULT false`, `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`, `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`, plus `idx_profiles_role`, `idx_profiles_is_active`, `idx_profiles_email`.
- **Hardened trigger (`SECURITY DEFINER SET search_path = ''`) + backfill:**
  - `public.sync_profile_from_auth_user()`: computes `role` (`'superadmin' | 'admin' | 'customer'`, defaulting `'customer'`), `full_name` (`NULLIF(BTRIM(COALESCE(NEW.raw_user_meta_data ->> 'full_name', '')), '')`), `is_active` (`NEW.banned_until IS NULL OR NEW.banned_until <= pg_catalog.now()`), and upserts `public.profiles`.
  - Attach `on_auth_user_sync_profile` on `auth.users` (`AFTER INSERT OR UPDATE`) and `update_profiles_updated_at` on `public.profiles` (`BEFORE UPDATE` using `public.update_updated_at_column()`).
  - Backfill existing rows from `auth.users` via `INSERT INTO public.profiles ... ON CONFLICT (id) DO UPDATE ...`.
- **Update Backoffice & Storage Policies:** `DROP POLICY IF EXISTS ...; CREATE POLICY ...` on `public.products`, `product_variants`, `fragrance_notes`, `product_notes`, `product_images`, `journal_articles`, `bespoke_vessels` (INSERT & UPDATE), and `storage.objects` (`Admin insert/update/delete product images` on `bucket_id = 'product-images'`) replacing:
  `COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') = 'admin'`
  with:
  `COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin')`
- **RLS & Least-Privilege Grants on `public.profiles`:**
  - `ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;`
  - `Users read own profile` (`FOR SELECT TO authenticated USING ((SELECT auth.uid()) = id)`)
  - `Backoffice read all profiles` (`FOR SELECT TO authenticated USING (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'))`)
  - `REVOKE ALL ON TABLE public.profiles FROM anon;` and `GRANT SELECT ON public.profiles TO authenticated;` (no direct `INSERT`/`UPDATE`/`DELETE` policies for `anon`/`authenticated`; mutations run via trigger or verified `service_role` client).

### Step 3.2 — Sync `supabase/dashboard-bootstrap.sql` (Lines 241–330 & 474–481)
**Current `supabase/dashboard-bootstrap.sql` (Lines 242–246):**
```sql
DROP POLICY IF EXISTS "Admin full access to products" ON public.products;
CREATE POLICY "Admin full access to products"
  ON public.products FOR ALL TO authenticated
  USING (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') = 'admin')
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') = 'admin');
```
**Change instruction:** Update all admin policies (lines 242–329) to `IN ('admin', 'superadmin')`, append `public.profiles` DDL + trigger + RLS + grants cleanly inside the transaction, and replace **Lines 474–481**:
```sql
-- ==============================================================================
-- OPTIONAL MANUAL ADMIN PROMOTION (Only needed if you created a user manually
-- in Supabase Authentication -> Users instead of /admin/setup):
--
-- UPDATE auth.users
-- SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
-- WHERE email = 'your-admin@example.com';
-- ==============================================================================
```
with:
```sql
-- ==============================================================================
-- INITIAL SUPERADMIN PROMOTION (Create first user in Authentication -> Users,
-- then run this SQL once to grant superadmin privileges):
--
-- UPDATE auth.users
-- SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || '{"role":"superadmin"}'::jsonb
-- WHERE email = 'your-superadmin@example.com';
-- ==============================================================================
```

### Step 3.3 — Create `src/types/users.ts` & Export via `src/types/index.ts` (Lines 234–239)
Create `src/types/users.ts`:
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
  generatedPassword?: string;
  error?: string;
}
```
**Current `src/types/index.ts` (Lines 234–239):**
```ts
export type { RecipientDetails, RecipientValidationErrors, RecipientValidationResult } from './checkout.ts';
export type { BespokeVesselConfig, BespokeVesselUpdateInput } from './bespoke-vessels.ts';
export { NOTE_CATEGORY_CODES, DEFAULT_NOTE_CATEGORIES } from './note-categories.ts';
export type { NoteCategoryCode, NoteCategory } from './note-categories.ts';
export { SUPPORTED_LANGUAGES, DEFAULT_LANGUAGE, LANGUAGE_STORAGE_KEY } from './i18n.ts';
export type { AppLanguage } from './i18n.ts';
```
**Append lines cleanly (< 250 LOC):**
```ts
export { USER_ROLES } from './users.ts';
export type {
  UserRole,
  UserProfile,
  CreateUserInput,
  UpdateUserInput,
  UserMutationResult,
} from './users.ts';
```

### Step 3.4 — Update `src/lib/supabase/roles.ts` (Lines 1–10)
**Current `src/lib/supabase/roles.ts` (Lines 1–10):**
```ts
export interface SupabaseAuthUserLike {
  app_metadata?: Record<string, unknown> | null;
}

/**
 * Checks whether an authenticated Supabase user carries the immutable admin role claim.
 */
export function isAdminAuthUser(user?: SupabaseAuthUserLike | null): boolean {
  return user?.app_metadata?.role === 'admin';
}
```
**Replace with:**
- Widen `SupabaseAuthUserLike` to accept optional `banned_until?: string | null;`.
- Export `getUserRole(user): UserRole | null` (`'superadmin' | 'admin' | 'customer'`), `isBackofficeRole(role?: string | null): boolean` (`role === 'admin' || role === 'superadmin'`), `isSuperAdminUser(user): boolean`, and update `isAdminAuthUser(user): boolean` to check both `isBackofficeRole(getUserRole(user))` and non-banned (`!banned_until` or `Date.parse(banned_until) <= Date.now()`).

### Step 3.5 — Create `src/lib/user-management-utils.ts` & Unit Tests
Implement pure helpers (`< 180` LOC) and test them before Actions/UI:
- `normalizeUserEmail(email: string): string`
- `canManageTargetUser(actorRole: UserRole, actorId: string, targetRole: UserRole, targetId: string): boolean` (`superadmin`: true; `admin`: `targetRole === 'customer'` — never peer `'admin'` or `'superadmin'`)
- `canEditTargetProfile(actorRole: UserRole, actorId: string, targetRole: UserRole, targetId: string): boolean` (`actorId === targetId` or `canManageTargetUser(...)`)
- `canChangeUserRole(actorRole: UserRole): boolean` (`actorRole === 'superadmin'`)
- `canResetTargetPassword(actorRole: UserRole, actorId: string, targetRole: UserRole, targetId: string): boolean` (`actorRole === 'superadmin'` or `actorId === targetId` or `(actorRole === 'admin' && targetRole === 'customer')`)
- `canDeleteTargetUser(actorRole: UserRole, actorId: string, targetId: string): boolean` (`actorRole === 'superadmin' && actorId !== targetId`)
- `isLastActiveSuperAdmin(profiles: UserProfile[], targetId: string): boolean`
- `generateSecureTemporaryPassword(length = 16): string` (CSPRNG `crypto.randomInt`, guaranteed uppercase + lowercase + digit + symbol, unambiguous glyphs, throws if `length < 12`)
- `validateCreateUserInput(input: CreateUserInput)` (validates email, role, and optional manual password `>= 8` chars when `!autoGeneratePassword`).
- Update `tests/supabase-helpers.test.ts` lines 108–113 to test `'superadmin'`, `'admin'`, `'customer'`, `banned_until`, and `isSuperAdminUser()`, and add `tests/user-management.test.ts`.

---

## 4. Phase 3 — Remove `/admin/setup` (`D2`) & Update Auth Guards

### Step 4.1 — Delete Setup Route & Form
- Delete `src/app/admin/setup/page.tsx` completely.
- Delete `src/components/admin/SetupForm.tsx` completely.

### Step 4.2 — Clean `src/lib/auth-state.ts` (Lines 1–30) & `tests/admin-auth.test.ts` (Lines 1–40)
**Current `src/lib/auth-state.ts` (Lines 1–14):**
```ts
/**
 * Helper & validator for admin authentication and setup status.
 */

let _devSetupComplete = false;

export function isDevSetupDone(): boolean {
  return _devSetupComplete;
}

export function setDevSetupDone(done: boolean): void {
  _devSetupComplete = done;
}
```
**Change instruction:** Delete lines 5–13 (`_devSetupComplete`, `isDevSetupDone`, `setDevSetupDone`), update comment to `"Helper & validator for admin authentication."`, keep `validateEmail()` and `validatePassword()`, and remove lines 6–7 & 31–40 (`isDevSetupDone`/`setDevSetupDone` test) from `tests/admin-auth.test.ts`.

### Step 4.3 — Update `src/actions/auth.ts` (Lines 1–188)
- **Delete:** `SetupAdminInput`, `checkAdminSetupStatus()` (lines 15–44), `setupFirstAdminAction()` (lines 49–112), and imports `isSupabaseAdminConfigured`, `isDevSetupDone`, `setDevSetupDone`.
- **Update `loginAdminAction` (Current Lines 117–168):**
  ```ts
      if (!isAdminAuthUser(data.user)) {
        await supabase.auth.signOut();
        return {
          success: false,
          error: 'Akun ini belum memiliki izin administrator (app_metadata.role = admin).',
        };
      }
  ```
  **Change instruction:** After confirming `isAdminAuthUser(data.user)` (`'admin' | 'superadmin'`), check `public.profiles.is_active` via `createAdminClient()` if `isSupabaseAdminConfigured()` (rejecting with `await supabase.auth.signOut()` if `profile?.is_active === false`), and update error message to cover `admin` / `superadmin`. In offline fallback (`!isSupabaseConfigured()`), set `fgr_admin_role` cookie alongside `fgr_admin_session=authenticated` (`'admin'` if normalized email belongs to an `'admin'` entry in `memoryUsersStore`, else `'superadmin'`), and clear both `fgr_admin_session` & `fgr_admin_role` in `logoutAdminAction()`.

### Step 4.4 — Update `src/app/admin/login/page.tsx` (Lines 1–22) & `src/components/admin/LoginForm.tsx` (Lines 1–91)
**Current `src/app/admin/login/page.tsx` (Lines 1–22):**
```tsx
import React, { Suspense } from 'react';
import { checkAdminSetupStatus } from '../../../actions/auth.ts';
import { AdminPageHeader } from '../../../components/admin/AdminPageHeader.tsx';
import { LoginForm } from '../../../components/admin/LoginForm.tsx';

async function LoginFormSection() {
  const { isSetupComplete } = await checkAdminSetupStatus();
  return <LoginForm isSetupComplete={isSetupComplete} />;
}

export default function AdminLoginPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] flex flex-col items-center justify-center px-6 py-12 text-[var(--ink)] transition-colors">
      <div className="w-full max-w-md rounded-3xl border border-[var(--line)] bg-[var(--surface)]/90 p-8 backdrop-blur-md [box-shadow:var(--panel-shadow)]">
        <AdminPageHeader section="login" variant="auth" />
        <Suspense fallback={<div className="h-48 rounded-xl bg-[var(--bg)]/50 animate-pulse" />}>
          <LoginFormSection />
        </Suspense>
      </div>
    </div>
  );
}
```
**Replace with:** Render `<LoginForm />` directly with no `checkAdminSetupStatus` import or `<Suspense>` DB wrapper.  
**Current `src/components/admin/LoginForm.tsx` (Lines 4–14 & 79–88):**
```tsx
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { loginAdminAction } from '../../actions/auth.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';

interface LoginFormProps {
  isSetupComplete: boolean;
}

export function LoginForm({ isSetupComplete }: LoginFormProps) {
```
and lines 79–88:
```tsx
      {!isSetupComplete && (
        <div className="mt-4 pt-4 border-t border-[var(--line)] text-center">
          <p className="text-xs text-[var(--muted)]">
            {a.noAccountPrompt}{' '}
            <Link href="/admin/setup" className="text-[var(--gold)] hover:underline font-medium">
              {a.setupFirstLink}
            </Link>
          </p>
        </div>
      )}
```
**Change instruction:** Remove `Link` import, `LoginFormProps` / `isSetupComplete` prop, and lines 79–88.

### Step 4.5 — Update `src/middleware.ts` (Lines 14–18)
**Current `src/middleware.ts` (Lines 14–18):**
```ts
  // Public admin routes that do not require authentication
  if (pathname === '/admin/login' || pathname === '/admin/setup') {
    return NextResponse.next();
  }
```
**Replace with:**
```ts
  // Public admin routes that do not require authentication
  if (pathname === '/admin/login') {
    return NextResponse.next();
  }
```
*(No changes needed in `AdminNavButton.tsx` logic beyond verifying it consumes `isAdminAuthUser()` from `roles.ts`.)*

---

## 5. Phase 4 & Phase 5 — Users Store, Server Actions, EN/ID i18n & `/admin/users` UI

### Step 5.1 — Create `src/lib/users-data.ts` (`< 220` LOC) & `src/actions/users.ts` (`< 160` LOC)
- `src/lib/users-data.ts`:
  - `resolveBackofficeActor()`:
    - Live mode (`isSupabaseConfigured() && isSupabaseAdminConfigured()`): calls `createServerSupabaseClient().auth.getUser()`, checks `isAdminAuthUser(user)`, queries `public.profiles` (`id, email, full_name, role, is_active, ...`) via `createAdminClient()`, rejects if `!profile || !profile.isActive || !isBackofficeRole(profile.role)`.
    - Offline fallback: checks cookie `fgr_admin_session === 'authenticated'`, reads `fgr_admin_role` cookie (`'admin' | 'superadmin'`, default `'superadmin'`), resolves matching `memoryUsersStore` actor.
  - Live Supabase CRUD (`fetchAllProfiles`, `createSupabaseManagedUser`, `updateSupabaseManagedUser`, `resetSupabaseUserPassword`, `deleteSupabaseManagedUser`) using `createAdminClient().auth.admin.*`, setting `must_change_password` explicitly on `public.profiles`, calling `signOut(targetId, 'global')` on role change / disable / password reset **except when `targetId === actor.id`**.
  - Deterministic `memoryUsersStore` seeded with 3 starter accounts (`superadmin@fgrparfums.com`, `admin@fgrparfums.com`, `customer@fgrparfums.com`) for offline development & unit tests.
- `src/actions/users.ts` (`'use server'`):
  - Exports `getAllUsersDirectoryAction`, `createManagedUserAction`, `updateManagedUserAction`, `resetUserPasswordAction`, `deleteManagedUserAction`.
  - Every action calls `resolveBackofficeActor()` first (fail-closed), runs pure RBAC checks from `src/lib/user-management-utils.ts` + `isLastActiveSuperAdmin()`, calls `revalidatePath('/admin/users')`, and returns `generatedPassword` once on auto-generated creation or password reset.

### Step 5.2 — Update EN/ID i18n Dictionaries (`src/lib/i18n/`)
- Create `src/lib/i18n/admin-users-types.ts` and `src/lib/i18n/admin-users.ts` (`ADMIN_USERS_DICTIONARY`) covering search, role filter pills, status pills, table columns (`View Only`, `You`, `Temp PW`), create/edit modal, one-time password popup warnings/buttons, and validation errors.
- **Current `src/lib/i18n/admin-types.ts` (Lines 6–17 & 47–61 & 153–171):**
  ```ts
  export type AdminPageSection =
    | 'dashboard'
    | 'notes'
    | 'vessels'
    | 'journal'
    | 'login'
    | 'setup'
    | 'newProduct'
    | 'editProduct'
    | 'newJournal'
    | 'editJournal';
  ```
  and:
  ```ts
  export interface AdminMessages {
    header: {
      ...
      tabs: {
        catalog: string;
        notes: string;
        vessels: string;
        journal: string;
      };
    };
    pages: Record<AdminPageSection, AdminPageHeadingSpec>;
    auth: AdminAuthMessages;
    catalog: AdminCatalogMessages;
    productForm: AdminProductFormMessages;
    ops: AdminOpsMessages;
  }
  ```
  **Change instruction:** Replace `'setup'` in `AdminPageSection` with `'users'`; strip unused `setup*` / `storeNameLabel` / `whatsappPhoneLabel` / `noAccountPrompt` keys from `AdminAuthMessages` & both `en`/`id` blocks of `src/lib/i18n/admin-catalog.ts`; add `tabs.users`, `pages.users`, and `users: AdminUsersMessages` wired in `src/lib/i18n/admin.ts`. Keep `admin-catalog.ts` cleanly `< 220` LOC.

### Step 5.3 — Update `src/components/admin/AdminHeaderTabs.tsx` (Lines 13–25) & Create `/admin/users` UI
**Current `src/components/admin/AdminHeaderTabs.tsx` (Lines 13–25):**
```tsx
  const isCatalog =
    pathname === '/admin' || pathname.startsWith('/admin/products');
  const isNotes = pathname.startsWith('/admin/notes');
  const isVessels = pathname.startsWith('/admin/vessels');
  const isJournal = pathname.startsWith('/admin/journal');

  const tabs = [
    { href: '/admin', label: labels.catalog, active: isCatalog },
    { href: '/admin/notes', label: labels.notes, active: isNotes },
    { href: '/admin/vessels', label: labels.vessels, active: isVessels },
    { href: '/admin/journal', label: labels.journal, active: isJournal },
  ];
```
**Add tab:** `const isUsers = pathname.startsWith('/admin/users');` and append `{ href: '/admin/users', label: labels.users, active: isUsers }`.
- Create `src/app/admin/users/page.tsx` (`<Suspense>` boundary calling `getAllUsersDirectoryAction()`).
- Create modular `< 220` LOC Light/Dark token-compliant components under `src/components/admin/users/`:
  - `UserManagementClient.tsx`
  - `UserDirectoryTable.tsx`
  - `UserFormModal.tsx` (portaled `document.body`)
  - `OneTimePasswordModal.tsx` (portaled `document.body`, **backdrop dismiss disabled**, monospace readonly input + `Copy` button + explicit save-and-share warning + `Done / Close` button).

---

## 6. Numbered Execution Order

1. Author `supabase/migrations/20261129000003_multi_role_rbac_and_profiles.sql` and sync `supabase/dashboard-bootstrap.sql`.
2. Create `src/types/users.ts` and re-export from `src/types/index.ts`.
3. Update `src/lib/supabase/roles.ts` and create `src/lib/user-management-utils.ts`.
4. Write unit tests in `tests/user-management.test.ts` and update `tests/supabase-helpers.test.ts`; run `node --experimental-strip-types --test tests/user-management.test.ts tests/supabase-helpers.test.ts`.
5. Delete `src/app/admin/setup/page.tsx` & `src/components/admin/SetupForm.tsx`; update `src/lib/auth-state.ts`, `src/actions/auth.ts`, `src/app/admin/login/page.tsx`, `src/components/admin/LoginForm.tsx`, `src/middleware.ts`, and `tests/admin-auth.test.ts`.
6. Create `src/lib/users-data.ts` and `src/actions/users.ts`.
7. Add `src/lib/i18n/admin-users-types.ts` + `src/lib/i18n/admin-users.ts`; update `admin-types.ts`, `admin-catalog.ts`, `admin.ts`, and `tests/i18n.test.ts`.
8. Update `AdminHeaderTabs.tsx`; create `src/app/admin/users/page.tsx` and the 4 components in `src/components/admin/users/`.
9. Update `CHANGELOG.md` and `docs/SESSION_STATE.md` (with post-deploy SQL migration + initial `{"role":"superadmin"}` promotion checklist).
10. Run all non-negotiable verification gates: `npm run drift:check`, `npm test`, and `npm run build:check` (both with and without `.env.local`).

---

## 7. Acceptance Criteria Checklist

- [ ] `/admin/setup` route deleted (`404`); `/admin/login` renders without calling `auth.admin.listUsers()` or showing setup links.
- [ ] Both `superadmin` and `admin` (with `is_active = true`) authenticate across `loginAdminAction`, `src/middleware.ts`, `AdminNavButton.tsx`, and Postgres/Storage RLS; `customer` and inactive users are rejected cleanly.
- [ ] Existing passwords are never stored in `public.profiles` or readable anywhere in `/admin/users` or Server Action responses.
- [ ] CSPRNG 16-char password generation returns the plaintext secret **once** inside `OneTimePasswordModal`, survives mobile clipboard restrictions via selectable fallback text, prevents accidental backdrop close, and re-generating overwrites cleanly.
- [ ] `admin` role attempts (UI or forged POST Server Action) to create `'admin'`/`'superadmin'` or edit/reset/ban/delete peer `'admin'` or `'superadmin'` accounts fail closed; `'customer'` lifecycle & `'self'` password reset succeed.
- [ ] `superadmin` cannot delete, deactivate, or demote themselves or the last remaining active `'superadmin'`.
- [ ] Every source file under `src/` obeys `< 250` LOC and zero emojis (`npm run drift:check` -> `✅ No drift detected`).
- [ ] Full `npm test` passes (`0` failures) and `npm run build:check` succeeds (`0` TypeScript/Next.js build errors).

