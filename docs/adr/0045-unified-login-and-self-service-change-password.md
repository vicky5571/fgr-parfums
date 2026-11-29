# ADR-0045: Unified Single Login (`/login`) and Self-Service Change Password Across All User Levels (`superadmin` / `admin` / `customer`)

- **Status:** Accepted
- **Date:** 2026-11-29
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0019, ADR-0036, ADR-0041, ADR-0042, ADR-0043

---

## 1. Context & Business Problem

Under `ADR-0043`, FRG Parfume introduced a three-tier role hierarchy (`superadmin` > `admin` > `customer`), synced `public.profiles` (`is_active`, `must_change_password`), and built `/admin/users` where administrators issue one-time 16-character CSPRNG passwords for both customers and staff. Auditing the live codebase (`ee41512`) exposes three concrete user-authentication and security gaps:

1. **No Customer Login or Account Route Exists:** Only `/admin/login` ([src/app/admin/login/page.tsx](../../src/app/admin/login/page.tsx)) and [src/components/admin/LoginForm.tsx](../../src/components/admin/LoginForm.tsx) exist, calling [loginAdminAction](../../src/actions/auth.ts) which signs out any `'customer'` user immediately. Accounts created with `'customer'` role in `/admin/users` have nowhere to sign in or manage credentials.
2. **Duplicate Login Risk vs Single Shared Form:** Maintaining separate `/login` and `/admin/login` forms duplicates validation, theming (`ADR-0036`), and EN/ID i18n copy (`ADR-0041`) for identical email/password authentication. A single shared login form with role-aware post-login routing eliminates UI duplication while keeping role enforcement strictly on the server.
3. **Missing Self-Service Change Password & Orphaned `must_change_password` Flag:** No UI or Server Action lets a signed-in `superadmin`, `admin`, or `customer` replace an admin-issued temporary password with their own password and clear `public.profiles.must_change_password`. Moreover, calling `supabase.auth.updateUser({ password })` on a live session skips old-password verification unless server-side re-authentication is enforced first, and [20261129000003_multi_role_rbac_and_profiles.sql](../../supabase/migrations/20261129000003_multi_role_rbac_and_profiles.sql) intentionally revokes direct client `UPDATE` privileges on `public.profiles`.

---

## 2. Options Considered

### Option 1 (Chosen): Unified `/login` + Storefront `/account` & Navbar Auth Pill + Shared Change Password Modal/Form (Soft `must_change_password` Banner)
- **Single Login Form at `/login`:** Adapt the existing login form into one shared `<LoginForm />` at `/login`, redirect `/admin/login` cleanly to `/login`, and redirect after login based on server-resolved role (`superadmin`/`admin` -> sanitized `/admin*` or `/admin`; `customer` -> sanitized non-admin path or `/account`).
- **Unified Self-Service Change Password (`All 3 Roles`):** Build one role-agnostic `changeOwnPasswordAction` and one reusable `<ChangePasswordForm />` mounted in `/account` (`customer` & staff self-service) **and** in a `"Change Password"` modal inside [AdminHeaderControls.tsx](../../src/components/admin/AdminHeaderControls.tsx) (`superadmin` & `admin`).
- **Storefront Navbar & Banner:** Mount a client-side `<AccountNavButton />` alongside [AdminNavButton.tsx](../../src/components/common/AdminNavButton.tsx) inside [Header.tsx](../../src/components/common/Header.tsx) (preserving `ADR-0019` static/PPR caching with zero server `cookies()` on public routes), and surface a non-blocking warning banner when `must_change_password === true` (automatically cleared upon password update).

### Option 2: Unified `/login` + Strict Mandatory `must_change_password` Lockout Gate
- Identical unified `/login`, `/account`, and `<ChangePasswordForm />` as Option 1, **except** logging in while `must_change_password === true` blocks access to `/admin/*` tabs and `/account` details until the temporary password is replaced.
- **Pros:** Enforces immediate credential rotation on temporary passwords.
- **Cons / Risks:** Requires live `profiles` flag checks in layout/middleware transitions and blocks operators during urgent stock edits unless they change password first.

### Option 3: Unified `/login` & `/account` Without Storefront Header Pill (`Header.tsx` Untouched)
- Keeps [Header.tsx](../../src/components/common/Header.tsx) untouched until public customer registration launches; customers use `/login` and `/account` directly via URL.
- **Pros:** Zero header layout edits right now.
- **Cons / Risks:** Signed-in customers have no navigation affordance to inspect `/account`, change their password, or sign out.

---

## 3. Deep Trade-Off Matrix

| Evaluation Dimension | Option 1: Unified `/login` + Header Pill + Soft Banner (Chosen) | Option 2: Strict Lockout Gate | Option 3: No Storefront Header Pill |
| :--- | :--- | :--- | :--- |
| **Business & Operational Continuity** | **Highest** — Single login form for all roles, discoverable `/account` + in-place `/admin` modal, non-blocking rotation notice | Stricter security at cost of urgent admin workflow friction | Weak customer discoverability & sign-out access |
| **Engineering Cost & `< 250 LOC` Compliance** | **Clean** — Reuses 1 `<LoginForm />`, 1 `<ChangePasswordForm />`, 1 Server Action across all 3 tiers (`0` SQL changes) | Higher guard complexity across `/admin/*` & `/account` layouts | Marginally smaller `Header.tsx` diff |
| **Security & Caching Integrity (`ADR-0019`)** | **Strong** — Ephemeral `currentPassword` re-auth, `service_role` `must_change_password = false`, client-only navbar auth state (`SSR` stays static/PPR) | Same security core + blocking gate | Same security core |

---

## 4. Decision & Architectural Contracts

We adopt **Option 1**:

1. **Single Unified Login Route (`/login`) & Role-Aware Auth Flow (`src/actions/auth.ts`, `src/middleware.ts`):**
   - Create `src/app/login/page.tsx` backed by one shared `<LoginForm />` component (`src/components/auth/LoginForm.tsx`), styled with Atelier semantic theme tokens (`ADR-0036`) and bilingual EN/ID copy (`ADR-0041`).
   - Convert [src/app/admin/login/page.tsx](../../src/app/admin/login/page.tsx) to redirect directly to `/login` (preserving legacy links/bookmarks without keeping a duplicate login form).
   - Replace admin-only rejection in login flow with multi-role `loginAction(formData)`:
     - Validates active `is_active !== false` profile status across **all** roles (`superadmin`, `admin`, `customer`); rejects inactive/banned accounts with `signOut()`.
     - Sanitizes optional `next` path against open-redirect patterns (`startsWith('/') && !startsWith('//') && !startsWith('/\\')`).
     - Resolves redirect target strictly from authoritative role: `'admin' | 'superadmin'` -> safe `/admin*` or `/admin`; `'customer'` -> safe non-admin `next` or `/account`.
   - Update [src/middleware.ts](../../src/middleware.ts) matcher to guard both `/admin/:path*` and `/account/:path*`:
     - Unauthenticated visitors to `/admin/*` or `/account/*` redirect cleanly to `/login?next=<encodedPath>`.
     - Signed-in `'customer'` users visiting `/admin/*` redirect cleanly to `/account` (eliminating any loop with `/login`).

2. **Shared Self-Service Change Password Backend & Current-Password Verification:**
   - Extract `resolveAuthenticatedUser()` returning `{ id, email, role, fullName, isActive, mustChangePassword }` for any active logged-in user across `'superadmin' | 'admin' | 'customer'` (`0` SQL changes needed—reuses `public.profiles.must_change_password` from migration `20261129000003`).
   - Implement `changeOwnPasswordAction(input)`:
     - Validates `currentPassword`, `newPassword` (`>= 8` chars), confirmation equality, and `newPassword !== currentPassword`.
     - Verifies `currentPassword` using a **cookie-less ephemeral Supabase Auth client** (`createPublicSupabaseClient().auth.signInWithPassword({ email, password: currentPassword })`) so the caller's live SSR session cookies remain intact even on failure or success.
     - Updates Auth credentials via `supabaseAdmin.auth.admin.updateUserById(user.id, { password: newPassword })` (or session client + admin sync) and sets `public.profiles.must_change_password = false` via `createAdminClient()` (`SUPABASE_SECRET_KEY`), bypassing the intentional client-update block on `public.profiles`.
   - Extend offline fallback (`!isSupabaseConfigured()`) with unified mock auth cookies + deterministic in-memory password tracking (`memoryPasswordsStore` / `resolveOfflineActor()`) so all 3 tiers (`superadmin`, `admin`, `customer`), wrong `currentPassword`, and `mustChangePassword` clearing are testable cleanly offline.

3. **Multi-Surface UI Reuse (`/account`, `/admin` Modal, & Static-Safe Navbar Entry):**
   - Create one shared `<ChangePasswordForm />` (`src/components/auth/ChangePasswordForm.tsx`, `< 150` LOC) and portaled `<ChangePasswordModal />` (`src/components/auth/ChangePasswordModal.tsx`, `< 120` LOC).
   - Mount `<ChangePasswordModal />` inside [AdminHeaderControls.tsx](../../src/components/admin/AdminHeaderControls.tsx) for `'superadmin'` & `'admin'` (plus soft `mustChangePassword` notice), and build `src/app/account/page.tsx` (`<Suspense>` boundary) displaying profile info, warning banner if `mustChangePassword`, `<ChangePasswordForm />`, `Backoffice ↗` link for staff, and `Sign Out`.
   - Add lightweight client `<AccountNavButton />` inside [Header.tsx](../../src/components/common/Header.tsx) (keeping `Header.tsx < 250` LOC and `ADR-0019` public static/PPR caching zero-cookie-safe) showing `Sign In` (`/login`) when signed out or `Account` (`/account`) when signed in alongside [AdminNavButton.tsx](../../src/components/common/AdminNavButton.tsx).

---

## 5. Consequences & Accepted Technical Debt

### Positive
- Eliminates duplicate login forms—one `<LoginForm />` and `/login` route serves `customer`, `admin`, and `superadmin` cleanly with zero `/admin/login` maintenance divergence.
- Closes the orphaned `must_change_password` security loop for all 3 roles (`ADR-0043`) while enforcing old-password verification before updates.
- Preserves existing Postgres RLS hardening (`public.profiles` remains read-only to `authenticated`) and Next.js 16 `cacheComponents` / `ADR-0019` storefront performance.

### Accepted Negative Consequences / Technical Debt
- Soft warning banner (`Option 1`) lets users holding temporary passwords navigate until they choose to update them; upgrading to strict lockout (`Option 2`) later only requires adding a server guard on `/admin` and `/account` layouts.
- Public self-registration (`/register`) and email-based `"Forgot Password"` links remain separate future specs layered onto `/login`.
- Changing password in live production leaves the user's current browser session active while other pre-existing device sessions remain active unless `"Sign out all sessions"` is explicitly added later.
