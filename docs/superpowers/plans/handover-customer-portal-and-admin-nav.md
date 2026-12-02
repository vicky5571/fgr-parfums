# Handover: Self-Service Customer Sign-Up, Account Profile & Bespoke Archive (`/login`, `/account`, & `/admin` Header)

- **Status:** Ready for Implementation (`Planning-Only` Complete)
- **Date:** 2026-12-03
- **ADR:** [docs/adr/0060-customer-signup-account-profile-and-bespoke-archive.md](../../adr/0060-customer-signup-account-profile-and-bespoke-archive.md)
- **Spec:** [docs/superpowers/specs/2026-12-03-customer-portal-and-admin-nav-design.md](../specs/2026-12-03-customer-portal-and-admin-nav-design.md)
- **Plan:** [docs/superpowers/plans/2026-12-03-customer-portal-and-admin-nav.md](2026-12-03-customer-portal-and-admin-nav.md)
- **Refs:** ADR-0019, ADR-0025, ADR-0027, ADR-0036, ADR-0040, ADR-0041, ADR-0042, ADR-0043, ADR-0045, ADR-0046, ADR-0049, ADR-0051, ADR-0060

---

## 1. File Paths, Purpose & Explicit Do-Not-Touch List

### Target Files by Execution Order
1. `supabase/migrations/20261203000001_customer_profile_and_bespoke_formulas.sql` *(Create)* — Additive `public.profiles` contact/shipping columns + normalized `public.customer_bespoke_formulas` table, index, trigger, and owner-only RLS.
2. `supabase/dashboard-bootstrap.sql` *(Modify)* — Sync identical `profiles` columns, `customer_bespoke_formulas` DDL, trigger, RLS, and explicit REVOKE/GRANT grants.
3. `src/types/account.ts` *(Create)*, `src/types/users.ts` & `src/types/index.ts` *(Modify, `<= 235` LOC)* — SSOT contracts for collector profile shipping defaults, saved bespoke formulas, and Sign-Up input/results.
4. `src/lib/account-validation.ts`, `src/lib/account-formulas.ts`, & `src/lib/account-data.ts` *(Create)* — Field/emoji bounds, `20`-formula cap, live price & availability evaluator, DB CRUD (`42P01`/`PGRST205` fallback), & column-whitelisted self-profile update.
5. `src/lib/users-data.ts` & `src/lib/auth-state.ts` *(Modify)* — Hydrate extended shipping fields inside `resolveAuthenticatedActor()`, export offline customer registry & signup helpers.
6. `src/lib/i18n/{auth-types,auth-portal}.ts` *(Create)* & `src/lib/i18n/auth.ts` *(Modify)* — Modular EN/ID dictionary for Sign Up, Profile Form, Saved Bespoke Library, and Admin `Account ▾` dropdown.
7. `src/actions/auth.ts` & `src/app/auth/callback/route.ts` *(Modify)* — Add `signUpAction`, `resendVerificationAction`, fix offline `'customer'` fallback, and handle `recovery` vs `signup`/`email` verification branching.
8. `src/components/auth/{SignUpFormPanel,ForgotPasswordPanel}.tsx` *(Create)*, `src/components/auth/LoginForm.tsx` & `src/app/(storefront)/login/page.tsx` *(Modify)* — Multi-mode `Sign In | Create Account` form (`<= 160` LOC per file) + verification banners.
9. `src/lib/use-backoffice-auth.ts`, `src/components/common/AccountNavButton.tsx`, `src/components/admin/AdminHeaderControls.tsx`, `src/components/admin/AdminAccountMenu.tsx` *(Create)*, & `src/app/admin/layout.tsx` *(Modify)* — Fix Sign-Out `ADMIN ↗` desync & deliver Option A single-row `Account ▾` dropdown.
10. `src/actions/account.ts` *(Create)*, `src/app/(storefront)/account/page.tsx` & `src/components/auth/{AccountDashboardClient,AccountProfileForm,AccountSavedFormulasList}.tsx` *(Modify/Create)* — Collector portal with editable profile/shipping + saved formulas library (Load/Reorder/Rename/Delete).
11. `src/components/bespoke/SaveBespokeFormulaButton.tsx` *(Create)*, `src/components/bespoke/ReviewStep.tsx` *(Modify, `<= 244` LOC)*, `src/components/common/useAccountRecipientPrefill.ts` *(Create)*, `src/lib/recipient-store.ts`, `ProductDetailClient`/`DirectOrderModal`/`CartSummaryCard`/`BespokeCoordinator` *(Modify cleanly)* — Stage 4 Save Formula button & client checkout prefill bridge.
12. `tests/account-portal.test.ts` *(Create)*, `tests/auth-flow.test.ts` & `tests/i18n.test.ts` *(Modify)* — Verification & regression suite.

### Explicit Do-Not-Touch List (with Reasons)
- **`src/app/(storefront)/cart/page.tsx` & `src/app/(storefront)/bespoke/page.tsx` SSR Server Components:** Must NOT call `cookies()` (`resolveAuthenticatedActor`) in page render — keep client prefill/loads post-mount or inside `/account` so `ADR-0051` `'use cache'` / static prerendering remains intact.
- **`public.profiles` SQL `UPDATE` grants (`dashboard-bootstrap.sql`):** Keep `UPDATE` revoked from `authenticated` so no customer can elevate `role` or `is_active` directly via PostgREST.
- **`src/lib/bespoke-draft-store.ts` core schema (`sanitizeBespokeDraft`):** Reuse `BESPOKE_DRAFT_STORAGE_KEY` & `sanitizeBespokeDraft()` as-is when seeding `/bespoke` from `/account` — do not duplicate note/vessel sanitization logic.
- **Wishlist / Order History Tables:** Explicitly excluded non-goals (`docs/business-context.md`).

## 2. Numbered Execution Order
1. Apply SQL migration `20261203000001_customer_profile_and_bespoke_formulas.sql` + sync `supabase/dashboard-bootstrap.sql`.
2. Add `src/types/account.ts`, extend `src/types/users.ts`, and re-export in `src/types/index.ts`.
3. Create `account-validation.ts`, `account-formulas.ts`, `account-data.ts`, update `users-data.ts` & `auth-state.ts`, and verify Phase 2 unit tests (`account-portal.test.ts`).
4. Modularize `src/lib/i18n/auth*.ts`, implement `signUpAction` + `/auth/callback` verification branch + `LoginForm` split (`SignUpFormPanel`, `ForgotPasswordPanel`).
5. Fix `Sign Out` nav state sync (`use-backoffice-auth.ts`, `AccountNavButton.tsx`) and ship `/admin` header **Option A** (`AdminAccountMenu.tsx` + `AdminHeaderControls.tsx` + `src/app/admin/layout.tsx`).
6. Create `src/actions/account.ts`, build `/account` Portal UI (`AccountProfileForm`, `AccountSavedFormulasList`), wire Stage 4 `<SaveBespokeFormulaButton />` + client recipient prefill hook across checkout triggers.
7. Run `npm run drift:check && npm test && npm run build:check` and update `docs/SESSION_STATE.md` + `CHANGELOG.md`.

---

## 3. Exact Change Instructions (Steps 1–4)

### Step 1 — SQL Migration & Bootstrap Parity
1. Create `supabase/migrations/20261203000001_customer_profile_and_bespoke_formulas.sql` using the exact SQL in Spec §1.4 (`ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone ...`, `CREATE TABLE IF NOT EXISTS public.customer_bespoke_formulas ...`, index, trigger, owner RLS, REVOKE/GRANT grants).
2. Update `supabase/dashboard-bootstrap.sql`:
   - Current `profiles` table definition (`supabase/dashboard-bootstrap.sql#L315-L324`):
     ```sql
     CREATE TABLE IF NOT EXISTS public.profiles (
       id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
       email TEXT NOT NULL,
       full_name TEXT,
       role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('superadmin', 'admin', 'customer')),
       is_active BOOLEAN NOT NULL DEFAULT true,
       must_change_password BOOLEAN NOT NULL DEFAULT false,
       created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
       updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
     );
     ```
   - Add `phone TEXT`, `default_shipping_address TEXT`, `default_shipping_notes TEXT` to `public.profiles`, append `CREATE TABLE IF NOT EXISTS public.customer_bespoke_formulas ...` + index + trigger right after `profiles` (`L335`), enable RLS + add owner policy around `L605`, and sync `REVOKE ALL ... FROM anon` (`L654-L669`), `REVOKE ALL ... FROM authenticated` (`L671`), `GRANT SELECT, INSERT, UPDATE, DELETE ON public.customer_bespoke_formulas TO authenticated` (`L689+`), and `GRANT ALL ... TO service_role`.

### Step 2 — Modular SSOT Types (`src/types/account.ts`, `users.ts`, `index.ts`)
1. Create `src/types/account.ts` with `CustomerShippingDefaults`, `UpdateOwnProfileInput`, `UpdateOwnProfileResult`, `SavedBespokeFormulaRecord`, `SignUpInput`, `SignUpResult` (Spec §2.1).
2. Extend `AuthenticatedActor` & `UserProfile` in `src/types/users.ts`:
   - Current code (`src/types/users.ts#L37-L44`):
     ```ts
     export interface AuthenticatedActor {
       id: string;
       email: string;
       fullName: string | null;
       role: UserRole;
       isActive: boolean;
       mustChangePassword: boolean;
     }
     ```
   - Add optional `phone?: string | null; defaultShippingAddress?: string | null; defaultShippingNotes?: string | null;` on both `UserProfile` & `AuthenticatedActor`.
3. Re-export `src/types/account.ts` cleanly at the bottom of `src/types/index.ts` (`#L226`), preserving `<= 235` LOC (`226 -> ~228`).

### Step 3 — Validation, Formula Health Evaluator & Persistence
1. Create `src/lib/account-validation.ts`:
   - Export `MAX_SAVED_BESPOKE_FORMULAS = 20`.
   - Validate `UpdateOwnProfileInput` (`fullName` `2..80` chars, optional `phone` `8..25` digits/`+`/spaces/hyphens, `shippingAddress` empty or `10..300` chars, `shippingNotes` `<= 200` chars), `formulaName` (`2..80` chars), and reuse/mirror `containsEmoji()` from `store-settings-validation.ts` (`architecture-system-invariants.md` §2.6).
2. Create `src/lib/account-formulas.ts`:
   - Implement `evaluateSavedFormulaHealth(record, activeNotes, vessels)` calling `calculateBespokePrice()` from `src/lib/bespoke.ts`, verifying vessel availability (`vessels.find(v => v.id === record.vesselId && v.isAvailable !== false)`), checking every top/heart/base note exists cleanly in `activeNotes` (`isBespokeActive !== false`), and returning `{ status, missingNotes, pricing }`.
3. Create `src/lib/account-data.ts` (dual Supabase + offline memory stores for unit tests & missing-table `42P01`/`PGRST205` resilience):
   - `fetchCustomerFormulas(userId)`: selects from `customer_bespoke_formulas` via cookie-backed `createServerSupabaseClient()` ordered by `updated_at DESC`.
   - `saveCustomerFormulaInDb` (enforces count `< 20` before insert), `renameCustomerFormulaInDb`, `deleteCustomerFormulaInDb`.
   - `updateOwnProfileInDb(userId, input)`: checks `updateOwnProfile` validation then executes **strictly whitelisted** `createAdminClient().from('profiles').update({ full_name, phone, default_shipping_address, default_shipping_notes, updated_at }).eq('id', userId)` (`role`, `is_active`, `must_change_password` omitted permanently). Also updates `memoryUsersStore` when offline.
4. Update `src/lib/users-data.ts`:
   - Current select (`src/lib/users-data.ts#L144-L148`):
     ```ts
     const { data: profile, error: profErr } = await supabaseAdmin
       .from('profiles')
       .select('id, email, full_name, role, is_active, must_change_password')
       .eq('id', data.user.id)
       .maybeSingle();
     ```
   - Select `phone, default_shipping_address, default_shipping_notes` (handling pre-migration fallback gracefully if columns are missing yet), populate `AuthenticatedActor`, and expose `registerOfflineCustomer()` + `confirmOfflineCustomer()` helpers cleanly.

### Step 4 — Auth Sign-Up (`Confirm email ON`), `/auth/callback` & Offline Fallback Fix
1. Update `src/actions/auth.ts`:
   - Current offline login role fallback (`src/actions/auth.ts#L85-L92`):
     ```ts
     const normalizedEmail = normalizeUserEmail(email);
     const matchedProfile = findMemoryUserByEmail(normalizedEmail);
     if (matchedProfile) {
       if (!matchedProfile.isActive) return { success: false, error: 'This account has been deactivated. Contact a superadmin.' };
       if (!verifyMemoryUserPassword(normalizedEmail, password)) return { success: false, error: 'Invalid email or password.' };
     }

     const offlineRole: UserRole = matchedProfile ? matchedProfile.role : 'superadmin';
     ```
   - Change `'superadmin'` fallback on unknown offline email to `'customer'` (require seeded staff email `superadmin@fgrparfums.com` or `admin@fgrparfums.com` for offline staff login) and block unconfirmed offline customer accounts until confirmed.
   - Add `signUpAction(input)` (`supabase.auth.signUp({ email, password, options: { data: { full_name }, emailRedirectTo: '${origin}/auth/callback?type=signup&next=${target}' } })`) and `resendVerificationAction(email)` (`supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo } })`).
2. Update `src/app/auth/callback/route.ts`:
   - Current defaults (`src/app/auth/callback/route.ts#L22-L24,L59-L66,L86`):
     ```ts
     const type = searchParams.get('type') as EmailOtpType | null;
     const safeNext = sanitizeRedirectPath(searchParams.get('next')) ?? '/reset-password';
     ...
     if (code) {
       const { data, error } = await supabase.auth.exchangeCodeForSession(code);
       if (!error && data.user) verifiedUser = data.user;
     } else if (tokenHash && type === 'recovery') {
       const { data, error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
       if (!error && data.user) verifiedUser = data.user;
     }
     ...
     return buildRedirect(safeNext, true);
     ```
   - Branch cleanly: `const isRecovery = type === 'recovery' || (!type && safeNextParam === '/reset-password');`.
   - Accept `tokenHash` for `'recovery'`, `'signup'`, `'email'`, and `'magiclink'` (and support offline confirmation token when `!isSupabaseConfigured()`).
   - For verified `signup`/`email`: redirect to `sanitizeRedirectPath(searchParams.get('next')) ?? '/account'` (clearing `fgr_recovery_flow`: `buildRedirect(target, false)`); keep `recovery` setting `fgr_recovery_flow = '1'` -> `/reset-password`; on failure during `signup`, redirect to `/login?verify=error`.

---

## 4. Exact Change Instructions (Steps 5–7)

### Step 5 — Modular `/login`, Auth Sync Bug Fix & `/admin` Header (`Option A`)
1. Modularize `src/lib/i18n/auth.ts` (`197` LOC) into `auth-types.ts` + `auth-portal.ts` + compact `auth.ts`, adding EN/ID copy for Sign Up (`fullName`, `confirmPassword`, confirmation notices, Resend button), `/account` Profile & Bespoke Library, Bespoke Save CTA, and Admin `Account ▾` menu.
2. Refactor `src/components/auth/LoginForm.tsx` (`221 -> ~145` LOC):
   - Extract `<SignUpFormPanel />` (`'signup'` mode) and `<ForgotPasswordPanel />` (`'forgot'` mode).
   - Add pill toggle `Sign In | Create Account` (default from `?mode=signup` passed via `src/app/(storefront)/login/page.tsx#L13-L35`).
3. Fix server Sign-Out auth desync:
   - Current buggy init (`src/lib/use-backoffice-auth.ts#L50-L55`):
     ```ts
     function ensureInitialized() {
       if (initialized || typeof window === 'undefined') return;
       initialized = true;
       window.addEventListener('fgr-auth-changed', checkAuthState);
       checkAuthState();
     }
     ```
   - Current premature dispatch (`src/components/admin/AdminHeaderControls.tsx#L52-L62`):
     ```tsx
     <form action={() => logoutAction('admin')}>
       <button
         type="submit"
         onClick={() => {
           if (typeof window !== 'undefined') window.dispatchEvent(new Event('fgr-auth-changed'));
         }}
     ```
   - Fix BOTH: (a) trigger `useIsBackofficeUser()` re-check on `usePathname()` updates (calling `checkAuthState()` when route transitions to `/login`, `/account`, or `/`, clearing `memoryIsBackoffice` immediately when session is gone); (b) execute `logoutAction('admin' | 'account')` inside an async transition / client `supabase.auth.signOut().catch(() => {})` before server logout or dispatch `'fgr-auth-changed'` cleanly after sign-out resolves.
4. Deliver **`Option A` Single-Row Admin Header (`AdminHeaderControls.tsx`, `AdminAccountMenu.tsx`, `src/app/admin/layout.tsx`)**:
   - Update `src/app/admin/layout.tsx#L18` from `flex-wrap` to single-row `flex items-center justify-between gap-2 sm:gap-4` across mobile and desktop (`AdminHeaderBadge` remains `hidden sm:inline-block`).
   - Refactor [AdminHeaderControls.tsx](../../../src/components/admin/AdminHeaderControls.tsx) to keep `LanguageSwitcher | ThemeSwitcher`, `hidden md:inline-block` `View Public Store ↗`, and new `<AdminAccountMenu />` (`~145` LOC): interactive **`Account ▾`** dropdown with `My Account (/account)`, `Change Password` (opening `<ChangePasswordModal />`), `md:hidden` `View Public Store ↗`, and `Sign Out` (handling Escape & outside pointerdown cleanly).

### Step 6 — `/account` Portal, `/bespoke` Save Button & Checkout Prefill
1. Create `src/actions/account.ts`:
   - `updateOwnProfileAction(input)` (`resolveAuthenticatedActor()` -> `updateOwnProfileInDb`), `getSignedInRecipientDefaultsAction()` (returns `CustomerShippingDefaults | null`), `saveCustomerFormulaAction(input)`, `renameCustomerFormulaAction(id, name)`, `deleteCustomerFormulaAction(id)`.
2. Upgrade `src/app/(storefront)/account/page.tsx` (`32 -> ~42` LOC) to load `resolveAuthenticatedActor()`, `fetchCustomerFormulas(actor.id)`, `getCachedPublicNotesWithUsage()`, and `getCachedBespokeVessels()`, and refactor `AccountDashboardClient.tsx` to compose:
   - `<AccountProfileForm initialProfile={actor} />` (`fullName`, optional `phone`, `defaultShippingAddress`, `defaultShippingNotes`)
   - `<AccountSavedFormulasList formulas={formulas} activeNotes={activeNotes} vessels={vessels} recipient={...} />` (renders health/price badge via `evaluateSavedFormulaHealth`, **Edit in Studio** writing `BESPOKE_DRAFT_STORAGE_KEY` + routing to `/bespoke`, **Order via WhatsApp** using `useStoreConfig()`, inline **Rename**, & **Delete**)
   - Existing `<ChangePasswordForm />`.
3. Add `/bespoke` Stage 4 Save trigger cleanly (`<= 250` LOC preserved):
   - Create `src/components/bespoke/SaveBespokeFormulaButton.tsx` (`~140` LOC): reads client auth hint; if guest -> `<Link href="/login?mode=signup&next=/bespoke">`; if signed in -> inline name popover calling `saveCustomerFormulaAction`.
   - Mount `<SaveBespokeFormulaButton formula={formula} />` cleanly inside [ReviewStep.tsx](../../../src/components/bespoke/ReviewStep.tsx#L204-L236) (`240 -> ~243` LOC).
4. Add `src/components/common/useAccountRecipientPrefill.ts` (`~65` LOC) + pure `hydrateEmptyRecipientFields(defaults)` helper in `recipient-store.ts` (`<= 215` LOC) invoked client-side inside `DirectOrderModal`, `CartSummaryCard`, and `BespokeCoordinator` **only when a client session exists and local session fields are empty** (`0` calls for guests, zero impact on static `ADR-0051` caching).

### Step 7 — Verification Suite & Docs Sync
1. Run `tests/account-portal.test.ts`, extend `tests/auth-flow.test.ts` (offline `'customer'` default, `/auth/callback` signup vs recovery routing), and extend `tests/i18n.test.ts`.
2. Run `npm run drift:check && npm test && npm run build:check` verifying all `src/` files `<= 250` LOC and `/` + `/bespoke` + `/cart` remain `○` Static / cached.
3. Update `docs/SESSION_STATE.md` and `CHANGELOG.md`, noting manual SQL `20261203000001` & Supabase **Confirm Signup** template (`{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=signup`) + SMTP configuration.

---

## 5. Acceptance Criteria Checklist
- [ ] Self-service Sign Up creates `'customer'` accounts cleanly (`Confirm email ON`) via `/login` -> `/auth/callback` -> `/account`.
- [ ] Unknown offline emails resolve cleanly to `'customer'` rather than `'superadmin'`.
- [ ] Signed-in users can edit `fullName`, optional `phone`, `defaultShippingAddress`, & `defaultShippingNotes` on `/account` without `role`/`is_active` write access.
- [ ] `/bespoke` Stage 4 saves named formulas (`<= 20`) cleanly; guests preserve formula across `/login?mode=signup&next=/bespoke`.
- [ ] `/account` recomputes live formula totals & flags archived notes/unavailable glass vessels cleanly before WA reorder.
- [ ] Blank checkout recipient fields prefill from signed-in `/account` profile without breaking static caching for anonymous visitors.
- [ ] Server `Sign Out` clears `ADMIN ↗` immediately cleanly, and `/admin` top utility bar renders **1 single row (`Account ▾`)** on `375px` mobile and desktop.
- [ ] `npm run drift:check`, `npm test`, and `npm run build:check` pass with `0` errors.



