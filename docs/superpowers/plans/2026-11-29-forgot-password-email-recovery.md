# Implementation Plan: Forgot Password Email Recovery Flow (`/login` -> `/auth/callback` -> `/reset-password`)

- **Date:** 2026-11-29
- **Status:** Complete
- **ADR:** [ADR-0046](../../adr/0046-forgot-password-email-recovery-flow.md)
- **Spec:** [2026-11-29-forgot-password-email-recovery-design.md](../specs/2026-11-29-forgot-password-email-recovery-design.md)
- **Plans Directory:** [README.md](README.md)

---

<!-- Sections added incrementally per file-first, content-second protocol -->

## 1. File Manifest & LOC Budget

| File Path | Action | Responsibility | Target LOC (< 250) |
| :--- | :--- | :--- | :--- |
| `src/types/users.ts` | Modify | Add `PasswordResetRequestResult`, `CompletePasswordResetInput`, `CompletePasswordResetResult` | `~78 LOC` |
| `src/types/index.ts` | Modify | Compact re-export of new reset contracts | `~245 LOC` |
| `src/lib/auth-state.ts` | Modify | Add `validateResetPasswordInput()` and `resolveSiteOrigin()` | `~105 LOC` |
| `src/lib/users-data.ts` | Modify | Add `memoryRecoveryTokens` store (`issue`, `peek`, `consume`, reset hook) | `~215 LOC` |
| `src/lib/users-supabase.ts` | Modify | Add `completeSupabasePasswordRecovery()` (`updateUserById`, `must_change_password=false`, `signOut('global')`) | `~210 LOC` |
| `src/lib/auth-recovery-service.ts` | Create | `performRequestPasswordReset()` + `performCompletePasswordReset()` (keeps `users-service.ts` untouched at `246` LOC) | `~105 LOC` |
| `src/actions/auth.ts` | Modify | Add `requestPasswordResetAction()` & `completePasswordResetAction()`, cookie/session cleanup | `~195 LOC` |
| `src/app/auth/callback/route.ts` | Create | Verify PKCE `code` / `token_hash`, enforce `is_active` + `!isUserBanned`, set `frg_recovery_flow=1` | `~85 LOC` |
| `src/lib/i18n/auth.ts` | Modify | Add EN/ID `forgotPassword` & `resetPassword` dictionaries | `~230 LOC` |
| `src/components/auth/LoginForm.tsx` | Modify | Add `'signin' | 'forgot'` mode toggle, `initialEmail`, `?reset=success|error` banners | `~175 LOC` |
| `src/app/login/page.tsx` | Modify | Read `?next`, `?reset`, `?email` cleanly inside `<Suspense>` | `~60 LOC` |
| `src/components/auth/ResetPasswordForm.tsx` | Create | New-password & confirm-password form reusing `<PasswordInput />` | `~125 LOC` |
| `src/app/reset-password/page.tsx` | Create | Guarded `<Suspense>` reset page redirecting invalid/non-recovery callers | `~65 LOC` |
| `.env.example` | Modify | Document optional `NEXT_PUBLIC_SITE_URL` | `~23 LOC` |
| `tests/auth-flow.test.ts`, `tests/i18n.test.ts` | Modify | TDD coverage for origin resolution, reset validation, offline token flow, and `t.auth` parity | `~310 / ~90 LOC` |

---

## 2. Dependency-Ordered Engineering Phases

### Phase 1: SSOT Types, Pure Validators/Origin Helpers & Unit Tests (`Test-First`)
- [x] Write failing unit tests in `tests/auth-flow.test.ts` for `validateResetPasswordInput()`, `resolveSiteOrigin()`, `issueMemoryRecoveryToken` / `peekMemoryRecoveryTokenEmail` / `consumeMemoryRecoveryToken`, and `performRequestPasswordReset` / `performCompletePasswordReset`.
- [x] Extend `src/types/users.ts` and `src/types/index.ts` (`<= 246` LOC).
- [x] Add `validateResetPasswordInput()` and `resolveSiteOrigin()` to `src/lib/auth-state.ts`, and `memoryRecoveryTokens` helpers to `src/lib/users-data.ts`.
- **Verification Gate 1:** `node --experimental-strip-types --test tests/auth-flow.test.ts` passes (`0` failures) and `npm run drift:check` passes.

### Phase 2: Recovery Service, Server Actions, `/auth/callback` & EN/ID Copy
- [x] Add `completeSupabasePasswordRecovery()` in `src/lib/users-supabase.ts`.
- [x] Create `src/lib/auth-recovery-service.ts` (`performRequestPasswordReset`, `performCompletePasswordReset`) and wire `requestPasswordResetAction` + `completePasswordResetAction` into `src/actions/auth.ts`.
- [x] Create `src/app/auth/callback/route.ts` supporting PKCE `code` & `token_hash` verification, `is_active` + `!isUserBanned` checks, and `frg_recovery_flow=1` cookie.
- [x] Extend `src/lib/i18n/auth.ts` + `tests/i18n.test.ts`, and document `NEXT_PUBLIC_SITE_URL` in `.env.example`.
- **Verification Gate 2:** `npm run drift:check`, `npm test`, and `npx tsc --noEmit` compile with `0` errors.

### Phase 3: `/login` Forgot Mode & `/reset-password` UI
- [x] Update `src/components/auth/LoginForm.tsx` (`'signin' | 'forgot'` toggle, `initialEmail`, `resetBanner`) and `src/app/login/page.tsx`.
- [x] Create `src/components/auth/ResetPasswordForm.tsx` and `src/app/reset-password/page.tsx` (`<Suspense>` guard).
- **Verification Gate 3:** `npx eslint` on all touched files (`0` errors) and `npm run drift:check`.

### Phase 4: Full Verification & Session Sync
- [x] Run `npm run drift:check`, `npm test`, and `npm run build:check` (both `.env.local` and offline mode).
- [x] Update `CHANGELOG.md`, `docs/SESSION_STATE.md`, and mark this plan `Complete`.

---

## 3. Risks & Flagged Tech Debt (`ADR-0046`)
- **Cross-device PKCE emails:** Flagged as `TECH DEBT` until Supabase **Reset Password** email template passes `token_hash={{ .TokenHash }}&type=recovery`.
- **Supabase SMTP & Redirect Allowlist:** Production deployment requires configuring custom SMTP and adding `${SITE_URL}/auth/callback` to Supabase Auth Redirect URLs.
