# ADR-0061: Auth Form Input Hygiene, Autofill Isolation & Password Placeholder UX

- **Status:** Accepted & Implemented (Option 1)
- **Date:** 2026-12-03
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0041, ADR-0045, ADR-0046, ADR-0048, ADR-0049, ADR-0060

---

## 1. Context & Business Problem

Following the launch of self-service customer registration (`ADR-0060`) on `/login`, visual UX inspection across Sign In (`?mode=signin`) and Create Account (`?mode=signup`) exposed four concrete usability and input-hygiene defects across FGR Parfums' authentication forms:

1. **Cross-Tab Autofill & State Leakage (`Sign In` -> `Create Account`):** [LoginForm.tsx](../../src/components/auth/LoginForm.tsx#L48-L118) holds a single shared `email` React state (`useState(initialEmail)`) and passes `initialEmail={email}` into `<SignUpFormPanel />` ([SignUpFormPanel.tsx](../../src/components/auth/SignUpFormPanel.tsx#L28)). When a browser password manager autofills saved Sign-In credentials (such as a developer or admin email for `localhost:3000`) into `#login-email` and the user switches to **Create Account**, `#signup-email` mounts with that autofilled email pre-populated as a real `value`.
2. **Staff-Domain & Ambiguous Email Placeholders:** [src/lib/i18n/auth.ts](../../src/lib/i18n/auth.ts#L22,L109) sets `emailPlaceholder` to `'you@fgrparfums.com'` / `'anda@fgrparfums.com'` (while [auth-portal.ts](../../src/lib/i18n/auth-portal.ts#L11,L38) uses `'you@example.com'` / `'anda@example.com'`). Showing the store domain `@fgrparfums.com` misleads B2C collectors into believing an internal staff email is required, and showing a simulated email inside the box reinforces visual confusion when browser autofill activates.
3. **Fake-Filled Password Bullets (`••••••••`):** [PasswordInput.tsx](../../src/components/auth/PasswordInput.tsx#L30-L58) sets `placeholder = '••••••••'` styled with `placeholder:text-[var(--muted)]`. Under Light Atelier (`--muted: #5C5954` in [globals.css](../../src/app/globals.css#L13)), eight solid Unicode bullet glyphs (`•`) match the exact visual shape and near-full density of a typed masked password, causing users and QA reviewers to mistake empty `Password` / `Confirm Password` inputs for pre-filled values across `/login`, `/reset-password`, and the `Change Password` modal.
4. **Identifier Hint & i18n Parity Constraints:** Auth email fields currently use `autoComplete="email"` without `spellCheck={false}`, `autoCorrect="off"`, or `autoCapitalize="none"` instead of `autoComplete="username"` paired with `current-password` / `new-password`. Meanwhile, [tests/i18n.test.ts](../../tests/i18n.test.ts#L10-L13) strictly forbids empty strings anywhere in `DICTIONARY`, meaning removing email placeholders requires removing the `emailPlaceholder` keys cleanly from the auth dictionaries rather than setting them to `''`, while keeping [SignUpFormPanel.tsx](../../src/components/auth/SignUpFormPanel.tsx) (`234` LOC) below the `250` LOC ceiling (`drift:check`).

---

## 2. Options Considered

### Option 1 (Selected): Blank Email Inputs + State-Isolated Tabs + Zero-Bullet `PasswordInput` With Persistent `aria-describedby` Hints
- **Tab State Isolation & Identifier Semantics:** Decouple `SignUpFormPanel` email state from `LoginForm`'s Sign-In `email` state (retaining only post-registration `Sign Up -> Sign In` handoff via `onSwitchToSignIn(registeredEmail)` and `?reset=success&email=` pre-fill on Sign In). Update auth email inputs (`#login-email`, `#signup-email`, `#forgot-email`) to `autoComplete="username"`, `spellCheck={false}`, `autoCorrect="off"`, and `autoCapitalize="none"`.
- **Blank Email Inputs (`emailPlaceholder` Removed From Auth Dictionaries):** Remove `emailPlaceholder` from `AuthMessages['login']` and `AuthSignUpMessages` ([auth-types.ts](../../src/lib/i18n/auth-types.ts), [auth.ts](../../src/lib/i18n/auth.ts), [auth-portal.ts](../../src/lib/i18n/auth-portal.ts)) so `tests/i18n.test.ts`'s non-empty string parity check remains strict and email inputs render empty under `Email Address` / `Alamat Email`.
- **Zero-Bullet `PasswordInput` + Persistent Helper Text:** Default `PasswordInput` (`src/components/auth/PasswordInput.tsx`) to no placeholder (`placeholder = ''`, omitting `placeholder` when empty) and add an optional `hint?: string` prop rendered below the input and linked via `aria-describedby` for new-password inputs (`"Minimum 8 characters"` / `"Minimal 8 karakter"`).

### Option 2: Neutral `Example:` Email Placeholder + Text Password Placeholders With Softened Contrast
- Same Sign-In / Sign-Up email state isolation and `autoComplete="username"` attributes as Option 1.
- Keep `emailPlaceholder` as a neutral `Example:` string (`Example: nadia@email.com` / `Contoh: nadia@email.com`), replace `'••••••••'` in `PasswordInput` with text placeholders (`"Enter your password"` / `"Minimum 8 characters"`), and lower placeholder contrast (`placeholder:text-[var(--muted)]/55`) across auth controls.
- **Pros:** Preserves existing single-line vertical card height and keeps `emailPlaceholder` in `t.auth`.
- **Cons / Risks:** Password requirements disappear once typing starts, and reducing `--muted` opacity to `55%` degrades WCAG 1.4.3 placeholder contrast.

### Option 3: Blank Inputs + Forcibly Disable Browser Autofill (`autoComplete="off"`) on Sign-Up Email
- Same as Option 1, plus sets `autoComplete="off"` on `#signup-email` and strips `fullNamePlaceholder` (`Example: Nadia Kusuma`) as well.
- **Pros:** Minimizes browser autofill popups during registration.
- **Cons / Risks:** Breaks legitimate password-manager/autofill workflows for new buyers (contradicting Modern Web Guidance) and is frequently ignored by modern Chromium browsers.

---

## 3. Deep Trade-Off Matrix

| Evaluation Dimension | Option 1: Blank Email + Tab Isolation + Persistent Password Hints **(Selected)** | Option 2: Text Placeholders + Softened Opacity | Option 3: Blank Inputs + `autoComplete="off"` |
| :--- | :--- | :--- | :--- |
| **UX Clarity & Zero Fake-Filled Ambiguity** | **Highest** — Empty email/password fields are unmistakably blank; `8-char` rule stays visible while typing | Moderate — Disappearing placeholder loses constraint once typed | High blank appearance, poor autofill ergonomics |
| **Accessibility & Modern Web Guidance** | **Strong** — Proper `username` / `current-password` / `new-password`, `spellcheck="false"`, `aria-describedby`, full WCAG contrast | Weakened — `55%` placeholder contrast + no persistent constraint | Anti-pattern — Fights browser password managers |
| **Engineering Cost & `< 250 LOC` Compliance** | **Clean** — `0` SQL/API impact; removing `emailPlaceholder` honors `tests/i18n.test.ts`; `SignUpFormPanel` stays `< 250` LOC | Similar diff, leaves placeholder contrast debt | Same diff, fragile browser overrides |

---

## 4. Decision & Architectural Contracts

We adopt **Option 1**: **Blank Email Inputs + State-Isolated Auth Tabs + Zero-Bullet `PasswordInput` With Persistent `aria-describedby` Hints**.

1. **Auth Tab State Isolation (`LoginForm.tsx` -> `SignUpFormPanel.tsx`):**
   - `LoginForm` MUST NOT seed `<SignUpFormPanel />` with Sign-In's `email` state (especially browser-autofilled credentials).
   - Email propagation remains strictly one-way from **Create Account -> Sign In** via `onSwitchToSignIn(registeredEmail)` after registration, and `?reset=success&email=...` continues pre-filling Sign In after password recovery (`ADR-0046`), while `ForgotPasswordPanel` retains read/write handoff with Sign In.
2. **Email Placeholder Removal & Password-Manager Semantics:**
   - Remove `emailPlaceholder` from `AuthMessages['login']` and `AuthSignUpMessages` ([auth-types.ts](../../src/lib/i18n/auth-types.ts), [auth.ts](../../src/lib/i18n/auth.ts), [auth-portal.ts](../../src/lib/i18n/auth-portal.ts)) so `tests/i18n.test.ts` continues asserting non-empty dictionary strings across every active key.
   - Omit `placeholder` on `#login-email`, `#signup-email`, and `#forgot-email`, and apply `autoComplete="username"`, `spellCheck={false}`, `autoCorrect="off"`, and `autoCapitalize="none"` so password managers identify login vs registration fields cleanly without altering typed identifiers.
3. **Zero-Bullet `PasswordInput` & Accessible Persistent Hints (`PasswordInput.tsx`):**
   - Remove the default `'••••••••'` bullet placeholder from [PasswordInput.tsx](../../src/components/auth/PasswordInput.tsx#L30) (default `placeholder = ''`, passed as `placeholder={placeholder || undefined}` so empty fields render clean with zero fake-filled dots).
   - Add an optional `hint?: string` prop on `PasswordInput` rendering persistent muted helper text below the input linked via `aria-describedby={`${id}-hint`}` for password creation/rotation inputs (`SignUpFormPanel`, `ResetPasswordForm`, `ChangePasswordForm`), keeping `LoginForm` password input free of clutter.
   - Keep every auth file strictly below `250` LOC (`drift:check`) and `0` emojis (`architecture-system-invariants.md` §2.6).

---

## 5. Consequences & Flagged Technical Debt

### Positive Consequences
- Eliminates fake-filled password ambiguity across all 4 auth forms (`LoginForm`, `SignUpFormPanel`, `ResetPasswordForm`, `ChangePasswordForm`) without compromising WCAG text contrast.
- Prevents saved browser Sign-In credentials (`admin@vrelloup.dev` or similar local test logins) from bleeding into `Create Account`.
- Preserves browser password-manager autofill ergonomics and strict `tests/i18n.test.ts` non-empty parity checks with zero SQL/API changes.

### Accepted Negative Consequences / Flagged Technical Debt
- **Browser-Saved `localhost` Credentials Stay Visible in Sign-In When Stored Locally:** Because `autoComplete="username"` / `"current-password"` legitimately honors browser password managers on Sign In, previously saved local test entries (e.g., `admin@vrelloup.dev` in Chrome Password Manager) will still autofill the Sign-In form until deleted from the browser's saved passwords—which is expected and distinct from a hardcoded form placeholder.
- **Scoped Strictly to Public Auth Forms:** Non-auth placeholder copies such as `fullNamePlaceholder` (`Example: Nadia Kusuma`), `/account` shipping placeholders (`auth-portal.ts`), and backoffice `/admin/users` (`user@fgrparfums.com` in `admin-users.ts`) remain separate unless explicitly requested in Checkpoint 2.



