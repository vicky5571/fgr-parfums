# Handover: Store Checkout Settings & WhatsApp Configuration (`/admin/settings`)

- **Status:** Executed & Verified (`ADR-0059` Complete)
- **Date:** 2026-12-02
- **ADR:** [docs/adr/0059-store-checkout-settings-and-whatsapp-config.md](../../adr/0059-store-checkout-settings-and-whatsapp-config.md)
- **Spec:** [docs/superpowers/specs/2026-12-02-store-checkout-settings-design.md](../specs/2026-12-02-store-checkout-settings-design.md)
- **Plan:** [docs/superpowers/plans/2026-12-02-store-checkout-settings.md](2026-12-02-store-checkout-settings.md)
- **Refs:** ADR-0001, ADR-0008, ADR-0025, ADR-0027, ADR-0029, ADR-0041, ADR-0042, ADR-0043, ADR-0048, ADR-0051, ADR-0059

---

## 1. File Paths, Purpose & Explicit Do-Not-Touch List

### Target Files by Execution Order
1. `supabase/migrations/20261202000003_create_store_checkout_settings.sql` *(Create)* — Singleton table `public.store_checkout_settings` (`id = 1`, `whatsapp_phone` CHECK constraint, `updated_at` trigger, public `SELECT` & `('admin', 'superadmin')` `INSERT`/`UPDATE` RLS, default seed).
2. `supabase/dashboard-bootstrap.sql` & `supabase/seed.sql` *(Modify)* — Sync identical DDL, trigger, RLS, grants/revokes, and initial row.
3. `src/types/store-settings.ts` *(Create)* & `src/types/index.ts` *(Modify, `230 -> ~234` LOC)* — Modular SSOT contracts for store settings & `WhatsAppConfig` optional framing fields.
4. `src/lib/store-settings-defaults.ts` & `src/lib/store-settings-validation.ts` *(Create)* — Canonical Option A defaults, `08... -> 628...` phone normalization, zero-emoji check, and length bounds.
5. `src/lib/whatsapp.ts` & `src/lib/mock-data.ts` *(Modify)* — Backwards-compatible Option A framing/SLA generators & phone sanitization; `DEFAULT_STORE_CONFIG` aliased to defaults.
6. `src/lib/store-settings-data.ts` *(Create)* & `src/lib/storefront-cache.ts` *(Modify)* — Supabase loader (`PGRST205`/`42P01` fallback), offline store, and `'use cache'` (`cacheTag('store-settings')`).
7. `src/actions/store-settings.ts` *(Create)* — Server action guarded by `resolveBackofficeActor()` invoking `updateTag('store-settings')` + path revalidation.
8. `src/components/common/StoreConfigProvider.tsx` *(Create)* & `src/app/(storefront)/layout.tsx` *(Modify)* — Non-blocking storefront context provider fed by cached server settings.
9. `src/components/product/{WhatsAppOrderButton,DirectOrderModal}.tsx`, `src/components/cart/CartSummaryCard.tsx`, `src/components/bespoke/{BespokeCoordinator,ReviewStep}.tsx`, `src/lib/i18n/{product,bespoke,common}.ts` *(Modify)* — Wire `useStoreConfig()` across all 4 WA channels and sync UI SLA labels.
10. `src/lib/i18n/admin-settings.ts` *(Create)*, `src/lib/i18n/admin-{types,catalog,pages,ops-types}.ts` & `admin.ts` *(Modify)* — EN/ID copy for `/admin/settings` & 7th nav tab.
11. `src/components/admin/AdminHeaderTabs.tsx` *(Modify)* — Add `/admin/settings` tab (`Settings` / `Pengaturan`).
12. `src/app/admin/settings/page.tsx` & `src/components/admin/settings/{StoreSettingsEditorClient,StoreSettingsForm,WhatsAppPreviewPanel}.tsx` *(Create)* — Settings editor, `08 -> 62` feedback, `Test wa.me ↗` CTA, & 4-channel live preview.
13. `tests/store-settings.test.ts` *(Create)*, `tests/whatsapp.test.ts` & `tests/i18n.test.ts` *(Modify)* — Full regression & invariant tests.

### Explicit Do-Not-Touch List (with Reasons)
- **`src/components/common/ApothecaryTicker.tsx`:** Explicitly excluded by user (`we don't need to touch ticker and footer for now`).
- **`src/components/common/SiteFooter.tsx`:** Explicitly excluded by user.
- **`src/components/home/BrandManifesto.tsx` & `src/components/home/EditorialTeasers.tsx` & `src/components/home/OlfactoryGuideSection.tsx`:** Unrelated homepage copy/curation sections.
- **`src/lib/bespoke.ts` (`boxPackaging === 'MAHOGANY_WOOD' ? 75000 : 0`):** Packaging pricing management is a separate future concern; keep untouched to avoid scope creep.
- **`src/lib/i18n/product.ts` UI `3–7` strings outside SLA helper slots:** Only extract dynamic SLA parameter rather than rewriting unrelated gallery/pyramid labels.

## 2. Numbered Execution Order
1. Author `supabase/migrations/20261202000003_create_store_checkout_settings.sql` and sync `dashboard-bootstrap.sql` & `seed.sql`.
2. Create `src/types/store-settings.ts` & update `src/types/index.ts`.
3. Create `store-settings-defaults.ts`, `store-settings-validation.ts`, update `whatsapp.ts` + `mock-data.ts`, and verify unit tests (`whatsapp.test.ts`, `store-settings.test.ts`, `bespoke.test.ts`).
4. Create `store-settings-data.ts`, add `getCachedStoreCheckoutSettings()` to `storefront-cache.ts`, and create `src/actions/store-settings.ts`.
5. Create `StoreConfigProvider.tsx`, update `(storefront)/layout.tsx`, wire checkout components & SLA i18n, and run early `npm run build:check` verifying `/` stays `○ Static`.
6. Add `/admin/settings` i18n (`admin-settings.ts` + core updates), register 7th tab in `AdminHeaderTabs.tsx`, build `/admin/settings` page & `<StoreSettingsEditorClient />` components.
7. Update `tests/i18n.test.ts`, run final `npm run drift:check`, `npm test`, and `npm run build:check`, and sync `docs/SESSION_STATE.md` + `CHANGELOG.md`.

---

## 3. Exact Change Instructions (Steps 1–4)

### Step 1 — SQL Migration & Seed Sync
1. Create `supabase/migrations/20261202000003_create_store_checkout_settings.sql` using the exact SQL from Spec §1.4 (`id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1)`, `whatsapp_phone ~ '^[1-9][0-9]{9,14}$'`, trigger `trg_store_checkout_settings_updated_at`, RLS `SELECT` for `anon, authenticated`, `INSERT`/`UPDATE` for `('admin', 'superadmin')`, `REVOKE DELETE`, default row `INSERT INTO public.store_checkout_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING`).
2. Update `supabase/dashboard-bootstrap.sql`:
   - Current anchor around line 291 (`supabase/dashboard-bootstrap.sql#L286-L291`):
     ```sql
     DROP TRIGGER IF EXISTS trg_editorial_teasers_settings_updated_at ON public.editorial_teasers_settings;
     CREATE TRIGGER trg_editorial_teasers_settings_updated_at
       BEFORE UPDATE ON public.editorial_teasers_settings
       FOR EACH ROW
       EXECUTE FUNCTION public.update_updated_at_column();
     ```
   - Add `CREATE TABLE IF NOT EXISTS public.store_checkout_settings ...` + trigger right after line 291.
   - Add `ALTER TABLE public.store_checkout_settings ENABLE ROW LEVEL SECURITY;` after line 391, public `SELECT` policy after line 465, `INSERT`/`UPDATE` backoffice policies after line 557, include `public.store_checkout_settings` in REVOKE/GRANT blocks (`lines 625, 630, 643, 658, 671`), and seed row `id = 1` after line 915.
3. Update `supabase/seed.sql` right after line 361 (`ON CONFLICT (id) DO NOTHING;`) adding `INSERT INTO public.store_checkout_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;`.

### Step 2 — Modular SSOT Types (`src/types/store-settings.ts` & `src/types/index.ts`)
1. Create `src/types/store-settings.ts` containing `WhatsAppConfig`, `StoreCheckoutSettings`, `StoreCheckoutSettingsUpdateInput`, `StoreCheckoutSettingsLoadResult`, and `StoreCheckoutSettingsSaveResult` (Spec §2.1).
2. Edit `src/types/index.ts`:
   - Delete lines `115-118` (`export interface WhatsAppConfig { ... }`):
     ```ts
     export interface WhatsAppConfig {
       phoneNumber: string; // International format e.g. "6281234567890"
       storeName: string;
     }
     ```
   - Append compact re-export after line `230`:
     ```ts
     export type { WhatsAppConfig, StoreCheckoutSettings, StoreCheckoutSettingsUpdateInput, StoreCheckoutSettingsLoadResult, StoreCheckoutSettingsSaveResult } from './store-settings.ts';
     ```

### Step 3 — Defaults, Validation, `whatsapp.ts` & `mock-data.ts`
1. Create `src/lib/store-settings-defaults.ts`:
   - Export `buildDefaultStoreCheckoutSettings(): StoreCheckoutSettings` returning canonical values (`phoneNumber: '6283144995745'`, `storeName: 'FGR Parfums Official'`, `preOrderLeadTime: '3-7 Hari'`, `bespokeLeadTime: '3-7 Hari Kerja'`, etc.).
2. Update `src/lib/mock-data.ts` lines `1-8`:
   - Current code (`src/lib/mock-data.ts#L5-L8`):
     ```ts
     export const DEFAULT_STORE_CONFIG: WhatsAppConfig = {
       phoneNumber: '6283144995745',
       storeName: 'FGR Parfums Official',
     };
     ```
   - Replace with `import { buildDefaultStoreCheckoutSettings } from './store-settings-defaults.ts';` + `export const DEFAULT_STORE_CONFIG: StoreCheckoutSettings = buildDefaultStoreCheckoutSettings();`.
3. Create `src/lib/store-settings-validation.ts`:
   - Implement `STORE_SETTINGS_LIMITS`, `normalizeWhatsAppPhone(raw)` (strips non-digits; rewrites `'08...'` prefix to `'628...'`), `isValidNormalizedWhatsAppPhone(digits)` (`^[1-9][0-9]{9,14}$`), `containsEmoji(value)`, `normalizeStoreCheckoutSettingsInput(input)`, and `mapDbRowToStoreCheckoutSettings(row)`.
4. Update `src/lib/whatsapp.ts` lines `15-67`, `72-108`, `125-178`:
   - Current single-order & inquiry code (`src/lib/whatsapp.ts#L15-L67`):
     ```ts
     export function generateWhatsAppOrderText(
       payload: WhatsAppOrderPayload,
       storeName: string = 'FGR Parfums'
     ): string {
       const total = payload.totalPrice || payload.unitPrice * payload.qty;
       const priceFormatted = formatRupiah(total);
       const statusNote = payload.isPreOrder ? '\n*Status Pesanan:* PRE-ORDER (Estimasi Pengiriman 3-7 Hari)' : '';

       return `Halo ${storeName}, saya ingin memesan wewangian berikut:
     ```
   - Update `generateWhatsAppOrderText` and `generateBespokeOrderText` to accept `storeNameOrConfig?: string | WhatsAppConfig` (preserving `'FGR Parfums'` default when omitted or `string`, and reading `preOrderLeadTime` / `bespokeLeadTime` / Option A `intro` & `closing` when `WhatsAppConfig` object is passed).
   - Route every `wa.me/${phone}` construction (`L46, L65, L118, L176`) through `normalizeWhatsAppPhone(config.phoneNumber)` instead of bare `.replace(/[^0-9]/g, '')`.

### Step 4 — Data Loader, Cache & Server Action
1. Create `src/lib/store-settings-data.ts` mirroring [src/lib/teasers-data.ts](../../../src/lib/teasers-data.ts) (`loadStoreCheckoutSettingsWithMeta()`, `getStoreCheckoutSettingsWithStatus()`, `saveStoreCheckoutSettingsInDatabase()`, `isMissingStoreSettingsTableError()` for `42P01`/`PGRST205`, memory store + reset helper for unit tests).
2. Edit `src/lib/storefront-cache.ts` (current lines `53-59` model):
   - Add `getCachedStoreCheckoutSettings()` with `'use cache'; cacheTag('store-settings'); return loadStoreCheckoutSettingsWithMeta();`.
3. Create `src/actions/store-settings.ts`:
   - `saveStoreCheckoutSettingsAction(input)`: verify `await resolveBackofficeActor()`, call `saveStoreCheckoutSettingsInDatabase(input)`, and on success execute `updateTag('store-settings')`, `revalidatePath('/', 'layout')`, `revalidatePath('/admin/settings')`.

---

## 4. Exact Change Instructions (Steps 5–7)

### Step 5 — Storefront Context & Checkout/SLA Wiring
1. Create `src/components/common/StoreConfigProvider.tsx`:
   - Client React Context initialized with `DEFAULT_STORE_CONFIG`, exporting `<StoreConfigProvider initialConfig={...}>` and `useStoreConfig(): StoreCheckoutSettings`.
2. Update `src/app/(storefront)/layout.tsx`:
   - Current code (`src/app/(storefront)/layout.tsx#L1-L18`):
     ```tsx
     export default function StorefrontLayout({
       children,
     }: {
       children: React.ReactNode;
     }) {
       return (
         <StorefrontSurface>
           <Header />
           <div className="flex-1 flex flex-col">{children}</div>
           <SiteFooter />
         </StorefrontSurface>
       );
     }
     ```
   - Convert to `async function StorefrontLayout`, load `const { config } = await getCachedStoreCheckoutSettings();`, and wrap `<StorefrontSurface>...</StorefrontSurface>` in `<StoreConfigProvider initialConfig={config}>` (never wrap `<Header />` or `{children}` inside `<Suspense fallback={null}>`; verify `npm run build:check` keeps `/` `○ Static`).
3. Update `src/components/product/WhatsAppOrderButton.tsx`:
   - Current code (`WhatsAppOrderButton.tsx#L18-L26,L78-L80`):
     ```tsx
     export function WhatsAppOrderButton({
       product,
       variant,
       quantity = 1,
       config = DEFAULT_STORE_CONFIG,
     }: WhatsAppOrderButtonProps) {
     ```
     ```tsx
             <span>
               {isPreOrder ? t.product.orderButton.preOrder : t.product.orderButton.orderNow}
             </span>
     ```
   - Read `const contextConfig = useStoreConfig(); const activeConfig = config ?? contextConfig;` (dropping `DEFAULT_STORE_CONFIG` default parameter), pass `preOrderLeadTime={activeConfig.preOrderLeadTime}` into `<DirectOrderModal />`, and render synced Pre-Order button copy (`t.product.orderButton.preOrderLabel(activeConfig.preOrderLeadTime)`).
4. Update `src/components/product/DirectOrderModal.tsx` (`#L10-L21,L108-L112`):
   - Current code (`DirectOrderModal.tsx#L108-L112`):
     ```tsx
                 {isPreOrder && (
                   <span className="mt-1 inline-block rounded-full border border-amber-500/40 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-amber-500">
                     {m.preOrderBadge}
                   </span>
                 )}
     ```
   - Add optional `preOrderLeadTime?: string` prop (or fallback `useStoreConfig().preOrderLeadTime`) and render `{m.preOrderBadgeLabel(activePreOrderLeadTime)}`.
5. Update `src/components/cart/CartSummaryCard.tsx` (`#L7,L41`):
   - Replace `import { DEFAULT_STORE_CONFIG } from '../../lib/mock-data.ts';` with `import { useStoreConfig } from '../common/StoreConfigProvider.tsx';` and swap `DEFAULT_STORE_CONFIG` at `L41` for `const storeConfig = useStoreConfig();`.
6. Update `src/components/bespoke/BespokeCoordinator.tsx` (`241` LOC -> stay `<= 246` LOC!) & `src/components/bespoke/ReviewStep.tsx` (`238` LOC -> stay `<= 244` LOC!):
   - Current code (`BespokeCoordinator.tsx#L15,L55-L68,L85-L97`):
     ```tsx
     import { DEFAULT_STORE_CONFIG } from '../../lib/mock-data.ts';
     ```
     ```tsx
       const whatsAppInquiryUrl = useMemo(
         () => generateBespokeInquiryUrl(DEFAULT_STORE_CONFIG),
         []
       );
       ...
         return generateBespokeInquiryUrl(DEFAULT_STORE_CONFIG, {
           occasion: c.restockOccasion(sizeList || '30ml / 50ml'),
         });
       }, [vessels, c]);
     ```
     ```tsx
       const whatsAppOrderUrl = useMemo(
         () =>
           state.step === 4
             ? generateBespokeOrderUrl(
                 state.formula,
                 pricing,
                 DEFAULT_STORE_CONFIG,
                 recipient,
                 selectedVesselDisplayName
               )
             : '',
         [state.step, state.formula, pricing, recipient, selectedVesselDisplayName]
       );
     ```
   - Replace `DEFAULT_STORE_CONFIG` with `const storeConfig = useStoreConfig();` and add `storeConfig` to the three `useMemo` dependency arrays. Pass `bespokeLeadTime={storeConfig.bespokeLeadTime}` into `<ReviewStep />` (or call `useStoreConfig().bespokeLeadTime` inside `ReviewStep.tsx`).
   - Current code (`ReviewStep.tsx#L180-L186`):
     ```tsx
           {/* Maturation Notice */}
           <div className="rounded-lg border border-[var(--gold-border)] bg-[var(--gold-soft)] p-3.5 text-xs text-[var(--ink)]/80">
             <span className="font-mono text-[10px] uppercase tracking-wider font-semibold text-[var(--gold-strong)] block mb-1">
               {rv.coldAgingTitle}
             </span>
             {rv.coldAgingBody}
           </div>
     ```
   - Update `coldAgingTitle` in `src/lib/i18n/bespoke.ts` (`#L115,L230`) + `bespoke-types.ts` to take `(leadTime?: string)` defaulting to `'3–7 Business Days'` / `'3–7 Hari Kerja'` (keeping `bespoke.ts <= 240` LOC!). Also align `src/lib/i18n/common.ts` `L96, L151` (`3–5` -> `3–7`).

### Step 6 — Backoffice `/admin/settings` UI, Tab & i18n
1. Update `src/components/admin/AdminHeaderTabs.tsx` (`#L18-L32`):
   - Add `const isSettings = pathname.startsWith('/admin/settings');` and push `{ href: '/admin/settings', label: labels.settings, active: isSettings }` into `tabs` (both `admin` & `superadmin` access `/admin/settings` cleanly).
2. Add `src/lib/i18n/admin-settings.ts` and register `settings` across `admin-types.ts`, `admin-catalog.ts` (`tabs.settings`, `header` copy), `admin-pages.ts`, `admin-ops-types.ts`, and `admin.ts`.
3. Create `src/app/admin/settings/page.tsx` (`<AdminHeaderTabs />`, `<AdminPageHeader section="settings" />`, `<Suspense>` calling `getStoreCheckoutSettingsWithStatus()`).
4. Create `src/components/admin/settings/{StoreSettingsEditorClient,StoreSettingsForm,WhatsAppPreviewPanel}.tsx` (`<= 230` LOC each), including `PGRST205` missing-migration banner, phone normalization feedback + live `https://wa.me/...` display, 4-touchpoint chat simulator tabs, clickable `Test wa.me Link ↗`, Reset Defaults, & Save action.

### Step 7 — Tests, Build Gates & Governance Sync
1. Create `tests/store-settings.test.ts` (phone `08... -> 628...` normalization, `< 10` / `> 15` rejection, zero-emoji check, fallback loader parity, action auth check).
2. Update `tests/whatsapp.test.ts` (verify `WhatsAppConfig` Option A intro/closing/lead-time overrides + preserve all existing tests green) and `tests/i18n.test.ts` (`7` tabs + `settings` parity + SLA helpers).
3. Run `npm run drift:check && npm test && npm run build:check` verifying `/` remains `○` Static, `0` failed tests, and `0` LOC/SSOT violations.
4. Update `docs/SESSION_STATE.md` and `CHANGELOG.md`.

---

## 5. Acceptance Criteria Checklist
- [x] `public.store_checkout_settings` migration + `dashboard-bootstrap.sql` & `seed.sql` enforced cleanly with `id = 1`, `^[1-9][0-9]{9,14}$` phone CHECK, and `('admin', 'superadmin')` writes.
- [x] Zero hardcoded `DEFAULT_STORE_CONFIG` imports left inside checkout UI components ([WhatsAppOrderButton.tsx](../../../src/components/product/WhatsAppOrderButton.tsx), [CartSummaryCard.tsx](../../../src/components/cart/CartSummaryCard.tsx), [BespokeCoordinator.tsx](../../../src/components/bespoke/BespokeCoordinator.tsx)).
- [x] Phone normalization (`08...` -> `628...`) & zero-emoji invariant verified cleanly before DB write and inside URL builders.
- [x] `/products/[slug]` Pre-Order CTA/modal badge & `/bespoke` cold-maceration SLA notice display CS-configured lead times.
- [x] `/admin/settings` accessible by both `admin` & `superadmin` with live sanitized `Test wa.me` link & 4-channel preview.
- [x] Non-goal files (`ApothecaryTicker.tsx`, `SiteFooter.tsx`, `BrandManifesto.tsx`, `bespoke.ts` packaging fee) untouched.
- [x] `npm run drift:check`, `npm test`, and `npm run build:check` (`/` `○ Static`) all pass cleanly.



