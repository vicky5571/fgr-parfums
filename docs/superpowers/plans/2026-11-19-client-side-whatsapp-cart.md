# Implementation Plan: Client-Side WhatsApp Bundle Cart

- **Date:** 2026-11-19
- **Status:** Approved
- **Refs:** ADR-0008, Spec-2026-11-19-client-side-whatsapp-cart-design.md

---

## 1. Phased Tasks & Checklists

### Phase 1: SSOT Domain Types & Pure WhatsApp Bundler Logic
- [ ] Add `CartItem` and `MultiItemWhatsAppOrderPayload` interfaces to `src/types/index.ts`.
- [ ] Add `generateMultiItemWhatsAppOrderText` and `generateMultiItemWhatsAppOrderUrl` to `src/lib/whatsapp.ts`.
- [ ] Add unit tests in `tests/whatsapp.test.ts` verifying multi-item calculation, PO labels, and URL encoding.
- [ ] Verification gate: `npm test` (0 failures).

### Phase 2: Client-Side Cart Store & LocalStorage Hook
- [ ] Create `src/lib/cart-store.ts` implementing lightweight client store with SSR hydration safety (`isHydrated`).
- [ ] Implement actions: `addItem`, `updateQuantity`, `removeItem`, `clearCart`.
- [ ] Add unit tests in `tests/cart.test.ts` verifying state transitions.
- [ ] Verification gate: `npm test` (0 failures).

### Phase 3: Header Nav Cart Badge Integration
- [ ] Update `src/components/common/Header.tsx` to include cart link with badge count (`[👜 N]`).
- [ ] Verification gate: `npm run build:check`.

### Phase 4: Product Detail Dual-Action CTAs
- [ ] Update `src/app/products/[slug]/page.tsx` (or action subcomponent):
  - Quantity counter (`− [ 1 ] +`).
  - "Tambah ke Keranjang" button with temporary inline toast.
  - "Beli Langsung via WA" button.
- [ ] Verification gate: `npm run build:check`.

### Phase 5: Dedicated Cart Page (`/cart`)
- [ ] Create `src/components/cart/CartEmptyState.tsx` (< 50 LOC).
- [ ] Create `src/components/cart/CartItemList.tsx` (< 100 LOC).
- [ ] Create `src/components/cart/CartSummaryCard.tsx` (< 120 LOC).
- [ ] Create `src/app/cart/page.tsx` assembling components (< 80 LOC).
- [ ] Verification gate: `npm run drift:check && npm test && npm run build:check`.

---

## 2. File Manifest & LOC Estimates

| File Path | Responsibility | Estimated LOC | Invariant Limit |
| :--- | :--- | :--- | :--- |
| `src/types/index.ts` | Add `CartItem` & `MultiItemWhatsAppOrderPayload` | +25 LOC (~140 LOC total) | < 250 LOC |
| `src/lib/whatsapp.ts` | Add multi-item order generator functions | +35 LOC (~95 LOC total) | < 250 LOC |
| `src/lib/cart-store.ts` | LocalStorage cart store & React hook | ~85 LOC | < 250 LOC |
| `src/components/common/Header.tsx` | Add cart badge indicator | +15 LOC (~135 LOC total) | < 250 LOC |
| `src/app/products/[slug]/page.tsx` | Add dual CTAs & quantity stepper | +30 LOC (~180 LOC total) | < 250 LOC |
| `src/components/cart/CartEmptyState.tsx` | Empty cart illustration & catalog CTA | ~40 LOC | < 250 LOC |
| `src/components/cart/CartItemList.tsx` | Line items list with quantity controls | ~90 LOC | < 250 LOC |
| `src/components/cart/CartSummaryCard.tsx` | Subtotal, customer brief, & WhatsApp CTA | ~110 LOC | < 250 LOC |
| `src/app/cart/page.tsx` | Dedicated `/cart` page coordinator | ~70 LOC | < 250 LOC |
| `tests/whatsapp.test.ts` | Unit tests for multi-item WhatsApp generator | +30 LOC (~95 LOC total) | < 250 LOC |
| `tests/cart.test.ts` | Unit tests for cart store actions | ~50 LOC | < 250 LOC |

---

## 3. Strict Invariants
- All files strictly < 250 LOC.
- SSOT maintained exclusively in `src/types/index.ts`.
- Hydration safe: No SSR mismatches on `localStorage` read.
- Zero broken links; full test suite passing with 0 failures.

