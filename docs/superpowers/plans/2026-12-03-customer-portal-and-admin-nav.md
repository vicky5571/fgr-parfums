# Implementation Plan: Self-Service Customer Sign-Up, Account Profile & Bespoke Archive (`/login`, `/account`, & `/admin` Header)

- **Date:** 2026-12-03
- **Status:** Planned (`Checkpoint 3` Approved — Planning-Only Session)
- **ADR:** [ADR-0060](../../adr/0060-customer-signup-account-profile-and-bespoke-archive.md)
- **Spec:** [2026-12-03-customer-portal-and-admin-nav-design.md](../specs/2026-12-03-customer-portal-and-admin-nav-design.md)
- **Handover:** [handover-customer-portal-and-admin-nav.md](handover-customer-portal-and-admin-nav.md)
- **Plans Directory:** [README.md](README.md)

---

## 1. Execution Phases

### Phase 1: Database Migration, Bootstrap Sync & SSOT Types
- [ ] **1.1** Create `supabase/migrations/20261203000001_customer_profile_and_bespoke_formulas.sql` adding `phone`, `default_shipping_address`, `default_shipping_notes` to `public.profiles` and creating `public.customer_bespoke_formulas` (`user_id` FK `auth.users(id) ON DELETE CASCADE`, `vessel_id` FK `bespoke_vessels(id) ON DELETE RESTRICT`, trigger `trg_customer_bespoke_formulas_updated_at`, `(user_id, updated_at DESC)` index, and owner-only RLS).
- [ ] **1.2** Sync DDL, trigger, policies, and explicit grants (`REVOKE` on `anon`; `SELECT, INSERT, UPDATE, DELETE` on `customer_bespoke_formulas` to `authenticated`, keeping `UPDATE` on `profiles` revoked) into [supabase/dashboard-bootstrap.sql](../../../supabase/dashboard-bootstrap.sql).
- [ ] **1.3** Create `src/types/account.ts`, extend `AuthenticatedActor` / `UserProfile` in [src/types/users.ts](../../../src/types/users.ts), and re-export from [src/types/index.ts](../../../src/types/index.ts) (`<= 235` LOC).
- **Gate:** Confirm SQL matches spec constraints (`1..80` formula name, `vessel_id` FK, owner RLS) and `wc -l src/types/index.ts` `<= 250`.

### Phase 2: Pure Validation, Formula Integrity & Data Persistence (+ Tests)
- [ ] **2.1** Create `src/lib/account-validation.ts` (`MAX_SAVED_BESPOKE_FORMULAS = 20`, phone/address/notes/name validation, zero-emoji check, `normalizeSignUpInput()`).
- [ ] **2.2** Create `src/lib/account-formulas.ts` (`evaluateSavedFormulaHealth()` deriving live `calculateBespokePrice()` & detecting inactive/archived notes or unavailable vessels).
- [ ] **2.3** Create `src/lib/account-data.ts` (`fetchCustomerFormulas`, `saveCustomerFormulaInDb`, `renameCustomerFormulaInDb`, `deleteCustomerFormulaInDb`, `updateOwnProfileInDb` using `service_role` column whitelist + `42P01` / `PGRST205` fallback) and update `resolveAuthenticatedActor()` in [src/lib/users-data.ts](../../../src/lib/users-data.ts) (`<= 230` LOC) cleanly for extended profile fields + offline customer memory store.
- [ ] **2.4** Create `tests/account-portal.test.ts` testing validation, 20-formula cap checks, live health status (`ready`, `vessel_unavailable`, `notes_archived`), offline registration, and column whitelisting.
- **Gate:** `node --test tests/account-portal.test.ts tests/auth-flow.test.ts tests/bespoke.test.ts` passes cleanly.

### Phase 3: Sign-Up Flow, Callback Branches, Sync Fix & `/admin` Header (`Option A`)
- [ ] **3.1** Extend [src/lib/i18n/auth.ts](../../../src/lib/i18n/auth.ts) by extracting types & new sections into `auth-types.ts` + `auth-portal.ts` (`<= 220` LOC each, slim aggregator `auth.ts` `<= 130` LOC).
- [ ] **3.2** Update [src/actions/auth.ts](../../../src/actions/auth.ts) (`signUpAction`, `resendVerificationAction`, offline `'customer'` fallback fix at `L92`) and extend [src/app/auth/callback/route.ts](../../../src/app/auth/callback/route.ts) to branch cleanly between `recovery` (`/reset-password` + `fgr_recovery_flow`) and `signup`/`email` verification (`safeNext` / `/account`, clearing recovery cookie).
- [ ] **3.3** Modularize [LoginForm.tsx](../../../src/components/auth/LoginForm.tsx) (`221 -> ~145` LOC) extracting `<SignUpFormPanel />` + `<ForgotPasswordPanel />`, and pass initial `mode` + verification banner states from [src/app/(storefront)/login/page.tsx](../../../src/app/%28storefront%29/login/page.tsx).
- [ ] **3.4** Fix Sign-Out `ADMIN ↗` auth desync across [use-backoffice-auth.ts](../../../src/lib/use-backoffice-auth.ts), [AccountNavButton.tsx](../../../src/components/common/AccountNavButton.tsx), and [AdminHeaderControls.tsx](../../../src/components/admin/AdminHeaderControls.tsx), and implement **`Option A` single-row `Account ▾` dropdown** (`AdminAccountMenu.tsx` + [src/app/admin/layout.tsx](../../../src/app/admin/layout.tsx)).
- **Gate:** `npm run drift:check` + manual/unit check of `resolvePostLoginRedirect` and `/auth/callback` recovery vs signup branching pass cleanly.

### Phase 4: Collector `/account` Portal, `/bespoke` Save Button & Client Checkout Prefill
- [ ] **4.1** Create [src/actions/account.ts](../../../src/actions/account.ts) (`updateOwnProfileAction`, `getSignedInRecipientDefaultsAction`, `saveCustomerFormulaAction`, `renameCustomerFormulaAction`, `deleteCustomerFormulaAction`).
- [ ] **4.2** Upgrade [src/app/(storefront)/account/page.tsx](../../../src/app/%28storefront%29/account/page.tsx) to fetch saved formulas + `getCachedPublicNotesWithUsage()` + `getCachedBespokeVessels()`, and refactor `AccountDashboardClient.tsx` (`~115` LOC) mounting `<AccountProfileForm />` and `<AccountSavedFormulasList />`.
- [ ] **4.3** Create `src/components/bespoke/SaveBespokeFormulaButton.tsx` (`~140` LOC) and integrate into `ReviewStep.tsx` (`240 -> ~243` LOC); create `src/components/common/useAccountRecipientPrefill.ts` (`~65` LOC) hydrating empty checkout fields inside `DirectOrderModal`, `CartSummaryCard`, and `BespokeCoordinator` without adding any `cookies()` calls to static storefront routes (`ADR-0051`).
- **Gate:** Verify `/`, `/catalog`, `/bespoke`, `/cart` compile statically / cached (`npm run build:check` early gate).

### Phase 5: Regression Suite, Final Build & Governance Sync
- [ ] **5.1** Extend `tests/i18n.test.ts` and `tests/auth-flow.test.ts` for Sign-Up validation, callback verification routing, and new EN/ID dictionaries.
- [ ] **5.2** Execute full verification gates: `npm run drift:check && npm test && npm run build:check`.
- [ ] **5.3** Update [docs/SESSION_STATE.md](../../../docs/SESSION_STATE.md) and `CHANGELOG.md`, including exact manual Supabase Dashboard instructions (`20261203000001` migration + Confirm Signup `token_hash` email template & SMTP check).

---

## 2. File Manifest & LOC Targets

| File | Action | Purpose | Target LOC |
| :--- | :--- | :--- | :--- |
| `supabase/migrations/20261203000001_customer_profile_and_bespoke_formulas.sql` | Create | `profiles` columns + `customer_bespoke_formulas` DDL & RLS | ~65 |
| `supabase/dashboard-bootstrap.sql` | Modify | Keep bootstrap parity (`profiles`, `customer_bespoke_formulas`, grants) | Existing + ~55 |
| `src/types/account.ts`, `src/types/users.ts`, `src/types/index.ts` | Create / Modify | Customer portal contracts & SSOT re-exports | ~65 / ~85 / <= 235 |
| `src/lib/account-{validation,formulas,data}.ts` | Create | Bounds, live formula health, DB CRUD & `42P01` resilience | ~130 / ~110 / ~195 |
| `src/lib/users-data.ts` & `src/lib/auth-state.ts` | Modify | Extended `AuthenticatedActor` fields & offline signup helpers | <= 230 / <= 155 |
| `src/actions/auth.ts` & `src/actions/account.ts` | Modify / Create | Sign-up, resend verify, offline `'customer'` fix & portal CRUD | <= 235 / ~175 |
| `src/app/auth/callback/route.ts` & `src/app/(storefront)/login/page.tsx` | Modify | Dual `recovery` / `signup` callback & `?mode=signup` route | ~105 / ~60 |
| `src/components/auth/{LoginForm,SignUpFormPanel,ForgotPasswordPanel,AccountDashboardClient,AccountProfileForm,AccountSavedFormulasList}.tsx` | Modify / Create | Modular login tabs & collector portal panels | <= 210 each |
| `src/lib/use-backoffice-auth.ts`, `AccountNavButton.tsx`, `AdminHeaderControls.tsx`, `AdminAccountMenu.tsx`, `src/app/admin/layout.tsx` | Modify / Create | Sign-out sync fix & Option A single-row `Account ▾` dropdown | <= 150 each |
| `src/components/bespoke/SaveBespokeFormulaButton.tsx`, `ReviewStep.tsx`, `useAccountRecipientPrefill.ts`, `recipient-store.ts` | Create / Modify | Stage 4 save trigger & client prefill hook | <= 245 max |
| `src/lib/i18n/{auth,auth-types,auth-portal}.ts` | Modify / Create | Modular auth & collector portal EN/ID copy | <= 220 each |
| `tests/{account-portal,auth-flow,i18n}.test.ts` | Create / Modify | Portal validation, health checks, callback & i18n coverage | <= 240 each |

---

## 3. Risks & Mitigations

| Risk | Impact | Mitigation |
| :--- | :--- | :--- |
| Premature `'fgr-auth-changed'` event leaves `ADMIN ↗` beside `SIGN IN` | Broken navbar state on logout | Clear event dispatch before redirect; trigger session re-sync on `pathname` navigation & post-logout transition cleanly |
| `LoginForm.tsx` (`221` LOC) or `ReviewStep.tsx` (`240` LOC) crosses `250` LOC | Fails `npm run drift:check` | Extract `<SignUpFormPanel />`, `<ForgotPasswordPanel />`, and `<SaveBespokeFormulaButton />` into separate `< 160` LOC components |
| Mobile cross-browser email confirmation hits PKCE failure (`Confirm email ON`) | Collector verification fails | Support `token_hash` verification cleanly in `/auth/callback` & document Supabase Email Template `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=signup` |
| Saved formula references archived note or out-of-stock vessel | Stale price / invalid WA order | Recompute price dynamically with `evaluateSavedFormulaHealth()` and disable WA Re-Order with clear notice until updated in `/bespoke` |


