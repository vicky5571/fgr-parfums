# Technical Specification: Unified Recipient & Shipping Address Capture Across WhatsApp Checkout Flows

- **Status:** Approved
- **Date:** 2026-11-25
- **Author:** Antigravity AI
- **Related ADR:** [ADR-0027: Unified Recipient & Shipping Address Capture Across WhatsApp Checkout Flows](../../adr/0027-unified-recipient-shipping-capture-whatsapp-checkout.md)

---

## 1. Executive Summary

This specification defines the unified client-side recipient identity and shipping address capture workflow across all three WhatsApp checkout entry points in FRG Parfume (`/cart`, `/products/[slug]`, and `/bespoke` Stage 05), without introducing server-side databases, customer accounts, or runtime npm dependencies.

By introducing a shared SSOT recipient contract (`src/types/checkout.ts` re-exported from `src/types/index.ts`), a `sessionStorage`-backed draft store with explicit validation (`src/lib/recipient-store.ts`), one dual-theme form primitive (`RecipientDetailsForm.tsx`), a focused direct-order sheet on Product Detail (`DirectOrderModal.tsx`), and uniform WhatsApp message serialization (`src/lib/whatsapp.ts`), Customer Service receives complete buyer name, delivery destination, and order notes on the initial WhatsApp handoff regardless of checkout entry point.

---

## 2. UX Flows & State Machines

### 2.1 Entry-Point Behavior Matrix

| Checkout Entry Point | Trigger Control | Recipient Input Placement | Validation Gate Before WA Jump | Consultation / Non-Order CTAs |
| :--- | :--- | :--- | :--- | :--- |
| **`/cart`** (`CartSummaryCard.tsx`) | `Pesan Semua lewat WhatsApp` (`<a href>`) | Inline inside right sticky summary card (`variant="atelier"`) | Required (`Nama` + `Alamat Pengiriman`); optional `Catatan` | `Kosongkan Keranjang` (unaffected) |
| **`/products/[slug]`** (`WhatsAppOrderButton.tsx`) | `Pesan Sekarang via WhatsApp` / `Pre-Order via WhatsApp (3-7 Hari)` (`<button>`) | Opens `DirectOrderModal` containing order pill + inline form (`variant="atelier"`) | Modal confirm link `Lanjutkan ke WhatsApp` validates (`Nama` + `Alamat Pengiriman`) | `Tambah ke Keranjang` stays 1-click without address modal |
| **`/bespoke` Stage 05** (`ReviewStep.tsx`) | `Pesan Formula Kustom ke Concierge` (`<a href>`) | Inline above primary CTA inside Stage 05 (`variant="bespoke"`) | Required (`Nama` + `Alamat Pengiriman`); optional `Catatan` | `Konsultasi Bersama Perfumer ->` stays direct without validation |

### 2.2 Direct Product Order Modal State Machine (`DirectOrderModal.tsx`)

```
[ CLOSED ]
   |
   |-- Click "Pesan Sekarang via WhatsApp" / "Pre-Order via WhatsApp"
   v
[ OPEN_EDITING ]  <-- Draft values pre-filled from sessionStorage / useRecipientDetails()
   |
   |-- Click Backdrop / "Batal" / Close Icon / Press Escape
   |     --> Transitions to [ CLOSED ] (draft values preserved in recipient-store)
   |
   |-- Click "Lanjutkan ke WhatsApp" (<a href={waUrl}>)
         |
         +-- validateRecipientDetails(recipient).valid === false
         |     --> e.preventDefault()
         |     --> showValidationErrors = true (focuses first invalid field)
         |     --> Remains in [ OPEN_EDITING ]
         |
         +-- validateRecipientDetails(recipient).valid === true
               --> Native <a href={waUrl} target="_blank" rel="noopener noreferrer"> opens WhatsApp
               --> Transitions to [ CLOSED ] after click completes
```

### 2.3 Inline Checkout State Machine (`/cart` & `/bespoke` Stage 05)

```
[ IDLE / DRAFTING ]
   |
   |-- Edit Nama / Alamat / Catatan
   |     --> Immediate update to sessionStorage-backed memoryRecipient
   |     --> If error previously visible for that field, re-validate live to clear error immediately
   |
   |-- Click WhatsApp Order CTA (<a href={waUrl}>)
         |
         +-- validateRecipientDetails(recipient).valid === false
         |     --> e.preventDefault()
         |     --> Reveal inline field error(s) and scroll/focus first missing input
         |
         +-- validateRecipientDetails(recipient).valid === true
               --> Clears visible errors; native <a href={waUrl}> launches WhatsApp
```

---

## 3. Data Contracts, SQL Schema & SSOT Architecture

### 3.1 Database / SQL Schema
**None.** Compliant with `docs/business-context.md` and ADR-0008, no PostgreSQL tables, migrations, or server PII storage are created.

### 3.2 SSOT Type Definitions (`src/types/checkout.ts`, re-exported in `src/types/index.ts`)
Because `src/types/index.ts` is currently 239 LOC (`MAX_LOC = 250`), new recipient contracts are authored in `src/types/checkout.ts` and re-exported in `src/types/index.ts`:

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

### 3.3 Validation & Length Invariants (`validateRecipientDetails`)
| Field | Constraint | Validation Rule | Error Copy (Indonesian) |
| :--- | :--- | :--- | :--- |
| `customerName` | **Required** (`maxLength = 80`) | `trimmed.length >= 2` | `'Nama pemesan wajib diisi (minimal 2 karakter).'` |
| `shippingAddress` | **Required** (`maxLength = 300`) | `trimmed.length >= 10` | `'Alamat pengiriman lengkap wajib diisi (minimal Kota, Kecamatan & Jalan).'` |
| `notes` | Optional (`maxLength = 200`) | Always valid | `undefined` |

All string fields preserve single newlines in `shippingAddress` on serialization while trimming leading/trailing whitespace at URL assembly time (`whatsapp.ts`). `notes` falls back to `'-'` when omitted in `generateWhatsAppOrderText` and `generateBespokeOrderText`, or omits the optional notes line in `generateMultiItemWhatsAppOrderText`.

---

## 4. Pure Logic & Component API Contracts

### 4.1 Pure Validation & Draft Store (`src/lib/recipient-store.ts`, < 120 LOC)
```typescript
export const RECIPIENT_STORAGE_KEY = 'frg_perfume_recipient_v1';

export function sanitizeRecipientInput(value: string, maxLength: number): string;
export function validateRecipientDetails(details: RecipientDetails): RecipientValidationResult;

export function useRecipientDetails(): {
  recipient: RecipientDetails;
  isHydrated: boolean;
  setField: (field: keyof RecipientDetails, value: string) => void;
  clearRecipient: () => void;
};
```
- Uses `useSyncExternalStore` paired with `window.sessionStorage` (`'frg_perfume_recipient_v1'`) so SSR initial markup matches `'EMPTY_RECIPIENT'` without React hydration mismatches.
- Dispatches `'recipient-updated'` custom event on writes so `/cart`, `/products/[slug]`, and `/bespoke` remain synchronized.

### 4.2 Shared Recipient UI Primitive (`src/components/common/RecipientDetailsForm.tsx`, < 140 LOC)
```typescript
export interface RecipientDetailsFormProps {
  values: RecipientDetails;
  errors?: RecipientValidationErrors;
  onChange: (field: keyof RecipientDetails, value: string) => void;
  variant?: 'atelier' | 'bespoke';
  idPrefix?: string;
  firstInputRef?: React.RefObject<HTMLInputElement | null>;
}
```
- **Visual Variants:**
  - `atelier`: Uses theme CSS variables (`bg-[var(--bg)]`, `border-[var(--line)]`, `text-[var(--ink)]`, `focus:border-[var(--accent)]`, error borders/text `text-[var(--danger)]`), preserving Light Atelier and Dark Noir theme parity on `/cart` and PDP modal.
  - `bespoke`: Uses Bespoke Atelier dark surface tokens (`border-neutral-800 bg-neutral-950/80 text-white focus:border-amber-400`, error text `text-red-400`).

### 4.3 Direct Product Pre-Checkout Modal (`src/components/product/DirectOrderModal.tsx`, < 140 LOC)
```typescript
export interface DirectOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  productName: string;
  variantName: string;
  quantity: number;
  totalPrice: number;
  isPreOrder: boolean;
  whatsappUrl: string;
  recipient: RecipientDetails;
  onChangeRecipient: (field: keyof RecipientDetails, value: string) => void;
}
```

### 4.4 Strangler Decomposition & File Budget (< 250 LOC Guarantee)
| File | Current LOC | Planned Role | Est. Final LOC |
| :--- | :--- | :--- | :--- |
| `src/types/checkout.ts` | *New* | `RecipientDetails`, validation types | ~20 LOC |
| `src/types/index.ts` | 239 LOC | Single-line re-export from `./checkout.ts` | ~240 LOC |
| `src/lib/recipient-store.ts` | *New* | Pure validator, `sessionStorage` draft store, `useRecipientDetails` | ~110 LOC |
| `src/lib/whatsapp.ts` | 167 LOC | Extend bespoke order format with optional `recipient?: RecipientDetails` | ~188 LOC |
| `src/components/common/RecipientDetailsForm.tsx` | *New* | Shared dual-variant 3-field form with inline validation UI | ~130 LOC |
| `src/components/product/DirectOrderModal.tsx` | *New* | Accessible modal wrapper for `/products/[slug]` direct WA flow | ~130 LOC |
| `src/components/product/WhatsAppOrderButton.tsx` | 72 LOC | Reads `useRecipientDetails()`, opens `DirectOrderModal` | ~88 LOC |
| `src/components/cart/CartSummaryCard.tsx` | 130 LOC | Consumes `useRecipientDetails()` + `<RecipientDetailsForm />` + validation | ~118 LOC |
| `src/components/bespoke/BespokeCoordinator.tsx` | 158 LOC | Wires `useRecipientDetails()` into `whatsAppOrderUrl` & `ReviewStep` | ~172 LOC |
| `src/components/bespoke/ReviewStep.tsx` | 206 LOC | Mounts `<RecipientDetailsForm variant="bespoke" />` + click validation | ~228 LOC |

---

## 5. WhatsApp Serialization Contracts (`src/lib/whatsapp.ts`)

1. **Single Product Order (`generateWhatsAppOrderText` — existing template preserved):**
   Populates `payload.customerName`, `payload.shippingAddress`, and `payload.notes` inside `*Data Pembeli:*` instead of leaving blank lines.
2. **Cart Multi-Item Order (`generateMultiItemWhatsAppOrderText` — existing template preserved):**
   Serializes `Nama:`, `Alamat Pengiriman:`, and optional `Catatan:` identically to current format verified in `tests/whatsapp.test.ts`.
3. **Bespoke Custom Order (`generateBespokeOrderText` & `generateBespokeOrderUrl` — additive optional 4th parameter):**
   ```typescript
   export function generateBespokeOrderText(
     formula: BespokeFormula,
     pricing: BespokePriceBreakdown,
     storeName: string = 'FRG Parfume',
     recipient?: RecipientDetails
   ): string;

   export function generateBespokeOrderUrl(
     formula: BespokeFormula,
     pricing: BespokePriceBreakdown,
     config: WhatsAppConfig,
     recipient?: RecipientDetails
   ): string;
   ```
   When `recipient` has trimmed `customerName` or `shippingAddress` (or non-empty object), appends the uniform buyer block before the cold-maceration closing paragraph:
   ```
   *Data Pembeli:*
   • Nama: Aditya Pratama
   • Alamat Pengiriman: Jl. Senopati No. 12, Jakarta Selatan
   • Catatan Tambahan: -
   ```
   Backward compatibility: calling `generateBespokeOrderText(formula, pricing, storeName)` without a 4th argument keeps existing test assertions passing without regression.

---

## 6. Failure & Recovery Modes

| Scenario | Exact System Behavior |
| :--- | :--- |
| User clicks WhatsApp order CTA with empty/short `Nama` or `Alamat` | Click handler calls `e.preventDefault()`, sets inline validation error banner/message beneath missing field(s), and moves focus to the first invalid input (`customerName` or `shippingAddress`). No WA navigation occurs. |
| User opens `/products/[slug]` `DirectOrderModal`, closes it via `Escape` / backdrop / `Batal`, then reopens | Modal closes cleanly without navigating; typed values remain preserved in `useRecipientDetails()` (`sessionStorage` + in-memory fallback). |
| Browser blocks `sessionStorage` (Safari Private / strict privacy sandbox) | `try/catch` wrapper in `recipient-store.ts` falls back transparently to `memoryRecipient` in-memory store for the active tab lifecycle without throwing runtime errors. |
| Corrupted JSON inside `sessionStorage` under `frg_perfume_recipient_v1` | `JSON.parse` failure returns `EMPTY_RECIPIENT` cleanly and overwrites cleanly on next edit. |
| SSR prerender vs client hydration mismatch | `useSyncExternalStore` supplies `getServerSnapshot()` returning `EMPTY_RECIPIENT`; `isHydrated` flag prevents DOM mismatch across Next.js 16 PPR static shells. |
| Mobile Instagram/TikTok in-app WebView popup restriction | Primary WhatsApp dispatch uses an actual reactive `<a href={whatsappUrl} target="_blank" rel="noopener noreferrer">` element rather than imperative `window.open()`, preventing blocked redirects. |
| User refreshes or navigates `/bespoke` $\leftrightarrow$ `/cart` $\leftrightarrow$ `/products` | Recipient draft fields persist via `sessionStorage` + `'recipient-updated'` sync listener until browser session closes. |

---

## 7. Non-Goals & Acceptance Criteria

### 7.1 Non-Goals
- No Supabase database tables, server API routes, or customer login accounts.
- No third-party province/city autocomplete APIs or automated courier cost calculation.
- No required address prompt on "Tambah ke Keranjang" or bespoke "Konsultasi Bersama Perfumer".

### 7.2 Acceptance Criteria
- [ ] Single product purchase on `/products/[slug]` opens `DirectOrderModal` and passes `customerName`, `shippingAddress`, and `notes` into `generateWhatsAppOrderUrl()`.
- [ ] Bespoke checkout Stage 05 on `/bespoke` captures recipient & shipping details cleanly via `<RecipientDetailsForm variant="bespoke" />` and embeds `*Data Pembeli:*` inside `generateBespokeOrderUrl()`.
- [ ] `/cart` uses `<RecipientDetailsForm variant="atelier" />` with identical validation & `sessionStorage` persistence, and zero duplicated form markup.
- [ ] Submitting any order CTA with missing `Nama` (< 2 chars) or `Alamat Pengiriman` (< 10 chars) blocks WhatsApp launch with clear inline validation copy.
- [ ] Every source file remains strictly `< 250 LOC`, zero emojis anywhere, zero new npm packages, and all `drift:check`, unit tests, and `build:check` gates pass.
