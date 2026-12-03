# Implementation Plan: Auth Form Input Hygiene, Autofill Isolation & Password Placeholder UX

- **Date:** 2026-12-03
- **Status:** Executed & Verified (`ADR-0061` Complete)
- **ADR:** [ADR-0061](../../adr/0061-auth-form-input-hygiene-and-password-ux.md)
- **Spec:** [2026-12-03-auth-form-input-hygiene-design.md](../specs/2026-12-03-auth-form-input-hygiene-design.md)
- **Handover:** [handover-auth-form-input-hygiene.md](handover-auth-form-input-hygiene.md)
- **Plans Directory:** [README.md](README.md)

---

## 1. Execution Phases

### Phase 1: i18n Contracts & Shared `PasswordInput` Primitive
- [x] **1.1** Update [src/lib/i18n/auth-types.ts](../../../src/lib/i18n/auth-types.ts) (`135` LOC): remove `emailPlaceholder: string` from `AuthSignUpMessages` and `AuthMessages['login']`, and add `passwordHint: string` to `AuthSignUpMessages`.
- [x] **1.2** Update [src/lib/i18n/auth.ts](../../../src/lib/i18n/auth.ts) (`182` LOC) and [src/lib/i18n/auth-portal.ts](../../../src/lib/i18n/auth-portal.ts) (`202` LOC): remove `emailPlaceholder` from `login.{en,id}` and `AUTH_SIGNUP_DICTIONARY.{en,id}`, and add `passwordHint: 'Minimum 8 characters'` (`en`) / `'Minimal 8 karakter'` (`id`).
- [x] **1.3** Update [src/components/auth/PasswordInput.tsx](../../../src/components/auth/PasswordInput.tsx) (`89` LOC): change default `placeholder` from `'••••••••'` to `''` (`placeholder={placeholder || undefined}`), add optional `hint?: string`, and render accessible helper `<p id={hintId}>` wired with `aria-describedby={hintId}`.
- **Gate:** `node --experimental-strip-types --test tests/i18n.test.ts` passes cleanly (`0` empty dictionary strings).

### Phase 2: Auth Form Consumers & Tab State Isolation
- [x] **2.1** Update [src/components/auth/LoginForm.tsx](../../../src/components/auth/LoginForm.tsx) (`201` LOC): split `email` state into `signInEmail` and `signUpSeedEmail` per Spec §2.1 so Sign-In / autofilled values never bleed into **Create Account**, remove `placeholder={l.emailPlaceholder}`, and set `autoComplete="username"`, `spellCheck={false}`, `autoCorrect="off"`, and `autoCapitalize="none"` on `#login-email`.
- [x] **2.2** Update [src/components/auth/SignUpFormPanel.tsx](../../../src/components/auth/SignUpFormPanel.tsx) (`234` LOC -> `~237` LOC): remove `placeholder={s.emailPlaceholder}`, set `autoComplete="username"`, `spellCheck={false}`, `autoCorrect="off"`, and `autoCapitalize="none"` on `#signup-email`, and pass `hint={s.passwordHint}` only on `#signup-password` (`#signup-confirm` stays clean).
- [x] **2.3** Update [src/components/auth/ForgotPasswordPanel.tsx](../../../src/components/auth/ForgotPasswordPanel.tsx) (`103` LOC): remove `placeholder={l.emailPlaceholder}` and set `autoComplete="username"`, `spellCheck={false}`, `autoCorrect="off"`, and `autoCapitalize="none"` on `#forgot-email`.
- [x] **2.4** Update [src/components/auth/ResetPasswordForm.tsx](../../../src/components/auth/ResetPasswordForm.tsx) (`131` LOC) and [src/components/auth/ChangePasswordForm.tsx](../../../src/components/auth/ChangePasswordForm.tsx) (`138` LOC): pass `hint={t.auth.signUp.passwordHint}` on `#rp-new` and `#cp-new` (`#cp-current`, `#rp-confirm`, and `#cp-confirm` stay clean).
- **Gate:** `npx tsc --noEmit` compiles with `0` errors and `npm run drift:check` confirms every file `<= 250` LOC.

### Phase 3: Regression Tests, Final Verification Gates & Governance Sync
- [x] **3.1** Extend [tests/auth-flow.test.ts](../../../tests/auth-flow.test.ts) (`356` LOC): add assertions covering zero `'••••••••'` / `emailPlaceholder` leaks, `PasswordInput` `aria-describedby` `hint` contract, `LoginForm` `signInEmail` vs `signUpSeedEmail` tab isolation, and `autoComplete="username"` on auth email inputs.
- [x] **3.2** Run `npm run drift:check && npm test && npm run build:check` (`0` drift, `0` test failures, exit `0`).
- [x] **3.3** Update [docs/SESSION_STATE.md](../../../docs/SESSION_STATE.md) and `CHANGELOG.md` referencing `ADR-0061`.

---

## 2. File Manifest, LOC Estimates, Risks & Dependencies

| File Path | Action | Purpose | Est. LOC (`Limit: 250`) |
| :--- | :--- | :--- | :--- |
| `src/lib/i18n/auth-types.ts` | Modify | Drop auth login/signup `emailPlaceholder`; add `passwordHint` | `~134` |
| `src/lib/i18n/auth.ts` | Modify | Drop `login.{en,id}.emailPlaceholder` | `~180` |
| `src/lib/i18n/auth-portal.ts` | Modify | Drop `signUp.{en,id}.emailPlaceholder`; add `passwordHint` | `~202` |
| `src/components/auth/PasswordInput.tsx` | Modify | Default `placeholder = ''`; render `hint` via `aria-describedby` | `~95` |
| `src/components/auth/LoginForm.tsx` | Modify | Isolate `signInEmail` / `signUpSeedEmail`; `autoComplete="username"` | `~208` |
| `src/components/auth/SignUpFormPanel.tsx` | Modify | Drop email placeholder; `autoComplete="username"`; `hint` on `#signup-password` | `~237` |
| `src/components/auth/ForgotPasswordPanel.tsx` | Modify | Drop email placeholder; `autoComplete="username"` | `~105` |
| `src/components/auth/ResetPasswordForm.tsx` | Modify | Pass `hint` to `#rp-new` | `~134` |
| `src/components/auth/ChangePasswordForm.tsx` | Modify | Pass `hint` to `#cp-new` | `~141` |
| `tests/auth-flow.test.ts` | Modify | Regression assertions for `ADR-0061` contracts | `~385` *(test dir)* |

### Risks & Mitigations
- **Transient TS break between Phase 1 & Phase 2:** Removing `emailPlaceholder` from `auth-types.ts` temporarily breaks `LoginForm`, `SignUpFormPanel`, and `ForgotPasswordPanel` until Phase 2 completes; always finish Phases 1 and 2 before running `tsc --noEmit`.
- **`SignUpFormPanel.tsx` `250` LOC ceiling (`234 -> ~237` LOC):** Keep email input props compact on existing lines and avoid adding helper wrappers inside `SignUpFormPanel.tsx`; verify via `npm run drift:check`.
- **i18n parity check (`tests/i18n.test.ts`):** `assertDictionaryParity` rejects empty string fields, mitigated cleanly by removing `emailPlaceholder` keys from the auth dictionary types instead of setting empty strings.

