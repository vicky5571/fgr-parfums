# ADR-0060: Self-Service Customer Sign-Up, Account Profile & Bespoke Archive (`/login`, `/account`, & `/admin` Header Consolidation)

- **Status:** Accepted (`Checkpoint 1` Approved — Option 1 + Admin Header Option A Selected; Pending Spec & Implementation)
- **Date:** 2026-12-03
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0019, ADR-0025, ADR-0027, ADR-0036, ADR-0040, ADR-0041, ADR-0042, ADR-0043, ADR-0045, ADR-0046, ADR-0049, ADR-0051

---

## 1. Context & Business Problem

With `ADR-0043`, `ADR-0045`, and `ADR-0046`, FGR Parfums introduced a multi-role directory (`superadmin` / `admin` / `customer`), unified `/login`, `/account`, and email password recovery. However, public B2C storefront visitors encounter four functional and UX gaps:

1. **Missing Self-Service Sign-Up (`Confirm email ON` Required):** [LoginForm.tsx](../../src/components/auth/LoginForm.tsx) only supports `'signin'` and `'forgot'`. Walk-in shoppers clicking `SIGN IN` in the storefront header cannot register a `'customer'` account without manual `/admin/users` provisioning, and [auth/callback/route.ts](../../src/app/auth/callback/route.ts#L23,L63) currently defaults callbacks exclusively to `/reset-password` and `type === 'recovery'` instead of routing verified `signup` confirmations to `/account`. Also in offline fallback mode ([src/actions/auth.ts](../../src/actions/auth.ts#L92)), unknown emails resolve to `'superadmin'` rather than `'customer'`.
2. **Minimal Read-Only `/account` Portal:** [AccountDashboardClient.tsx](../../src/components/auth/AccountDashboardClient.tsx) displays only read-only Name/Email/Role alongside Password Change and Sign Out. Collectors cannot save or edit their contact details (`full_name`, optional `phone`), `default_shipping_address`, or `default_shipping_notes` to prefill retail/cart/bespoke WhatsApp checkouts (`recipient-store.ts`), nor can they save/reload custom formulas crafted in `/bespoke` (`ADR-0025`).
3. **Privilege & Security Boundary on `public.profiles`:** `authenticated` `UPDATE` is revoked on `public.profiles` (`dashboard-bootstrap.sql`), and `sync_profile_from_auth_user()` sets role from immutable `raw_app_meta_data`. Letting customers update self-profile fields must not expose `role`, `is_active`, or `must_change_password`.
4. **Header Sync Bug & Admin Header Mobile Wrapping (`Option A` Approved):**
   - Server `Sign Out` in [AdminHeaderControls.tsx](../../src/components/admin/AdminHeaderControls.tsx#L55-L57) dispatches `fgr-auth-changed` *before* `logoutAction('admin')` clears session cookies, while [use-backoffice-auth.ts](../../src/lib/use-backoffice-auth.ts#L50-L55) skips re-checks once initialized—leaving `ADMIN ↗` rendered beside `SIGN IN` after soft navigation to `/login`.
   - Meanwhile, [AdminHeaderControls.tsx](../../src/components/admin/AdminHeaderControls.tsx) wraps `Sign Out` onto an orphaned 3rd row on `< 640px` mobile screens alongside duplicated `Change Password` / `Sign Out` pills.

---

## 2. Options Considered

### Option 1 (Selected): Additive `public.profiles` Shipping Columns + `public.customer_bespoke_formulas` Table + Unified `/login` (`Sign Up`) + Client Hydration + `/admin` Account Dropdown (`Option A`)
- **Database Schema:** Extend `public.profiles` with `phone TEXT`, `default_shipping_address TEXT`, `default_shipping_notes TEXT` (`ALTER TABLE ... ADD COLUMN IF NOT EXISTS`), keeping direct client `UPDATE` revoked and routing self-profile edits exclusively through a Server Action updating only whitelisted columns (`full_name`, `phone`, `default_shipping_address`, `default_shipping_notes`). Add normalized `public.customer_bespoke_formulas` (`id UUID PRIMARY KEY DEFAULT gen_random_uuid()`, `user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE`, `formula_name TEXT NOT NULL`, `vessel_id SMALLINT NOT NULL REFERENCES public.bespoke_vessels(id)`, `concentration`, `top_notes TEXT[]`, `heart_notes TEXT[]`, `base_notes TEXT[]`, accord ratios, `box_packaging`, timestamps) with strict owner-only RLS (`(SELECT auth.uid()) = user_id`), deriving live Rupiah prices and ingredient/vessel stock status dynamically via `calculateBespokePrice()` & `bespoke_vessels`.
- **Self-Service Auth & Email Verification (`Confirm email ON`):** Add a `'signup'` tab inside [LoginForm.tsx](../../src/components/auth/LoginForm.tsx) (plus `/login?mode=signup` redirect support), route email confirmations cleanly through `/auth/callback` (`code` / `token_hash` with `type=signup|email|magiclink` -> `/account` or `/login?verified=1` without setting `fgr_recovery_flow`), fix offline fallback in [src/actions/auth.ts](../../src/actions/auth.ts#L92) to register new memory `'customer'` accounts cleanly (without defaulting unknown emails to `'superadmin'`), and fix the `ADMIN ↗` sign-out sync bug in [use-backoffice-auth.ts](../../src/lib/use-backoffice-auth.ts) + [AdminHeaderControls.tsx](../../src/components/admin/AdminHeaderControls.tsx).
- **Storefront Prefill & `/admin` Header (`Option A`):** Keep public storefront SSR routes static/cookie-less (`ADR-0019`, `ADR-0051`) by having a lightweight client helper fetch saved profile defaults strictly when authenticated to prefill empty `<RecipientDetailsForm />` fields, add a **"Save to `/account`"** CTA inside `/bespoke` Stage 4 (`ReviewStep`), and consolidate `/admin` top-right controls into a single-row **`Account ▾`** dropdown (`My Account (/account)`, `Change Password`, mobile `View Public Store ↗`, `Sign Out`).

### Option 2: Store Profile Preferences & Saved Formulas in Supabase Auth `user_metadata` + Dedicated `/register` Route
- Persist `phone`, `default_shipping_address`, and serialized formula JSON arrays inside `auth.users.raw_user_meta_data` via `supabase.auth.updateUser({ data })`, separating `/register` into an independent page.
- **Pros:** Zero PostgreSQL `profiles` / formula migrations initially.
- **Cons / Risks:** Inflates Supabase Auth JWT / HTTP cookie size on every middleware & server request (`src/middleware.ts`), lacks SQL FK/length bounds or per-row indexing, and duplicates `/login` form chrome.

### Option 3: `public.profiles` Shipping Columns Only + `localStorage` Saved Formulas
- Store customer Sign-Up and Name/Phone/Shipping inside `public.profiles`, leaving Saved Bespoke Formulas exclusively in browser `localStorage`.
- **Pros:** Omits `public.customer_bespoke_formulas` migration and RLS.
- **Cons / Risks:** Saved Bespoke blends vanish across devices or cleared browser caches, undermining a core incentive for collectors to create accounts.

---

## 3. Deep Trade-Off Matrix

| Evaluation Dimension | Option 1: Typed Schema + Unified `/login` + Client Hydration + Admin Dropdown **(Selected)** | Option 2: Auth `user_metadata` JSON + `/register` | Option 3: Profile DB Only + `localStorage` Formulas |
| :--- | :--- | :--- | :--- |
| **Business & Collector Value** | **Highest** — Cross-device saved formulas, live stock/price re-verification, 1-click WA checkout prefill, clean single-row `/admin` header | Moderate — Cross-device works until JWT header limits bloat | Low — Formulas lost on device switch |
| **Security & Privilege Isolation** | **Strongest** — `UPDATE` stays revoked on `public.profiles`; column-whitelisted Server Action prevents `role` escalation; strict owner RLS on formulas | Weak — Writing `user_metadata` blurs server-trusted vs client-mutable payloads | Strong on profile, zero server formula ownership |
| **Caching, Cookie Weight & `< 250 LOC` Hygiene** | **Clean** — Auth cookies stay minimal; public storefront SSR stays static; modular `src/lib/account-*` & `/admin` dropdown stay `<= 250` LOC | Degrades cookie payload size on every middleware invocation | Clean caching, fragile client persistence |

---

## 4. Decision & Architectural Contracts

We adopt **Option 1**: additive **`public.profiles`** contact/shipping columns + relational **`public.customer_bespoke_formulas`** + unified **`/login` (`Sign Up`)** with email confirmation + client-only checkout prefill + single-row **`Account ▾`** `/admin` header (`Option A`).

1. **Database Schema & Hardened Authorization (`public.profiles` & `public.customer_bespoke_formulas`):**
   - Extend `public.profiles` cleanly via additive `ALTER TABLE`: optional `phone TEXT`, `default_shipping_address TEXT`, `default_shipping_notes TEXT`. Keep client `UPDATE` privileges on `public.profiles` revoked (`ADR-0043`); execute self-profile updates exclusively through authenticated Server Actions performing column-whitelisted writes (`full_name`, `phone`, `default_shipping_address`, `default_shipping_notes`) so `role`, `is_active`, and `must_change_password` cannot be tampered with.
   - Create `public.customer_bespoke_formulas` (`id UUID PRIMARY KEY DEFAULT gen_random_uuid()`, `user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE`, `formula_name TEXT NOT NULL`, `vessel_id SMALLINT NOT NULL REFERENCES public.bespoke_vessels(id)`, `concentration`, `top_notes TEXT[]`, `heart_notes TEXT[]`, `base_notes TEXT[]`, accord preset + ratios JSONB, `box_packaging`, `created_at`, `updated_at`) with B-tree index on `(user_id, updated_at DESC)`, `update_updated_at_column()` trigger, and strict owner-only RLS (`(SELECT auth.uid()) = user_id` for `SELECT`/`INSERT`/`UPDATE`/`DELETE`).
2. **Self-Service Registration & Verification (`Confirm email ON`):**
   - Add `'signup'` tab mode inside [LoginForm.tsx](../../src/components/auth/LoginForm.tsx) collecting `fullName`, `email`, `password`, and `confirmPassword`, calling `signUpAction` (`supabase.auth.signUp({ email, password, options: { data: { full_name }, emailRedirectTo } })`), surfacing explicit **"Check your inbox to verify your email before signing in"** feedback (`offline` fallback stores confirmed or pending customer accounts strictly as `'customer'` rather than `'superadmin'`).
   - Extend [auth/callback/route.ts](../../src/app/auth/callback/route.ts) to distinguish `type === 'recovery'` (sets `fgr_recovery_flow` -> `/reset-password`) from `signup` / `email` / `magiclink` verification (clears recovery cookie -> redirects authenticated users safely to `/account` or fallback `/login?verified=1`), honoring active/banned profile checks.
3. **Static Caching Preservation & Live Bespoke Re-Verification (`ADR-0019`, `ADR-0025`, `ADR-0051`):**
   - Public storefront routes (`/`, `/catalog`, `/products/[slug]`, `/bespoke`, `/cart`) keep zero server `cookies()` reads for anonymous visitors. When an active session is detected client-side, a lightweight fetch hydrates empty `<RecipientDetailsForm />` fields without overwriting user-typed session values.
   - `/account` & `/bespoke` formula loaders re-validate saved formulas dynamically against active `bespoke_vessels` & `fragrance_notes` (`calculateBespokePrice()` + active/stock alerts) so unavailable ingredients or stale pricing never go unnoticed or silently submit to WhatsApp CS.
4. **Auth Desync Fix & Single-Row `/admin` Account Menu (`Option A`):**
   - Fix `use-backoffice-auth.ts` + `AccountNavButton.tsx` + `AdminHeaderControls.tsx` so server-side `Sign Out` updates auth state synchronously/deterministically on route changes (`pathname` re-check or post-action reload/event) without leaving `ADMIN ↗` visible next to `SIGN IN`.
   - Consolidate [AdminHeaderControls.tsx](../../src/components/admin/AdminHeaderControls.tsx) into **`EN | Theme`** + compact **`Account ▾`** dropdown (containing role summary, `My Account (/account)`, `Change Password`, mobile `View Public Store ↗`, and `Sign Out`) keeping the sticky admin bar strictly single-row across mobile and desktop (`<= 250` LOC per file).

---

## 5. Consequences & Accepted Technical Debt

### Positive Consequences
- Turns `/account` into a genuine B2C Collector Portal with saved contact/shipping prefill and cross-device Bespoke formula archives while preserving zero-friction guest WhatsApp checkout (`business-context.md`).
- Fixes the `SIGN IN` + `ADMIN ↗` sign-out desync bug and removes the 3-row mobile wrapping issue on `/admin`.
- Keeps auth cookies compact (`user_metadata` holds at most `full_name`) and strictly locks `public.profiles` role/privilege integrity.

### Accepted Negative Consequences / Flagged Technical Debt
- **TECH DEBT — Supabase Dashboard Email Template & SMTP Prerequisite (`Confirm email ON`):** As flagged in `ADR-0046`, real transactional confirmation emails require configuring custom SMTP in Supabase Dashboard (Supabase's shared mailer limits to `2–4` emails/hour in development), and configuring Supabase's **Confirm Signup** email template with `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=signup` avoids cross-browser PKCE failures when mobile buyers open confirmation links in an external browser.
- **Database Schema & Modular Budget:** Because [BespokeCoordinator.tsx](../../src/components/bespoke/BespokeCoordinator.tsx) (`241` LOC), [ReviewStep.tsx](../../src/components/bespoke/ReviewStep.tsx) (`238` LOC), and [src/types/index.ts](../../src/types/index.ts) (`230` LOC) sit close to `250` LOC, new customer profile/formula contracts and `/bespoke` save logic must be extracted cleanly into dedicated modules (`src/types/account.ts`, `src/components/bespoke/SaveFormulaButton.tsx`, `src/components/auth/*`).



