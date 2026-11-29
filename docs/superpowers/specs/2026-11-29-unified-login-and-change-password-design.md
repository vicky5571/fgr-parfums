# Specification: Unified Single Login (`/login`) and Self-Service Change Password Across All User Levels

- **Date:** 2026-11-29
- **Status:** Approved (Implementation Plan Ready)
- **ADR:** [ADR-0045](../../adr/0045-unified-login-and-self-service-change-password.md)
- **Specs Directory:** [README.md](README.md)

---

## 1. Executive Summary

This specification defines the unified single-form login architecture (`/login`) and role-agnostic self-service **Change Password** experience across all three user levels (`superadmin`, `admin`, and `customer`) under **Option 1** (`ADR-0045`):

1. **One Unified Login Route & Form (`/login`):** Consolidate login into `src/app/login/page.tsx` and one shared client component (`src/components/auth/LoginForm.tsx`), adapt `/admin/login` to redirect directly to `/login`, remove the redundant `src/components/admin/LoginForm.tsx`, and route authenticated users cleanly by server-resolved role (`/admin` vs `/account`).
2. **All-User-Level Change Password & `must_change_password` Sync:** Enable every active signed-in `'superadmin'`, `'admin'`, and `'customer'` user to update their own password after re-authenticating with their `currentPassword` (enforcing `newPassword !== currentPassword`), clearing `public.profiles.must_change_password = false` server-side via `createAdminClient()` without relaxing client-side `profiles` RLS (`0` SQL migrations needed).
3. **Multi-Surface Reuse & Storefront Discovery (`ADR-0019` Preserved):** Provide `/account` for customers (and optional staff self-view), a `"Change Password"` modal in [AdminHeaderControls.tsx](../../../src/components/admin/AdminHeaderControls.tsx) for staff, soft `must_change_password` banners across `/admin` and `/account`, and a client-mounted `<AccountNavButton />` in [Header.tsx](../../../src/components/common/Header.tsx) without sacrificing Next.js 16 static/PPR caching (`cacheComponents: true`).

---

## 2. State Machine, Redirect Rules & Navbar Matrix

### 2.1 Auth Route Guard & Redirect State Machine (`middleware.ts` + `/login`)

| Auth / Role State | Visiting `/login` | Visiting `/admin/login` | Visiting `/admin/*` | Visiting `/account` | `Header.tsx` Nav Pills (`AdminNavButton` + `AccountNavButton`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Anonymous Guest** | Renders unified `<LoginForm />` | Server redirects `-> /login` | `middleware.ts` redirects `-> /login?next=/admin...` | `middleware.ts` redirects `-> /login?next=/account` | `AccountNavButton`: **`Sign In`** (`-> /login`); `AdminNavButton`: hidden |
| **Active `customer`** | Redirects `-> /account` (via server check under `<Suspense>`) | Redirects `-> /login` (→ `/account`) | `middleware.ts` redirects **`-> /account`** (prevents `/login` loop) | Renders `/account` (profile, banner if `mustChangePassword`, `<ChangePasswordForm />`, `Sign Out -> /`) | `AccountNavButton`: **`Account`** (`-> /account`); `AdminNavButton`: hidden |
| **Active `admin` / `superadmin`** | Redirects `-> /admin` (or valid `next`) | Redirects `-> /login` (→ `/admin`) | Allowed; displays soft `mustChangePassword` banner if `true` + `"Change Password"` modal button | Renders `/account` + `Backoffice ↗` link + `<ChangePasswordForm />` | `AccountNavButton`: hidden (avoids clutter); `AdminNavButton`: **`Admin ↗`** (`-> /admin`) |
| **Inactive / Banned (`is_active = false`)** | `loginAction` signs out and displays deactivated error | Redirects `-> /login` | Signed out / redirected to `/login` (`isAdminAuthUser` + `profiles.is_active` guard) | Signed out / redirected to `/login` | Both hidden |

### 2.2 Open-Redirect Sanitization Rules
- `sanitizeRedirectPath(rawNext?: string | null): string | null` accepts paths strictly matching:
  - non-empty string starting with `'/'`,
  - **not** starting with `'//'`, `'/\\'` or containing protocol schemes/control chars.
- `resolvePostLoginRedirect(role: UserRole, rawNext?: string | null): string`:
  - `superadmin` | `admin`: returns `safeNext` if present and safe, else `'/admin'`.
  - `customer`: if `safeNext` starts with `'/admin'`, **ignores it** and returns `'/account'`; else returns `safeNext ?? '/account'`.

### 2.3 Sign Out Redirect Contract
- Signing out from **Backoffice (`/admin/**`)** calls `logoutAction('admin')` → clears auth cookies (`frg_admin_session`, `frg_auth_role`, `frg_admin_role`, `frg_admin_email`, `frg_ui_role`) and redirects to **`/login`**.
- Signing out from **Storefront Account (`/account`)** calls `logoutAction('account')` → clears auth cookies and redirects to **`/`**.

---

## 3. SSOT Contracts, Pure Logic Signatures & Server Actions

### 3.1 `src/types/users.ts` Additions (Re-Exported via `src/types/index.ts`)
```ts
export interface AuthenticatedActor {
  id: string;
  email: string;
  fullName: string | null;
  role: UserRole;
  isActive: boolean;
  mustChangePassword: boolean;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface ChangePasswordResult {
  success: boolean;
  error?: string;
}

export interface LoginActionResult {
  success: boolean;
  redirectTo?: string;
  error?: string;
}
```

### 3.2 Pure Testable Auth & Password Helpers (`src/lib/auth-state.ts`)
- **In `src/lib/auth-state.ts` (< 95 LOC):**
  - Existing `validateEmail(email: string): boolean` and `validatePassword(password: string)` (`>= 8` chars).
  - `sanitizeRedirectPath(rawNext?: string | null): string | null`
  - `resolvePostLoginRedirect(role: UserRole, rawNext?: string | null): string`
  - `validateChangePasswordInput(input: ChangePasswordInput): { valid: boolean; error?: string }`:
    - Requires non-empty `currentPassword`.
    - Validates `newPassword` (`>= 8` chars via `validatePassword`).
    - Requires `newPassword === confirmPassword`.
    - Rejects `newPassword === currentPassword` (ensuring temporary or compromised passwords actually rotate).

### 3.3 Unified Auth Actor Resolution (`src/lib/users-data.ts`)
- Extract shared **`resolveAuthenticatedActor(): Promise<AuthenticatedActor | null>`** supporting **all three active roles** (`'superadmin' | 'admin' | 'customer'`):
  - **Live Supabase Mode (`isSupabaseConfigured()`):** Calls `createServerSupabaseClient()` (`await connection()` + `cookies()`), checks `supabase.auth.getUser()`, queries `public.profiles` via `createAdminClient()` (`id, email, full_name, role, is_active, must_change_password`), and returns `null` if `!profile || !profile.is_active` (fails closed).
  - **Offline Fallback (`!isSupabaseConfigured()`):** Inspects cookies `frg_admin_session === 'authenticated'`, `frg_auth_role` (or legacy `frg_admin_role`), `frg_admin_email`, resolves matching active profile from `memoryUsersStore` (`customer@frgparfume.com`, `admin@frgparfume.com`, `superadmin@frgparfume.com`).
- Preserve **`resolveBackofficeActor()`** as a thin wrapper calling `resolveAuthenticatedActor()` and verifying `isBackofficeRole(actor.role)` (all existing `/admin/users` actions remain strictly protected).

### 3.4 Self-Service `changeOwnPasswordAction` (`src/actions/auth.ts` + `src/lib/users-service.ts`)
1. Resolves active caller via `resolveAuthenticatedActor()` (fails closed with `"Session expired or unauthorized"` if `null`).
2. Validates payload with `validateChangePasswordInput(input)`.
3. **Live Mode (`isLiveUserBackend()`):**
   - **Step A (Verify Old Password Safely):** Uses cookie-less `createPublicSupabaseClient().auth.signInWithPassword({ email: actor.email, password: input.currentPassword })` so existing SSR auth cookies are never overwritten or invalidated during verification. If `error`, returns `{ success: false, error: 'Current password is incorrect.' }`.
   - **Step B (Update Password & Clear Flag):** Calls `createAdminClient().auth.admin.updateUserById(actor.id, { password: input.newPassword })`, then updates `public.profiles` setting `must_change_password: false` and `updated_at: nowIso`. *(Current browser session stays logged in smoothly without forced sign-out.)*
4. **Offline Mode:**
   - Checks `verifyMemoryUserPassword(actor.email, input.currentPassword)` against in-memory password store (`DEFAULT_OFFLINE_PASSWORD = 'password123'` initial seed or updated password after reset/create/change), updates stored offline password to `input.newPassword`, and flips `mustChangePassword = false` on matching `memoryUsersStore` entry.
5. Revalidates `revalidatePath('/account')`, `revalidatePath('/admin')`, and `revalidatePath('/admin/users')`.

### 3.5 Unified `loginAction` & `logoutAction` (`src/actions/auth.ts`)
- **`loginAction(formData)`:**
  - Extracts `email`, `password`, and `next` field.
  - **Live Mode:** Calls `supabase.auth.signInWithPassword({ email, password })`. Queries live `public.profiles` (`role, is_active`) via `createAdminClient()` if configured (fallback `getUserRole(data.user) ?? 'customer'`); if `is_active === false` (or `banned_until`), calls `await supabase.auth.signOut()` and returns `{ success: false, error }`. Returns `{ success: true, redirectTo: resolvePostLoginRedirect(role, next) }`.
  - **Offline Mode:** Validates password against `memoryPasswordStore` (any unknown dev email with `>= 8` chars resolves `'superadmin'` only if absent from `memoryUsersStore`, whereas seeded/managed emails verify stored mock password and block inactive profiles cleanly). Sets `HttpOnly` auth cookies (`frg_admin_session`, `frg_auth_role`, `frg_admin_role`, `frg_admin_email`) **plus** non-sensitive UI-hint cookie `frg_ui_role` (`httpOnly: false`) cleared on `logoutAction`, enabling storefront `<AccountNavButton />` / `<AdminNavButton />` parity offline without compromising `HttpOnly` server authorization.

---

## 4. UI & Modular Component Architecture (`< 250 LOC`, `ADR-0019`, `ADR-0036`, `ADR-0041`)

### 4.1 Unified `/login` & `/admin/login` Redirect
- **`src/app/login/page.tsx` (< 45 LOC):** Renders Atelier header (`<Header />`), centered card (`bg-[var(--surface)]/90 border-[var(--line)] [box-shadow:var(--panel-shadow)]`), and `<Suspense>` child inspecting `resolveAuthenticatedActor()` (redirecting signed-in staff -> `/admin`, signed-in customer -> `/account`), reading `?next=...` cleanly via Next.js 16 `<Suspense>` `searchParams` handling, and mounting `<LoginForm />`.
- **`src/components/auth/LoginForm.tsx` (< 120 LOC):** Single login form supporting `email`, `password` with SVG eye show/hide toggle, error alert, and `next` hidden input, calling `loginAction` and navigating to `result.redirectTo`. *(Replaces removed `src/components/admin/LoginForm.tsx`.)*
- **`src/app/admin/login/page.tsx` (< 15 LOC):** `redirect('/login')` so existing links/bookmarks never 404.

### 4.2 Shared `<ChangePasswordForm />` & Portaled `<ChangePasswordModal />`
- **`src/components/auth/ChangePasswordForm.tsx` (< 155 LOC):** Accepts optional `onSuccess?: () => void` callback. Renders `currentPassword`, `newPassword`, `confirmPassword` inputs (each with accessible show/hide SVG toggle), inline client pre-check (`>= 8` chars, mismatch, `=== currentPassword`), invokes `changeOwnPasswordAction`, displays crisp semantic `--ok-*` success / `--danger-*` error banners, and calls `router.refresh()` so banners clear automatically.
- **`src/components/auth/ChangePasswordModal.tsx` (< 115 LOC):** Portaled to `document.body` (`ADR-0036` theme parity), wraps `<ChangePasswordForm />`, supports `Escape` / explicit close button.

### 4.3 Backoffice Integration (`/admin`)
- **`src/components/admin/AdminHeaderControls.tsx` (< 80 LOC):** Adds compact `"Change Password"` trigger opening `<ChangePasswordModal />` beside Language/Theme/Store/Sign Out (`logoutAction('admin')`).
- **`src/components/admin/AdminMustChangePasswordBanner.tsx` + `AdminLayout` (`<Suspense>`):** Server check (`resolveAuthenticatedActor()`) wrapped inside `<Suspense fallback={null}>` inside [AdminLayout](../../../src/app/admin/layout.tsx) rendering a non-blocking dismissible notice banner when `actor?.mustChangePassword === true` (safe with `cacheComponents: true`).

### 4.4 Storefront Customer Portal (`/account`) & Static-Safe Navbar Entry (`Header.tsx`)
- **`src/app/account/page.tsx` (< 55 LOC):** Storefront shell (`<Header />`, `<SiteFooter />`, `.storefront-aurora`), wrapping dynamic `<Suspense>` profile loader calling `resolveAuthenticatedActor()` (redirecting `/login?next=/account` if `null`) and mounting `<AccountDashboardClient />`.
- **`src/components/auth/AccountDashboardClient.tsx` (< 145 LOC):** Shows user identity card (`fullName`, `email`, localized role pill), non-blocking temporary password warning banner when `mustChangePassword === true`, `<ChangePasswordForm />`, conditional `Backoffice ↗` link if `isBackofficeRole(actor.role)`, and `Sign Out` button (`logoutAction('account')` -> `/`).
- **`src/components/common/AccountNavButton.tsx` (< 95 LOC):** Client-only mount hook (`ADR-0019` invariant: **zero** server `cookies()` in `Header.tsx`!). Checks browser Supabase `getSession()` + `onAuthStateChange` (live) or reads `frg_ui_role` cookie on mount (offline):
  - `role === 'customer'` -> renders `Account` pill (`/account`).
  - `role === 'admin' | 'superadmin'` -> renders `null` (`AdminNavButton` displays `Admin ↗`).
  - unauthenticated -> renders `Sign In` pill (`/login`).
- **`src/components/common/Header.tsx` (~205 LOC, `< 250`):** Renders `<AccountNavButton />` alongside `<AdminNavButton />` on desktop and inside the mobile drawer (`isMobileDrawer`).

### 4.5 Localization Dictionary Slice (`ADR-0041`)
- Add `src/lib/i18n/auth.ts` (< 180 LOC) covering shared login, `/account`, `"Change Password"` form/modal, `mustChangePassword` banner, validation errors, and navbar labels (`Sign In`, `Account`, `Change Password`), wired into `I18nDictionary` (`t.auth`) cleanly so `common.ts` and `admin-catalog.ts` stay comfortably `< 250 LOC`.

---

## 5. Failure & Recovery Modes

| Failure / Edge Case | Deterministic System Behavior |
| :--- | :--- |
| **User submits wrong `currentPassword`** | Ephemeral cookie-less check fails before touching Auth or `profiles`; active session stays valid and inline error prompts retry. |
| **User tries reusing identical `currentPassword` as `newPassword`** | Rejected cleanly by `validateChangePasswordInput()`; `must_change_password` remains `true` until a distinct password is chosen. |
| **Signed-in `'customer'` visits `/admin/*`** | `middleware.ts` redirects directly to `/account` (or server guards block) without entering a `/login` loop. |
| **Deactivated user (`is_active = false`) logs in or holds stale session** | `loginAction` signs out immediately with deactivated alert; `resolveAuthenticatedActor()` fails closed on `profiles.is_active === false`. |
| **Attacker supplies `?next=https://evil.com` or `?next=//evil.com`** | `sanitizeRedirectPath()` rejects external/protocol-relative URLs and falls back safely to `/admin` or `/account`. |
| **Live Supabase `updateUserById` succeeds but `profiles.must_change_password` update hits transient error** | Returns explicit error; password changed cleanly and banner remains until next password update / retry sync. |
| **Local dev / automated tests run without Supabase env vars** | `memoryPasswordStore` + `frg_ui_role` cookie enable deterministic offline testing across all 3 tiers and full `currentPassword` validation. |

---

## 6. Acceptance Criteria, Explicit Non-Goals & Verification Checklist

### Acceptance Criteria
1. Visiting `/admin/login` redirects cleanly to `/login`; only one login UI component (`src/components/auth/LoginForm.tsx`) exists across the repository.
2. Signing in via `/login` routes `admin` / `superadmin` -> `/admin` (or valid `/admin*` `next`) and routes `customer` -> `/account` (ignoring any `/admin*` `next`); deactivated accounts are rejected across all roles.
3. Authenticated `superadmin`, `admin` (via `/admin` header modal or `/account`), and `customer` (via `/account`) can change their password after proving `currentPassword` (`newPassword !== currentPassword`, `>= 8` chars), clearing `must_change_password` to `false`.
4. Storefront `Header.tsx` remains static/PPR-compatible (`0` server `cookies()`), displays `Sign In` when logged out, `Account` for customers, and `Admin ↗` only for staff.
5. `ADR-0044` uncommitted WebP files remain untouched.

### Explicit Non-Goals
- No SQL migrations (`public.profiles` from `20261129000003` unchanged).
- No public `/register` signup form, `"Forgot Password"` email flow, profile name/address editing, or order history views.

### Verification Checklist
- `npm run drift:check` -> `✅ No drift detected` (`< 250` LOC everywhere, zero emojis, SSOT clean).
- `npm test` -> All existing tests + new `tests/auth-flow.test.ts` (redirect sanitization, `validateChangePasswordInput`, offline multi-role login & change password assertions) + `tests/i18n.test.ts` pass (`0` failures).
- `npm run build:check` -> `tsc --noEmit && next build` succeeds cleanly with `0` errors both unconfigured and with `.env.local`.
