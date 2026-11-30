# ADR-0046: Forgot Password Email Recovery Flow (`/login` -> `/auth/callback` -> `/reset-password`)

- **Status:** Accepted
- **Date:** 2026-11-29
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0019, ADR-0042, ADR-0043, ADR-0045

---

<!-- Sections added incrementally per file-first, content-second protocol -->

## 1. Context & Business Problem

Under `ADR-0045`, FRG Parfume unified authentication into a single `/login` route and introduced authenticated self-service password rotation (`/account` and `/admin` modal) requiring knowledge of `currentPassword`. However, users across all three roles (`superadmin`, `admin`, `customer`) who forget their password have no self-service recovery path from `/login` and must contact administrators out-of-band on WhatsApp.

Extending `/login` with email-based password recovery exposes four architectural and security constraints:

1. **Account Enumeration & Inactive Account Abuse:** A public reset trigger on `/login` must never reveal whether an email address is registered or whether an account is deactivated (`public.profiles.is_active === false`), and deactivated/banned users must be rejected even if they hold an unexpired recovery link.
2. **Cross-Device PKCE Limitation vs. Default Supabase Templates:** `@supabase/ssr` defaults to PKCE (`code_verifier` cookie in the originating browser), whereas real users frequently request a reset on one device/browser and click the email link on another unless `token_hash` verification is supported.
3. **Orphaned `must_change_password` & Recovery Session State:** Completing password reset via email recovery must also clear `public.profiles.must_change_password = false` via `createAdminClient()` (`public.profiles` denies client updates under `20261129000003`) and sign out the temporary recovery session before returning to `/login` so `/login` does not auto-redirect away (`ADR-0045`).
4. **Static Caching & Dual-Mode Offline Parity:** Public `/login` and `/reset-password` pages must respect Next.js 16 `cacheComponents: true` (`<Suspense>` around `searchParams` / cookies) and remain testable offline (`!isSupabaseConfigured()`).

---

## 2. Options Considered

### Option 1 (Chosen): Server Callback `/auth/callback` (Dual PKCE `code` + `token_hash`) + Dedicated `/reset-password` + Sign-Out to `/login?reset=success&email=...`
- `/login` adds a toggleable `"Forgot password?"` mode submitting `requestPasswordResetAction(email)`. Live mode suppresses emails for missing/inactive `profiles` (returning a uniform neutral notice) and invokes `supabase.auth.resetPasswordForEmail(email, { redirectTo: '${origin}/auth/callback' })`.
- `/auth/callback` (`src/app/auth/callback/route.ts`) exchanges `?code=...` (`exchangeCodeForSession`) or verifies `?token_hash=...&type=recovery` (`verifyOtp`), checks `profiles.is_active !== false` + `!isUserBanned`, and redirects to sanitized `next` (defaulting to `/reset-password`); `src/middleware.ts` also forwards any root fallback `/?code=...` or `/?type=recovery` directly to `/auth/callback`.
- `/reset-password` validates a live active session, renders `<ResetPasswordForm />` (`newPassword` + `confirmPassword`), calls `completePasswordResetAction`, updates Auth password + clears `must_change_password = false` via `createAdminClient()`, signs out the recovery session, and redirects to `/login?reset=success&email=<email>`.

### Option 2: Client Implicit Hash Flow (`#access_token=...`) Directly on `/reset-password`
- Calls `createPublicSupabaseClient()` (`implicit` flow) pointing directly to `/reset-password`; client JS parses `#access_token` / `onAuthStateChange('PASSWORD_RECOVERY')` and calls `updateUser`.
- *Pros:* Works cross-device without modifying Supabase email templates; one fewer route handler.
- *Cons / Risks:* Exposes access/refresh bearer tokens in browser URL `#fragment`, bypasses `HttpOnly` `@supabase/ssr` session cookies, and complicates pre-render server `is_active` enforcement.

### Option 3: `token_hash`-Only Server Confirmation Route (`/auth/confirm`) Requiring Mandatory Custom Template
- Uses only `verifyOtp({ type: 'recovery', token_hash })`, dropping PKCE `code` exchange completely.
- *Pros:* Strictly stateless cross-device recovery with zero PKCE cookie dependency.
- *Cons / Risks:* Fails completely with Supabase's default email template until Dashboard HTML templates are manually rewritten.

---

## 3. Deep Trade-Off Matrix

| Evaluation Dimension | Option 1: Dual Callback (`/auth/callback`) + `/reset-password` **(Chosen)** | Option 2: Implicit Hash Client Flow | Option 3: `token_hash`-Only Route |
| :--- | :--- | :--- | :--- |
| **Security & Cookie Hygiene** | **Strong** — Tokens verified server-side into `HttpOnly` SSR cookies; inactive accounts fail closed | Weak — Bearer tokens exposed in URL fragment & client storage | Strong — Same `HttpOnly` SSR cookies |
| **Operational Readiness** | **High** — Works immediately on same browser out-of-the-box; cross-device supported via template upgrade | Works cross-device immediately | Fails out-of-the-box until template edit |
| **Code Reuse & `< 250 LOC`** | **Clean** — Reuses `PasswordInput`, `resolveAuthenticatedActor()`, `sanitizeRedirectPath()`, `0` SQL changes | Splits client/server auth flows | Same code footprint as Option 1 |

---

## 4. Decision & Architectural Contracts

We adopt **Option 1**:

1. **Anti-Enumeration Reset Trigger (`/login` + `requestPasswordResetAction`):**
   - `<LoginForm />` exposes a toggleable **"Forgot password?"** view (`mode: 'signin' | 'forgot'`) returning smoothly to Sign In on cancellation.
   - `requestPasswordResetAction(email)` validates syntax, resolves site origin safely (`NEXT_PUBLIC_SITE_URL` fallback to sanitized request `host`/`x-forwarded-proto`), checks active profile status (suppressing email dispatch silently if missing or `is_active === false` when `createAdminClient()` is available), calls `supabase.auth.resetPasswordForEmail(email, { redirectTo: '${origin}/auth/callback' })`, and **always returns an identical neutral confirmation message**.
2. **Dual Callback Handler (`src/app/auth/callback/route.ts`):**
   - Supports both PKCE `?code=...` (`exchangeCodeForSession`) and `?token_hash=...&type=recovery` (`verifyOtp`), sanitizing `next` via `sanitizeRedirectPath()` (defaulting to `/reset-password`).
   - Verifies `public.profiles.is_active === true` and `!isUserBanned(user)` before forwarding; inactive or invalid/expired tokens sign out cleanly and redirect to `/login?reset=error`.
3. **Dedicated `/reset-password` & Post-Reset Return to `/login`:**
   - `/reset-password` checks `resolveAuthenticatedActor()` inside `<Suspense>` (live session from `/auth/callback`, or deterministic offline `token` fallback), returning `/login?reset=error` if missing/inactive.
   - `completePasswordResetAction` validates `newPassword >= 8` chars and confirmation equality, updates Auth credentials via `createAdminClient().auth.admin.updateUserById()`, clears `public.profiles.must_change_password = false`, signs out the temporary recovery session (revoking active recovery cookies so `/login` does not auto-redirect), and redirects to `/login?reset=success&email=<encodedEmail>` where `<LoginForm />` displays a success banner and pre-fills the email input.

---

## 5. Consequences & Flagged Technical Debt

### Positive
- Provides self-service email password recovery for all roles (`superadmin`, `admin`, `customer`) with zero new runtime dependencies and `0` SQL migrations.
- Enforces anti-enumeration, deactivated-account blocking, `must_change_password = false` synchronization, and `HttpOnly` cookie security.

### Accepted Negative Consequences / Flagged Technical Debt
- **TECH DEBT — Cross-Device PKCE Limitation Until Supabase Email Template Customization:** Under Supabase's default recovery email template (`{{ .ConfirmationURL }}` → PKCE `?code=...`), a user who requests a password reset in one browser/device and clicks the email link from a different device, email in-app WebView, or private browser window will lack the `code_verifier` cookie and fail `exchangeCodeForSession` with a recoverable prompt to reopen in the same browser or request a new reset. Eliminating this requires manually customizing the Supabase Dashboard **Reset Password** email template to `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password`.
- **TECH DEBT — External Supabase Dashboard Configuration Required for Production:** Production delivery depends on configuring custom SMTP (Supabase default mailer is strictly rate-limited and restricted to project org members on Free plans) and registering `${SITE_URL}/auth/callback` in Supabase **Authentication → URL Configuration → Redirect URLs**; automated offline tests simulate this via `memoryRecoveryTokens` without real email delivery.
- **TECH DEBT — Existing `ChangePasswordForm` vs. Recovery Link Separation:** Users on `/login` who forgot their password use email recovery (`Forgot Password`), whereas users who know their temporary password and want to rotate it still sign in first (via `/login` → `/account` or `/admin` modal per `ADR-0045`).
