# Specification: Forgot Password Email Recovery Flow (`/login` -> `/auth/callback` -> `/reset-password`)

- **Date:** 2026-11-29
- **Status:** Approved Scope (`Checkpoint 2`) — Locked Contract
- **ADR:** [ADR-0046](../../adr/0046-forgot-password-email-recovery-flow.md)
- **Specs Directory:** [README.md](README.md)

---

<!-- Sections added incrementally per file-first, content-second protocol -->

## 1. Executive Summary

This specification extends `ADR-0045` (`Unified Login & Self-Service Change Password`) with a **Forgot Password** email recovery flow accessible directly from `/login` for all active user levels (`superadmin`, `admin`, and `customer`):

1. **Inline Recovery Request on `/login`:** `<LoginForm />` adds a toggleable **"Forgot password?"** mode (`'signin' | 'forgot'`) backed by `requestPasswordResetAction(email)`, returning a uniform anti-enumeration notice regardless of whether the email exists or is active.
2. **Server Callback Handler (`/auth/callback`):** Verifies both Supabase PKCE `?code=...` (`exchangeCodeForSession`) and `?token_hash=...&type=recovery` (`verifyOtp`), enforces `public.profiles.is_active === true` and `!isUserBanned`, sets a short-lived `HttpOnly` `frg_recovery_flow=1` cookie (`maxAge: 900`), and redirects cleanly to `/reset-password` (or signs out and redirects to `/login?reset=error` on failure).
3. **Dedicated `/reset-password` -> Return to `/login`:** `<ResetPasswordForm />` validates `newPassword` (`>= 8` chars) + confirmation match, updates Auth credentials via `createAdminClient()`, clears `public.profiles.must_change_password = false`, revokes all global sessions (`admin.signOut(userId, 'global')`) + signs out local recovery cookies (`frg_recovery_flow`, SSR session), and redirects to `/login?reset=success&email=<encodedEmail>`, where `/login` renders a green success banner and pre-fills the Email input.

---

## 2. State Machine & Redirect Transitions

| User / Route State | Entry / Action | Guard / Verification | Outcome & Next State |
| :--- | :--- | :--- | :--- |
| **Guest on `/login`** | Clicks `"Forgot password?"` | Toggles `mode` to `'forgot'` | Renders Email field + `"Send Reset Link"` + `"Back to Sign In"` |
| **Guest submits `'forgot'` form** | Calls `requestPasswordResetAction(email)` | Email syntax valid; silent check on `profiles.is_active === true` when live admin client configured | Live active -> `resetPasswordForEmail(..., { redirectTo: '${origin}/auth/callback' })`; missing/inactive -> no email sent; **both return identical neutral notice** |
| **Email link hits `/auth/callback`** | `GET /auth/callback?code=...` or `?token_hash=...&type=recovery` | `exchangeCodeForSession` / `verifyOtp` succeeds AND `!isUserBanned(user)` AND `profiles.is_active === true` | Sets SSR session cookies + `frg_recovery_flow=1` (`HttpOnly`, `maxAge: 900`), redirects `sanitizeRedirectPath(next) ?? '/reset-password'` |
| **Invalid/expired/inactive `/auth/callback`** | Any verification failure or `is_active === false` | Fails closed, calls `supabase.auth.signOut()`, clears `frg_recovery_flow` | Redirects to `/login?reset=error` (shows localized error alert) |
| **Guest hits `/reset-password` directly** | No active session OR missing `frg_recovery_flow=1` (and no offline `token`) | `resolveAuthenticatedActor()` or `hasRecoveryFlow` false | If active non-recovery user -> redirects `/account`; if unauthenticated -> redirects `/login?reset=error` |
| **Verified recovery user submits `/reset-password`** | Calls `completePasswordResetAction({ newPassword, confirmPassword, offlineToken? })` | Active actor + recovery gate + `newPassword >= 8` + `newPassword === confirmPassword` | Updates Auth password + `must_change_password = false`, revokes global sessions + local cookies (`frg_recovery_flow`), redirects `/login?reset=success&email=<encodedEmail>` |
| **User lands on `/login?reset=success&email=...`** | Server passes sanitized `resetNotice` + `initialEmail` into `<LoginForm />` | `email` validated via `validateEmail()` | `<LoginForm />` opens in `'signin'` mode with green `--ok-*` banner and Email input pre-filled |

---

## 3. SSOT Contracts, Pure Signatures & Backend Architecture

### 3.1 `src/types/users.ts` Additions (Re-Exported via `src/types/index.ts`, strictly `< 250` LOC)
```ts
export interface PasswordResetRequestResult {
  success: boolean;
  error?: string;
}

export interface CompletePasswordResetInput {
  newPassword: string;
  confirmPassword: string;
  offlineToken?: string;
}

export interface CompletePasswordResetResult {
  success: boolean;
  email?: string;
  error?: string;
}
```

### 3.2 Pure Auth & Origin Helpers (`src/lib/auth-state.ts`, `< 115` LOC)
- **`validateResetPasswordInput(input: { newPassword: string; confirmPassword: string }): { valid: boolean; error?: string }`**
  - Requires `validatePassword(input.newPassword).valid` (`>= 8` chars) and `input.newPassword === input.confirmPassword`. *(Does not require `currentPassword` since user verified identity via recovery email.)*
- **`resolveSiteOrigin(opts: { envSiteUrl?: string | null; forwardedHost?: string | null; host?: string | null; forwardedProto?: string | null }): string`**
  - If `envSiteUrl` is a valid `http(s)://` URL, returns its normalized `origin` without trailing slash.
  - Otherwise sanitizes `forwardedHost || host` (stripping spaces/invalid chars), resolves protocol (`https` unless `localhost`/`127.0.0.1` or `forwardedProto === 'http'`), and defaults safely to `'http://localhost:3000'` if missing.

### 3.3 Recovery Backend (`users-data.ts`, `users-supabase.ts`, `users-service.ts`, `actions/auth.ts`)
1. **Offline Recovery Store (`src/lib/users-data.ts`):**
   - `memoryRecoveryTokens = new Map<string, { email: string; expiresAt: number }>()` (cleared inside `resetMemoryUsers()`).
   - Export `issueMemoryRecoveryToken(email: string): string | null` (only issues if active user exists in `memoryUsersStore`, TTL `15` minutes) and `consumeMemoryRecoveryToken(token: string): string | null` (returns email if valid & unexpired, deleting token on use; also export `peekMemoryRecoveryTokenEmail(token: string): string | null` for page guard).
2. **Supabase Admin Helper (`src/lib/users-supabase.ts`):**
   - Add `completeSupabasePasswordRecovery(params: { userId: string; newPassword: string }): Promise<{ success: boolean; error?: string }>`:
     1. Updates password via `createAdminClient().auth.admin.updateUserById(params.userId, { password: params.newPassword })`.
     2. Clears `public.profiles.must_change_password = false` (`updated_at = nowIso`).
     3. Revokes all active sessions globally via `createAdminClient().auth.admin.signOut(params.userId, 'global')`.
3. **Service Orchestration (`src/lib/users-service.ts`):**
   - Split or keep strictly `< 250` LOC! *(Note: `users-service.ts` is currently `246` LOC — extract recovery service helpers into `src/lib/auth-recovery-service.ts` `< 120` LOC so `users-service.ts` stays untouched `< 250` LOC!)*
   - `performRequestPasswordReset(email: string, origin: string)`:
     - Validates `validateEmail(email)`.
     - **Live Mode:** If `isSupabaseAdminConfigured()`, checks `profiles` (`id, is_active`) for normalized email; if missing or `is_active === false`, returns `{ success: true }` silently without sending email. Otherwise calls `createServerSupabaseClient()` `supabase.auth.resetPasswordForEmail(normalizedEmail, { redirectTo: '${origin}/auth/callback' })` and returns `{ success: true }` even if Supabase returns non-fatal user-not-found (anti-enumeration). (`src/middleware.ts` also forwards any root fallback `/?code=...` or `/?type=recovery` to `/auth/callback`.)
     - **Offline Mode:** Calls `issueMemoryRecoveryToken(normalizedEmail)` silently and returns `{ success: true }`.
   - `performCompletePasswordReset(actor: AuthenticatedActor | null, input: CompletePasswordResetInput)`:
     - Validates `validateResetPasswordInput(input)`.
     - **Live Mode:** Requires active `actor`; calls `completeSupabasePasswordRecovery({ userId: actor.id, newPassword: input.newPassword })` and returns `{ success: true, email: actor.email }`.
     - **Offline Mode:** Resolves email from `consumeMemoryRecoveryToken(input.offlineToken)` (if supplied) OR active `actor.email`; verifies user exists and `isActive === true`, calls `setMemoryUserPassword(email, input.newPassword)`, sets `mustChangePassword = false`, and returns `{ success: true, email }`.
4. **Server Actions (`src/actions/auth.ts`):**
   - `requestPasswordResetAction(formData: FormData): Promise<PasswordResetRequestResult>`: resolves origin from `NEXT_PUBLIC_SITE_URL` + `headers()` (`x-forwarded-host`, `host`, `x-forwarded-proto`), invokes `performRequestPasswordReset()`.
   - `completePasswordResetAction(input: CompletePasswordResetInput): Promise<CompletePasswordResetResult>`: checks `frg_recovery_flow === '1'` cookie (live mode) or `offlineToken` / `frg_recovery_flow` cookie (offline mode), invokes `performCompletePasswordReset()`, clears auth + `frg_ui_role` + `frg_recovery_flow` cookies and calls `supabase.auth.signOut()` locally, revalidates `/admin/users`, and returns `{ success: true, email }`.

---

## 4. Callback Route, UI Components & Failure Modes

### 4.1 Route Handler: `src/app/auth/callback/route.ts` (`< 85` LOC)
- Parses `code`, `token_hash`, `type`, and `next` (`sanitizeRedirectPath(next) ?? '/reset-password'`).
- In **Live Mode** (`isSupabaseConfigured()`):
  - Instantiates `@supabase/ssr` `createServerClient` writing cookies directly onto the `NextResponse.redirect(...)` object.
  - Exchanges `?code` (`supabase.auth.exchangeCodeForSession(code)`) OR verifies `?token_hash` + `type` (`supabase.auth.verifyOtp({ token_hash, type: 'recovery' })`).
  - Queries `data.user` + `profiles.is_active` (`createAdminClient()` if configured) + `!isUserBanned(user)`.
  - On failure or inactive user: calls `supabase.auth.signOut()`, deletes `frg_recovery_flow`, redirects `/login?reset=error`.
  - On success: sets `frg_recovery_flow='1'` (`httpOnly: true, sameSite: 'lax', path: '/', maxAge: 900`) and redirects to `safeNext` (`/reset-password`).
- In **Offline Mode**: if `?token=...` matches `peekMemoryRecoveryTokenEmail(token)`, sets `frg_recovery_flow='1'` and redirects `/reset-password?token=...`; otherwise `/login?reset=error`.

### 4.2 UI Updates (`< 250` LOC per file, `ADR-0019`, `ADR-0036`, `ADR-0041`)
1. **`src/components/auth/LoginForm.tsx` (< 170 LOC):**
   - Accepts `nextPath?: string`, `initialEmail?: string`, `resetBanner?: 'success' | 'error'`.
   - Manages `mode: 'signin' | 'forgot'` (defaults to `'signin'`).
   - Displays `--ok-*` banner when `resetBanner === 'success'` and `--danger-*` banner when `resetBanner === 'error'`.
   - In `'signin'` mode: renders `"Forgot password?"` button beside password label switching to `'forgot'` mode (copying current email draft cleanly).
   - In `'forgot'` mode: renders email input, submits `requestPasswordResetAction`, displays `--ok-*` neutral confirmation notice, and provides `"Back to Sign In"` button.
2. **`src/app/login/page.tsx` (< 65 LOC):**
   - Reads `await searchParams` (`next`, `reset`, `email`) inside `<Suspense>`.
   - Sanitizes `initialEmail` (`validateEmail(email) ? email.trim() : undefined`) and `resetBanner` (`reset === 'success' || reset === 'error' ? reset : undefined`).
   - Passes props into `<LoginForm />` (still redirecting already-active signed-in users unless `reset === 'success'`, though recovery sign-out already cleared the session).
3. **`src/app/reset-password/page.tsx` (< 65 LOC) & `src/components/auth/ResetPasswordForm.tsx` (< 125 LOC):**
   - Wrapped in `<Suspense>` inside storefront shell (`<Header />`, `<SiteFooter />`, `.storefront-aurora`):
     - Checks `frg_recovery_flow === '1'` + `resolveAuthenticatedActor()` (live) OR `peekMemoryRecoveryTokenEmail(token)` (offline).
     - If active non-recovery user without `frg_recovery_flow` -> redirects `/account`; if missing/invalid -> redirects `/login?reset=error`.
   - `<ResetPasswordForm />` reuses `<PasswordInput />` for `newPassword` & `confirmPassword`, calls `completePasswordResetAction`, dispatches `'frg-auth-changed'`, and calls `router.push('/login?reset=success&email=' + encodeURIComponent(res.email))` + `router.refresh()`.
4. **EN/ID Dictionary (`src/lib/i18n/auth.ts`, `< 230` LOC):**
   - Adds `forgotPassword` and `resetPassword` sub-slices (`resetSuccessBanner`, `resetErrorBanner`, `forgotLink`, `forgotTitle`, `forgotSubtitle`, `sendResetBtn`, `sendingResetBtn`, `resetSentNotice`, `backToLoginBtn`, `resetPageBadge`, `resetPageTitle`, `resetPageSubtitle`, `newPasswordLabel`, `confirmPasswordLabel`, `saveResetBtn`, `savingResetBtn`, `invalidSessionError`).
5. **`.env.example`:** Add commented optional `# NEXT_PUBLIC_SITE_URL="https://frg-parfume.vercel.app"` for canonical redirect links behind reverse proxies.

### 4.3 Failure & Recovery Modes

| Failure / Edge Case | Deterministic System Behavior |
| :--- | :--- |
| **Unknown or inactive email submitted in Forgot Password** | Silent no-op (`resetPasswordForEmail` skipped for inactive); returns exact same generic success notice to prevent enumeration. |
| **Expired, tampered, or cross-browser PKCE link hits `/auth/callback`** | Callback fails closed, clears any partial session + `frg_recovery_flow`, and redirects `/login?reset=error` with clear guidance to retry in the same browser. |
| **Deactivated user clicks valid unexpired link** | `/auth/callback` detects `profiles.is_active === false`, calls `signOut()`, and redirects `/login?reset=error`. |
| **Guest navigates directly to `/reset-password`** | Lacks recovery cookie/session; redirects `/login?reset=error`. |
| **User completes reset -> returns to `/login`** | Global sessions revoked, local recovery session signed out, `frg_recovery_flow` deleted, `/login?reset=success&email=...` displays green banner & pre-fills Email. |

---

## 5. Acceptance Criteria & Verification Checklist

- [ ] `/login` includes `"Forgot password?"` mode toggling cleanly back to Sign In and returning a uniform anti-enumeration notice.
- [ ] `/auth/callback` verifies PKCE `?code` and `?token_hash&type=recovery`, rejects banned/inactive users (`is_active === false`), sets `frg_recovery_flow=1`, and redirects invalid tokens to `/login?reset=error`.
- [ ] `/reset-password` enforces valid recovery session/token, validates `newPassword >= 8` + confirmation, clears `must_change_password = false`, revokes sessions, and redirects to `/login?reset=success&email=<email>` with success notice + pre-filled Email.
- [ ] All source files strictly `< 250 LOC` (`npm run drift:check` -> `✅ No drift detected`), targeted `eslint` clean (`0` errors), `npm test` (`0` failures incl. `tests/auth-flow.test.ts` & `tests/i18n.test.ts`), and `npm run build:check` (`0` errors in both configured and offline mode).
