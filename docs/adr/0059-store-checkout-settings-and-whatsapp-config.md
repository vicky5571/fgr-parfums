# ADR-0059: Store Checkout Settings & WhatsApp Configuration (`/admin/settings`)

- **Status:** Accepted & Implemented
- **Date:** 2026-12-02
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0001, ADR-0008, ADR-0025, ADR-0027, ADR-0029, ADR-0041, ADR-0042, ADR-0043, ADR-0048, ADR-0051, ADR-0056, ADR-0057, ADR-0058

---

## 1. Context & Business Problem

Under `docs/business-context.md`, FGR Parfums relies on WhatsApp Customer Service (CS) as its primary checkout and consultation channel. Managing the destination WhatsApp number and checkout message wording/SLA is explicitly documented as a Store Admin responsibility, yet all four storefront WhatsApp flows still read hardcoded TypeScript constants instead of Supabase:

1. **Hardcoded Destination Phone & Store Identity (`DEFAULT_STORE_CONFIG`):** [src/lib/mock-data.ts](../../src/lib/mock-data.ts#L5-L8) hardcodes `phoneNumber: '6283144995745'` and `storeName: 'FGR Parfums Official'`. This constant is imported directly across [WhatsAppOrderButton.tsx](../../src/components/product/WhatsAppOrderButton.tsx#L22) (`/products/[slug]`), [CartSummaryCard.tsx](../../src/components/cart/CartSummaryCard.tsx#L41) (`/cart`), and [BespokeCoordinator.tsx](../../src/components/bespoke/BespokeCoordinator.tsx#L56-L91) (`/bespoke` Stage 4 formula checkout, atelier consult, and vessel restock CTA). Rotating CS numbers requires a code commit and redeploy.
2. **Hardcoded Greetings, Closing Notes & Divergent SLA Strings:** [src/lib/whatsapp.ts](../../src/lib/whatsapp.ts) hardcodes greetings, closing confirmation prompts, `'FGR Parfums'` default store name, `PRE-ORDER (Estimasi Pengiriman 3-7 Hari)` (`L21`), and `3-7 Hari Kerja` bespoke cold maceration SLA (`L161`). Meanwhile, UI copy across [src/lib/i18n/product.ts](../../src/lib/i18n/product.ts#L103-L165) (`3–7 Days` / `3-7 Hari`), [src/lib/i18n/bespoke.ts](../../src/lib/i18n/bespoke.ts#L115-L230) (`3–7 Business Days` / `3–7 Hari Kerja`), and [src/lib/i18n/common.ts](../../src/lib/i18n/common.ts#L96) (`3–5 Days`) already exhibits timeline drift.
3. **Locked Stakeholder Constraints (`Checkpoint 1` Discovery):**
   - **Scoped Strictly to WhatsApp Checkout & SLAs:** Exclude `ApothecaryTicker.tsx` and `SiteFooter.tsx` from this phase (`YAGNI`).
   - **Single Global Number & Backoffice RBAC:** One active WhatsApp CS destination number across retail and bespoke flows, editable by both `admin` and `superadmin` (`ADR-0043`).
   - **Structured Framing (`Option A`) & CS-Authored Language:** Non-itemized framing (CS phone, store display name, synced Pre-Order & Bespoke SLAs, opening greetings, closing instructions) is editable in `/admin/settings` and used verbatim as entered by CS, while itemized product tables, bespoke pyramid calculations, and buyer shipping blocks stay code-locked (`architecture-system-invariants.md` §2.4) alongside strict zero-emoji enforcement (§2.6) and Indonesian `08...` -> `628...` phone normalization.
   - **Next.js 16 Caching & `< 250 LOC` Guard:** Must preserve `cacheComponents: true` (`staleTimes: { dynamic: 60, static: 300 }` in `next.config.ts`) and keep `/` `○` Static without breaking `src/types/index.ts` (`230/250` LOC) or any `src/` file `< 250` LOC.

---

## 2. Options Considered

### Option 1 (Selected): Typed Singleton `public.store_checkout_settings` + Non-Blocking Cached `<StoreConfigProvider>` in `(storefront)/layout.tsx` + `/admin/settings` Tab
- **Database Schema:** Isolated single-row typed Postgres table `public.store_checkout_settings` (`id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1)`), following `olfactory_guide_settings` (`ADR-0056`) and `editorial_teasers_settings` (`ADR-0058`), with RLS granting public `SELECT` and restricting `INSERT` / `UPDATE` to `('admin', 'superadmin')` (`REVOKE DELETE`), plus `PGRST205` / `42P01` offline/pre-migration fallback to `DEFAULT_STORE_CONFIG`.
- **Storefront Propagation:** Expose `getCachedStoreCheckoutSettings()` (`'use cache'`, `cacheTag('store-settings')`) via `createPublicSupabaseClient()` and wire a non-blocking `<StoreConfigProvider>` inside [src/app/(storefront)/layout.tsx](../../src/app/(storefront)/layout.tsx) (ensuring `<Header />`, `{children}`, and `<SiteFooter />` remain immediately streamable/static without wrapping the shell inside `<Suspense fallback={null}>`). Consumed uniformly by `WhatsAppOrderButton`, `CartSummaryCard`, `BespokeCoordinator`, and storefront SLA displays (`ProductDetail`, `ReviewStep`).
- **Backoffice Navigation:** Add `/admin/settings` as the 7th top-level tab in [AdminHeaderTabs.tsx](../../src/components/admin/AdminHeaderTabs.tsx) (`Settings` / `Pengaturan`).

### Option 2: Typed Singleton `public.store_checkout_settings` + Per-Route Server Prop Drilling (`/products/[slug]`, `/cart`, `/bespoke`) + `/admin/settings` Tab
- Identical schema and `/admin/settings` editor as Option 1, leaving `(storefront)/layout.tsx` completely untouched. Loads `getCachedStoreCheckoutSettings()` strictly inside `/products/[slug]/page.tsx`, `/bespoke/page.tsx`, and a `<Suspense>` loader inside `/cart/page.tsx`, passing props down to `ProductDetailClient`, `CartView`, and `BespokeCoordinator`.
- **Pros:** Zero Context provider added to `(storefront)/layout.tsx`; `/` and `/journal*` do not invoke the settings cache.
- **Cons / Risks:** Converts static `/cart/page.tsx` into a server-fetching wrapper, duplicates prop plumbing across 3 routes, and still requires switching to layout Context later if cross-route storefront settings (`Ticker`, `Footer`, etc.) are added.

### Option 3 (Rejected): Generic Key-Value `public.site_settings (key, value)` + `<StoreConfigProvider>`
- Store settings rows as string `key` / `value_text` pairs instead of typed singleton columns, paired with layout Context delivery.
- **Pros:** Future settings keys require no `ALTER TABLE` migration.
- **Cons / Risks:** Breaks repository schema discipline (`ADR-0029`, `ADR-0047`, `ADR-0058` explicitly rejected string/JSONB key-value stores), weakens column-level Postgres defaults and `CHECK` validation, and adds runtime key parsing glue.

---

## 3. Deep Trade-Off Matrix

| Evaluation Dimension | Option 1: Typed Singleton + Cached Layout Context **(Selected)** | Option 2: Typed Singleton + Per-Route Prop Drilling | Option 3: Key-Value Table + Layout Context |
| :--- | :--- | :--- | :--- |
| **Business & Operational Continuity** | **Highest** — Single `updateTag('store-settings')` updates all 4 WA links + UI SLA badges coherently without prop drift; `/cart` stays client-clean | Moderate — Must thread `storeConfig` props into 3 separate route trees cleanly | Moderate — Key-value recovery works, but harder to enforce schema invariants |
| **Engineering Cost & `< 250 LOC` Compliance** | **Clean Modularity** — `src/types/store-settings.ts` + compact Context hook keep `WhatsAppOrderButton`, `CartSummaryCard`, `BespokeCoordinator`, and `(storefront)/layout.tsx` well under `250` LOC | Moderate — Forces extra props on intermediate parents (`ProductDetailClient`, `CartView`) | Adds key deserialization & missing-key defensive guards |
| **Data Integrity, Security & Caching** | **Strong** — Typed Postgres columns + `628...` normalization/constraints + `'use cache'` (`cacheComponents: true` preserved, `/` stays `○` Static) | Same strong DB guarantees; isolates `/` from store-settings cache read | Weak — Loses SQL column typing and constraints |

---

## 4. Decision & Architectural Contracts

We adopt **Option 1**: isolated singleton **`public.store_checkout_settings`** paired with a non-blocking cached **`<StoreConfigProvider>`** in `(storefront)/layout.tsx` and backoffice route **`/admin/settings`**.

1. **Typed Singleton Schema & Hardened RLS (`public.store_checkout_settings`):**
   - Enforce single row `id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1)` with `updated_at TIMESTAMPTZ` trigger (`update_updated_at_column()`), synced idempotently across a dedicated timestamped migration, `supabase/seed.sql`, and `supabase/dashboard-bootstrap.sql`.
   - Core fields: single active international WhatsApp CS number (`whatsapp_phone`), store display name (`store_name`), pre-order ETA (`pre_order_lead_time`), bespoke cold-maceration ETA (`bespoke_lead_time`), and Option A structured per-channel greetings/closing confirmation copy (final column contracts, bounds, and defaults locked in Checkpoint 2 Spec).
   - Enable RLS allowing public `SELECT` (`TO anon, authenticated USING (true)`), restricting `INSERT` / `UPDATE` to `COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin')` (`REVOKE DELETE`), and supporting graceful pre-migration fallback (`PGRST205` / `42P01`) + offline memory store.
2. **Modular SSOT Types (`src/types/store-settings.ts` + compact re-export in `src/types/index.ts`):**
   - Keep `src/types/index.ts` (`230` LOC) safely below `250` LOC by defining `StoreCheckoutSettings`, update/validation contracts, and extending `WhatsAppConfig` (backwards-compatible optional template/SLA fields so existing call signatures continue working seamlessly).
3. **Structured Framing & Phone Normalization (`src/lib/whatsapp.ts` & validation helper):**
   - Preserve itemized product lines, formula pyramids, Rupiah calculations, and buyer shipping blocks strictly in TypeScript (`architecture-system-invariants.md` §2.4).
   - Enforce international digit normalization (`08...` -> `628...`, rejecting non-digit junk or invalid short numbers cleanly before building `https://wa.me/...` links) and zero-emoji validation (§2.6) across all saved copy fields.
   - Sync both WhatsApp messages and UI Pre-Order / Bespoke SLA displays to the same single source of truth (`preOrderLeadTime`, `bespokeLeadTime`).
4. **Non-Blocking Cached Layout Context (`storefront-cache.ts` + `(storefront)/layout.tsx`):**
   - Expose `getCachedStoreCheckoutSettings()` (`'use cache'`, `cacheTag('store-settings')`) via `createPublicSupabaseClient()` (`ADR-0042` / `ADR-0051`), wrapped in `(storefront)/layout.tsx` cleanly inside `<StoreConfigProvider>` so `<Header />`, `/` (`○ Static`), `<SiteFooter />`, `/products/[slug]`, `/cart`, and `/bespoke` receive updated config via `updateTag('store-settings')` + `revalidatePath(...)` without blocking static shell paint or adding prop-drilling boilerplate.
5. **Backoffice `/admin/settings` Tab (`AdminHeaderTabs.tsx`):**
   - Add `/admin/settings` (`Settings` / `Pengaturan`) accessible to both `admin` and `superadmin`, with live sanitized `wa.me` link preview + live 4-touchpoint message preview (`Single Product`, `Shopping Cart`, `Bespoke Order`, `Bespoke Consult`). `ApothecaryTicker` and `SiteFooter` explicitly remain out of scope.

---

## 5. Consequences & Accepted Technical Debt

### Positive Consequences
- Store Admin & Superadmin can rotate the CS WhatsApp number, brand name, SLAs, and greeting/closing copy across all 4 checkout triggers from `/admin/settings` in seconds without code deploys.
- Eliminates existing lead-time divergence (`3-7 Hari` vs `3–5 Days`) by uniting WhatsApp messages and storefront UI SLA labels under one source.
- Guardrailed Option A inputs prevent accidental broken cart/formula payloads, broken `wa.me/08...` URLs, or emojis.

### Accepted Negative Consequences / Flagged Technical Debt
- **Client Router Cache Propagation Window (`60s`–`300s`):** Already-open customer tabs navigating client-side retain Next.js `experimental.staleTimes` payloads until expiry or full reload even after an admin updates the CS number (`ADR-0051` bounded staleness trade-off).
- **Single-Language CS Message Template:** Because CS copy overrides are authored in one admin input per field, generated WhatsApp message text follows what CS saves rather than translating dynamically when shoppers toggle `EN` / `ID` (storefront chrome/buttons remain bilingual via `ADR-0041`).
- **7th Top-Level Header Tab (`AdminHeaderTabs.tsx`):** Returns top-level admin tabs from 6 (`ADR-0057`) to 7; horizontal tab layout across tablet/mobile breakpoints must be verified cleanly during implementation (`ADR-0049`).



