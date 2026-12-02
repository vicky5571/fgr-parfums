# Implementation Plan: Store Checkout Settings & WhatsApp Configuration (`/admin/settings`)

- **Date:** 2026-12-02
- **Status:** Completed & Verified
- **ADR:** [ADR-0059](../../adr/0059-store-checkout-settings-and-whatsapp-config.md)
- **Spec:** [2026-12-02-store-checkout-settings-design.md](../specs/2026-12-02-store-checkout-settings-design.md)
- **Handover:** [handover-store-checkout-settings.md](handover-store-checkout-settings.md)
- **Plans Directory:** [README.md](README.md)

---

## 1. Execution Phases

### Phase 1: Database Schema, Seeds & SSOT Types
- [x] **1.1** Create `supabase/migrations/20261202000003_create_store_checkout_settings.sql` implementing `public.store_checkout_settings` (`id = 1`, `whatsapp_phone ~ '^[1-9][0-9]{9,14}$'`, trigger `trg_store_checkout_settings_updated_at`, RLS `SELECT` public + `INSERT`/`UPDATE` `('admin', 'superadmin')`, `REVOKE DELETE`, default row seed `id = 1`).
- [x] **1.2** Sync identical DDL, trigger, RLS policies, REVOKE/GRANT grants, and `INSERT ... ON CONFLICT (id) DO NOTHING` into [supabase/dashboard-bootstrap.sql](../../../supabase/dashboard-bootstrap.sql) (`L291`, `L391`, `L465`, `L558`, `L625..674`, `L916`) and [supabase/seed.sql](../../../supabase/seed.sql) (`L361+`).
- [x] **1.3** Create `src/types/store-settings.ts` (`WhatsAppConfig` optional Option A framing/SLA fields, `StoreCheckoutSettings`, `StoreCheckoutSettingsUpdateInput`, `StoreCheckoutSettingsLoadResult`, `StoreCheckoutSettingsSaveResult`) and update [src/types/index.ts](../../../src/types/index.ts) (`230 -> 226` LOC, strictly `<= 250` LOC).
- **Gate:** Confirm SQL is idempotent and `src/types/index.ts` stays `<= 250` LOC via `wc -l`.

### Phase 2: Validation, Normalization, Pure WhatsApp Generators & Unit Tests
- [x] **2.1** Create `src/lib/store-settings-defaults.ts` (`buildDefaultStoreCheckoutSettings()`) and align `DEFAULT_STORE_CONFIG` in [src/lib/mock-data.ts](../../../src/lib/mock-data.ts#L5-L8).
- [x] **2.2** Create `src/lib/store-settings-validation.ts` (`STORE_SETTINGS_LIMITS`, `normalizeWhatsAppPhone()` converting `08... -> 628...`, `isValidNormalizedWhatsAppPhone()`, `containsEmoji()`, `normalizeStoreCheckoutSettingsInput()`, `mapDbRowToStoreCheckoutSettings()`).
- [x] **2.3** Extend [src/lib/whatsapp.ts](../../../src/lib/whatsapp.ts) cleanly with backwards-compatible `storeNameOrConfig?: string | WhatsAppConfig` overloads on `generateWhatsAppOrderText` & `generateBespokeOrderText`, phone normalization via `normalizeWhatsAppPhone()` on all URL builders, Option A framing composition (`Halo <StoreName>, <intro>` + SLA tokens), and locked itemized/buyer blocks.
- [x] **2.4** Add `tests/store-settings.test.ts` and extend [tests/whatsapp.test.ts](../../../tests/whatsapp.test.ts) testing `08... -> 628...` normalization, invalid lengths, emoji rejection, and Option A message generation.
- **Gate:** `node --test tests/whatsapp.test.ts tests/store-settings.test.ts tests/bespoke.test.ts` passes with `0` failures.

### Phase 3: Server Data Loader, `'use cache'`, Context & Storefront Wiring
- [x] **3.1** Create `src/lib/store-settings-data.ts` (`loadStoreCheckoutSettingsWithMeta()`, `getStoreCheckoutSettingsWithStatus()`, `saveStoreCheckoutSettingsInDatabase()`, `PGRST205` / `42P01` fallback, offline memory store).
- [x] **3.2** Add `getCachedStoreCheckoutSettings()` (`'use cache'`, `cacheTag('store-settings')`) in [src/lib/storefront-cache.ts](../../../src/lib/storefront-cache.ts), and create [src/actions/store-settings.ts](../../../src/actions/store-settings.ts) (`saveStoreCheckoutSettingsAction` calling `resolveBackofficeActor()`, `updateTag('store-settings')`, and path revalidations).
- [x] **3.3** Create [src/components/common/StoreConfigProvider.tsx](../../../src/components/common/StoreConfigProvider.tsx) (`DEFAULT_STORE_CONFIG` default context) and mount cleanly in [src/app/(storefront)/layout.tsx](../../../src/app/(storefront)/layout.tsx) feeding cached settings without blocking `<Header />` or `{children}`.
- [x] **3.4** Wire `useStoreConfig()` into:
  - [WhatsAppOrderButton.tsx](../../../src/components/product/WhatsAppOrderButton.tsx) + [DirectOrderModal.tsx](../../../src/components/product/DirectOrderModal.tsx) (`preOrderLeadTime` SLA badge & WA URL)
  - [CartSummaryCard.tsx](../../../src/components/cart/CartSummaryCard.tsx)
  - [BespokeCoordinator.tsx](../../../src/components/bespoke/BespokeCoordinator.tsx) + [ReviewStep.tsx](../../../src/components/bespoke/ReviewStep.tsx) (`coldAgingTitle(bespokeLeadTime)` synced cold maceration ETA notice)
  - Update UI SLA i18n copy in `src/lib/i18n/product.ts`, `src/lib/i18n/bespoke.ts`, and align `src/lib/i18n/common.ts`.
- **Gate:** Run `npm run drift:check && npm test && npm run build:check` verifying `cacheComponents: true` preserves `○ Static` on `/` and zero files exceed `250` LOC.

### Phase 4: Backoffice `/admin/settings` UI & i18n
- [x] **4.1** Create `src/lib/i18n/admin-settings.ts`, wire `'settings'` across `admin-types.ts`, `admin-catalog.ts` (`tabs.settings`), `admin-pages.ts`, `admin-ops-types.ts`, and `admin.ts`, and extend [tests/i18n.test.ts](../../../tests/i18n.test.ts) parity assertions.
- [x] **4.2** Register 7th tab in [AdminHeaderTabs.tsx](../../../src/components/admin/AdminHeaderTabs.tsx) (`href: '/admin/settings'`, accessible to both `admin` and `superadmin`).
- [x] **4.3** Build `src/app/admin/settings/page.tsx` and modular `< 250` LOC components:
  - `src/components/admin/settings/StoreSettingsEditorClient.tsx`
  - `src/components/admin/settings/StoreSettingsForm.tsx` (live `08 -> 62` normalization feedback & length counters)
  - `src/components/admin/settings/WhatsAppPreviewPanel.tsx` (4-touchpoint chat preview + clickable `Test wa.me Link ↗`)

### Phase 5: Final Verification & Documentation Handoff
- [x] **5.1** Verify all verification gates (`npm run drift:check`, `npm test`, `npm run build:check`) exit `0` after final edit.
- [x] **5.2** Verify non-goal files (`ApothecaryTicker.tsx`, `SiteFooter.tsx`, `BrandManifesto.tsx`, `bespoke.ts` packaging fee) have zero git diff.
- [x] **5.3** Update [docs/SESSION_STATE.md](../../../docs/SESSION_STATE.md) and `CHANGELOG.md` referencing `ADR-0059` + SQL run instructions for `20261202000003`.

---

## 2. File Manifest & LOC Targets

| File | Action | Purpose | Target LOC |
| :--- | :--- | :--- | :--- |
| `supabase/migrations/20261202000003_create_store_checkout_settings.sql` | Create | Singleton table, constraints, RLS, seed | ~55 |
| `supabase/dashboard-bootstrap.sql` & `supabase/seed.sql` | Modify | Keep bootstrap & seed parity | Existing + ~55 |
| `src/types/store-settings.ts` & `src/types/index.ts` | Create / Modify | SSOT types & re-exports | ~45 / <= 235 |
| `src/lib/store-settings-defaults.ts` & `src/lib/store-settings-validation.ts` | Create | Canonical defaults & phone/emoji validation | ~50 / ~145 |
| `src/lib/whatsapp.ts` & `src/lib/mock-data.ts` | Modify | Option A framing & `DEFAULT_STORE_CONFIG` alias | ~195 / ~192 |
| `src/lib/store-settings-data.ts` & `src/lib/storefront-cache.ts` | Create / Modify | Supabase loader (`PGRST205` fallback) & cache | ~125 / ~88 |
| `src/actions/store-settings.ts` | Create | Backoffice save action + `updateTag` | ~45 |
| `src/components/common/StoreConfigProvider.tsx` & `src/app/(storefront)/layout.tsx` | Create / Modify | Non-blocking storefront context provider | ~38 / ~32 |
| `WhatsAppOrderButton.tsx`, `DirectOrderModal.tsx`, `CartSummaryCard.tsx`, `BespokeCoordinator.tsx`, `ReviewStep.tsx` | Modify | Consume `useStoreConfig()` + sync UI SLA | <= 245 each |
| `src/lib/i18n/{admin-settings,admin-types,admin-catalog,admin-pages,admin-ops-types,admin,product,bespoke,common}.ts` | Create / Modify | Admin Settings + SLA i18n labels | <= 240 each |
| `AdminHeaderTabs.tsx` & `src/app/admin/settings/page.tsx` | Modify / Create | 7th Admin tab & settings route | ~56 / ~40 |
| `src/components/admin/settings/{StoreSettingsEditorClient,StoreSettingsForm,WhatsAppPreviewPanel}.tsx` | Create | Form, live preview, phone test link | ~225 / ~215 / ~165 |
| `tests/store-settings.test.ts`, `tests/whatsapp.test.ts`, `tests/i18n.test.ts` | Create / Modify | Unit, formatting & i18n parity coverage | ~150 / ~220 / existing |

---

## 3. Risks & Mitigations

| Risk | Impact | Mitigation |
| :--- | :--- | :--- |
| Next 16 `cacheComponents: true` flags layout `await` | Build failure or dynamic `/` | Verify early at Phase 3 Gate; fall back to non-blocking `<StoreConfigHydrator>` inside `<Suspense fallback={null}>` without hiding children |
| Tight `250` LOC limit on `BespokeCoordinator` (`241`), `ReviewStep` (`238`), `bespoke.ts` (`238`) | Fails `npm run drift:check` | Keep edits <= 5 lines per file; avoid inline multiline JSX; extract small label helpers if close |
| Pre-migration runtime query throws `PGRST205` / `42P01` before SQL runs in Dashboard | Storefront checkout breaks | Mirror `teasers-data.ts` missing-table handler returning `DEFAULT_STORE_CONFIG` safely |
| Invalid `08...` number breaks `wa.me` links | Customer cannot open CS chat | Auto-normalize `08 -> 628` + enforce `^[1-9][0-9]{9,14}$` in TypeScript & SQL `CHECK` |


