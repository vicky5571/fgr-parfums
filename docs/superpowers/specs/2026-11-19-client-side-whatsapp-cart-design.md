# Client-Side WhatsApp Bundle Cart Specification

- **Date:** 2026-11-19
- **Status:** Approved
- **Refs:** ADR-0008, ADR-0007, ADR-0001

---

## 1. Executive Summary
This specification defines the architecture, data contracts, and user experience for the **Client-Side WhatsApp Bundle Cart** on FGR Parfums. The cart allows visitors to collect multiple fragrance bottles across different sizes/variants, adjust quantities, provide optional delivery details, and dispatch a unified order to Customer Service in a single formatted WhatsApp message.

---

## 2. End-to-End UX State Machine

### 2.1 Product Page Interaction (`/products/[slug]`)
1. User selects variant (e.g. 30ml vs 50ml).
2. User adjusts quantity counter: `− [ 1 ] +` (minimum: 1, maximum: 10 per order line).
3. Two primary action buttons:
   - **"Tambah ke Keranjang" (Secondary / Outline):**
     - Adds item to cart.
     - Triggers temporary inline toast below buttons: `"1 botol ditambahkan ke keranjang. [Lihat Keranjang →]"` (auto-fades after 4s).
     - Increments cart badge count in Header.
   - **"Beli Langsung via WA" (Primary / Solid Accent):**
     - Retains existing 1-click single-item WhatsApp checkout for impulse shoppers.

### 2.2 Cart Page (`/cart`)
- **Empty State:**
  - Minimalist headline: `Keranjang Belanja Kosong`
  - Explanatory copy: `Pilih parfum dari koleksi wewangian kami untuk mulai memesan.`
  - CTA Button: `Jelajahi Koleksi` linking to `/catalog`.
- **Populated State:**
  - 2-Column Responsive Layout (`lg:grid-cols-3`):
    - **Left Column (2 cols): Itemized Product List**
      - Thumbnail image (4:5 or 1:1), Product Name (Serif), Variant Size, Unit Price.
      - Pre-Order badge `[PO]` if applicable.
      - Quantity stepper (`− [ N ] +`) and Remove button (`Hapus`).
    - **Right Column (1 col): Order Summary & Customer Brief**
      - Subtotal calculation (`formatRupiah`).
      - Bottle count summary (`N botol`).
      - Shipping disclosure: `"Ongkos kirim & ketersediaan stok akan dikonfirmasi personal oleh admin via WhatsApp."`
      - Optional inputs:
        - `Nama Pemesan`
        - `Alamat / Kota Pengiriman`
        - `Catatan Tambahan (opsional)`
      - Main Action CTA: **"Pesan Semua lewat WhatsApp"** (styled in solid accent / WhatsApp ready).

---

## 3. SSOT Data Contracts (`src/types/index.ts`)

```typescript
export interface CartItem {
  productId: string;
  productSlug: string;
  productName: string;
  variantId: string;
  variantName: string;
  sizeMl?: number;
  unitPrice: number;
  quantity: number;
  imageUrl?: string;
  isPreOrder?: boolean;
}

export interface MultiItemWhatsAppOrderPayload {
  items: CartItem[];
  customerName?: string;
  shippingAddress?: string;
  notes?: string;
}
```

---

## 4. Pure WhatsApp Formatter Contract (`src/lib/whatsapp.ts`)

```typescript
export function generateMultiItemWhatsAppOrderText(
  config: WhatsAppConfig,
  payload: MultiItemWhatsAppOrderPayload
): string {
  if (!payload.items || payload.items.length === 0) {
    return `Halo ${config.storeName}, saya ingin menanyakan koleksi parfum.`;
  }

  let text = `Halo ${config.storeName}, saya ingin memesan:\n\n`;

  let subtotal = 0;
  let totalBottles = 0;

  payload.items.forEach((item, index) => {
    const lineTotal = item.unitPrice * item.quantity;
    subtotal += lineTotal;
    totalBottles += item.quantity;

    const sizeStr = item.sizeMl ? `${item.sizeMl}ml` : item.variantName;
    const poTag = item.isPreOrder ? ' [PRE-ORDER]' : '';
    text += `${index + 1}. ${item.productName} · ${sizeStr} (${item.quantity}x) — ${formatRupiah(lineTotal)}${poTag}\n`;
  });

  text += `\nTotal (${totalBottles} botol): ${formatRupiah(subtotal)}`;

  if (payload.customerName?.trim()) {
    text += `\n\nNama: ${payload.customerName.trim()}`;
  }
  if (payload.shippingAddress?.trim()) {
    text += `\nAlamat Pengiriman: ${payload.shippingAddress.trim()}`;
  }
  if (payload.notes?.trim()) {
    text += `\nCatatan: ${payload.notes.trim()}`;
  }

  text += `\n\nMohon konfirmasi ketersediaan stok, ongkir, dan nomor rekening pembayaran. Terima kasih.`;
  return text;
}
```

---

## 5. Architectural Invariants
- **Client-Side Hydration Safety:** Cart hook/store must handle Next.js SSR hydration gracefully without server/client HTML mismatches (`isHydrated` pattern).
- **Zero Database Pollution:** Cart state exists solely in browser `localStorage`.
- **File LOC Budget:** No component file exceeds 250 LOC (decompose `/cart/page.tsx` into subcomponents: `CartItemList.tsx`, `CartSummaryCard.tsx`, `CartEmptyState.tsx`).
