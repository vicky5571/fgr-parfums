# Implementation Plan: Unified Single Login (`/login`) and Self-Service Change Password Across All User Levels

- **Date:** 2026-11-29
- **Status:** Ready for Implementation (Pending Go-Ahead)
- **ADR:** [ADR-0045](../../adr/0045-unified-login-and-self-service-change-password.md)
- **Spec:** [2026-11-29-unified-login-and-change-password-design.md](../specs/2026-11-29-unified-login-and-change-password-design.md)
- **Plans Directory:** [README.md](README.md)

---

## Phased Execution Roadmap

### Phase 1: SSOT Domain Contracts, Pure Auth/Password Helpers & Unit Tests (`Test-First`)
- [ ] Update `src/types/users.ts` (`~65` LOC): add `AuthenticatedActor`, `ChangePasswordInput`, `ChangePasswordResult`, and `LoginActionResult`.
- [ ] Re-export those 4 types cleanly from [src/types/index.ts](../../src/types/index.ts) (`< 250` LOC).
- [ ] Extend [src/lib/auth-state.ts](../../src/lib/auth-state.ts) (`~85` LOC): implement `sanitizeRedirectPath()`, `resolvePostLoginRedirect()`, and `validateChangePasswordInput()` (enforcing non-empty `currentPassword`, `newPassword >= 8` chars, confirmation match, and `newPassword !== currentPassword`).
- [ ] Create `tests/auth-flow.test.ts` (`~130` LOC) covering open-redirect rejection (`//evil.com`, `https://...`, `/\`), role redirect logic (`customer` blocked from `/admin`, staff preserved), change-password validation, and offline multi-role flows; update `tests/admin-auth.test.ts` if needed.
- **Verification Gate 1:** `node --experimental-strip-types --test tests/auth-flow.test.ts tests/admin-auth.test.ts` passes with `0` failures and `npm run drift:check` passes.

### Phase 2: Unified Auth Engine, Middleware & EN/ID Localization (`ADR-0041`)
- [ ] Refactor [src/lib/users-data.ts](../../src/lib/users-data.ts) (`~205` LOC) to extract `resolveAuthenticatedActor()` supporting all three active roles (`'superadmin' | 'admin' | 'customer'`), keeping `resolveBackofficeActor()` as an `isBackofficeRole()` wrapper; add deterministic `memoryPasswordStore` helpers (`verifyMemoryUserPassword`, `setMemoryUserPassword`) defaulting seeded accounts cleanly for offline verification.
- [ ] Update [src/lib/users-service.ts](../../src/lib/users-service.ts) (`~235` LOC) & [src/lib/users-supabase.ts](../../src/lib/users-supabase.ts) (`~175` LOC):
  - Sync `memoryPasswordStore` when creating or resetting offline users.
  - Add `performChangeOwnPassword(actor, input)`: verifies `currentPassword` via cookie-less `createPublicSupabaseClient().auth.signInWithPassword()`, calls `createAdminClient().auth.admin.updateUserById(actor.id, { password })`, clears `public.profiles.must_change_password = false` via `createAdminClient()`, and updates `memoryUsersStore` / `memoryPasswordStore` offline.
- [ ] Refactor [src/actions/auth.ts](../../src/actions/auth.ts) (`~170` LOC): implement `loginAction(formData)` (all active roles -> `{ success, redirectTo }`), `logoutAction(source?: 'admin' | 'account')` (`'admin' -> '/login'`, `'account' -> '/'`), and `changeOwnPasswordAction(input)` (`revalidatePath` on `/account`, `/admin`, `/admin/users`); emit non-secret UI cookie `frg_ui_role` in offline mode alongside `HttpOnly` auth cookies.
- [ ] Update [src/middleware.ts](../../src/middleware.ts) (`~85` LOC): match `['/admin/:path*', '/account/:path*']`, redirect unauthenticated guests to `/login?next=<encodedPath>`, and redirect signed-in `'customer'` on `/admin/*` directly to `/account`.
- [ ] Create `src/lib/i18n/auth.ts` (`~185` LOC) wired cleanly into [src/lib/i18n/index.ts](../../src/lib/i18n/index.ts) (`t.auth`) covering shared login, `/account`, Change Password form/modal, `mustChangePassword` banner, and storefront header labels; expand `tests/i18n.test.ts` assertions.
- **Verification Gate 2:** `npm run drift:check`, `npm test`, and `npx tsc --noEmit` compile with `0` errors.

### Phase 3: Single `/login` Page, Storefront `/account` & Navbar Auth Pill (`ADR-0019`, `< 250 LOC`)
- [ ] Create unified `src/components/auth/LoginForm.tsx` (`~115` LOC) with SVG show/hide password toggle, `?next=` hidden input, error display, and `loginAction` -> `router.push(result.redirectTo)` + `router.refresh()`.
- [ ] Create `src/app/login/page.tsx` (`~45` LOC): `<Header />` + Atelier surface card + `<Suspense>` resolving `searchParams.next` and already-authenticated redirect (`/admin` vs `/account`).
- [ ] Update [src/app/admin/login/page.tsx](../../src/app/admin/login/page.tsx) (`~6` LOC) to `redirect('/login')` and delete redundant [src/components/admin/LoginForm.tsx](../../src/components/admin/LoginForm.tsx).
- [ ] Create reusable `src/components/auth/ChangePasswordForm.tsx` (`~150` LOC) with 3 password inputs + SVG show/hide toggles, inline validation, error/success alerts, and `router.refresh()`.
- [ ] Create `src/components/auth/AccountDashboardClient.tsx` (`~140` LOC) and `src/app/account/page.tsx` (`~55` LOC, `<Suspense>` loader redirecting `null` -> `/login?next=/account`), showing user card, soft `mustChangePassword` warning banner, `<ChangePasswordForm />`, conditional `Backoffice ↗` link for staff, and `Sign Out` (`logoutAction('account')` -> `/`).
- [ ] Create client-only `src/components/common/AccountNavButton.tsx` (`~90` LOC) and mount beside `<AdminNavButton />` in [src/components/common/Header.tsx](../../src/components/common/Header.tsx) (`~205` LOC, `< 250`) rendering `Sign In` when signed out, `Account` when `'customer'`, and `null` when `'admin' | 'superadmin'`.
- **Verification Gate 3:** `npm run drift:check` (`< 250` LOC everywhere) + `npx tsc --noEmit`.

### Phase 4: Backoffice Change Password Modal, Soft Banner & Verification Gates
- [ ] Create portaled `src/components/auth/ChangePasswordModal.tsx` (`~110` LOC) wrapping `<ChangePasswordForm />` (`Escape` + explicit close button, Light/Dark Atelier tokens).
- [ ] Update [src/components/admin/AdminHeaderControls.tsx](../../src/components/admin/AdminHeaderControls.tsx) (`~75` LOC): mount `"Change Password"` trigger button opening `<ChangePasswordModal />`, keep Store/Lang/Theme/Sign Out (`logoutAction('admin')` -> `/login`).
- [ ] Create `src/components/admin/AdminMustChangePasswordBanner.tsx` (`~45` LOC) and render inside `<Suspense fallback={null}>` in [src/app/admin/layout.tsx](../../src/app/admin/layout.tsx) (`~42` LOC) when `actor?.mustChangePassword === true`.
- [ ] Expand `tests/auth-flow.test.ts` for offline `performChangeOwnPassword` (wrong old PW, duplicate PW rejection, `mustChangePassword` clearing, offline password rotation) & `login` flow assertions.
- [ ] Update `CHANGELOG.md` and `docs/SESSION_STATE.md` (leave uncommitted `ADR-0044` WebP files strictly untouched).
- **Verification Gate 4 (Mandatory):**
  - `npm run drift:check` (`✅ No drift detected`)
  - `npm test` (all tests pass, `0` failures)
  - `npm run build:check` (`0` TypeScript/Next.js build errors both unconfigured and with `.env.local`)

---

## File Manifest & LOC Estimates

| File | Action | Target LOC (< 250) | Purpose |
| :--- | :--- | :--- | :--- |
| `src/types/users.ts` | Modify | ~65 | Add `AuthenticatedActor`, `ChangePasswordInput`, `ChangePasswordResult`, `LoginActionResult` |
| `src/types/index.ts` | Modify | ~246 | Re-export new auth/password SSOT types (`< 250` LOC) |
| `src/lib/auth-state.ts` | Modify | ~85 | Add `sanitizeRedirectPath`, `resolvePostLoginRedirect`, `validateChangePasswordInput` |
| `src/lib/users-data.ts` | Modify | ~205 | Extract `resolveAuthenticatedActor()` + offline `memoryPasswordStore` |
| `src/lib/users-service.ts` | Modify | ~235 | Add `performChangeOwnPassword` + sync offline password map on create/reset |
| `src/lib/users-supabase.ts` | Modify | ~175 | Add ephemeral `currentPassword` verification + Auth update + `must_change_password = false` |
| `src/actions/auth.ts` | Modify | ~170 | Unified `loginAction`, `logoutAction`, `changeOwnPasswordAction` + `frg_ui_role` |
| `src/middleware.ts` | Modify | ~85 | Guard `/admin/:path*` & `/account/:path*`, prevent customer `/admin` redirect loop |
| `src/lib/i18n/auth.ts`, `index.ts` | Create/Modify | ~185 / ~52 | Add `t.auth` EN/ID slice without bloating `common.ts` or `admin-catalog.ts` |
| `src/components/auth/LoginForm.tsx` | Create | ~115 | Single unified login form replacing `src/components/admin/LoginForm.tsx` |
| `src/components/admin/LoginForm.tsx` | Delete | 0 | Remove duplicate admin-only login form |
| `src/app/login/page.tsx`, `src/app/admin/login/page.tsx` | Create/Modify | ~45 / ~6 | Single login page + clean bookmark redirect from `/admin/login` |
| `src/components/auth/ChangePasswordForm.tsx`, `ChangePasswordModal.tsx` | Create | ~150 / ~110 | Reusable password form and portaled modal |
| `src/app/account/page.tsx`, `src/components/auth/AccountDashboardClient.tsx` | Create | ~55 / ~140 | Authenticated customer & self-service account portal |
| `src/components/common/AccountNavButton.tsx`, `Header.tsx` | Create/Modify | ~90 / ~205 | Client-only navbar `Sign In / Account` pill (`ADR-0019` static caching intact) |
| `src/components/admin/AdminHeaderControls.tsx`, `AdminMustChangePasswordBanner.tsx`, `layout.tsx` | Create/Modify | ~75 / ~45 / ~42 | Admin header Change Password trigger + `<Suspense>` rotation notice |
| `tests/auth-flow.test.ts`, `tests/i18n.test.ts` | Create/Modify | ~130 / ~85 | Auth helpers, offline Change Password, and `t.auth` dictionary parity tests |

---

## Risks & Mitigations

| Risk | Mitigation |
| :--- | :--- |
| **Next.js 16 `cacheComponents: true` build failure on `/login`, `/account`, or `AdminLayout`** | Keep cookie/session inspection strictly behind `<Suspense>` boundaries paired with `await connection()` + `rethrowNextError`. |
| **Customer login loop if hitting `/admin` while signed in** | `src/middleware.ts` explicitly checks `!isAdminAuthUser(user)` -> redirects signed-in `'customer'` to `/account`, never `/login`. |
| **Updating password clobbers cookies if `currentPassword` fails** | Verify `currentPassword` strictly via cookie-less `createPublicSupabaseClient()` before calling `supabaseAdmin.auth.admin.updateUserById()`. |
| **Offline tests cannot exercise wrong-password rejection or `AccountNavButton`** | Back offline users with `memoryPasswordStore` + non-secret client hint cookie `frg_ui_role` cleared cleanly on logout. |
| **Exceeding `250 LOC` limit on `src/types/index.ts` or `users-service.ts`** | Keep `t.auth` isolated in `src/lib/i18n/auth.ts`, shared components `< 155` LOC, and audit via `npm run drift:check` per phase. |
