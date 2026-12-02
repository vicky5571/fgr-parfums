# Specification: Self-Service Customer Sign-Up, Account Profile & Bespoke Archive (`/login`, `/account`, & `/admin` Header Consolidation)

- **Date:** 2026-12-03
- **Status:** Draft (`Checkpoint 2` Approved — Pending Checkpoint 3 & Plan)
- **ADR:** [ADR-0060](../../adr/0060-customer-signup-account-profile-and-bespoke-archive.md)
- **Specs Directory:** [README.md](README.md)

---

## 1. Executive Summary, Scope & SQL Schema

### 1.1 Executive Summary
Upgrade FGR Parfums authentication, `/account`, `/bespoke` integration, and `/admin` top header (`ADR-0060`) in one cohesive release:
1. Enable **self-service Customer Sign-Up** (`Confirm email ON`) via `'signup'` mode on `/login`, fixing `/auth/callback` for signup email confirmations and fixing the offline mock unknown-email `'superadmin'` fallback.
2. Transform `/account` from a read-only password screen into a **Collector Portal** supporting editable **Contact & Default Shipping** (`fullName`, optional `phone`, `defaultShippingAddress`, `defaultShippingNotes`) that auto-prefills blank storefront checkout forms, plus a cross-device **Saved Bespoke Formula Library** (`customer_bespoke_formulas`) with live price/stock recomputation, Load in Studio (`sessionStorage` seed -> `/bespoke`), Rename, Delete, and direct WhatsApp reorder.
3. Fix the stale `ADMIN ↗` nav badge on server `Sign Out` and replace the 3-row wrapping mobile strip in [AdminHeaderControls.tsx](../../../src/components/admin/AdminHeaderControls.tsx) with a clean single-row **`Account ▾`** dropdown (`Option A`).

### 1.2 In Scope
- **Schema & RLS (`supabase/migrations/20261203000001_customer_profile_and_bespoke_formulas.sql` + `dashboard-bootstrap.sql` & `seed.sql`):**
  - Extend `public.profiles` with `phone TEXT`, `default_shipping_address TEXT`, `default_shipping_notes TEXT`. Keep client `UPDATE` on `public.profiles` revoked (`service_role` column-whitelisted updates only).
  - Add `public.customer_bespoke_formulas` (`id UUID PRIMARY KEY DEFAULT gen_random_uuid()`, `user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE`, `formula_name TEXT NOT NULL`, `vessel_id SMALLINT NOT NULL REFERENCES public.bespoke_vessels(id)`, `concentration`, `top_notes TEXT[]`, `heart_notes TEXT[]`, `base_notes TEXT[]`, `accord_profile`, `ratios JSONB`, `box_packaging`, `created_at`, `updated_at`), indexed on `(user_id, updated_at DESC)`, trigger `trg_customer_bespoke_formulas_updated_at`, and owner-only RLS (`(SELECT auth.uid()) = user_id`).
- **Modular Types (`src/types/account.ts`, `src/types/users.ts`, `src/types/index.ts`):** Keeping every module `<= 250` LOC.
- **Self-Service Auth & Recovery Fixes (`src/actions/auth.ts`, `src/app/auth/callback/route.ts`, `src/components/auth/*`):** `signUpAction`, `resendVerificationAction`, offline customer memory registry, `type=signup|email|magiclink` callback routing, modularized `<SignUpFormPanel />` + `<ForgotPasswordPanel />` keeping `LoginForm.tsx <= 200` LOC.
- **Profile CRUD, Recipient Prefill & Formula Archive (`src/lib/account-{validation,data,formulas}.ts`, `src/actions/account.ts`, `/account`, `/bespoke`):** `updateOwnProfileAction`, `saveCustomerFormulaAction`, `renameCustomerFormulaAction`, `deleteCustomerFormulaAction`, client-side recipient prefill hook (`useAccountRecipientPrefill`), `<SaveBespokeFormulaButton />` inside `ReviewStep`, and `/account` Load/Reorder/Rename/Delete cards.
- **Header Auth Sync & Admin Header (`Option A`):** Centralized browser auth store (`src/lib/use-browser-auth.ts` or unified `use-backoffice-auth.ts` + `AccountNavButton.tsx`) synced cleanly on server `Sign Out` + `pathname` navigation, plus `<AdminAccountMenu />` dropdown in [AdminHeaderControls.tsx](../../../src/components/admin/AdminHeaderControls.tsx).

### 1.3 Explicit Non-Goals
- **No server-side Shopping Cart** (`localStorage` in `ADR-0008` preserved).
- **No Wishlist / Multiple Shipping Addresses / Order History DB** (WhatsApp CS checkout remains unchanged).
- **No automatic EN/ID translation** of customer-typed names, notes, or bespoke formula titles.

### 1.4 SQL Schema (`supabase/migrations/20261203000001_customer_profile_and_bespoke_formulas.sql`)
```sql
-- Collector profile shipping defaults + saved bespoke formulas library (ADR-0060)
BEGIN;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS default_shipping_address TEXT,
  ADD COLUMN IF NOT EXISTS default_shipping_notes TEXT;

CREATE TABLE IF NOT EXISTS public.customer_bespoke_formulas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  formula_name TEXT NOT NULL CHECK (char_length(btrim(formula_name)) BETWEEN 1 AND 80),
  vessel_id SMALLINT NOT NULL REFERENCES public.bespoke_vessels(id) ON DELETE RESTRICT,
  concentration TEXT NOT NULL CHECK (concentration IN ('EAU_DE_PARFUM', 'EXTRAIT_DE_PARFUM')),
  top_notes TEXT[] NOT NULL DEFAULT '{}'::TEXT[] CHECK (cardinality(top_notes) >= 1),
  heart_notes TEXT[] NOT NULL DEFAULT '{}'::TEXT[] CHECK (cardinality(heart_notes) >= 1),
  base_notes TEXT[] NOT NULL DEFAULT '{}'::TEXT[] CHECK (cardinality(base_notes) >= 1),
  accord_profile TEXT NOT NULL CHECK (accord_profile IN ('FRESH_FORWARD', 'BALANCED_HARMONY', 'DEEP_RESINOUS')),
  ratios JSONB NOT NULL,
  box_packaging TEXT NOT NULL DEFAULT 'RIGID_COFFRET' CHECK (box_packaging IN ('RIGID_COFFRET', 'MAHOGANY_WOOD')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_customer_bespoke_formulas_user_updated
  ON public.customer_bespoke_formulas(user_id, updated_at DESC);

DROP TRIGGER IF EXISTS trg_customer_bespoke_formulas_updated_at ON public.customer_bespoke_formulas;
CREATE TRIGGER trg_customer_bespoke_formulas_updated_at
  BEFORE UPDATE ON public.customer_bespoke_formulas
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.customer_bespoke_formulas ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own saved bespoke formulas" ON public.customer_bespoke_formulas;
CREATE POLICY "Users manage own saved bespoke formulas"
  ON public.customer_bespoke_formulas
  FOR ALL
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

REVOKE ALL ON TABLE public.customer_bespoke_formulas FROM anon;
REVOKE ALL ON TABLE public.customer_bespoke_formulas FROM authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.customer_bespoke_formulas TO authenticated;
GRANT ALL ON TABLE public.customer_bespoke_formulas TO service_role;

COMMIT;
```

---

## 2. SSOT Types, Validation, Auth State Machines & Business Rules

### 2.1 SSOT Contracts (`src/types/account.ts`, `src/types/users.ts`, & `src/types/index.ts`)
Extend `AuthenticatedActor` / `UserProfile` in `src/types/users.ts` (`<= 95` LOC) with optional contact/shipping fields, define customer portal contracts inside `src/types/account.ts` (`<= 65` LOC), and re-export cleanly from `src/types/index.ts` (`<= 235` LOC):

```ts
export interface CustomerShippingDefaults {
  fullName: string;
  phone: string;
  shippingAddress: string;
  shippingNotes: string;
}

export interface UpdateOwnProfileInput {
  fullName: string;
  phone?: string;
  shippingAddress?: string;
  shippingNotes?: string;
}

export interface UpdateOwnProfileResult {
  success: boolean;
  data?: CustomerShippingDefaults;
  error?: string;
}

export interface SavedBespokeFormulaRecord {
  id: string;
  userId: string;
  formulaName: string;
  vesselId: BespokeVesselId;
  vesselSize: number;
  concentration: BespokeConcentration;
  topNotes: string[];
  heartNotes: string[];
  baseNotes: string[];
  accordProfile: BespokeAccordProfile;
  ratios: BespokeRatios;
  boxPackaging: BespokePackaging;
  createdAt: string;
  updatedAt: string;
}

export interface SignUpInput {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  nextPath?: string | null;
}

export interface SignUpResult {
  success: boolean;
  requiresEmailConfirmation?: boolean;
  error?: string;
}
```

### 2.2 Auth, Email Confirmation & `/auth/callback` State Machine

| Flow / State | Action / Trigger | Validation & Backend Transition | Target Redirect / UI Output |
| :--- | :--- | :--- | :--- |
| **Customer Sign-Up (`Confirm email ON`)** | User submits `<SignUpFormPanel />` | Validate `fullName` (`2..80` chars, no emoji), `email` (`validateEmail`), `password === confirmPassword` (`>= 8` chars). Supabase calls `supabase.auth.signUp({ email, password, options: { data: { full_name }, emailRedirectTo: '${origin}/auth/callback?type=signup&next=${safeNext || "/account"}' } })`. Offline fallback stores new `'customer'` user + temporary unconfirmed flag + printable confirmation link token (`/auth/callback?offline_confirm=...`). | Neutral confirmation panel: *"Verification email sent — check your inbox (or sign in if already registered)"* + **Resend verification link** button (`resendVerificationAction`). |
| **Email Confirmation Callback** | User opens link `/auth/callback?code=...&type=signup&next=...` OR `?token_hash=...&type=signup` | Verify via `exchangeCodeForSession(code)` OR `verifyOtp({ token_hash, type })` (`recovery`, `signup`, `email`, `magiclink`). Guard banned / `is_active === false`. Ensure `public.profiles` row exists (`role = 'customer'` default if absent). | **If `type === 'recovery'`:** sets `fgr_recovery_flow = '1'`, redirects to `/reset-password`. **If `type !== 'recovery'` (signup/confirm):** clears `fgr_recovery_flow`, sets session cookies, redirects safely via `resolvePostLoginRedirect(role, nextPath)` -> `/account` (or `/bespoke`). |
| **Offline Login Guard Fix** | Unknown email submitted in mock mode (`!isSupabaseConfigured()`) | **Fix:** Change `offlineRole` default at `src/actions/auth.ts#L92` from `'superadmin'` to `'customer'` (require seeded staff email e.g. `admin@fgrparfums.com` / `superadmin@fgrparfums.com` for staff access in offline mode). | Customer signs in cleanly to `/account`, never accidental `'superadmin'`. |
| **Server Sign-Out Auth Sync Fix** | Staff clicks `Sign Out` inside `/admin` or customer on `/account` | **Fix:** Do NOT fire `fgr-auth-changed` *before* server `logoutAction()` completes (`AdminHeaderControls.tsx#L56`); wrap sign-out submit/client transition OR force auth store revalidation on route navigation (`pathname` effect in `use-backoffice-auth.ts`) + post-logout hard/client cookie & `supabase.auth.getSession()` re-sync so `ADMIN ↗` clears synchronously on `/login`. | Navbar immediately reflects guest state (`SIGN IN` pill only; zero ghost `ADMIN ↗`). |

### 2.3 Validation Rules (`src/lib/account-validation.ts`) & Capacity Guard
- **`MAX_SAVED_BESPOKE_FORMULAS = 20`** per `user_id` (enforced inside `saveCustomerFormulaAction` before insert).
- **Profile Field Bounds (zero-emoji enforced):**
  - `fullName`: `2..80` chars (syncs cleanly to `RecipientDetails.customerName` max `80`).
  - `phone`: optional `""` or valid phone string (`8..25` chars allowing `+`, digits, spaces, hyphens; rejects letters/emoji).
  - `shippingAddress`: optional `""` or `10..300` chars when populated (`<= 300` matching `RECIPIENT_STORAGE_KEY` ceiling in `recipient-store.ts`).
  - `shippingNotes`: optional `0..200` chars (matching `recipient-store.ts` limit).
- **Saved Formula Name Bounds:** `2..80` chars, zero emoji, trimmed.
- **Live Integrity Evaluation (`evaluateSavedFormulaHealth` pure helper):**
  - Given saved record + live `activeNotes` + live `vessels`, checks whether the saved `vesselId` is still `isAvailable`, whether each saved top/heart/base note is still present & `isBespokeActive !== false`, and calls `calculateBespokePrice(formula, notesCatalog, vessels)` to return `{ status: 'ready' | 'vessel_unavailable' | 'notes_archived', currentTotal: number, missingNotes: string[] }`.
  - If status is `'vessel_unavailable'` or `'notes_archived'`, `/account` disables instant WhatsApp Re-Order with a subtle warning badge, while **Load in Bespoke Studio** safely sanitizes and repairs the draft inside `/bespoke` (`sanitizeBespokeDraft()`).

---

## 3. UI Architecture, Data Hydration & `/admin` Header (`Option A`)

### 3.1 Storefront Login / Register (`/login` — Modular `< 250 LOC`)
- Refactore [LoginForm.tsx](../../../src/components/auth/LoginForm.tsx) (`221 -> ~145` LOC) into a sleek 2-tab pill card (**Sign In** | **Create Account**, with `'forgot'` modal/view accessible from Sign In):
  - Accepts `?mode=signup` (`src/app/(storefront)/login/page.tsx`) to open `'signup'` directly when collectors click *"Save Formula → Sign Up"* from `/bespoke`.
  - Extracts `<SignUpFormPanel />` (`~150` LOC) and `<ForgotPasswordPanel />` (`~90` LOC).
  - Keeps `<AdminNavButton />` and `<AccountNavButton />` synchronized cleanly via unified browser auth subscription (listening on `pathname`, `supabase.auth.onAuthStateChange`, `fgr-auth-changed`, and calling `getSession()` on navigation transitions).

### 3.2 Collector `/account` Dashboard (`<= 250 LOC` Modules)
- Enhance [src/app/(storefront)/account/page.tsx](../../../src/app/(storefront)/account/page.tsx) to load in parallel cleanly inside `<Suspense>`:
  - `actor = await resolveAuthenticatedActor()` (returning extended `phone`, `defaultShippingAddress`, `defaultShippingNotes`)
  - `[formulas, activeNotes, vessels] = await Promise.all([fetchCustomerFormulas(actor.id), getCachedPublicNotesWithUsage(), getCachedBespokeVessels()])`
- Modularize `/account` into clean panels consumed by `AccountDashboardClient.tsx` (`~115` LOC):
  1. **`AccountProfileForm.tsx` (`~160` LOC):** Editable `Full Name`, optional `Phone / WhatsApp Number`, `Default Shipping Address`, and `Default Notes`, wired to `updateOwnProfileAction` (`service_role` column-whitelisted write + triggers client `'fgr-profile-updated'` event). Includes clear note: *"Auto-prefills blank shipping fields on `/cart`, product orders, and `/bespoke`."*
  2. **`AccountSavedFormulasList.tsx` (`~210` LOC):** Renders each saved Bespoke blend (`0..20`) with formula title, bottle format + concentration, Top/Heart/Base note pills, live computed Rupiah price, status badge (`Ready` vs warning when a note/vessel is unavailable), and actions:
     - **Edit in Bespoke Studio:** writes sanitized `BespokeState` (step `4`, loaded formula) into `BESPOKE_DRAFT_STORAGE_KEY` (`localStorage`/`sessionStorage` handled seamlessly on `/account` click) OR passes `?saved=<id>` and navigates cleanly to `/bespoke`.
     - **Order via WhatsApp (when healthy):** uses `useStoreConfig()` (`ADR-0059`) + buyer defaults from `actor` via native `<a href={generateBespokeOrderUrl(...)} target="_blank">` (never blocked in WebViews per `ADR-0027`), requiring Name & Address to be present (or prompting quick scroll to Profile form).
     - **Rename** (inline edit) and **Delete** (confirmation toggle).
  3. **`ChangePasswordForm.tsx`:** Retained cleanly below in Security card (`138` LOC untouched).

### 3.3 `/bespoke` Save CTA & Client Checkout Prefill (`Static Caching Preserved`)
- **`SaveBespokeFormulaButton.tsx` (`~140` LOC):** Rendered as a single compact secondary trigger inside `ReviewStep.tsx` (`240 -> ~244` LOC, strictly `< 250` LOC).
  - Unauthenticated click -> links/pushes to `/login?mode=signup&next=/bespoke` (draft stays safe in `sessionStorage` per `BESPOKE_DRAFT_STORAGE_KEY`).
  - Authenticated click -> opens compact inline popover/modal prompting for Formula Name (`<= 80` chars) and invokes `saveCustomerFormulaAction`, showing instant success badge (`Saved to Account ↗`) linking to `/account`.
- **`useAccountRecipientPrefill.ts` (`~65` LOC) & `recipient-store.ts` (`202` LOC untouched/clean helper `hydrateEmptyRecipientFields`):**
  - Mounted client-side once inside `(storefront)` checkout containers (or inside `<RecipientDetailsForm />` cleanly when `sessionStorage` fields `customerName` and `shippingAddress` are still empty): fetches `/api/account/recipient-defaults` OR lightweight Server Action `getSignedInRecipientDefaultsAction()` ONLY if an active browser session exists (`isSignedInClientHint()` checking Supabase session / cookie cleanly — **0 requests for anonymous shoppers!**), pre-filling `customerName`, `shippingAddress`, and `notes` strictly into blank fields (`never` clobbering manual user input!).

### 3.4 `/admin` Header Utility Consolidation (`Option A` — `AdminHeaderControls.tsx` & `AdminAccountMenu.tsx`)
- Replace `<ChangePasswordModal>` inline trigger + standalone `<SignOut>` button in [AdminHeaderControls.tsx](../../../src/components/admin/AdminHeaderControls.tsx) (`~55` LOC) with:
  - Left side of strip: `LanguageSwitcher | ThemeSwitcher`
  - Desktop-only link (`hidden md:inline-block`): `View Public Store ↗`
  - **`<AdminAccountMenu />` (`~145` LOC):** Interactive pill button **`Account ▾`** containing:
    - Role & email header (`Superadmin` / `Admin`)
    - `<Link href="/account">My Account &rarr;</Link>`
    - `<button onClick={() => setPwModalOpen(true)}>Change Password</button>`
    - Mobile-only `<Link href="/" target="_blank">View Public Store &#8599;</Link>` (`md:hidden`)
    - `Sign Out` button (`handleAdminSignOut`: invokes `logoutAction('admin')` via transition cleanly clearing auth state without premature `'fgr-auth-changed'` race!)
  - Closes on Escape and outside pointerdown cleanly (`role="menu"` / `aria-expanded` WCAG accessible, semantic theme tokens per `ADR-0036`).
- Update [src/app/admin/layout.tsx](../../../src/app/admin/layout.tsx#L18) flex container (`flex-nowrap` single-row across all viewport widths cleanly!).
- Split `src/lib/i18n/auth.ts` (`197` LOC) into modular `auth-types.ts` + `auth-portal.ts` + compact aggregator `auth.ts` (`<= 220` LOC per file).

---

## 4. Failure & Recovery Modes, Acceptance Criteria & Verification

### 4.1 Failure & Recovery Modes

| Failure Scenario | System Behavior | Operator / User Recovery |
| :--- | :--- | :--- |
| **`Confirm email` clicked in different mobile browser (`PKCE` code error)** | `/auth/callback` supports `token_hash` verification cleanly; if Supabase template still emits single-browser `code`, redirects cleanly to `/login?verify=error`. | Configure Supabase **Confirm Signup** email template with `?token_hash={{ .TokenHash }}&type=signup`, or user triggers **Resend verification link**. |
| **Customer edits form tries to escalate `role` or `is_active`** | Server Action strictly reads authenticated `user.id` and updates only `{ full_name, phone, default_shipping_address, default_shipping_notes }` (`UPDATE` revoked on RLS for `authenticated`). | Privilege unchanged; request logs no error unless invalid input. |
| **Saved Bespoke formula uses archived fragrance note or out-of-stock vessel** | `/account` flags warning badge, disables direct WhatsApp reorder, and `"Edit in Studio"` seeds `/bespoke` where `sanitizeBespokeDraft()` safely drops invalid items and selects available vessel. | Collector adjusts blend in `/bespoke` and saves/orders cleanly. |
| **User hits 20 saved formula cap** | `saveCustomerFormulaAction` rejects 21st save with explicit notice before DB insert. | Delete an older saved blend in `/account` and re-save. |
| **`supabase/migrations/20261203000001` not yet applied (`42P01`/`PGRST205`)** | Missing-column/table loader returns empty saved formulas (`fromFallback`) & preserves login/change-password without 500 crash. | Execute `20261203000001_customer_profile_and_bespoke_formulas.sql` in Supabase SQL Editor. |

### 4.2 Acceptance Criteria & Verification Checklist
- [ ] Collectors can Sign Up on `/login`, receive confirmation email flow cleanly via `/auth/callback`, land in `/account`, and never receive `'superadmin'` fallback on offline mock logins.
- [ ] Collectors & Staff can edit `fullName`, optional `phone`, `defaultShippingAddress`, and `defaultShippingNotes` on `/account` without affecting `role` / `is_active`.
- [ ] Authenticated buyers automatically prefill empty checkout fields across `/products/[slug]`, `/cart`, and `/bespoke`; guest checkout stays 100% frictionless and `/`, `/catalog`, `/bespoke` remain statically cacheable (`ADR-0051`).
- [ ] Collectors can save (up to 20), inspect live prices/stock warnings for, load back into `/bespoke`, rename, delete, and reorder Bespoke formulas from `/account`.
- [ ] Server `Sign Out` clears `ADMIN ↗` cleanly on `/login` (`SIGN IN` only), and `/admin` top header renders cleanly on **1 single row** (`Account ▾` dropdown) across `375px` mobile and `1024px+` desktop.
- [ ] `npm run drift:check` (`<= 250` LOC across all `src/` files), `npm test`, and `npm run build:check` exit `0`.



