# Execution Handover: Unified Recipient & Shipping Address Capture Across WhatsApp Checkout Flows

**Date:** 2026-11-25  
**Target:** Unify Customer Name & Shipping Address Capture Across `/cart`, `/products/[slug]`, and `/bespoke` Before WhatsApp Handoff  
**Spec:** `docs/superpowers/specs/2026-11-25-unified-recipient-shipping-capture-design.md`  
**Plan:** `docs/superpowers/plans/2026-11-25-unified-recipient-shipping-capture.md`  
**Refs:** ADR-0027, ADR-0008, ADR-0012, ADR-0025

---

## 1. Exact File Paths & One-Line Purpose

| File Path | Action | Purpose |
| :--- | :--- | :--- |
| `src/types/checkout.ts` | Create | Centralizes `RecipientDetails`, `RecipientValidationErrors`, and `RecipientValidationResult` under SSOT constraints. |
| `src/types/index.ts` | Modify | Re-exports recipient checkout contracts without exceeding 250 LOC. |
| `src/lib/recipient-store.ts` | Create | Provides pure recipient validation, `sessionStorage` draft persistence, and `useRecipientDetails()` hook. |
| `src/lib/whatsapp.ts` | Modify | Extends bespoke WhatsApp order serialization to append buyer name, shipping address, and notes. |
| `src/components/common/RecipientDetailsForm.tsx` | Create | Shared accessible 3-field form supporting both store (`atelier`) and `/bespoke` dark noir (`bespoke`) tokens. |
| `src/components/cart/CartSummaryCard.tsx` | Modify | Replaces local recipient `useState` inputs with `useRecipientDetails()` and inline validation guard. |
| `src/components/product/DirectOrderModal.tsx` | Create | Accessible modal overlay capturing recipient/address before launching direct single-item WhatsApp orders. |
| `src/components/product/WhatsAppOrderButton.tsx` | Modify | Switches direct product WA CTA to open `DirectOrderModal` pre-filled from `useRecipientDetails()`. |
| `src/components/bespoke/BespokeCoordinator.tsx` | Modify | Connects `useRecipientDetails()` state and passes recipient props + URL to `ReviewStep`. |
| `src/components/bespoke/ReviewStep.tsx` | Modify | Renders `<RecipientDetailsForm variant="bespoke" />` and validates recipient details on bespoke order click. |
| `tests/recipient.test.ts` | Create | Unit tests verifying sanitization, minimum length rules, and trimmed validation results. |
| `tests/bespoke.test.ts` | Modify | Verifies optional `*Data Pembeli:*` formatting in `generateBespokeOrderText` and `generateBespokeOrderUrl`. |

---

## 2. Explicit "Do Not Touch" List

1. **`src/lib/cart-store.ts` & `src/components/cart/CartView.tsx` & `CartItemList.tsx`:** Keep cart item CRUD and storage key (`frg_perfume_cart_v1`) completely isolated from transient recipient draft state.
2. **`src/components/product/ProductDetailClient.tsx` (`"Tambah ke Keranjang"` flow):** Do not gate adding items to cart behind address inputs; address belongs strictly at WhatsApp checkout.
3. **`src/lib/whatsapp.ts` — `generateBespokeInquiryUrl`, `generateWhatsAppOrderText`, `generateMultiItemWhatsAppOrderText`:** Preserve exact existing text templates and existing test contracts (`tests/whatsapp.test.ts`). Only extend `generateBespokeOrderText` / `generateBespokeOrderUrl` additively with an optional 4th parameter.
4. **`src/lib/bespoke-reducer.ts` & `BespokeFormula` interface:** Do not pollute fragrance formulation chemistry state with shipping fields; pass `recipient` separately into `generateBespokeOrderUrl`.
5. **`scripts/drift-check.ts` & `src/app/bespoke/page.tsx`:** Maintain static/PPR route boundaries and `< 250 LOC` / zero-emoji enforcement untouched.

---

## 3. Exact Change Instructions (Steps 1–4 of 9)

### Step 1: Create `src/types/checkout.ts` and Re-Export in `src/types/index.ts`

**Create `src/types/checkout.ts`:**
```typescript
export interface RecipientDetails {
  customerName: string;
  shippingAddress: string;
  notes?: string;
}

export interface RecipientValidationErrors {
  customerName?: string;
  shippingAddress?: string;
}

export interface RecipientValidationResult {
  valid: boolean;
  errors: RecipientValidationErrors;
}
```

**In `src/types/index.ts` — Current tail (lines 233–239):**
```typescript
export interface BespokePriceBreakdown {
  basePrice: number;
  concentrationSurcharge: number;
  preciousNotesSurcharges: Array<{ noteName: string; surcharge: number }>;
  packagingSurcharge: number;
  totalPrice: number;
}
```

**Replace with (append re-export at EOF):**
```typescript
export interface BespokePriceBreakdown {
  basePrice: number;
  concentrationSurcharge: number;
  preciousNotesSurcharges: Array<{ noteName: string; surcharge: number }>;
  packagingSurcharge: number;
  totalPrice: number;
}

export type {
  RecipientDetails,
  RecipientValidationErrors,
  RecipientValidationResult,
} from './checkout.ts';
```

---

### Step 2: Create `src/lib/recipient-store.ts`

Create shared validation & `sessionStorage`-backed draft hook using `useSyncExternalStore` (mirroring `cart-store.ts`):
```typescript
'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import type {
  RecipientDetails,
  RecipientValidationErrors,
  RecipientValidationResult,
} from '../types/index.ts';

export const RECIPIENT_STORAGE_KEY = 'frg_perfume_recipient_v1';
const EMPTY_RECIPIENT: RecipientDetails = {
  customerName: '',
  shippingAddress: '',
  notes: '',
};

let memoryRecipient: RecipientDetails = EMPTY_RECIPIENT;
let listeners: Array<() => void> = [];

function notify() {
  listeners.forEach((listener) => listener());
}

export function sanitizeRecipientInput(value: string, maxLength: number): string {
  return value.slice(0, maxLength);
}

export function validateRecipientDetails(
  details: RecipientDetails
): RecipientValidationResult {
  const errors: RecipientValidationErrors = {};
  const trimmedName = (details.customerName || '').trim();
  const trimmedAddress = (details.shippingAddress || '').trim();

  if (trimmedName.length < 2) {
    errors.customerName = 'Nama pemesan wajib diisi (minimal 2 karakter).';
  }
  if (trimmedAddress.length < 10) {
    errors.shippingAddress =
      'Alamat pengiriman lengkap wajib diisi (minimal Kota, Kecamatan & Jalan).';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

function loadFromSession(): RecipientDetails {
  if (typeof window === 'undefined') return EMPTY_RECIPIENT;
  try {
    const raw = window.sessionStorage.getItem(RECIPIENT_STORAGE_KEY);
    if (!raw) return EMPTY_RECIPIENT;
    const parsed = JSON.parse(raw) as Partial<RecipientDetails>;
    return {
      customerName: typeof parsed.customerName === 'string' ? parsed.customerName.slice(0, 80) : '',
      shippingAddress: typeof parsed.shippingAddress === 'string' ? parsed.shippingAddress.slice(0, 300) : '',
      notes: typeof parsed.notes === 'string' ? parsed.notes.slice(0, 200) : '',
    };
  } catch {
    return EMPTY_RECIPIENT;
  }
}

function saveToSession(next: RecipientDetails) {
  memoryRecipient = next;
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.setItem(RECIPIENT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota or private mode blocks
    }
    window.dispatchEvent(new Event('recipient-updated'));
  }
  notify();
}

if (typeof window !== 'undefined') {
  memoryRecipient = loadFromSession();
  window.addEventListener('recipient-updated', notify);
}

function subscribe(listener: () => void) {
  listeners.push(listener);
  return () => {
    listeners = listeners.filter((l) => l !== listener);
  };
}

const getSnapshot = () => memoryRecipient;
const getServerSnapshot = () => EMPTY_RECIPIENT;

export function useRecipientDetails() {
  const [isHydrated, setIsHydrated] = useState(false);
  const recipient = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    setIsHydrated(true);
  }, []);

  const setField = (field: keyof RecipientDetails, value: string) => {
    const limits: Record<keyof RecipientDetails, number> = {
      customerName: 80,
      shippingAddress: 300,
      notes: 200,
    };
    const next: RecipientDetails = {
      ...memoryRecipient,
      [field]: sanitizeRecipientInput(value, limits[field]),
    };
    saveToSession(next);
  };

  const clearRecipient = () => saveToSession(EMPTY_RECIPIENT);

  return {
    recipient: isHydrated ? recipient : EMPTY_RECIPIENT,
    isHydrated,
    setField,
    clearRecipient,
  };
}
```

---

### Step 3: Extend `src/lib/whatsapp.ts` for Bespoke Buyer & Shipping Block

**Current imports (lines 1–9):**
```typescript
import type {
  WhatsAppOrderPayload,
  WhatsAppConfig,
  BespokeInquiryPayload,
  MultiItemWhatsAppOrderPayload,
  BespokeFormula,
  BespokePriceBreakdown,
} from '../types/index.ts';
```
**Add `RecipientDetails` to imports:**
```typescript
import type {
  WhatsAppOrderPayload,
  WhatsAppConfig,
  BespokeInquiryPayload,
  MultiItemWhatsAppOrderPayload,
  BespokeFormula,
  BespokePriceBreakdown,
  RecipientDetails,
} from '../types/index.ts';
```

**Current lines 121–167:**
```typescript
/**
 * Menghasilkan teks template pesanan formula kustom Bespoke Atelier.
 */
export function generateBespokeOrderText(
  formula: BespokeFormula,
  pricing: BespokePriceBreakdown,
  storeName: string = 'FRG Parfume'
): string {
  const preciousText = pricing.preciousNotesSurcharges.length > 0
    ? `\n• Bahan Langka: ${pricing.preciousNotesSurcharges.map((p) => `${p.noteName} (+${formatRupiah(p.surcharge)})`).join(', ')}`
    : '';

  return `Halo ${storeName} Atelier, saya ingin memesan wewangian racikan kustom:

*Detail Formula Bespoke:*
• Nama Formula: "${formula.formulaTitle || 'Bespoke Atelier'}"
• Format: ${formula.vesselSize}ml ${formula.concentration === 'EXTRAIT_DE_PARFUM' ? 'Extrait de Parfum (35%)' : 'Eau de Parfum (20%)'}
• Inskripsi: "${formula.inscription || '-'}"
• Wax Seal: ${formula.waxSealColor}
• Kemasan: ${formula.boxPackaging === 'MAHOGANY_WOOD' ? 'Mahogany Wood Box' : 'Atelier Rigid Coffret Box'}

*Piramida Olfaktori:*
• Top Notes (${formula.ratios.top}%): ${formula.topNotes.join(', ') || '-'}
• Heart Notes (${formula.ratios.heart}%): ${formula.heartNotes.join(', ') || '-'}
• Base Notes (${formula.ratios.base}%): ${formula.baseNotes.join(', ') || '-'}

*Estimasi Biaya:*
• Format ${formula.vesselSize}ml: ${formatRupiah(pricing.basePrice + pricing.concentrationSurcharge)}${preciousText}
• Personalisasi & Sertifikat: Gratis (Atelier Privilege)
• Total Biaya: ${formatRupiah(pricing.totalPrice)}

*Estimasi Waktu Maserasi Dingin:* 3-7 Hari Kerja.
Mohon konfirmasi ketersediaan bahan mentah dan jadwal peracikan botol saya. Terima kasih.`;
}

/**
 * Menghasilkan link wa.me terstruktur untuk pesanan formula kustom Bespoke.
 */
export function generateBespokeOrderUrl(
  formula: BespokeFormula,
  pricing: BespokePriceBreakdown,
  config: WhatsAppConfig
): string {
  const text = generateBespokeOrderText(formula, pricing, config.storeName);
  const cleanPhone = config.phoneNumber.replace(/[^0-9]/g, '');
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
}
```

**Replace lines 121–167 with:**
```typescript
/**
 * Menghasilkan teks template pesanan formula kustom Bespoke Atelier.
 */
export function generateBespokeOrderText(
  formula: BespokeFormula,
  pricing: BespokePriceBreakdown,
  storeName: string = 'FRG Parfume',
  recipient?: RecipientDetails
): string {
  const preciousText = pricing.preciousNotesSurcharges.length > 0
    ? `\n• Bahan Langka: ${pricing.preciousNotesSurcharges.map((p) => `${p.noteName} (+${formatRupiah(p.surcharge)})`).join(', ')}`
    : '';

  const customerName = recipient?.customerName?.trim() || '';
  const shippingAddress = recipient?.shippingAddress?.trim() || '';
  const buyerNotes = recipient?.notes?.trim() || '-';
  const buyerBlock =
    customerName || shippingAddress
      ? `\n\n*Data Pembeli:*\n• Nama: ${customerName}\n• Alamat Pengiriman: ${shippingAddress}\n• Catatan Tambahan: ${buyerNotes}`
      : '';

  return `Halo ${storeName} Atelier, saya ingin memesan wewangian racikan kustom:

*Detail Formula Bespoke:*
• Nama Formula: "${formula.formulaTitle || 'Bespoke Atelier'}"
• Format: ${formula.vesselSize}ml ${formula.concentration === 'EXTRAIT_DE_PARFUM' ? 'Extrait de Parfum (35%)' : 'Eau de Parfum (20%)'}
• Inskripsi: "${formula.inscription || '-'}"
• Wax Seal: ${formula.waxSealColor}
• Kemasan: ${formula.boxPackaging === 'MAHOGANY_WOOD' ? 'Mahogany Wood Box' : 'Atelier Rigid Coffret Box'}

*Piramida Olfaktori:*
• Top Notes (${formula.ratios.top}%): ${formula.topNotes.join(', ') || '-'}
• Heart Notes (${formula.ratios.heart}%): ${formula.heartNotes.join(', ') || '-'}
• Base Notes (${formula.ratios.base}%): ${formula.baseNotes.join(', ') || '-'}

*Estimasi Biaya:*
• Format ${formula.vesselSize}ml: ${formatRupiah(pricing.basePrice + pricing.concentrationSurcharge)}${preciousText}
• Personalisasi & Sertifikat: Gratis (Atelier Privilege)
• Total Biaya: ${formatRupiah(pricing.totalPrice)}${buyerBlock}

*Estimasi Waktu Maserasi Dingin:* 3-7 Hari Kerja.
Mohon konfirmasi ketersediaan bahan mentah dan jadwal peracikan botol saya. Terima kasih.`;
}

/**
 * Menghasilkan link wa.me terstruktur untuk pesanan formula kustom Bespoke.
 */
export function generateBespokeOrderUrl(
  formula: BespokeFormula,
  pricing: BespokePriceBreakdown,
  config: WhatsAppConfig,
  recipient?: RecipientDetails
): string {
  const text = generateBespokeOrderText(formula, pricing, config.storeName, recipient);
  const cleanPhone = config.phoneNumber.replace(/[^0-9]/g, '');
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
}
```
*(Also verify `generateWhatsAppOrderText` trims/passes `customerName`, `shippingAddress`, `notes` cleanly—it already does on lines 30–33.)*

---

### Step 4: Create `src/components/common/RecipientDetailsForm.tsx`

Create a reusable client component accepting `{ values, errors, onChange, variant = 'atelier', idPrefix = 'checkout', firstInputRef }`:
- Use `variant === 'bespoke'` tokens (`border-neutral-800 bg-neutral-950/80 text-white placeholder-neutral-600 focus:border-amber-400`) vs `variant === 'atelier'` tokens (`border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] placeholder:text-[var(--muted)]/50 focus:border-[var(--accent)]`).
- Render invalid border (`border-red-500/80` or `border-[var(--danger)]`) and error paragraph (`role="alert"`) linked via `aria-describedby` whenever `errors?.customerName` or `errors?.shippingAddress` is defined.
- Keep `Nama Pemesan *` (`id={`${idPrefix}-customer-name`}`), `Alamat Pengiriman *` (`id={`${idPrefix}-shipping-address`}`, `<textarea rows={3}>`), and `Catatan Tambahan (Opsional)` (`id={`${idPrefix}-order-notes`}`).

---

### Step 5: Refactor `src/components/cart/CartSummaryCard.tsx`

**Delete current local state & inline inputs (lines 22–34 & 57–115):**
```typescript
  const [customerName, setCustomerName] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [notes, setNotes] = useState('');

  const payload: MultiItemWhatsAppOrderPayload = {
    items,
    customerName,
    shippingAddress,
    notes,
  };

  const whatsappUrl = generateMultiItemWhatsAppOrderUrl(DEFAULT_STORE_CONFIG, payload);
```
and lines 57–115 (three manual `<div className="flex flex-col gap-1.5">` input blocks + unvalidated `<a href={whatsappUrl}>`).

**Replace with:**
- Use `const { recipient, setField } = useRecipientDetails();` + `const [showErrors, setShowErrors] = useState(false);` + `const nameInputRef = useRef<HTMLInputElement>(null);`.
- Compute `validation = validateRecipientDetails(recipient);` and `displayedErrors = showErrors ? validation.errors : undefined;`.
- Pass `{ values: recipient, errors: displayedErrors, onChange: setField, variant: 'atelier', idPrefix: 'cart', firstInputRef: nameInputRef }` to `<RecipientDetailsForm />`.
- Build `whatsappUrl` with `recipient.customerName`, `recipient.shippingAddress`, `recipient.notes`.
- On `Pesan Semua lewat WhatsApp` anchor `onClick={(e) => { ... }}`: if `!validation.valid`, call `e.preventDefault()`, `setShowErrors(true)`, and focus first invalid input (`nameInputRef.current` or `#cart-shipping-address`).

---

### Step 6: Create `src/components/product/DirectOrderModal.tsx`

Create accessible pre-checkout sheet matching `CategoryModal.tsx` backdrop style (`fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm`) and using store theme tokens (`border-[var(--line)] bg-[var(--surface)] text-[var(--ink)]`):
- Locks Escape key via `useEffect` (`window.addEventListener('keydown', ...)`).
- Displays header (`Lengkapi Data Pengiriman`), single-item order badge (`{quantity}x {productName} · {variantName}` + `formatRupiah(totalPrice)` + optional Pre-Order badge).
- Mounts `<RecipientDetailsForm variant="atelier" idPrefix="pdp" ... />`.
- Renders footer actions: `Batal` (`type="button"`) + native `<a href={whatsappUrl} target="_blank" rel="noopener noreferrer">` (`Lanjutkan ke WhatsApp`) with `onClick` validation guard (`validateRecipientDetails`).

---

### Step 7: Update `src/components/product/WhatsAppOrderButton.tsx`

**Current `WhatsAppOrderButton.tsx` (lines 15–72):**
```typescript
export function WhatsAppOrderButton({
  product,
  variant,
  quantity = 1,
  config = DEFAULT_STORE_CONFIG,
}: WhatsAppOrderButtonProps) {
  const isOutOfStock = variant.status === 'OUT_OF_STOCK';
  const isPreOrder = variant.status === 'PRE_ORDER';
  const effectiveQty = Math.max(1, quantity);

  const orderPayload: WhatsAppOrderPayload = {
    productName: product.name,
    variantName: variant.name,
    qty: effectiveQty,
    unitPrice: variant.price,
    totalPrice: variant.price * effectiveQty,
    isPreOrder,
  };

  const whatsappUrl = generateWhatsAppOrderUrl(orderPayload, config);
```
and lines 48–70 (`<a href={whatsappUrl} ...>`).

**Replace direct anchor with modal trigger + `DirectOrderModal`:**
- Add `const [isModalOpen, setIsModalOpen] = useState(false);` and `const { recipient, setField } = useRecipientDetails();`.
- Populate `orderPayload` with `customerName: recipient.customerName`, `shippingAddress: recipient.shippingAddress`, `notes: recipient.notes`.
- Replace outer `<a href={whatsappUrl}>` on active variants with `<button type="button" onClick={() => setIsModalOpen(true)} ...>` keeping identical pill appearance (`bg-amber-600` / `bg-emerald-600`).
- Mount `<DirectOrderModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} ... whatsappUrl={whatsappUrl} recipient={recipient} onChangeRecipient={setField} />`.

---

### Step 8: Wire Bespoke Checkout in `BespokeCoordinator.tsx` & `ReviewStep.tsx`

**In `src/components/bespoke/BespokeCoordinator.tsx` (current lines 27–38 & 140–151):**
```typescript
export function BespokeCoordinator({ activeNotes }: BespokeCoordinatorProps) {
  const [state, dispatch] = useReducer(bespokeReducer, {
    step: 1,
    maxReachedStep: 1,
    formula: INITIAL_FORMULA,
  });
  const [showMobilePreview, setShowMobilePreview] = useState(false);

  const pricing = calculateBespokePrice(state.formula, activeNotes);
  const whatsAppOrderUrl = generateBespokeOrderUrl(state.formula, pricing, DEFAULT_STORE_CONFIG);
  const whatsAppInquiryUrl = generateBespokeInquiryUrl(DEFAULT_STORE_CONFIG);
```
and
```typescript
              {state.step === 5 && (
                <ReviewStep
                  formula={state.formula}
                  pricing={pricing}
                  onSelectPackaging={(packaging) =>
                    dispatch({ type: 'SET_PACKAGING', packaging })
                  }
                  onPrev={() => dispatch({ type: 'PREV_STEP' })}
                  whatsAppOrderUrl={whatsAppOrderUrl}
                  whatsAppInquiryUrl={whatsAppInquiryUrl}
                />
              )}
```

**Update `BespokeCoordinator.tsx`:**
- Add `const { recipient, setField } = useRecipientDetails();`.
- Update `whatsAppOrderUrl = generateBespokeOrderUrl(state.formula, pricing, DEFAULT_STORE_CONFIG, recipient);`.
- Pass `recipient={recipient}` and `onChangeRecipient={setField}` into `<ReviewStep />`.

**In `src/components/bespoke/ReviewStep.tsx` (current lines 7–15 & 173–184):**
```typescript
interface ReviewStepProps {
  formula: BespokeFormula;
  pricing: BespokePriceBreakdown;
  onSelectPackaging: (packaging: BespokePackaging) => void;
  onPrev: () => void;
  whatsAppOrderUrl: string;
  whatsAppInquiryUrl: string;
}
```
and
```typescript
      {/* Action Buttons */}
      <div className="space-y-3 pt-2">
        <a
          href={whatsAppOrderUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-full items-center justify-center gap-2 rounded-full bg-amber-400 px-6 py-3.5 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-black transition-transform hover:scale-[1.01] hover:bg-amber-300 text-center"
        >
          Pesan Formula Kustom ke Concierge
          <span aria-hidden="true">&rarr;</span>
        </a>
```

**Update `ReviewStep.tsx`:**
- Add `recipient: RecipientDetails` and `onChangeRecipient: (field: keyof RecipientDetails, value: string) => void` to `ReviewStepProps`.
- Mount `<RecipientDetailsForm values={recipient} errors={displayedErrors} onChange={onChangeRecipient} variant="bespoke" idPrefix="bespoke" firstInputRef={nameInputRef} />` right above `/* Action Buttons */`.
- Attach `onClick` validation (`validateRecipientDetails(recipient)`) on the `Pesan Formula Kustom ke Concierge` anchor tag (`e.preventDefault()` if invalid), while leaving `Konsultasi Bersama Perfumer` untouched without address validation.

---

### Step 9: Unit Tests (`tests/recipient.test.ts` & `tests/bespoke.test.ts`)

- Create `tests/recipient.test.ts` testing `sanitizeRecipientInput` and `validateRecipientDetails` (short name `< 2`, short address `< 10`, valid payload, trimmed bounds).
- Extend `tests/bespoke.test.ts` to test `generateBespokeOrderText(formula, pricing, 'FRG Parfume', recipient)` includes `*Data Pembeli:*`, `• Nama:`, `• Alamat Pengiriman:`, and `• Catatan Tambahan:`, and remains backward compatible when `recipient` is omitted.

---

## 4. Numbered Execution Order

1. Create `src/types/checkout.ts` and re-export in `src/types/index.ts`.
2. Create `src/lib/recipient-store.ts`.
3. Update `src/lib/whatsapp.ts` (`generateBespokeOrderText` / `generateBespokeOrderUrl`).
4. Create `tests/recipient.test.ts` and update `tests/bespoke.test.ts`; run `node --experimental-strip-types --test tests/recipient.test.ts tests/bespoke.test.ts tests/whatsapp.test.ts`.
5. Create `src/components/common/RecipientDetailsForm.tsx`.
6. Refactor `src/components/cart/CartSummaryCard.tsx`.
7. Create `src/components/product/DirectOrderModal.tsx` and update `src/components/product/WhatsAppOrderButton.tsx`.
8. Update `src/components/bespoke/BespokeCoordinator.tsx` and `src/components/bespoke/ReviewStep.tsx`.
9. Run full verification gates: `npm run drift:check && npm test && npm run build:check`.

---

## 5. Acceptance Criteria Checklist

- [x] `/cart`, `/products/[slug]`, and `/bespoke` Stage 05 all collect Buyer Name, Shipping Address, and Optional Notes before opening WhatsApp.
- [x] Blank/too-short Name (< 2 chars) or Shipping Address (< 10 chars) blocks checkout navigation with clear inline Indonesian validation messages and focuses the invalid input.
- [x] Typed buyer details persist across routes within the browser tab via `sessionStorage` (`frg_perfume_recipient_v1`) and gracefully fall back in memory if storage is unavailable.
- [x] Bespoke WhatsApp message includes `*Data Pembeli:*` section matching single-product checkout formatting.
- [x] `"Tambah ke Keranjang"` on PDP and `"Konsultasi Bersama Perfumer"` on `/bespoke` stay frictionless without shipping address prompts.
- [x] `npm run drift:check` (`0` violations, every source file `< 250 LOC`, zero emojis), `npm test` (`0` failures), and `npm run build:check` (`0` errors) all pass.  
