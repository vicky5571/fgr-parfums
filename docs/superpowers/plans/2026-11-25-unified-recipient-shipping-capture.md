# Implementation Plan: Unified Recipient & Shipping Address Capture Across WhatsApp Checkout Flows

**Date:** 2026-11-25  
**Status:** Implemented & Verified  
**Spec:** `docs/superpowers/specs/2026-11-25-unified-recipient-shipping-capture-design.md`  
**Refs:** ADR-0027, ADR-0008, ADR-0012, ADR-0025

---

## 1. File Manifest & Complexity Budget (< 250 LOC Guard)

| File Path | Action | Estimated LOC | Responsibility |
| :--- | :--- | :--- | :--- |
| `src/types/checkout.ts` | Create | ~22 LOC | SSOT contracts `RecipientDetails`, `RecipientValidationErrors`, `RecipientValidationResult` |
| `src/types/index.ts` | Modify | ~241 LOC | Re-export checkout recipient types cleanly under 250 LOC limit |
| `src/lib/recipient-store.ts` | Create | ~115 LOC | Pure sanitizer/validator, `sessionStorage` draft persistence, `useRecipientDetails` hook |
| `src/lib/whatsapp.ts` | Modify | ~192 LOC | Optional `recipient?: RecipientDetails` support on bespoke order text & URL generators |
| `tests/recipient.test.ts` | Create | ~75 LOC | Unit tests for sanitization, required field rules, and memory/storage fallbacks |
| `tests/bespoke.test.ts` | Modify | ~230 LOC | Add bespoke WhatsApp buyer/shipping serialization assertions |
| `src/components/common/RecipientDetailsForm.tsx` | Create | ~135 LOC | Reusable dual-variant (`atelier` / `bespoke`) 3-field recipient form with error focus ref |
| `src/components/cart/CartSummaryCard.tsx` | Modify | ~125 LOC | Replace local state inputs with `useRecipientDetails()` + `<RecipientDetailsForm />` + click guard |
| `src/components/product/DirectOrderModal.tsx` | Create | ~135 LOC | Accessible pre-checkout sheet for direct PDP purchases before WA handoff |
| `src/components/product/WhatsAppOrderButton.tsx` | Modify | ~92 LOC | Open `DirectOrderModal` on click and feed `useRecipientDetails()` into WA payload |
| `src/components/bespoke/BespokeCoordinator.tsx` | Modify | ~172 LOC | Connect `useRecipientDetails()` into `generateBespokeOrderUrl()` and `ReviewStep` props |
| `src/components/bespoke/ReviewStep.tsx` | Modify | ~232 LOC | Embed `<RecipientDetailsForm variant="bespoke" />` + order link validation guard |

---

## 2. Dependency-Ordered Engineering Phases

### Phase 1: SSOT Types, Pure Validation/Draft Store & WhatsApp Serialization (Test-First)
- [x] **1.1 Checkout SSOT Types (`src/types/checkout.ts` + re-export in `src/types/index.ts`):**
  - Define `RecipientDetails`, `RecipientValidationErrors`, and `RecipientValidationResult`.
  - Re-export from `src/types/index.ts` (+2 lines $\rightarrow$ 241 LOC).
- [x] **1.2 Pure Validator & Draft Store (`src/lib/recipient-store.ts`):**
  - Implement `sanitizeRecipientInput(value, maxLength)`, `validateRecipientDetails(details)`, and `useRecipientDetails()` via `useSyncExternalStore` backed by `sessionStorage` + in-memory fallback.
- [x] **1.3 Bespoke WhatsApp Buyer Serialization (`src/lib/whatsapp.ts`):**
  - Extend `generateBespokeOrderText` and `generateBespokeOrderUrl` with additive `recipient?: RecipientDetails` parameter outputting `*Data Pembeli:*`.
- [x] **1.4 Unit Tests First (`tests/recipient.test.ts`, `tests/bespoke.test.ts`):**
  - Cover invalid short name/address, valid recipient normalization, blank-notes `'-'` fallback, and bespoke payload buyer block.
  - **Verification Gate 1:** `node --experimental-strip-types --test tests/recipient.test.ts tests/bespoke.test.ts tests/whatsapp.test.ts && npm run drift:check`.

### Phase 2: Shared Dual-Theme Form Primitive
- [x] **2.1 Atomic Form Component (`src/components/common/RecipientDetailsForm.tsx`):**
  - Render `Nama Pemesan *`, `Alamat Pengiriman *` (`<textarea rows={3}>`), and `Catatan Tambahan (Opsional)`.
  - Support `variant?: 'atelier' | 'bespoke'`, `idPrefix`, `aria-invalid`, `aria-describedby`, and `firstInputRef`.
  - Ensure zero emojis (only crisp text + Tailwind border/focus states).
  - **Verification Gate 2:** `npx tsc --noEmit && npm run drift:check`.

### Phase 3: Checkout Entry-Point Integrations
*(Depends strictly on Phase 1 & Phase 2 completion.)*
- [x] **3.1 Cart Checkout Unified Form (`src/components/cart/CartSummaryCard.tsx`):**
  - Remove local `customerName`/`shippingAddress`/`notes` `useState`.
  - Bind `useRecipientDetails()`, render `<RecipientDetailsForm variant="atelier" idPrefix="cart" />`, and validate inside `onClick` on `Pesan Semua lewat WhatsApp`.
- [x] **3.2 Product Detail Pre-Checkout Modal (`src/components/product/DirectOrderModal.tsx` & `WhatsAppOrderButton.tsx`):**
  - Create accessible modal (`role="dialog"`, Escape & backdrop dismiss, itemized single-bottle summary pill, `<RecipientDetailsForm variant="atelier" />`, and validated `<a href={whatsappUrl}>` CTA).
  - Refactor `WhatsAppOrderButton.tsx` so clicking the CTA opens `DirectOrderModal`. Keep `ProductDetailClient.tsx` `"Tambah ke Keranjang"` 1-click untouched.
- [x] **3.3 Bespoke Stage 05 Buyer Capture (`src/components/bespoke/BespokeCoordinator.tsx` & `ReviewStep.tsx`):**
  - Bind `useRecipientDetails()` in `BespokeCoordinator.tsx` and pass recipient props + `generateBespokeOrderUrl(..., recipient)` to `ReviewStep`.
  - Mount `<RecipientDetailsForm variant="bespoke" idPrefix="bespoke" />` inside `ReviewStep.tsx` above the order CTA, validating order clicks while leaving `"Konsultasi Bersama Perfumer"` unblocked.
  - **Verification Gate 3:** `npm run drift:check && npm test && npm run build:check`.

### Phase 4: Handover & Manual QA Readiness
- [x] **4.1 Handover Document (`docs/superpowers/handover-unified-recipient-shipping-capture.md`):** Complete execution-ready recipe.
- [x] **4.2 Session State Tracking (`docs/SESSION_STATE.md`):** Record completion of Planning Artifacts (ADR-0027, Spec, Plan, Handover) and full implementation.

---

## 3. Risks & Mitigations

| Risk | Mitigation |
| :--- | :--- |
| `src/types/index.ts` or `ReviewStep.tsx` exceeds 250 LOC (`drift:check` fail) | Isolate new types in `src/types/checkout.ts` (re-export 2 lines) and extract shared form + validation UI into `RecipientDetailsForm.tsx` and `recipient-store.ts`. |
| Instagram / TikTok WebView blocks `window.open()` on validated click | Keep every final WhatsApp CTA as a native `<a href={waUrl} target="_blank" rel="noopener noreferrer">` using `e.preventDefault()` only when validation fails. |
| SSR hydration warning from reading `sessionStorage` on first paint | Match `src/lib/cart-store.ts`: use `useSyncExternalStore` returning `EMPTY_RECIPIENT` in `getServerSnapshot()`. |  
