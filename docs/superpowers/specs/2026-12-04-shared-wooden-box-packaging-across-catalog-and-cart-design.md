# Shared Wooden Box Packaging Primitive & Checkout Transparency Across Catalog and Cart Specification

- **Date:** 2026-12-04
- **Status:** Approved (`Checkpoint 2` Approved)
- **ADR:** [ADR-0065](../../adr/0065-shared-wooden-box-packaging-across-catalog-and-cart.md)
- **Refs:** ADR-0008, ADR-0012, ADR-0027, ADR-0035, ADR-0041, ADR-0044, ADR-0059, ADR-0064

---

<!-- Sections added incrementally per file-first, content-second protocol -->

## 1. Executive Summary & UX Flow

Under [ADR-0065](../../adr/0065-shared-wooden-box-packaging-across-catalog-and-cart.md), FGR Parfums surfaces the complimentary **Wooden Box Packaging (`Rp 0`)** visually and textually across every retail fragrance checkout touchpoint — `/products/[slug]` (`ProductDetailClient.tsx`), the direct WhatsApp order modal (`DirectOrderModal.tsx`), `/cart` (`CartSummaryCard.tsx`), and retail WhatsApp checkout text (`whatsapp.ts`) — by extracting a single shared primitive (`WoodenBoxPackagingCard.tsx`) and shared `common.packaging` bilingual dictionary already compatible with `/bespoke` (`ReviewStep.tsx`).

### End-to-End Customer Flow
1. **Product Detail (`/products/[slug]`, `ProductDetailClient.tsx`):**
   - Immediately below the **Quantity** stepper (and above **Add to Bag** / **Order Now via WhatsApp**), a compact `<WoodenBoxPackagingCard variant="compact" />` displays `/images/brand/packaging.webp`, `"Wooden Box Packaging"`, brief archival box copy, and the complimentary `"Included"` / `"Termasuk"` pill.
2. **Direct WhatsApp Order Modal (`DirectOrderModal.tsx`):**
   - Inside the order summary header (`Selected Order Pill` block), a single clean hairline footer line displays `"Wooden Box Packaging"` -> `"Included"` / `"Termasuk"` (`COMMON_DICTIONARY.packaging.title` / `includedBadge`), keeping `max-h-[90dvh]` modal ergonomics uncluttered on 320px phones.
3. **Shopping Bag (`/cart`, `CartSummaryCard.tsx`):**
   - Inside the breakdown section (`Bottle Count`, `Shipping Cost`), adds a hairline complimentary packaging row (`Packaging: Wooden Box Packaging — Included`) alongside a compact `<WoodenBoxPackagingCard variant="compact" />` visual banner right above the shipping form so gift buyers see the wooden box photo before dispatching their cart order.
4. **Retail WhatsApp Order Templates (`whatsapp.ts` + `/admin/settings` `WhatsAppPreviewPanel.tsx`):**
   - **Single-Item Order (`generateWhatsAppOrderText`):** prints `• Kemasan: Wooden Box Packaging` inside `*Detail Pesanan:*`.
   - **Multi-Item Cart Order (`generateMultiItemWhatsAppOrderText`):** prints `• Kemasan: Wooden Box Packaging (Termasuk)` right after `Total (N botol): ...` and before buyer shipping details / `retailOrderClosing`.
5. **Bespoke Archival Review (`/bespoke`, `ReviewStep.tsx`):**
   - Replaces its inline box showcase JSX (`lines 65-94`) with `<WoodenBoxPackagingCard variant="showcase" label={rv.packagingLabel} description={rv.woodenBoxDesc} imageAlt={rv.woodenBoxAlt} badge={rv.includedBadge} />` — zero visual regression on `/bespoke`, while deduplicating markup and shrinking `ReviewStep.tsx` (`226 -> ~205` LOC).

---

## 2. Component, Localization & Template Contracts

### 2.1 Shared Primitive: `src/components/common/WoodenBoxPackagingCard.tsx`
```tsx
export interface WoodenBoxPackagingCardProps {
  variant?: 'showcase' | 'compact';
  label?: string;
  description?: string;
  imageAlt?: string;
  badge?: string;
}
```
- Uses `'use client'` + `useLanguage()` (`t.common.packaging`), rendering static `<Image src="/images/brand/packaging.webp" fill className="object-cover" />` inside an aspect-locked container (`aspect-[3/4]`).
- **`variant === 'showcase'`:** Optional section eyebrow label above card + `w-20 sm:w-24` portrait box preview (`sizes="(min-width: 640px) 96px, 80px"`) matching `ReviewStep.tsx`.
- **`variant === 'compact'`:** Tighter single-row flex card (`w-14 sm:w-16` portrait box preview, `sizes="64px"`, `p-3`, `rounded-xl border border-[var(--line)] bg-[var(--surface)]/70` or `bg-[var(--bg)]/70`) usable directly inside PDP, Cart Summary, and modals without overflow on `320px` viewports.
- Strictly `< 80` LOC, zero emojis, contrast-safe `--gold-strong` on `--gold-soft` pill (`ADR-0035`).

### 2.2 Shared Dictionary Contract (`src/lib/i18n/common.ts`)
Extend `CommonMessages` and `COMMON_DICTIONARY` (`en` & `id`):
```ts
packaging: {
  label: string;
  title: string;
  description: string;
  imageAlt: string;
  includedBadge: string;
  complimentaryLabel: string;
};
```
- **`en`:**
  - `label`: `'Packaging'`
  - `title`: `'Wooden Box Packaging'`
  - `description`: `'Handcrafted wooden keepsake box finished with the crimson FGR wax emblem seal.'`
  - `imageAlt`: `'FGR Parfums Wooden Box Packaging with crimson wax emblem seal'`
  - `includedBadge`: `'Included'`
  - `complimentaryLabel`: `'Included (Complimentary)'`
- **`id`:**
  - `label`: `'Kemasan'`
  - `title`: `'Wooden Box Packaging'`
  - `description`: `'Kotak kayu eksklusif buatan tangan dengan segel lilin emblem merah khas FGR Atelier.'`
  - `imageAlt`: `'Kemasan Wooden Box Packaging FGR Parfums dengan segel lilin merah'`
  - `includedBadge`: `'Termasuk'`
  - `complimentaryLabel`: `'Termasuk (Gratis)'`

### 2.3 Retail WhatsApp Payloads (`src/lib/whatsapp.ts`)
1. **`generateWhatsAppOrderText(payload, storeNameOrConfig)`:**
   Inside `*Detail Pesanan:*`:
   ```text
   • Produk: ${payload.productName}
   • Varian: ${payload.variantName}
   • Jumlah: ${payload.qty} botol
   • Kemasan: Wooden Box Packaging (Termasuk)
   • Harga: ${priceFormatted}${statusNote}
   ```
   *(Buyer block & `${cfg.retailOrderClosing}` at tail remain unchanged.)*
2. **`generateMultiItemWhatsAppOrderText(config, payload)`:**
   After itemized bottle lines and `Total (${totalBottles} botol): ${formatRupiah(subtotal)}`:
   ```text
   \nKemasan: Wooden Box Packaging (Termasuk)
   ```
   *(Followed immediately by buyer details when provided, then `\n\n${closing}` so `text.endsWith(closing)` remains invariant.)*
   *(When `payload.items` is empty, return existing inquiry text unchanged.)*

---

## 3. Failure Modes & Recovery

| Scenario | Behavior |
| :--- | :--- |
| Pre-existing `CartItem[]` persisted in browser `localStorage` | No schema change on `CartItem` required (`src/types/index.ts`); `CartSummaryCard` renders `WoodenBoxPackagingCard` & `c` breakdown regardless of when items were added. |
| Empty `/cart` (`items.length === 0`) | `CartView` skips `CartSummaryCard`, so empty bag state stays clean; `generateMultiItemWhatsAppOrderText` returns inquiry text unchanged. |
| Narrow `320px` mobile width | `min-w-0 flex-1` and `flex-wrap` inside `WoodenBoxPackagingCard` & `DirectOrderModal` keep image, title, badge, and text cleanly inside horizontal bounds without clipping or horizontal scroll. |
| Client language toggle (`EN` <-> `ID`) | `WoodenBoxPackagingCard`, `DirectOrderModal`, and `CartSummaryCard` read `useLanguage()` (`COMMON_DICTIONARY`), swapping immediately without page reload. |

---

## 4. Non-Goals & Acceptance Criteria

### Non-Goals
- No database migrations, no per-product box selector, and no packaging price surcharge.
- No changes to bespoke formula persistence (`WOODEN_BOX` remains untouched from `ADR-0064`).

### Acceptance Criteria
- [ ] `src/components/common/WoodenBoxPackagingCard.tsx` created (`< 80` LOC, zero emojis) and shared by `ReviewStep.tsx` (`showcase`), `ProductDetailClient.tsx` (`compact`), and `CartSummaryCard.tsx` (`compact` + breakdown row).
- [ ] `DirectOrderModal.tsx` renders included `Wooden Box Packaging` line cleanly inside summary without duplicating full photo chrome inside the modal.
- [ ] `src/lib/i18n/common.ts` adds non-empty EN/ID `packaging` dictionary (`< 200` LOC).
- [ ] `generateWhatsAppOrderText` and `generateMultiItemWhatsAppOrderText` in `src/lib/whatsapp.ts` output `Wooden Box Packaging (Termasuk)` while keeping `retailOrderClosing` at the very end.
- [ ] `tests/whatsapp.test.ts`, `tests/i18n.test.ts`, and `tests/cart.test.ts` pass alongside `npm run drift:check`, full `npm test`, and `npm run build:check` (`/` and `/bespoke` remain `○` Static).


