# Specification: Auth Form Input Hygiene, Autofill Isolation & Password Placeholder UX

- **Date:** 2026-12-03
- **Status:** Implemented & Verified (`ADR-0061` Complete)
- **ADR:** [ADR-0061](../../adr/0061-auth-form-input-hygiene-and-password-ux.md)
- **Specs Directory:** [README.md](README.md)

---

## 1. Executive Summary, Scope & Non-Goals

### 1.1 Executive Summary
Eliminate cross-tab autofill bleed, staff-domain email placeholder confusion (`you@fgrparfums.com`), and fake-filled password bullet glyphs (`••••••••`) across all FGR Parfums authentication screens (`ADR-0061`, **Option 1**):
1. Isolate `SignUpFormPanel` email state from `LoginForm`'s Sign-In `email` state so saved browser Sign-In credentials (`admin@vrelloup.dev`, etc.) never bleed into **Create Account**.
2. Remove `emailPlaceholder` from auth login and sign-up dictionaries (`auth-types.ts`, `auth.ts`, `auth-portal.ts`) and leave `#login-email`, `#signup-email`, and `#forgot-email` blank when empty while applying standard password-manager attributes (`autoComplete="username"`, `spellCheck={false}`, `autoCorrect="off"`, `autoCapitalize="none"`).
3. Remove `'••••••••'` from `PasswordInput.tsx` (default `placeholder = ''`) and introduce an optional `hint?: string` prop wired via `aria-describedby` for primary password creation/rotation inputs (`SignUpFormPanel`, `ResetPasswordForm`, `ChangePasswordForm`).

### 1.2 In Scope
- **State & Form Components:** `src/components/auth/{LoginForm,SignUpFormPanel,ForgotPasswordPanel,PasswordInput,ResetPasswordForm,ChangePasswordForm}.tsx` (every file preserved `<= 250` LOC).
- **i18n Contracts:** `src/lib/i18n/{auth-types,auth,auth-portal}.ts` — remove `emailPlaceholder` from `AuthMessages['login']` and `AuthSignUpMessages`, and add a bilingual `passwordHint` (`"Minimum 8 characters"` / `"Minimal 8 karakter"`) key.
- **Verification Tests:** Extend `tests/auth-flow.test.ts` with UI source/render contract tests and keep `tests/i18n.test.ts` deep non-empty parity passing.

### 1.3 Explicit Non-Goals
- No database migrations, RLS changes, Server Actions edits (`src/actions/auth.ts`), or `/auth/callback` routing changes.
- No CSS overrides on browser `:autofill` background fills (browser tint intentionally signals autofilled fields).
- No changes to `/admin/users` (`user@fgrparfums.com` in `src/lib/i18n/admin-users.ts`), `/account` shipping/profile placeholders (`auth-portal.ts`), or `fullNamePlaceholder` (`Example: Nadia Kusuma`).
- No removal of `Confirm Password` from `SignUpFormPanel` (`ADR-0060` contract stays intact), and no duplicate `"Minimum 8 characters"` hint below `Confirm Password` or `Current Password`.

---

## 2. State Machine & Tab Transition Contracts

### 2.1 Auth Mode & Email Isolation (`LoginForm.tsx`)
`LoginForm` maintains two separate email states instead of sharing one `email` string across incompatible flows:
- `signInEmail: string` — initialized to `initialMode === 'signin' ? initialEmail : ''`. Bound to `#login-email` and shared with `ForgotPasswordPanel` (`mode === 'forgot'`).
- `signUpSeedEmail: string` — initialized to `initialMode === 'signup' ? initialEmail : ''`. Passed as `initialEmail={signUpSeedEmail}` to `<SignUpFormPanel />`.

| Trigger / Transition | Next `mode` | `signInEmail` | `signUpSeedEmail` | Guard / Rationale |
| :--- | :--- | :--- | :--- | :--- |
| Initial render (`?mode=signin`, optional `?email=`) | `'signin'` | `initialEmail` (validated by `login/page.tsx`) | `''` | Preserves `?reset=success&email=` pre-fill (`ADR-0046`) |
| Initial render (`?mode=signup`, optional `?email=`) | `'signup'` | `''` | `initialEmail` | Honors explicit URL query without polluting Sign In |
| Tab click: `'signin'` -> `'signup'` | `'signup'` | Preserved in state | **`''` (cleared)** | **Hard isolation:** prevents autofilled/typed Sign-In email from appearing in Create Account |
| Tab click: `'signup'` -> `'signin'` | `'signin'` | Preserved | `''` | Unmounts `SignUpFormPanel` cleanly; clears `signUpSeedEmail` |
| Callback: `onSwitchToSignIn(registeredEmail)` | `'signin'` | **`registeredEmail` (when defined)** | `''` | Preserves 1-way `Sign Up -> Sign In` handoff after registration |
| Link click: `'signin'` -> `'forgot'` / `'Back to Sign In'` | `'forgot'` / `'signin'` | Shared two-way (`email={signInEmail}`) | `''` | User requesting password reset keeps typed Sign-In email |

### 2.2 Failure & Recovery Modes
- **Browser Autofill Firing on `#login-email`:** Browser autofill triggers `onChange` updating `signInEmail`, which no longer touches `signUpSeedEmail`. Switching to `Create Account` always mounts `#signup-email` empty (`value=""`).
- **Browser Autofill on `#signup-email`:** Because `#signup-email` has `autoComplete="username"` inside its own `<form>` alongside `autoComplete="new-password"` (whereas `#login-email` pairs with `autoComplete="current-password"`), modern password managers distinguish registration from login credentials.
- **Empty Password Input Confusion:** With `placeholder = ''`, an empty `PasswordInput` renders visually blank (`0` dots), while any prefilled/typed value renders real masked bullets (`•`)—giving unambiguous visual distinction between empty and filled states.

---

## 3. Data Contracts, Component Interfaces & Invariants

### 3.1 Auth i18n Contracts (`src/lib/i18n/auth-types.ts`, `auth.ts`, `auth-portal.ts`)
1. **`AuthMessages['login']` (`src/lib/i18n/auth-types.ts`):**
   - Remove `emailPlaceholder: string`.
   - Keep all remaining keys intact (`badge`, `title`, `subtitle`, `signInTab`, `signUpTab`, `emailLabel`, `passwordLabel`, `showPasswordAria`, `hidePasswordAria`, `submitBtn`, `verifyingBtn`, `errorFallback`, `verifySuccessBanner`, `verifyErrorBanner`).
2. **`AuthSignUpMessages` (`src/lib/i18n/auth-types.ts`):**
   - Remove `emailPlaceholder: string`.
   - Add `passwordHint: string`:
     - `en`: `'Minimum 8 characters'`
     - `id`: `'Minimal 8 karakter'`
   - Keep `fullNamePlaceholder` (`'Example: Nadia Kusuma'` / `'Contoh: Nadia Kusuma'`).
3. **Invariant (`tests/i18n.test.ts`):** Zero empty strings anywhere in `AUTH_DICTIONARY` (`en` & `id` parity preserved).

### 3.2 `PasswordInputProps` & DOM Contract (`src/components/auth/PasswordInput.tsx`)
```ts
interface PasswordInputProps {
  id: string;
  name: string;
  label: string;
  labelAction?: React.ReactNode;
  value?: string;
  onChange?: (value: string) => void;
  required?: boolean;
  minLength?: number;
  autoComplete?: string;
  placeholder?: string;
  hint?: string;
  showAria: string;
  hideAria: string;
}
```
- Default `placeholder = ''`; pass `placeholder={placeholder || undefined}` to `<input>` so empty defaults emit no `placeholder` attribute.
- When `hint` is provided (non-empty):
  - Compute `const hintId = hint ? `${id}-hint` : undefined;`
  - Set `aria-describedby={hintId}` on `<input>`
  - Render `<p id={hintId} className="mt-1.5 text-[11px] text-[var(--muted)]">{hint}</p>` beneath the relative input wrapper (with `id` matching `aria-describedby` cleanly, zero emojis).

### 3.3 Auth Form Field Wiring Matrix
| Form Component | Email Input Attributes | Password Input(s) `hint` Prop | Projected LOC (`< 250`) |
| :--- | :--- | :--- | :--- |
| `LoginForm.tsx` (`#login-email`, `#login-password`) | `type="email"`, `autoComplete="username"`, `spellCheck={false}`, `autoCorrect="off"`, `autoCapitalize="none"`, no `placeholder` | `hint` omitted (`undefined`) | `~208` |
| `SignUpFormPanel.tsx` (`#signup-email`, `#signup-password`, `#signup-confirm`) | `type="email"`, `autoComplete="username"`, `spellCheck={false}`, `autoCorrect="off"`, `autoCapitalize="none"`, no `placeholder` | `#signup-password`: `hint={s.passwordHint}`<br>`#signup-confirm`: omitted | `~237` |
| `ForgotPasswordPanel.tsx` (`#forgot-email`) | `type="email"`, `autoComplete="username"`, `spellCheck={false}`, `autoCorrect="off"`, `autoCapitalize="none"`, no `placeholder` | N/A | `~105` |
| `ResetPasswordForm.tsx` (`#rp-new`, `#rp-confirm`) | N/A | `#rp-new`: `hint={s.passwordHint}` (via `t.auth.signUp.passwordHint`)<br>`#rp-confirm`: omitted | `~134` |
| `ChangePasswordForm.tsx` (`#cp-current`, `#cp-new`, `#cp-confirm`) | N/A | `#cp-new`: `hint={t.auth.signUp.passwordHint}`<br>`#cp-current` & `#cp-confirm`: omitted | `~141` |

---

## 4. Acceptance Criteria
1. Opening `/login` displays empty `Password` input (no `'••••••••'`) and empty `Email Address` placeholder (no `you@fgrparfums.com`).
2. Even when Sign In holds an email (typed or browser-autofilled), switching to **Create Account** renders `#signup-email` completely blank (`value=""`), while completing Sign Up and clicking `Back to Sign In` pre-fills Sign In cleanly.
3. `#login-email`, `#signup-email`, and `#forgot-email` all emit `autoComplete="username"`, `spellCheck={false}`, `autoCorrect="off"`, and `autoCapitalize="none"`.
4. `PasswordInput` defaults to `placeholder = ''` across all 4 auth forms (`LoginForm`, `SignUpFormPanel`, `ResetPasswordForm`, `ChangePasswordForm`), with zero `'••••••••'` strings remaining anywhere under `src/`.
5. Primary new-password inputs (`#signup-password`, `#rp-new`, `#cp-new`) render persistent `"Minimum 8 characters"` / `"Minimal 8 karakter"` helper text linked via `aria-describedby`, while confirmation and current/login password inputs stay clean.
6. Every file in `src/` remains `<= 250` LOC with `0` emojis.

---

## 5. Verification Checklist
- [x] `rg -n "••••••••|emailPlaceholder" src/components/auth/ src/lib/i18n/auth*.ts` returns `0` matches.
- [x] `tests/auth-flow.test.ts` asserts `PasswordInput` empty default, `aria-describedby` `hint` contract, `LoginForm` tab email isolation (`signInEmail` vs `signUpSeedEmail`), and `autoComplete="username"` on auth email inputs.
- [x] `npm run drift:check` passes (`✅ No drift detected`).
- [x] `npm test` passes (`0` failures, including `tests/i18n.test.ts` non-empty string parity).
- [x] `npm run build:check` (`tsc --noEmit && next build`) passes with exit `0`.


