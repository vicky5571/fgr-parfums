# Execution Handover: Unified Single Login (`/login`) and Self-Service Change Password Across All User Levels

**Date:** 2026-11-29  
**Target:** Implement `ADR-0045` Option 1 — consolidate login into one shared form at `/login` (with `/admin/login` redirecting cleanly), build `/account` and a storefront client `<AccountNavButton />`, and add self-service Change Password across `superadmin`, `admin`, and `customer` roles (verifying current password & clearing `public.profiles.must_change_password = false`) with `0` SQL migrations.  
**ADR:** [docs/adr/0045-unified-login-and-self-service-change-password.md](../adr/0045-unified-login-and-self-service-change-password.md)  
**Spec:** [docs/superpowers/specs/2026-11-29-unified-login-and-change-password-design.md](specs/2026-11-29-unified-login-and-change-password-design.md)  
**Plan:** [docs/superpowers/plans/2026-11-29-unified-login-and-change-password.md](plans/2026-11-29-unified-login-and-change-password.md)  

---

## 1. Exact File Paths & One-Line Purpose

### Files to Create
| File Path | Action | Purpose |
| :--- | :--- | :--- |
| `src/lib/i18n/auth.ts` | Create | Modular EN/ID dictionary slice `t.auth` covering login, `/account`, Change Password form/modal & navbar labels. |
| `src/components/auth/LoginForm.tsx` | Create | Shared unified login form with SVG password visibility toggle and `?next=` redirect support. |
| `src/app/login/page.tsx` | Create | Public `/login` route wrapping `<Suspense>` signed-in redirect guard + `<LoginForm />`. |
| `src/components/auth/ChangePasswordForm.tsx` | Create | Reusable 3-field (`current`, `new`, `confirm`) self-service password rotation form (`< 155` LOC). |
| `src/components/auth/ChangePasswordModal.tsx` | Create | Portaled `document.body` modal wrapper around `<ChangePasswordForm />` for `/admin` header (`< 115` LOC). |
| `src/components/auth/AccountDashboardClient.tsx` | Create | Customer/self profile summary, `mustChangePassword` banner, `<ChangePasswordForm />`, staff `Backoffice ↗` link, Sign Out. |
| `src/app/account/page.tsx` | Create | Storefront `/account` RSC shell with `<Suspense>` active-actor gate + `<AccountDashboardClient />`. |
| `src/components/common/AccountNavButton.tsx` | Create | Client-only navbar `Sign In` / `Account` pill (`ADR-0019` static caching intact; hidden when staff). |
| `src/components/admin/AdminMustChangePasswordBanner.tsx` | Create | Soft warning banner rendered inside `/admin` layout when `actor?.mustChangePassword === true`. |
| `tests/auth-flow.test.ts` | Create | Unit tests for open-redirect guard, role redirects, `validateChangePasswordInput`, and offline password rotation. |

### Existing Files to Modify / Delete
| File Path | Action | Purpose |
| :--- | :--- | :--- |
| `src/types/users.ts` | Modify | Add `AuthenticatedActor`, `ChangePasswordInput`, `ChangePasswordResult`, `LoginActionResult`. |
| `src/types/index.ts` | Modify | Re-export the 4 new types from `./users.ts` while remaining `< 250` LOC (`241 -> ~246`). |
| `src/lib/auth-state.ts` | Modify | Add `sanitizeRedirectPath()`, `resolvePostLoginRedirect()`, and `validateChangePasswordInput()`. |
| `src/lib/users-data.ts` | Modify | Extract `resolveAuthenticatedActor()` (all 3 active roles) + offline `memoryPasswordStore` helpers. |
| `src/lib/users-service.ts` | Modify | Sync offline passwords on create/reset and implement `performChangeOwnPassword()`. |
| `src/lib/users-supabase.ts` | Modify | Verify `currentPassword` via cookie-less client, update Auth password, clear `must_change_password = false`. |
| `src/actions/auth.ts` | Modify | Replace admin-only `loginAdminAction` with multi-role `loginAction`, `logoutAction`, `changeOwnPasswordAction`, and `fgr_ui_role`. |
| `src/middleware.ts` | Modify | Guard `/admin/:path*` & `/account/:path*`; redirect logged-in `'customer'` on `/admin/*` to `/account` without loop. |
| `src/lib/i18n/index.ts` | Modify | Register `auth: AUTH_DICTIONARY` in `I18nDictionary` (`t.auth`). |
| `src/app/admin/login/page.tsx` | Modify | Replace duplicate form mount with `redirect('/login')`. |
| `src/components/admin/LoginForm.tsx` | Delete | Remove redundant admin-only login component. |
| `src/components/common/AdminNavButton.tsx` | Modify | Update offline dev check to read `fgr_ui_role=admin` or `fgr_ui_role=superadmin` cleanly. |
| `src/components/common/Header.tsx` | Modify | Mount `<AccountNavButton />` on desktop and in mobile drawer (`< 250` LOC). |
| `src/components/admin/AdminHeaderControls.tsx` | Modify | Add `"Change Password"` modal trigger button and call `logoutAction('admin')`. |
| `src/app/admin/layout.tsx` | Modify | Render `<Suspense fallback={null}><AdminMustChangePasswordBanner /></Suspense>`. |
| `tests/i18n.test.ts` | Modify | Assert `t.auth` EN/ID key parity cleanly. |

---

## 2. Explicit "Do Not Touch" List

1. **PostgreSQL Migrations & Seeds (`supabase/migrations/*`, `supabase/seed.sql`, `supabase/dashboard-bootstrap.sql`):** Zero SQL changes are required—`public.profiles.must_change_password`, triggers, and hardened RLS grants from `20261129000003` already support this design, and leaving `profiles` read-only (`SELECT` only for `authenticated`) preserves privilege-escalation defense.
2. **`ADR-0044` WebP Assets & Upload Helpers (`src/lib/image-compression.ts`, `src/lib/admin-image-upload.ts`, `tests/image-compression.test.ts`, `20261129000004_*`):** Completely unrelated media subsystem.
3. **`src/lib/whatsapp.ts` & Storefront Commerce/Catalog Modules (`src/lib/catalog.ts`, `journal.ts`, `bespoke.ts`, `cart-store.ts`):** Do not couple checkout/product reads to authenticated user cookies (`ADR-0008`, `ADR-0019`).
4. **Root Provider Hierarchy (`src/app/layout.tsx`):** Never mount a global Supabase Auth context provider across the whole app (`ADR-0019`).
5. **Architectural Drift Limits (`scripts/drift-check.ts`):** Every file under `src/` must stay `< 250` LOC and contain zero emojis.

---

## 3. Phase 1 & Phase 2 — SSOT Contracts, Auth Backend, Middleware & EN/ID Slice

### Step 3.1 — Extend `src/types/users.ts` (Lines 30–35) & `src/types/index.ts` (Lines 240–241)
**Current `src/types/users.ts` (Lines 30–35):**
```ts
export interface UserMutationResult {
  success: boolean;
  data?: UserProfile;
  generatedPassword?: string;
  error?: string;
}
```
**Append:** `AuthenticatedActor`, `ChangePasswordInput`, `ChangePasswordResult`, and `LoginActionResult` per Spec §3.1.

**Current `src/types/index.ts` (Lines 240–241):**
```ts
export { USER_ROLES } from './users.ts';
export type { UserRole, UserProfile, CreateUserInput, UpdateUserInput, UserMutationResult } from './users.ts';
```
**Replace line 241 with:**
```ts
export type {
  UserRole,
  UserProfile,
  CreateUserInput,
  UpdateUserInput,
  UserMutationResult,
  AuthenticatedActor,
  ChangePasswordInput,
  ChangePasswordResult,
  LoginActionResult,
} from './users.ts';
```
*(Note: Keeps `src/types/index.ts` strictly `< 250` LOC!)*

### Step 3.2 — Extend `src/lib/auth-state.ts` (Lines 1–19) & Add `tests/auth-flow.test.ts`
**Current `src/lib/auth-state.ts` (Lines 1–19):**
```ts
/**
 * Helper & validator for admin authentication.
 */

export function validateEmail(email: string): boolean {
  if (!email || typeof email !== 'string') return false;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
}

export function validatePassword(password: string): { valid: boolean; error?: string } {
  if (!password || typeof password !== 'string') {
    return { valid: false, error: 'Password wajib diisi.' };
  }
  if (password.length < 8) {
    return { valid: false, error: 'Password minimal harus 8 karakter.' };
  }
  return { valid: true };
}
```
**Add pure helpers (`< 90` LOC total):**
- `sanitizeRedirectPath(rawNext?: string | null): string | null` (must start with `/`, reject `//`, `/\`, `:`, or whitespace/control chars).
- `resolvePostLoginRedirect(role: UserRole, rawNext?: string | null): string` (`admin | superadmin` → `safeNext ?? '/admin'`; `customer` → if `!safeNext || safeNext.startsWith('/admin')` return `'/account'`, else `safeNext`).
- `validateChangePasswordInput(input: ChangePasswordInput): { valid: boolean; error?: string }` (validates non-empty `currentPassword`, `newPassword` `>= 8` chars, `newPassword === confirmPassword`, and rejects `newPassword === currentPassword`).

### Step 3.3 — Extract `resolveAuthenticatedActor()` & `memoryPasswordStore` in `src/lib/users-data.ts` (Lines 46–146)
**Current `src/lib/users-data.ts` (Lines 78–146):**
```ts
/**
 * Resolves the authenticated, active backoffice caller on the server (fail closed).
 */
export async function resolveBackofficeActor(): Promise<BackofficeActor | null> {
  if (isSupabaseConfigured()) {
    if (!isSupabaseAdminConfigured()) return null;
    const { createServerSupabaseClient, rethrowNextError } = await import('./supabase/server.ts');
    try {
      const supabase = await createServerSupabaseClient();
      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user || !isAdminAuthUser(data.user)) return null;

      const supabaseAdmin = createAdminClient();
      const { data: profile, error: profErr } = await supabaseAdmin
        .from('profiles')
        .select('id, email, role, is_active')
        .eq('id', data.user.id)
        .maybeSingle();

      if (profErr || !profile || !profile.is_active || !isBackofficeRole(profile.role)) {
        return null;
      }

      return {
        id: String(profile.id),
        email: String(profile.email || data.user.email || ''),
        role: profile.role as 'superadmin' | 'admin',
      };
    } catch (err) {
      rethrowNextError(err);
      return null;
    }
  }
...
```
**Change instruction:**
- Export `resolveAuthenticatedActor(): Promise<AuthenticatedActor | null>`:
  - **Live Supabase mode:** Calls `supabase.auth.getUser()` (`createServerSupabaseClient()`), checks `!error && data.user` (without calling `isAdminAuthUser` so active `'customer'` sessions pass too!), queries `public.profiles` (`id, email, full_name, role, is_active, must_change_password`), returns `null` if `!profile || !profile.is_active`.
  - **Offline mode:** Reads `fgr_admin_session === 'authenticated'`, `fgr_auth_role || fgr_admin_role`, and `fgr_admin_email` cookies; matches active user in `memoryUsersStore` across `'superadmin' | 'admin' | 'customer'`.
- Refactor `resolveBackofficeActor()` to call `resolveAuthenticatedActor()` and check `actor && isBackofficeRole(actor.role)`.
- Add `memoryPasswordStore` (`Map<string, string>`, defaulting seeded accounts to `'password123'`, reset cleanly inside `resetMemoryUsers()`), `verifyMemoryUserPassword(email, candidate)`, and `setMemoryUserPassword(email, nextPassword)`.

### Step 3.4 — Add Self Password Rotation in `src/lib/users-supabase.ts` & `src/lib/users-service.ts`
- In `src/lib/users-supabase.ts`: add `rotateOwnSupabasePassword({ userId, email, currentPassword, newPassword })`:
  1. Verify `currentPassword` using cookie-less `createPublicSupabaseClient().auth.signInWithPassword({ email, password: currentPassword })` (`./supabase/public.ts`). Return `'Current password is incorrect.'` on error.
  2. Call `createAdminClient().auth.admin.updateUserById(userId, { password: newPassword })`.
  3. Update `public.profiles` (`must_change_password: false, updated_at: new Date().toISOString()`).
- In `src/lib/users-service.ts`:
  - Sync `setMemoryUserPassword(email, password)` on offline `performCreateManagedUser()` & `performResetUserPassword()`.
  - Export `performChangeOwnPassword(actor: AuthenticatedActor | null, input: ChangePasswordInput): Promise<ChangePasswordResult>`.

### Step 3.5 — Unified `loginAction`, `logoutAction`, `changeOwnPasswordAction` (`src/actions/auth.ts`) & `src/middleware.ts`
**Current `src/actions/auth.ts` (Lines 37–43 & 100–127):**
```ts
      if (!isAdminAuthUser(data.user)) {
        await supabase.auth.signOut();
        return {
          success: false,
          error: 'This account does not carry backoffice privileges (admin / superadmin).',
        };
      }
```
and lines 100–127:
```ts
  const cookieStore = await cookies();
  cookieStore.set('fgr_admin_session', 'authenticated', cookieOpts);
  cookieStore.set('fgr_admin_role', offlineRole, cookieOpts);
  cookieStore.set('fgr_admin_email', normalizedEmail, cookieOpts);
  return { success: true };
}
...
export async function logoutAdminAction(): Promise<void> {
...
  redirect('/admin/login');
}
```
**Change instruction (`src/actions/auth.ts`):**
- Export `loginAction(formData: FormData): Promise<LoginActionResult>` allowing `'superadmin' | 'admin' | 'customer'` when `is_active === true` (`createAdminClient()` live `profiles` lookup falling back to `getUserRole(data.user) ?? 'customer'`), returning `{ success: true, redirectTo: resolvePostLoginRedirect(role, next) }`. In offline mode, verify `verifyMemoryUserPassword` for `memoryUsersStore` members, resolve `role`, set `fgr_admin_session`, `fgr_auth_role`, `fgr_admin_role`, `fgr_admin_email` (`httpOnly: true`) **and** non-sensitive `fgr_ui_role` (`httpOnly: false`).
- Replace/export `logoutAction(source: 'admin' | 'account' = 'admin')` (optionally wrap `logoutAdminAction` for zero import churn if needed, or update `AdminHeaderControls`), deleting all 5 cookies including `fgr_ui_role` and redirecting `'account' -> '/'`, `'admin' -> '/login'`.
- Export `changeOwnPasswordAction(input: ChangePasswordInput): Promise<ChangePasswordResult>` calling `resolveAuthenticatedActor()` -> `performChangeOwnPassword()`, and `revalidatePath('/account')`, `revalidatePath('/admin')`, `revalidatePath('/admin/users')`.

**Current `src/middleware.ts` (Lines 9–17 & 48–68):**
```ts
  // Only guard /admin routes
  if (!pathname.startsWith('/admin')) {
    return NextResponse.next();
  }

  // Public admin routes that do not require authentication
  if (pathname === '/admin/login') {
    return NextResponse.next();
  }
```
and lines 48–68:
```ts
    if (!user || !isAdminAuthUser(user)) {
      const loginUrl = new URL('/admin/login', request.url);
      return NextResponse.redirect(loginUrl);
    }

    return response;
  }

  // Fallback dev/mock session guard when Supabase env vars are not set
  const devSession = request.cookies.get('fgr_admin_session')?.value;
  if (devSession !== 'authenticated') {
    const loginUrl = new URL('/admin/login', request.url);
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  matcher: ['/admin/:path*'],
};
```
**Change instruction (`src/middleware.ts`):**
- Update `matcher` to `['/admin/:path*', '/account/:path*']`.
- Allow `pathname === '/admin/login'` (passes through to page-level redirect -> `/login`).
- In **Live mode**:
  - `!user` on `/admin*` or `/account*` → redirect `/login?next=${encodeURIComponent(pathname + search)}`.
  - `user && pathname.startsWith('/admin') && !isAdminAuthUser(user)` → redirect **`/account`** cleanly (no loop!).
- In **Offline mode**:
  - `fgr_admin_session !== 'authenticated'` → redirect `/login?next=...`.
  - `pathname.startsWith('/admin') && (fgr_auth_role || fgr_admin_role) === 'customer'` → redirect **`/account`**.

### Step 3.6 — Create `src/lib/i18n/auth.ts` & Register in `src/lib/i18n/index.ts` (Lines 8–39)
Add `AUTH_DICTIONARY` (`en` / `id`) in `src/lib/i18n/auth.ts` (`< 185` LOC) and wire `auth: AuthMessages` / `AUTH_DICTIONARY` into [src/lib/i18n/index.ts](file:///Users/mac/Web%20Development/frg-parfume/src/lib/i18n/index.ts).

---

## 4. Phase 3 & Phase 4 — Unified `/login`, `/account`, Navbar Entry & Admin Modal

### Step 4.1 — Create `src/components/auth/LoginForm.tsx` & `src/app/login/page.tsx`, Adapt `/admin/login`
**Delete:** `src/components/admin/LoginForm.tsx` completely.

**Current `src/app/admin/login/page.tsx` (Lines 1–14):**
```tsx
import React from 'react';
import { AdminPageHeader } from '../../../components/admin/AdminPageHeader.tsx';
import { LoginForm } from '../../../components/admin/LoginForm.tsx';

export default function AdminLoginPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] flex flex-col items-center justify-center px-6 py-12 text-[var(--ink)] transition-colors">
      <div className="w-full max-w-md rounded-3xl border border-[var(--line)] bg-[var(--surface)]/90 p-8 backdrop-blur-md [box-shadow:var(--panel-shadow)]">
        <AdminPageHeader section="login" variant="auth" />
        <LoginForm />
      </div>
    </div>
  );
}
```
**Replace completely with:**
```tsx
import { redirect } from 'next/navigation';

export default function AdminLoginRedirectPage() {
  redirect('/login');
}
```
**Create `src/components/auth/LoginForm.tsx` (< 115 LOC) & `src/app/login/page.tsx` (< 45 LOC):**
- `LoginForm` accepts `nextPath?: string`, renders `email`, `password` (with SVG eye show/hide toggle), submits `loginAction`, and calls `router.push(result.redirectTo || '/')` + `router.refresh()`.
- `src/app/login/page.tsx` mounts `<Header />` + `<SiteFooter />` Atelier card and a `<Suspense>` child calling `resolveAuthenticatedActor()` (if active `'admin' | 'superadmin'` → `redirect(resolvePostLoginRedirect(actor.role, rawNext))`; if `'customer'` → `redirect(resolvePostLoginRedirect('customer', rawNext))`), reading `await searchParams` safely inside `<Suspense>`.

### Step 4.2 — Create Shared `<ChangePasswordForm />`, `<ChangePasswordModal />`, `<AccountDashboardClient />` & `/account`
- **`src/components/auth/ChangePasswordForm.tsx` (< 155 LOC):** 3 password fields (`currentPassword`, `newPassword`, `confirmPassword`) with SVG show/hide toggles, inline `validateChangePasswordInput()` check, calls `changeOwnPasswordAction`, shows `--ok-*` success / `--danger-*` error messages, resets form inputs + invokes optional `onSuccess()` and `router.refresh()`.
- **`src/components/auth/ChangePasswordModal.tsx` (< 115 LOC):** `createPortal(..., document.body)`, Atelier Light/Dark variables (`ADR-0036`), `Escape` + close button, renders `<ChangePasswordForm onSuccess={...} />`.
- **`src/app/account/page.tsx` (< 55 LOC) & `src/components/auth/AccountDashboardClient.tsx` (< 140 LOC):** `<Header />`, `<SiteFooter />`, `<Suspense>` calling `resolveAuthenticatedActor()` (redirecting `/login?next=/account` if `null`); renders user profile badge (`Superadmin`/`Admin`/`Customer`), dismissible soft warning banner if `actor.mustChangePassword`, `<ChangePasswordForm />`, `Backoffice ↗` link if `isBackofficeRole(actor.role)`, and `<form action={() => logoutAction('account')}>` Sign Out button (`-> /`).

### Step 4.3 — Storefront Navbar `<AccountNavButton />`, `AdminNavButton.tsx` Offline Fix & `Header.tsx`
**Current `src/components/common/AdminNavButton.tsx` (Lines 47–51):**
```tsx
      } else {
        const hasDevCookie = document.cookie.includes('fgr_admin_session=authenticated');
        if (isMounted) setIsAdmin(hasDevCookie);
      }
```
**Replace offline branch in `AdminNavButton.tsx` with:**
```tsx
      } else {
        const isStaff =
          document.cookie.includes('fgr_ui_role=admin') ||
          document.cookie.includes('fgr_ui_role=superadmin');
        if (isMounted) setIsAdmin(isStaff);
      }
```
- **Create `src/components/common/AccountNavButton.tsx` (< 90 LOC):** Client-only mount hook matching `AdminNavButton.tsx` (`ADR-0019` static caching preserved):
  - Live: `supabase.auth.getSession()` + `onAuthStateChange`; resolves `getUserRole(session?.user)`.
  - Offline: parses `fgr_ui_role` cookie (`customer` | `admin` | `superadmin`).
  - Render rule: if `'admin' | 'superadmin'` → returns `null` (handled by `AdminNavButton`); if `'customer'` → renders `Account` (`/account`); if signed out → renders `Sign In` (`/login`). Supports `isMobileDrawer?: boolean`.

**Current `src/components/common/Header.tsx` (Lines 98–106 & 164–172):**
```tsx
          <div className="flex items-center gap-2 sm:gap-2.5">
            <LanguageSwitcher />
            <span aria-hidden="true" className="h-4 w-px bg-[var(--line)] select-none" />
            <ThemeSwitcher />
          </div>

          <AdminNavButton />
```
and lines 169–171:
```tsx
          </div>
          <AdminNavButton isMobileDrawer />
```
**Change instruction:** Render `<AccountNavButton />` right beside `<AdminNavButton />` on desktop and `<AccountNavButton isMobileDrawer />` beside `<AdminNavButton isMobileDrawer />` inside the mobile drawer (`Header.tsx` stays `~198–206` LOC, strictly `< 250`).

### Step 4.4 — Backoffice Modal Trigger & Soft Password-Rotation Banner (`AdminHeaderControls.tsx`, `AdminLayout`)
**Current `src/components/admin/AdminHeaderControls.tsx` (Lines 19–49):**
```tsx
export function AdminHeaderControls() {
  const { t } = useLanguage();
  const h = t.admin.header;

  return (
    <div className="flex items-center gap-3 sm:gap-5 text-xs sm:text-sm">
      <div className="flex items-center gap-2">
        <LanguageSwitcher />
        <span className="h-4 w-px bg-[var(--line)]" aria-hidden="true" />
        <ThemeSwitcher />
      </div>

      <Link
        href="/"
        target="_blank"
        rel="noopener noreferrer"
        className="text-[var(--muted)] hover:text-[var(--gold)] transition"
      >
        {h.viewPublicStore}
      </Link>

      <form action={logoutAdminAction}>
        <button
          type="submit"
          className="rounded-lg border border-[var(--control-line)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink)]/85 transition hover:border-[var(--danger-border)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)] cursor-pointer"
        >
          {h.signOut}
        </button>
      </form>
    </div>
  );
}
```
**Change instruction:** Replace `logoutAdminAction` with `() => logoutAction('admin')`, add `useState(false)` opening `<ChangePasswordModal isOpen={...} onClose={...} />`, and add `"Change Password"` pill/button beside `"View Public Store ↗"`.

**Current `src/app/admin/layout.tsx` (Lines 28–35):**
```tsx
      <main className="mx-auto max-w-7xl w-full flex-1 px-6 py-8">
        {children}
      </main>
```
**Change instruction:** Mount `<Suspense fallback={null}><AdminMustChangePasswordBanner /></Suspense>` directly at the top of `<main>` (zero un-suspensed cookie reads under `cacheComponents: true`).

---

## 5. Numbered Execution Order

1. Update `src/types/users.ts` and `src/types/index.ts`.
2. Update `src/lib/auth-state.ts` (`sanitizeRedirectPath`, `resolvePostLoginRedirect`, `validateChangePasswordInput`) and write `tests/auth-flow.test.ts` + update `tests/admin-auth.test.ts`; run `node --experimental-strip-types --test tests/auth-flow.test.ts tests/admin-auth.test.ts`.
3. Refactor `src/lib/users-data.ts` (`resolveAuthenticatedActor`, `memoryPasswordStore`), `src/lib/users-supabase.ts` (`rotateOwnSupabasePassword`), and `src/lib/users-service.ts` (`performChangeOwnPassword`).
4. Update `src/actions/auth.ts` (`loginAction`, `logoutAction`, `changeOwnPasswordAction`, `fgr_ui_role`) and `src/middleware.ts` (`/admin/:path*` + `/account/:path*`).
5. Create `src/lib/i18n/auth.ts`, wire into `src/lib/i18n/index.ts`, clean unused duplicate login strings if desired (`admin-catalog.ts`), and expand `tests/i18n.test.ts`.
6. Create `src/components/auth/LoginForm.tsx` & `src/app/login/page.tsx`; convert `src/app/admin/login/page.tsx` to `redirect('/login')`; delete `src/components/admin/LoginForm.tsx`.
7. Create `src/components/auth/ChangePasswordForm.tsx`, `src/components/auth/AccountDashboardClient.tsx`, and `src/app/account/page.tsx`.
8. Create `src/components/common/AccountNavButton.tsx`; update `AdminNavButton.tsx` (offline check) and `Header.tsx`.
9. Create `src/components/auth/ChangePasswordModal.tsx` and `src/components/admin/AdminMustChangePasswordBanner.tsx`; update `AdminHeaderControls.tsx` and `src/app/admin/layout.tsx`.
10. Expand `tests/auth-flow.test.ts` with offline `performChangeOwnPassword` & role-redirect integration cases; update `CHANGELOG.md` and `docs/SESSION_STATE.md`.
11. Run all verification gates: `npm run drift:check`, `npm test`, and `npm run build:check` (both unconfigured and with `.env.local`).

---

## 6. Acceptance Criteria Checklist

- [ ] `/admin/login` redirects cleanly to `/login`; only one login component (`src/components/auth/LoginForm.tsx`) exists in the repo.
- [ ] Unauthenticated hits to `/admin/*` or `/account/*` redirect to `/login?next=...`; external `?next=` values are rejected (`sanitizeRedirectPath`).
- [ ] Signed-in `'customer'` attempting `/admin/*` redirects directly to `/account` (no redirect loop); signed-in `'admin'` / `'superadmin'` reach `/admin`.
- [ ] Active `'superadmin'`, `'admin'`, and `'customer'` users can change their own password only after verifying `currentPassword` (ephemeral check keeps active SSR cookies intact), rejecting `newPassword === currentPassword` and `< 8` chars, and clearing `must_change_password` to `false`.
- [ ] `Header.tsx` stays static/PPR-safe (`0` server `cookies()`), displays `Sign In` (guest), `Account` (customer), and `Admin ↗` (staff only).
- [ ] All source files under `src/` remain `< 250` LOC and emoji-free (`npm run drift:check` -> `✅ No drift detected`).
- [ ] Full `npm test` passes (`0` failures) and `npm run build:check` compiles cleanly (`0` errors).

