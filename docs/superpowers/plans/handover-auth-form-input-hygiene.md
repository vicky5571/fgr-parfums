# Handover: Auth Form Input Hygiene, Autofill Isolation & Password Placeholder UX

- **Status:** Executed & Verified (`ADR-0061` Complete)
- **Date:** 2026-12-03
- **ADR:** [docs/adr/0061-auth-form-input-hygiene-and-password-ux.md](../../adr/0061-auth-form-input-hygiene-and-password-ux.md)
- **Spec:** [docs/superpowers/specs/2026-12-03-auth-form-input-hygiene-design.md](../specs/2026-12-03-auth-form-input-hygiene-design.md)
- **Plan:** [docs/superpowers/plans/2026-12-03-auth-form-input-hygiene.md](2026-12-03-auth-form-input-hygiene.md)
- **Refs:** ADR-0041, ADR-0045, ADR-0046, ADR-0048, ADR-0049, ADR-0060, ADR-0061

---

## 1. File Paths, Purpose & Explicit Do-Not-Touch List

### Target Files by Execution Order
1. `src/lib/i18n/auth-types.ts` *(Modify)* — Remove `emailPlaceholder` from `AuthSignUpMessages` & `AuthMessages['login']`; add `passwordHint: string`.
2. `src/lib/i18n/auth.ts` *(Modify)* — Remove `emailPlaceholder` from `AUTH_DICTIONARY.{en,id}.login`.
3. `src/lib/i18n/auth-portal.ts` *(Modify)* — Remove `emailPlaceholder` and add `passwordHint` (`'Minimum 8 characters'` / `'Minimal 8 karakter'`) in `AUTH_SIGNUP_DICTIONARY.{en,id}`.
4. `src/components/auth/PasswordInput.tsx` *(Modify)* — Default `placeholder = ''` (`placeholder={placeholder || undefined}`) and render optional `hint?: string` linked via `aria-describedby`.
5. `src/components/auth/LoginForm.tsx` *(Modify)* — Isolate `signInEmail` vs `signUpSeedEmail`, drop `emailPlaceholder`, and set `autoComplete="username"`, `spellCheck={false}`, `autoCorrect="off"`, `autoCapitalize="none"`.
6. `src/components/auth/SignUpFormPanel.tsx` *(Modify, keep `<= 250` LOC)* — Drop `emailPlaceholder`, set `autoComplete="username"` + identifier hints on `#signup-email`, and pass `hint={s.passwordHint}` on `#signup-password`.
7. `src/components/auth/ForgotPasswordPanel.tsx` *(Modify)* — Drop `emailPlaceholder` and set `autoComplete="username"` + identifier hints on `#forgot-email`.
8. `src/components/auth/ResetPasswordForm.tsx` *(Modify)* — Pass `hint={s.passwordHint}` (`t.auth.signUp.passwordHint`) on `#rp-new`.
9. `src/components/auth/ChangePasswordForm.tsx` *(Modify)* — Pass `hint={t.auth.signUp.passwordHint}` on `#cp-new`.
10. `tests/auth-flow.test.ts` *(Modify)* — Add contract tests verifying zero `'••••••••'`, zero `emailPlaceholder`, `PasswordInput` `aria-describedby`, `LoginForm` tab isolation, and `autoComplete="username"`.
11. `docs/SESSION_STATE.md` & `CHANGELOG.md` *(Modify)* — Record `ADR-0061` completion after all gates pass.

### Explicit Do-Not-Touch List (with Reasons)
- **`src/actions/auth.ts` & `src/app/auth/callback/route.ts`:** Server authentication, Supabase signup/recovery, and callback routing work cleanly (`ADR-0060`) and have zero changes under `ADR-0061`.
- **`src/lib/i18n/admin-users.ts` (`user@fgrparfums.com` in `/admin/users`):** Backoffice user-provisioning modal is explicitly out of scope per Checkpoint 2.
- **`AUTH_SIGNUP_DICTIONARY.{en,id}.fullNamePlaceholder` (`Example: Nadia Kusuma`) & `AUTH_PORTAL_DICTIONARY.*.profileSection` placeholders:** Explicitly kept intact per Checkpoint 2.
- **Browser `:autofill` CSS rules (`src/app/globals.css`):** Do NOT override Chrome's `:autofill` tint; keeping the default highlight lets users distinguish browser-autofilled inputs from manually typed text.
- **`Confirm Password` (`#signup-confirm`, `#rp-confirm`, `#cp-confirm`) & `Current Password` (`#cp-current`):** Keep without duplicate `hint` text below them per Checkpoint 2.

---

## 2. Numbered Execution Order
1. Update `src/lib/i18n/auth-types.ts`, `auth.ts`, and `auth-portal.ts`.
2. Update `src/components/auth/PasswordInput.tsx`.
3. Update `LoginForm.tsx`, `SignUpFormPanel.tsx`, `ForgotPasswordPanel.tsx`, `ResetPasswordForm.tsx`, and `ChangePasswordForm.tsx`.
4. Add tests to `tests/auth-flow.test.ts`.
5. Run `npm run drift:check && npm test && npm run build:check` and update `docs/SESSION_STATE.md` + `CHANGELOG.md`.

---

## 3. Exact Change Instructions (Steps 1–3)

### Step 1 — Update Auth i18n Contracts (`auth-types.ts`, `auth.ts`, `auth-portal.ts`)
1. **`src/lib/i18n/auth-types.ts` (`Lines 3–13` & `Lines 103–110`):**
   - **Current (`Lines 3–13`):**
     ```ts
     export interface AuthSignUpMessages {
       title: string;
       subtitle: string;
       fullNameLabel: string;
       fullNamePlaceholder: string;
       emailLabel: string;
       emailPlaceholder: string;
       passwordLabel: string;
       confirmPasswordLabel: string;
     ```
   - **Delete `emailPlaceholder: string;` and replace lines 8–12 with:**
     ```ts
       emailLabel: string;
       passwordLabel: string;
       passwordHint: string;
       confirmPasswordLabel: string;
     ```
   - **Current (`Lines 103–110`):**
     ```ts
       login: {
         badge: string; title: string; subtitle: string;
         signInTab: string; signUpTab: string;
         emailLabel: string; emailPlaceholder: string;
         passwordLabel: string; showPasswordAria: string; hidePasswordAria: string;
     ```
   - **Delete `emailPlaceholder: string;` from `login` (Line 106 -> `emailLabel: string;`).**

2. **`src/lib/i18n/auth.ts` (`Lines 21–23` & `Lines 108–110`):**
   - **Delete:** `emailPlaceholder: 'you@fgrparfums.com',` (`Line 22`) and `emailPlaceholder: 'anda@fgrparfums.com',` (`Line 109`).

3. **`src/lib/i18n/auth-portal.ts` (`Lines 10–13` & `Lines 37–40`):**
   - **Current (`Lines 10–13`):**
     ```ts
         emailLabel: 'Email Address',
         emailPlaceholder: 'you@example.com',
         passwordLabel: 'Password',
         confirmPasswordLabel: 'Confirm Password',
     ```
   - **Replace with:**
     ```ts
         emailLabel: 'Email Address',
         passwordLabel: 'Password',
         passwordHint: 'Minimum 8 characters',
         confirmPasswordLabel: 'Confirm Password',
     ```
   - **Current (`Lines 37–40`):**
     ```ts
         emailLabel: 'Alamat Email',
         emailPlaceholder: 'anda@example.com',
         passwordLabel: 'Password',
         confirmPasswordLabel: 'Konfirmasi Password',
     ```
   - **Replace with:**
     ```ts
         emailLabel: 'Alamat Email',
         passwordLabel: 'Password',
         passwordHint: 'Minimal 8 karakter',
         confirmPasswordLabel: 'Konfirmasi Password',
     ```

---

### Step 2 — Remove Bullet Placeholder & Add `hint` Support (`src/components/auth/PasswordInput.tsx`)
**Current (`Lines 5–60`):**
```tsx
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
  showAria: string;
  hideAria: string;
}

export function PasswordInput({
  id,
  name,
  label,
  labelAction,
  value,
  onChange,
  required = false,
  minLength,
  autoComplete,
  placeholder = '••••••••',
  showAria,
  hideAria,
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div>
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <label
          htmlFor={id}
          className="block text-xs font-semibold uppercase tracking-wider text-[var(--muted)]"
        >
          {label}
        </label>
        {labelAction}
      </div>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          name={name}
          value={value}
          onChange={onChange ? (e) => onChange(e.target.value) : undefined}
          required={required}
          minLength={minLength}
          autoComplete={autoComplete}
          placeholder={placeholder}
          className="w-full rounded-xl border border-[var(--control-line)] bg-[var(--bg)] pl-4 pr-11 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
        />
```
**Replace with:**
- Add `hint?: string;` to `PasswordInputProps`, default `placeholder = ''` (remove `'••••••••'`), compute `const hintId = hint ? `${id}-hint` : undefined;`, pass `aria-describedby={hintId}` and `placeholder={placeholder || undefined}` on `<input>`, and render `<p id={hintId} className="mt-1.5 text-[11px] text-[var(--muted)]">{hint}</p>` immediately after `<div className="relative">...</div>` when `hint` is truthy.

---

### Step 3 — Isolate Tab Email State & Update Email/Password Inputs (`LoginForm.tsx`)
1. **Current state & `switchMode` (`src/components/auth/LoginForm.tsx#L47-L85`):**
   ```tsx
     const [mode, setMode] = useState<'signin' | 'signup' | 'forgot'>(initialMode);
     const [email, setEmail] = useState(initialEmail);
     const [error, setError] = useState<string | null>(null);
     const [loading, setLoading] = useState(false);
   ...
     function switchMode(nextMode: 'signin' | 'signup' | 'forgot', nextEmail?: string) {
       if (nextEmail !== undefined) setEmail(nextEmail);
       setMode(nextMode);
       setError(null);
     }

     if (mode === 'forgot') {
       return (
         <ForgotPasswordPanel
           email={email}
           onChangeEmail={setEmail}
           onBack={() => switchMode('signin')}
         />
       );
     }
   ```
   **Replace with isolated `signInEmail` and `signUpSeedEmail`:**
   ```tsx
     const [mode, setMode] = useState<'signin' | 'signup' | 'forgot'>(initialMode);
     const [signInEmail, setSignInEmail] = useState(initialMode === 'signin' ? initialEmail : '');
     const [signUpSeedEmail, setSignUpSeedEmail] = useState(initialMode === 'signup' ? initialEmail : '');
     const [error, setError] = useState<string | null>(null);
     const [loading, setLoading] = useState(false);
   ...
     function switchMode(nextMode: 'signin' | 'signup' | 'forgot', nextEmail?: string) {
       if (nextEmail !== undefined) setSignInEmail(nextEmail);
       setSignUpSeedEmail('');
       setMode(nextMode);
       setError(null);
     }

     if (mode === 'forgot') {
       return (
         <ForgotPasswordPanel
           email={signInEmail}
           onChangeEmail={setSignInEmail}
           onBack={() => switchMode('signin')}
         />
       );
     }
   ```

2. **Current `<SignUpFormPanel />` mount (`Lines 115–120`):**
   ```tsx
         {mode === 'signup' ? (
           <SignUpFormPanel
             nextPath={nextPath}
             initialEmail={email}
             onSwitchToSignIn={(registeredEmail) => switchMode('signin', registeredEmail)}
           />
   ```
   **Update prop:** `initialEmail={signUpSeedEmail}`.

3. **Current `#login-email` input (`Lines 158–168`):**
   ```tsx
               <input
                 id="login-email"
                 type="email"
                 name="email"
                 autoComplete="email"
                 required
                 value={email}
                 onChange={(e) => setEmail(e.target.value)}
                 placeholder={l.emailPlaceholder}
                 className="w-full rounded-xl border border-[var(--control-line)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
               />
   ```
   **Replace with:**
   ```tsx
               <input
                 id="login-email"
                 type="email"
                 name="email"
                 autoComplete="username"
                 spellCheck={false}
                 autoCorrect="off"
                 autoCapitalize="none"
                 required
                 value={signInEmail}
                 onChange={(e) => setSignInEmail(e.target.value)}
                 className="w-full rounded-xl border border-[var(--control-line)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
               />
   ```

---

### Step 4 — Update `SignUpFormPanel.tsx`, `ForgotPasswordPanel.tsx`, `ResetPasswordForm.tsx`, & `ChangePasswordForm.tsx`
1. **`src/components/auth/SignUpFormPanel.tsx` (`Lines 186–210` — keep `<= 250` LOC):**
   - **Current:**
     ```tsx
             <input
               id="signup-email"
               type="email"
               name="email"
               autoComplete="email"
               required
               value={email}
               onChange={(e) => setEmail(e.target.value)}
               placeholder={s.emailPlaceholder}
               className="w-full rounded-xl border border-[var(--control-line)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
             />
           </div>

           <PasswordInput
             id="signup-password"
             name="password"
             label={s.passwordLabel}
             value={password}
             onChange={setPassword}
             autoComplete="new-password"
             minLength={8}
             required
             showAria={l.showPasswordAria}
             hideAria={l.hidePasswordAria}
           />
     ```
   - **Replace with:** set `autoComplete="username"`, `spellCheck={false}`, `autoCorrect="off"`, `autoCapitalize="none"` on `#signup-email`, delete `placeholder={s.emailPlaceholder}`, and pass `hint={s.passwordHint}` on `#signup-password`. (Keep `#signup-confirm` without `hint`.)

2. **`src/components/auth/ForgotPasswordPanel.tsx` (`Lines 73–83`):**
   - **Current:**
     ```tsx
             <input
               id="forgot-email"
               type="email"
               name="email"
               autoComplete="email"
               required
               value={email}
               onChange={(e) => onChangeEmail(e.target.value)}
               placeholder={l.emailPlaceholder}
               className="w-full rounded-xl border border-[var(--control-line)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
             />
     ```
   - **Replace with:** `autoComplete="username"`, `spellCheck={false}`, `autoCorrect="off"`, `autoCapitalize="none"`, and delete `placeholder={l.emailPlaceholder}`.

3. **`src/components/auth/ResetPasswordForm.tsx` (`Lines 33–37` & `96–108`):**
   - Read `const s = t.auth.signUp;` alongside `l`, `c`, `r` and pass `hint={s.passwordHint}` to `<PasswordInput id="rp-new" ... />` (leave `#rp-confirm` without `hint`).

4. **`src/components/auth/ChangePasswordForm.tsx` (`Lines 16–19` & `103–115`):**
   - Read `const s = t.auth.signUp;` alongside `l`, `c` and pass `hint={s.passwordHint}` to `<PasswordInput id="cp-new" ... />` (leave `#cp-current` and `#cp-confirm` without `hint`).

---

### Step 5 — Add Regression Coverage (`tests/auth-flow.test.ts`) & Sync Docs
1. **Current tail (`tests/auth-flow.test.ts#L350-L356`):**
   ```ts
     const authActionSrc = fs.readFileSync(path.join(process.cwd(), 'src/actions/auth.ts'), 'utf8');
     assert.match(authActionSrc, /const offlineRole:\s*UserRole\s*=\s*matchedProfile\s*\?\s*matchedProfile\.role\s*:\s*'customer'/);
     assert.doesNotMatch(authActionSrc, /matchedProfile\s*\?\s*matchedProfile\.role\s*:\s*'superadmin'/);

     const adminMenuSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/admin/AdminAccountMenu.tsx'), 'utf8');
     assert.match(adminMenuSrc, /clearBrowserAuthState\(\)[\s\S]*logoutAction\('admin'\)/);
   });
   ```
   **Append a test** asserting:
   - `PasswordInput.tsx` does NOT contain `'••••••••'`, defaults `placeholder = ''`, and binds `aria-describedby` + `hint`.
   - `LoginForm.tsx`, `SignUpFormPanel.tsx`, and `ForgotPasswordPanel.tsx` use `autoComplete="username"`, `spellCheck={false}`, `autoCorrect="off"`, `autoCapitalize="none"`, and omit `emailPlaceholder`.
   - `LoginForm.tsx` isolates Sign-In email (`signInEmail`) from `<SignUpFormPanel initialEmail={signUpSeedEmail} ... />` and clears `signUpSeedEmail` in `switchMode`.
   - `SignUpFormPanel.tsx` (`#signup-password`), `ResetPasswordForm.tsx` (`#rp-new`), and `ChangePasswordForm.tsx` (`#cp-new`) pass `hint={...passwordHint}`.

2. Update `docs/SESSION_STATE.md` and `CHANGELOG.md` after all verification gates pass.

---

## 4. Acceptance Criteria Checklist

- [x] `rg -n "••••••••|emailPlaceholder" src/components/auth/ src/lib/i18n/auth*.ts` returns **0** matches.
- [x] `LoginForm.tsx` isolates `signInEmail` from `signUpSeedEmail`; switching Sign In -> Create Account always mounts `#signup-email` blank unless `?mode=signup&email=` was passed via URL.
- [x] `#login-email`, `#signup-email`, and `#forgot-email` emit `autoComplete="username"`, `spellCheck={false}`, `autoCorrect="off"`, and `autoCapitalize="none"`.
- [x] `PasswordInput` defaults to `placeholder = ''` and renders accessible `aria-describedby` helper text only on `#signup-password`, `#rp-new`, and `#cp-new`.
- [x] `npm run drift:check` (`✅ No drift detected`, all `src/` files `<= 250` LOC), `npm test` (`fail 0`, including `tests/i18n.test.ts`), and `npm run build:check` (`tsc --noEmit && next build`, exit `0`) all pass.


