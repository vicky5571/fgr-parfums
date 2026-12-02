# Specification: Store Checkout Settings & WhatsApp Configuration (`/admin/settings`)

- **Date:** 2026-12-02
- **Status:** Implemented & Verified
- **ADR:** [ADR-0059](../../adr/0059-store-checkout-settings-and-whatsapp-config.md)
- **Specs Directory:** [README.md](README.md)

---

## 1. Executive Summary, Scope & SQL Schema

### 1.1 Executive Summary
Replace the hardcoded `DEFAULT_STORE_CONFIG` ([src/lib/mock-data.ts](../../../src/lib/mock-data.ts#L5-L8)) and static WhatsApp greetings, closing instructions, and lead-time estimates in [src/lib/whatsapp.ts](../../../src/lib/whatsapp.ts) (alongside synced UI SLA copy on `/products/[slug]` & `/bespoke`) with a single-row PostgreSQL configuration table (`public.store_checkout_settings`), delivered via `'use cache'` (`cacheTag('store-settings')`) inside [(storefront)/layout.tsx](../../../src/app/(storefront)/layout.tsx) `<StoreConfigProvider>` and edited from `/admin/settings` by both `admin` and `superadmin` roles (`ADR-0059`, Option 1).

### 1.2 In Scope
1. **Isolated Singleton Database Table (`public.store_checkout_settings`):**
   - Single row (`id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1)`) with strict `CHECK` constraints, `update_updated_at_column()` trigger, hardened RLS (`SELECT` public; `INSERT`/`UPDATE` `app_metadata.role IN ('admin', 'superadmin')`; `REVOKE DELETE`), grants, and idempotent seed synced into `supabase/migrations/`, `supabase/dashboard-bootstrap.sql`, and `supabase/seed.sql`.
2. **Modular SSOT Types (`src/types/store-settings.ts` + `src/types/index.ts`):**
   - Author `StoreCheckoutSettings`, `StoreCheckoutSettingsUpdateInput`, `StoreCheckoutSettingsLoadResult`, `StoreCheckoutSettingsSaveResult` in `src/types/store-settings.ts`, expand optional framing/SLA fields on `WhatsAppConfig` (`storeName` + `phoneNumber` remain required for full backwards compatibility), and compactly re-export from `src/types/index.ts` (`<= 250` LOC invariant preserved).
3. **Phone Normalization, Pure Validation & WhatsApp Framing (`src/lib/store-settings-validation.ts`, `src/lib/whatsapp.ts`):**
   - Enforce Option A (Structured Framing, verbatim CS single-language copy) + strict zero-emoji validation (`architecture-system-invariants.md` §2.6) + international digit normalization (`08...` -> `628...`, strips spaces/`+`/`-`, enforces `10–15` numeric digits).
   - Keep itemized order lines, formula pyramid breakdown, Rupiah totals, and buyer shipping blocks code-locked (§2.4).
4. **Data Loader, Cache Tag & Non-Blocking Storefront Context:**
   - `src/lib/store-settings-data.ts` (`PGRST205` / `42P01` missing-table resilience + offline memory store), `getCachedStoreCheckoutSettings()` (`'use cache'`, `cacheTag('store-settings')`) in `src/lib/storefront-cache.ts`, `src/actions/store-settings.ts` (`saveStoreCheckoutSettingsAction` invoking `updateTag('store-settings')` + path revalidation), and `src/components/common/StoreConfigProvider.tsx` consumed inside [(storefront)/layout.tsx](../../../src/app/(storefront)/layout.tsx).
   - Wire `useStoreConfig()` across [WhatsAppOrderButton.tsx](../../../src/components/product/WhatsAppOrderButton.tsx), [DirectOrderModal.tsx](../../../src/components/product/DirectOrderModal.tsx), [CartSummaryCard.tsx](../../../src/components/cart/CartSummaryCard.tsx), [BespokeCoordinator.tsx](../../../src/components/bespoke/BespokeCoordinator.tsx), and [ReviewStep.tsx](../../../src/components/bespoke/ReviewStep.tsx), plus align stale `3–5 Days` literal in `src/lib/i18n/common.ts` (`L96`, `L151`).
5. **Backoffice `/admin/settings` Tab (`AdminHeaderTabs.tsx` & `< 250 LOC` Editor):**
   - Register `settings` tab (`7th` top-level tab: `Settings` / `Pengaturan`) in `AdminHeaderTabs.tsx`, accessible to both `admin` and `superadmin`.
   - Build `src/app/admin/settings/page.tsx`, modular editor (`StoreSettingsEditorClient.tsx`, `StoreSettingsForm.tsx`, `WhatsAppPreviewPanel.tsx`) with live sanitized `wa.me` link preview & test button, 4-touchpoint live chat message preview (`Single Product`, `Shopping Cart`, `Bespoke Formula`, `Bespoke Consult`), Reset Defaults, `PGRST205` warning banner, and EN/ID admin i18n dictionary (`src/lib/i18n/admin-settings.ts`).

### 1.3 Explicit Non-Goals
- Zero changes to [ApothecaryTicker.tsx](../../../src/components/common/ApothecaryTicker.tsx), [SiteFooter.tsx](../../../src/components/common/SiteFooter.tsx), or [BrandManifesto.tsx](../../../src/components/home/BrandManifesto.tsx).
- Zero changes to bespoke packaging surcharge (`75000` in [src/lib/bespoke.ts](../../../src/lib/bespoke.ts#L202)).
- No multiple CS numbers, no raw `{{placeholder}}` templates (Option B declined), and no dynamic storefront locale translation of CS-authored WhatsApp copy.

### 1.4 SQL Schema (`supabase/migrations/20261202000003_create_store_checkout_settings.sql`)
```sql
-- Isolated singleton store checkout & WhatsApp configuration (/admin/settings -> storefront)
BEGIN;

CREATE TABLE IF NOT EXISTS public.store_checkout_settings (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  whatsapp_phone TEXT NOT NULL DEFAULT '6283144995745'
    CHECK (whatsapp_phone ~ '^[1-9][0-9]{9,14}$'),
  store_name TEXT NOT NULL DEFAULT 'FGR Parfums Official',
  pre_order_lead_time TEXT NOT NULL DEFAULT '3-7 Hari',
  bespoke_lead_time TEXT NOT NULL DEFAULT '3-7 Hari Kerja',
  single_order_intro TEXT NOT NULL DEFAULT 'saya ingin memesan wewangian berikut:',
  cart_order_intro TEXT NOT NULL DEFAULT 'saya ingin memesan:',
  retail_order_closing TEXT NOT NULL DEFAULT 'Mohon konfirmasi ketersediaan, ongkir, dan rincian pembayarannya. Terima kasih!',
  bespoke_order_intro TEXT NOT NULL DEFAULT 'saya ingin memesan wewangian racikan kustom:',
  bespoke_order_closing TEXT NOT NULL DEFAULT 'Mohon konfirmasi ketersediaan bahan mentah dan jadwal peracikan botol saya. Terima kasih.',
  bespoke_consult_intro TEXT NOT NULL DEFAULT 'saya ingin berkonsultasi mengenai layanan Bespoke Perfumery untuk pembuatan wewangian kustom.',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_store_checkout_settings_updated_at ON public.store_checkout_settings;
CREATE TRIGGER trg_store_checkout_settings_updated_at
  BEFORE UPDATE ON public.store_checkout_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.store_checkout_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public store checkout settings readable by everyone" ON public.store_checkout_settings;
CREATE POLICY "Public store checkout settings readable by everyone"
  ON public.store_checkout_settings FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Backoffice inserts store checkout settings" ON public.store_checkout_settings;
CREATE POLICY "Backoffice inserts store checkout settings"
  ON public.store_checkout_settings FOR INSERT
  TO authenticated
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

DROP POLICY IF EXISTS "Backoffice updates store checkout settings" ON public.store_checkout_settings;
CREATE POLICY "Backoffice updates store checkout settings"
  ON public.store_checkout_settings FOR UPDATE
  TO authenticated
  USING (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'))
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

REVOKE ALL ON TABLE public.store_checkout_settings FROM anon, authenticated;
GRANT SELECT ON TABLE public.store_checkout_settings TO anon, authenticated;
GRANT INSERT, UPDATE ON TABLE public.store_checkout_settings TO authenticated;
GRANT ALL ON TABLE public.store_checkout_settings TO service_role;

INSERT INTO public.store_checkout_settings (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

COMMIT;
```

---

## 2. SSOT Types, Normalization, Pure Logic & Server Actions

### 2.1 SSOT Contracts (`src/types/store-settings.ts` + `src/types/index.ts`)
Move `WhatsAppConfig` extension cleanly into `src/types/store-settings.ts` (re-exported via `src/types/index.ts`, keeping `index.ts` around `234/250` LOC):

```ts
export interface WhatsAppConfig {
  phoneNumber: string; // Normalized international digits e.g. "6283144995745"
  storeName: string;
  preOrderLeadTime?: string;
  bespokeLeadTime?: string;
  singleOrderIntro?: string;
  cartOrderIntro?: string;
  retailOrderClosing?: string;
  bespokeOrderIntro?: string;
  bespokeOrderClosing?: string;
  bespokeConsultIntro?: string;
}

export interface StoreCheckoutSettings extends Required<WhatsAppConfig> {
  updatedAt?: string;
}

export type StoreCheckoutSettingsUpdateInput = Omit<StoreCheckoutSettings, 'updatedAt'>;

export interface StoreCheckoutSettingsLoadResult {
  config: StoreCheckoutSettings;
  fromFallback: boolean;
  migrationMissing: boolean;
}

export interface StoreCheckoutSettingsSaveResult {
  success: boolean;
  data?: StoreCheckoutSettings;
  error?: string;
}
```

### 2.2 Normalization, Validation Rules & State Machine
1. **Field Length Bounds (`STORE_SETTINGS_LIMITS` in `src/lib/store-settings-validation.ts`):**
   - `whatsappPhone` (`phoneNumber`): raw `<= 25` chars; normalized digits (`08...` -> `628...`) **MUST match `/^[1-9][0-9]{9,14}$/`** (rejects `< 10` or `> 15` digits, leading `0` if non-Indonesian invalid prefix like `00...` or single `0`).
   - `storeName`: `2..60` chars, non-empty.
   - `preOrderLeadTime` & `bespokeLeadTime`: `2..40` chars each, non-empty.
   - `singleOrderIntro`, `cartOrderIntro`, `bespokeOrderIntro`: `4..140` chars each, non-empty.
   - `bespokeConsultIntro`: `4..200` chars, non-empty.
   - `retailOrderClosing`, `bespokeOrderClosing`: `4..240` chars each, non-empty.
2. **Zero-Emoji Invariant Validation (`containsEmoji(value)`):**
   - Server + client validation rejects any input containing Unicode emoji/pictograph ranges (`[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]` + variation selectors) across all fields (`architecture-system-invariants.md` §2.6).
3. **Pure Phone Helper (`normalizeWhatsAppPhone(raw)`):**
   - Strips `+`, spaces, parentheses, hyphens (`[^0-9]`).
   - If digits start with `'08'`, rewrites prefix `'0'` -> `'62'` cleanly (`083144995745` -> `6283144995745`).
   - Used consistently in both `normalizeStoreCheckoutSettingsInput()` (save validation) and `sanitizeWhatsAppUrlPhone()` inside `src/lib/whatsapp.ts` (defense in depth).
4. **Defaults (`src/lib/store-settings-defaults.ts` & `src/lib/mock-data.ts`):**
   - `buildDefaultStoreCheckoutSettings()` returns the exact canonical defaults matching existing tests (`whatsapp.test.ts`, `bespoke.test.ts`), and `DEFAULT_STORE_CONFIG` in `src/lib/mock-data.ts` aliases/re-exports the canonical default object cleanly without changing existing test expectations.

### 2.3 Option A WhatsApp Generators & Backwards-Compatible Signatures (`src/lib/whatsapp.ts`)
- `generateWhatsAppOrderText(payload: WhatsAppOrderPayload, storeNameOrConfig?: string | WhatsAppConfig): string`
  - Extracts `storeName`, `preOrderLeadTime` (default `'3-7 Hari'`), `singleOrderIntro` (default `'saya ingin memesan wewangian berikut:'`), `retailOrderClosing` (default `'Mohon konfirmasi ketersediaan, ongkir, dan rincian pembayarannya. Terima kasih!'`, keeping default `'Mohon konfirmasi ketersediaan dan total ongkos kirimnya. Terima kasih!'` when passed legacy `string` arg so existing snapshots match).
  - Pre-order line preserves format: `\n*Status Pesanan:* PRE-ORDER (Estimasi Pengiriman ${preOrderLeadTime})`.
- `generateMultiItemWhatsAppOrderText(config: WhatsAppConfig, payload: MultiItemWhatsAppOrderPayload): string`
  - Empty cart: `Halo ${config.storeName}, saya ingin menanyakan koleksi parfum.`
  - Populated cart opener: `Halo ${config.storeName}, ${intro}` + locked itemized list + totals + buyer info + `\n\n${closing}`.
- `generateBespokeOrderText(formula, pricing, storeNameOrConfig?: string | WhatsAppConfig, recipient?, vesselDisplayName?)`
  - Opener: `Halo ${storeName} Atelier, ${intro}` + locked formula details & pyramid & pricing + buyer info + `\n\n*Estimasi Waktu Maserasi Dingin:* ${bespokeLeadTime}.\n${closing}`.
- `generateBespokeInquiryUrl(config: WhatsAppConfig, payload?: BespokeInquiryPayload): string`
  - Opener: `Halo ${config.storeName}, ${bespokeConsultIntro}` + optional accords/occasion.

### 2.4 Data Access, Cache Tags & Server Actions
- **`src/lib/store-settings-data.ts`:**
  - `loadStoreCheckoutSettingsWithMeta()`: queries `public.store_checkout_settings` (`.eq('id', 1).maybeSingle()`) via `createPublicSupabaseClient()` (cookie-less!). Detects `42P01` / `PGRST205` -> `{ config: defaultConfig, fromFallback: true, migrationMissing: true }`. Offline mode reads cloned `memoryStoreCheckoutSettings`.
  - `saveStoreCheckoutSettingsInDatabase(input)`: validates & normalizes phone + zero-emoji + length caps, performs atomic `.upsert({ id: 1, ... }, { onConflict: 'id' })` using cookie-backed `createServerSupabaseClient()`, updates memory cache, and returns actionable migration message if `PGRST205`/`42P01`.
- **`src/lib/storefront-cache.ts`:**
  - Export `getCachedStoreCheckoutSettings()` (`'use cache'; cacheTag('store-settings'); return loadStoreCheckoutSettingsWithMeta();`).
- **`src/actions/store-settings.ts`:**
  - `saveStoreCheckoutSettingsAction(input)`: guards via `resolveBackofficeActor()` (accepts `'admin'` and `'superadmin'`), persists via `saveStoreCheckoutSettingsInDatabase(input)`, and on success runs:
    - `updateTag('store-settings')`
    - `revalidatePath('/', 'layout')` (or `/admin/settings`, `/catalog`, `/products/[slug]`, `/cart`, `/bespoke`, `/` cleanly)

---

## 3. Storefront Delivery, UI SLA Sync & Backoffice `/admin/settings`

### 3.1 Non-Blocking Storefront Context (`StoreConfigProvider.tsx` & `(storefront)/layout.tsx`)
- Create compact client module [src/components/common/StoreConfigProvider.tsx](../../../src/components/common/StoreConfigProvider.tsx) (`~35` LOC):
  - React Context initialized with `DEFAULT_STORE_CONFIG` so standalone unit tests, modals, and non-provider trees work cleanly without throwing.
  - Exports `<StoreConfigProvider initialConfig={...}>` and `useStoreConfig(): StoreCheckoutSettings`.
- Update [src/app/(storefront)/layout.tsx](../../../src/app/(storefront)/layout.tsx) (`~28` LOC):
  - Make `StorefrontLayout` `async`, calling `const { config } = await getCachedStoreCheckoutSettings();` cleanly (cookie-less `'use cache'` — **NEVER** wraps `<Header />` or `{children}` inside `<Suspense fallback={null}>`!).
  - *Next.js 16 `cacheComponents: true` Build Guard:* Verified in `npm run build:check` that `/(storefront)` `/` stays `○` Static. Should Next.js 16 flag layout-level `await` under `cacheComponents`, extract a zero-delay non-blocking `<StoreConfigHydrator>` inside `<Suspense fallback={null}>` that pushes live config into client store context while `<StorefrontSurface><Header />{children}<SiteFooter /></StorefrontSurface>` renders synchronously around `DEFAULT_STORE_CONFIG`.

### 3.2 Checkout & UI SLA Wiring (`<= 250` LOC Guarded)
1. **`WhatsAppOrderButton.tsx` (`97` -> `~102` LOC) & `DirectOrderModal.tsx` (`157` -> `~160` LOC):**
   - `WhatsAppOrderButton` defaults `config` via `const storeConfig = useStoreConfig(); const activeConfig = config ?? storeConfig;`.
   - Pass `preOrderLeadTime={activeConfig.preOrderLeadTime}` (or consume `useStoreConfig()` inside modal) so:
     - Button displays localized Pre-Order label + `activeConfig.preOrderLeadTime` (e.g. `Pre-Order via WhatsApp (3-7 Hari)`).
     - Modal Pre-Order badge renders `${m.preOrderLabel} ${activeConfig.preOrderLeadTime}`.
   - Calls `generateWhatsAppOrderUrl(orderPayload, activeConfig)` passing full `WhatsAppConfig` (`phoneNumber`, `storeName`, `preOrderLeadTime`, `singleOrderIntro`, `retailOrderClosing`).
2. **`CartSummaryCard.tsx` (`105` -> `~108` LOC):**
   - Reads `const storeConfig = useStoreConfig();` and calls `generateMultiItemWhatsAppOrderUrl(storeConfig, payload)`.
3. **`BespokeCoordinator.tsx` (`241` -> `~245` LOC) & `ReviewStep.tsx` (`238` -> `~242` LOC):**
   - `BespokeCoordinator` swaps hardcoded `DEFAULT_STORE_CONFIG` import (`L15, L56, L65, L91`) for `const storeConfig = useStoreConfig();` (`bespokeConfig` memoized in `deps`).
   - `ReviewStep` receives optional `bespokeLeadTime?: string` (or reads `useStoreConfig().bespokeLeadTime`) to render `rv.coldAgingTitle(bespokeLeadTime)` on `L183`, staying strictly `<= 244` LOC (`< 250` LOC invariant).
   - `src/lib/i18n/product.ts` (`170`), `src/lib/i18n/bespoke.ts` (`238`), and `src/lib/i18n/common.ts` (`L96, L151` `3–5` -> `3-7`) update cleanly without exceeding `250` LOC.

### 3.3 Backoffice `/admin/settings` Studio (`<= 250` LOC per File)
- **Navigation (`AdminHeaderTabs.tsx`, `51` -> `~56` LOC):**
  - Add 7th tab `{ href: '/admin/settings', label: labels.settings, active: pathname.startsWith('/admin/settings') }` (`EN: 'Settings'`, `ID: 'Pengaturan'`). Accessible to both `admin` and `superadmin`.
  - Verify horizontal flex wrapping fits `sm:`–`xl:` viewports cleanly (`flex-wrap`, compact padding matching `ADR-0049`).
- **Route & Components (`src/app/admin/settings/page.tsx` + `src/components/admin/settings/*`):**
  - `src/app/admin/settings/page.tsx` (`~38` LOC): `<AdminHeaderTabs />`, `<AdminPageHeader section="settings" />`, `<Suspense>` loading `getStoreCheckoutSettingsWithStatus()` -> `<StoreSettingsEditorClient />`.
  - `StoreSettingsEditorClient.tsx` (`~225` LOC): Holds editable draft state, detects unsaved changes & zero-emoji / invalid-phone errors before server call, shows `PGRST205` SQL migration banner if `migrationMissing`, provides **Reset to Defaults** & **Save & Publish** toolbar, and coordinates live right-column preview.
  - `StoreSettingsForm.tsx` (`~215` LOC): Modular form grouped into 3 clean atelier panels:
    1. **CS Phone & Identity:** WhatsApp number input (with real-time auto-normalization indicator, e.g., typing `0831...` shows live normalized `https://wa.me/62831...` preview + error state if `< 10` or `> 15` digits), Store Display Name, plus Pre-Order ETA & Bespoke Maceration ETA inputs (note showing they sync directly to `/products/[slug]` & `/bespoke` badges).
    2. **Retail Messages (Option A Structured):** Single Product opener + Cart opener (visually prefixed with read-only `Halo <Store Name>,` pill) + shared Retail closing instruction, with clear notice that itemized bottles, totals, & customer address remain protected in code.
    3. **Bespoke Messages (Option A Structured):** Bespoke custom order opener + closing + Atelier consult opener (visually prefixed with `Halo <Store Name>` pill).
  - `WhatsAppPreviewPanel.tsx` (`~165` LOC): Sticky right-hand live simulator with interactive 4-channel tabs (`Single Product PO`, `Shopping Cart`, `Bespoke Formula`, `Bespoke Consult`), rendering the exact formatted output of `whatsapp.ts` pure helpers (`generateWhatsAppOrderText`, `generateMultiItemWhatsAppOrderText`, `generateBespokeOrderText`, `generateBespokeInquiryUrl`) plus clickable **Test Live `wa.me` Chat ↗** link opening the drafted preview directly in WhatsApp for QA before saving.
- **i18n (`src/lib/i18n/admin-settings.ts` + compact additions to `admin-types.ts`, `admin-catalog.ts`, `admin-pages.ts`, `admin-ops-types.ts`, `admin.ts`):** Keeps every i18n dictionary cleanly `< 220` LOC.

---

## 4. Failure & Recovery Modes, Acceptance Criteria & Verification

### 4.1 Failure & Recovery Modes

| Failure Scenario | System Behavior | Operator Recovery |
| :--- | :--- | :--- |
| **`store_checkout_settings` table missing (`PGRST205` / `42P01`)** | Loader returns `fromFallback: true, migrationMissing: true` with `DEFAULT_STORE_CONFIG`; checkout triggers continue working safely. `/admin/settings` renders explicit SQL migration warning. | Run `supabase/migrations/20261202000003_create_store_checkout_settings.sql` in Supabase SQL Editor. |
| **Admin types local `08...` or dashes/spaces in WhatsApp number** | UI preview flags local prefix immediately and displays normalized `628...`; `normalizeWhatsAppPhone()` converts `08... -> 628...` server-side before Postgres `CHECK` constraint runs. | Save completes cleanly with normalized `628...`; invalid lengths (`< 10` / `> 15` digits) are blocked with clear error before write. |
| **Emoji pasted into greeting/closing/ETA field** | Client & server validation (`containsEmoji`) rejects save before DB mutation (`architecture-system-invariants.md` §2.6). | Remove emoji characters and re-save. |
| **Client router cache stale for active tab (`<= 60s–300s`)** | New requests & refreshed sessions read `updateTag('store-settings')` immediately; active SPAs refresh cleanly upon navigation expiry or hard refresh (`ADR-0051`). | Expected bounded trade-off (`next.config.ts` `staleTimes`). |
| **Unauthorized (`customer`) caller** | `resolveBackofficeActor()` returns `null`; Supabase RLS rejects non-admin mutations. | Sign in as `admin` or `superadmin`. |

### 4.2 Acceptance Criteria & Verification Checklist
- [x] `public.store_checkout_settings` migration + synced `dashboard-bootstrap.sql` & `seed.sql` enforce `id = 1`, `^[1-9][0-9]{9,14}$` phone check, trigger, public `SELECT`, `('admin', 'superadmin')` writes, and `REVOKE DELETE`.
- [x] `DEFAULT_STORE_CONFIG` references in [WhatsAppOrderButton.tsx](../../../src/components/product/WhatsAppOrderButton.tsx), [CartSummaryCard.tsx](../../../src/components/cart/CartSummaryCard.tsx), and [BespokeCoordinator.tsx](../../../src/components/bespoke/BespokeCoordinator.tsx) read live `<StoreConfigProvider>` values fed via `getCachedStoreCheckoutSettings()`.
- [x] Pre-Order (`Single` modal + button) and Bespoke (`ReviewStep.tsx` notice) UI lead times stay strictly synced with `store_checkout_settings`, and unused `common.ts` `3–5 Days` literal is aligned.
- [x] `/admin/settings` exposes Options A inputs, phone normalization preview, clickable `Test wa.me ↗` verification, 4-touchpoint chat preview, Reset Defaults, and invalidates `'store-settings'` immediately on save.
- [x] `ApothecaryTicker.tsx`, `SiteFooter.tsx`, `BrandManifesto.tsx`, and Bespoke packaging pricing remain untouched.
- [x] `npm run drift:check` (`0` violations, every `src/` file `<= 250` LOC including `BespokeCoordinator`, `ReviewStep`, `src/types/index.ts`), `npm test` (unit tests covering normalization, `08->62`, zero-emoji rejection, WA formatting, Context fallback, & i18n parity), and `npm run build:check` (`/` stays `○` Static under `cacheComponents: true`) all exit `0`.



