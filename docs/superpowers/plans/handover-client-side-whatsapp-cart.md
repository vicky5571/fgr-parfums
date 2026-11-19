# Handover Document: Client-Side WhatsApp Bundle Cart

- **Feature:** Client-Side WhatsApp Bundle Cart (Dedicated `/cart` Page)
- **Status:** Execution-Ready
- **Date:** 2026-11-19

---

## 1. Exact File Manifest & Change Instructions

### A. `src/types/index.ts`
**Instruction:** Append `CartItem` and `MultiItemWhatsAppOrderPayload`:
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

### B. `src/lib/whatsapp.ts`
**Instruction:** Add pure multi-item functions:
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

export function generateMultiItemWhatsAppOrderUrl(
  config: WhatsAppConfig,
  payload: MultiItemWhatsAppOrderPayload
): string {
  const text = generateMultiItemWhatsAppOrderText(config, payload);
  const sanitizedPhone = config.phoneNumber.replace(/[^0-9]/g, '');
  return `https://wa.me/${sanitizedPhone}?text=${encodeURIComponent(text)}`;
}
```

---

### C. `src/lib/cart-store.ts`
**Instruction:** Implement `useCart` hook with safe hydration and `localStorage` persistence.
Expose: `items`, `totalCount`, `subtotal`, `addItem`, `removeItem`, `updateQuantity`, `clearCart`.

---

### D. `src/components/cart/` Subcomponents
1. `CartEmptyState.tsx`: Minimalist message & link to `/catalog`.
2. `CartItemList.tsx`: Renders lines with bottle thumbnails, prices, stepper, and remove buttons.
3. `CartSummaryCard.tsx`: Order summary, optional inputs, and "Pesan Semua lewat WhatsApp" button.

---

### E. `src/app/cart/page.tsx`
**Instruction:** Mount `<Header />`, `.page-container`, empty state or populated 2-column layout, and shared footer.

---

### F. `src/app/products/[slug]/page.tsx`
**Instruction:**
- Integrate `const { addItem } = useCart()`.
- Add quantity stepper (`− [ 1 ] +`).
- Add "Tambah ke Keranjang" with toast feedback.
- Keep "Beli Langsung via WA" button.

---

### G. `src/components/common/Header.tsx`
**Instruction:** Add cart icon with live badge counter (`[👜 N]`) linking to `/cart`.

---

## 2. Explicit "Do Not Touch" List
- `src/lib/mock-data.ts` — Existing perfume catalogue remains untouched.
- `src/components/catalog/ProductCard.tsx` — Public catalog card remains untouched.
- `src/app/admin/*` — Admin coordinator routes remain untouched.

---

## 3. Numbered Execution Order
1. Update `src/types/index.ts` with `CartItem` and `MultiItemWhatsAppOrderPayload`.
2. Update `src/lib/whatsapp.ts` with multi-item functions & add tests in `tests/whatsapp.test.ts`. Run `npm test`.
3. Create `src/lib/cart-store.ts` & add unit tests in `tests/cart.test.ts`. Run `npm test`.
4. Update `src/components/common/Header.tsx` with cart badge.
5. Update `src/app/products/[slug]/page.tsx` with quantity selector & dual CTAs. Run `npm run build:check`.
6. Create `src/components/cart/CartEmptyState.tsx`, `CartItemList.tsx`, `CartSummaryCard.tsx`, and `src/app/cart/page.tsx`.
7. Run verification gates: `npm run drift:check && npm test && npm run build:check`.
8. Update `docs/SESSION_STATE.md` and commit.

---

## 4. Acceptance Criteria Checklist
- [ ] Cart state persists in `localStorage` across page reloads.
- [ ] No hydration errors on initial page load.
- [ ] Product detail page allows adding items with quantity selector and shows feedback toast.
- [ ] Product detail page still allows 1-click "Beli Langsung via WA".
- [ ] `/cart` renders empty state when 0 items and populated state when items exist.
- [ ] Stepper in `/cart` allows incrementing, decrementing, and removing items.
- [ ] "Pesan Semua lewat WhatsApp" generates a valid, properly formatted multi-item `wa.me` URL.
- [ ] All files strictly < 250 LOC (`npm run drift:check`).
- [ ] 0 test failures (`npm test`).
- [ ] Clean Turbopack compilation (`npm run build:check`).
