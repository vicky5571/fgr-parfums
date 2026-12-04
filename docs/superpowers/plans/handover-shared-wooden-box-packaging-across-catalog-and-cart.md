# Handover: Shared Wooden Box Packaging Primitive & Checkout Transparency Across Catalog and Cart

- **Status:** Ready for Execution (`ADR-0065` Spec & Plan Approved)
- **Date:** 2026-12-04
- **ADR:** [docs/adr/0065-shared-wooden-box-packaging-across-catalog-and-cart.md](../../adr/0065-shared-wooden-box-packaging-across-catalog-and-cart.md)
- **Spec:** [docs/superpowers/specs/2026-12-04-shared-wooden-box-packaging-across-catalog-and-cart-design.md](../specs/2026-12-04-shared-wooden-box-packaging-across-catalog-and-cart-design.md)
- **Plan:** [docs/superpowers/plans/2026-12-04-shared-wooden-box-packaging-across-catalog-and-cart.md](2026-12-04-shared-wooden-box-packaging-across-catalog-and-cart.md)
- **Refs:** ADR-0008, ADR-0012, ADR-0027, ADR-0035, ADR-0041, ADR-0044, ADR-0059, ADR-0064, ADR-0065

---

<!-- Sections added incrementally per file-first, content-second protocol -->

## 1. File Paths, Purpose & Explicit Do-Not-Touch List

### Target Files by Execution Order
1. `src/lib/i18n/common.ts` *(Modify, `155 -> ~175` LOC)* — Add shared `packaging` copy in `CommonMessages` and `COMMON_DICTIONARY` (`en` & `id`).
2. `src/lib/whatsapp.ts` *(Modify, `194 -> ~196` LOC)* — Emit `Wooden Box Packaging (Termasuk)` in `generateWhatsAppOrderText` and `generateMultiItemWhatsAppOrderText`.
3. `src/components/common/WoodenBoxPackagingCard.tsx` *(Create, `~70` LOC)* — Shared UI component (`showcase` | `compact`) wrapping `/images/brand/packaging.webp` cleanly.
4. `src/components/bespoke/ReviewStep.tsx` *(Modify, `226 -> ~205` LOC)* — Replace inline showcase block with `<WoodenBoxPackagingCard variant="showcase" ... />`.
5. `src/components/product/ProductDetailClient.tsx` *(Modify, `155 -> ~160` LOC)* — Mount `<WoodenBoxPackagingCard variant="compact" />` below Quantity stepper.
6. `src/components/product/DirectOrderModal.tsx` *(Modify, `161 -> ~168` LOC)* — Display complimentary `Wooden Box Packaging` line inside the modal order summary box.
7. `src/components/cart/CartSummaryCard.tsx` *(Modify, `108 -> ~116` LOC)* — Add complimentary `Packaging` row to breakdown & compact visual card cleanly above recipient fields.
8. `tests/whatsapp.test.ts`, `tests/i18n.test.ts`, `tests/cart.test.ts`, & `docs/SESSION_STATE.md` *(Modify)* — Add unit & contract tests and update verified session status.

### Explicit Do-Not-Touch List (with Reasons)
- **`src/types/index.ts` & SQL migrations:** Retail packaging is uniform (`Wooden Box Packaging`, `Rp 0`), requiring zero DB columns or product SSOT schema edits (`YAGNI`).
- **`src/components/admin/settings/WhatsAppPreviewPanel.tsx`:** Calls `generateWhatsAppOrderText` & `generateMultiItemWhatsAppOrderText` directly, so preview updates automatically with zero edits.
- **`src/lib/i18n/bespoke.ts` (`woodenBoxDesc`):** Retain bespoke-specific `"formula certificate"` copy untouched and pass it via props into `WoodenBoxPackagingCard` inside `ReviewStep.tsx` so standard retail bottles never promise a bespoke certificate.
- **`src/components/product/ProductGallery.tsx`:** Reserved strictly for perfume bottle photography from DB (`public.product_images`).

---

## 2. Numbered Execution Order

1. Update `tests/whatsapp.test.ts` and `tests/i18n.test.ts` with failing expectations for retail WhatsApp packaging lines and `common.packaging`.
2. Add `packaging` to `src/lib/i18n/common.ts` and update `generateWhatsAppOrderText` + `generateMultiItemWhatsAppOrderText` in `src/lib/whatsapp.ts`; run `tests/whatsapp.test.ts` & `tests/i18n.test.ts`.
3. Create `src/components/common/WoodenBoxPackagingCard.tsx` and refactor `src/components/bespoke/ReviewStep.tsx` to use `variant="showcase"`.
4. Wire `<WoodenBoxPackagingCard variant="compact" />` into `ProductDetailClient.tsx` and `CartSummaryCard.tsx`, and add the summary row in `DirectOrderModal.tsx`.
5. Extend `tests/cart.test.ts`, run `npx eslint` on edited TSX/TS files, `npm run drift:check`, full `npm test`, and `npm run build:check`, then update `docs/SESSION_STATE.md` & `docs/adr/README.md` (`ADR-0065`).

---

## 3. Exact Change Instructions

### Step 1 — Shared Packaging Dictionary (`src/lib/i18n/common.ts`)

**Current interface snippet (`src/lib/i18n/common.ts:21-27`):**
```ts
  adminAccessTitle: string;
  adminBackoffice: string;
  adminBadge: string;
  tickerAria: string;
  tickerText: string;
  footerRights: string;
```

**Add inside `CommonMessages` (right above `recipient:`):**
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

**Add to `COMMON_DICTIONARY.en` (around line 70) and `COMMON_DICTIONARY.id` (around line 125):**
```ts
// en
packaging: {
  label: 'Packaging',
  title: 'Wooden Box Packaging',
  description: 'Handcrafted wooden keepsake box finished with the crimson FGR wax emblem seal.',
  imageAlt: 'FGR Parfums Wooden Box Packaging with crimson wax emblem seal',
  includedBadge: 'Included',
  complimentaryLabel: 'Included (Complimentary)',
},

// id
packaging: {
  label: 'Kemasan',
  title: 'Wooden Box Packaging',
  description: 'Kotak kayu eksklusif buatan tangan dengan segel lilin emblem merah khas FGR Atelier.',
  imageAlt: 'Kemasan Wooden Box Packaging FGR Parfums dengan segel lilin merah',
  includedBadge: 'Termasuk',
  complimentaryLabel: 'Termasuk (Gratis)',
},
```

### Step 2 — Retail WhatsApp Templates (`src/lib/whatsapp.ts`)

1. **`generateWhatsAppOrderText` (`src/lib/whatsapp.ts:52-57`):**
   - **Current snippet:**
     ```ts
     *Detail Pesanan:*
     • Produk: ${payload.productName}
     • Varian: ${payload.variantName}
     • Jumlah: ${payload.qty} botol
     • Harga: ${priceFormatted}${statusNote}
     ```
   - **Replace with:**
     ```ts
     *Detail Pesanan:*
     • Produk: ${payload.productName}
     • Varian: ${payload.variantName}
     • Jumlah: ${payload.qty} botol
     • Kemasan: Wooden Box Packaging (Termasuk)
     • Harga: ${priceFormatted}${statusNote}
     ```

2. **`generateMultiItemWhatsAppOrderText` (`src/lib/whatsapp.ts:120-127`):**
   - **Current snippet:**
     ```ts
       text += `\nTotal (${totalBottles} botol): ${formatRupiah(subtotal)}`;

       if (payload.customerName?.trim()) text += `\n\nNama: ${payload.customerName.trim()}`;
       if (payload.shippingAddress?.trim()) text += `\nAlamat Pengiriman: ${payload.shippingAddress.trim()}`;
       if (payload.notes?.trim()) text += `\nCatatan: ${payload.notes.trim()}`;

       text += `\n\n${closing}`;
       return text;
     ```
   - **Replace with:**
     ```ts
       text += `\nKemasan: Wooden Box Packaging (Termasuk)`;
       text += `\nTotal (${totalBottles} botol): ${formatRupiah(subtotal)}`;

       if (payload.customerName?.trim()) text += `\n\nNama: ${payload.customerName.trim()}`;
       if (payload.shippingAddress?.trim()) text += `\nAlamat Pengiriman: ${payload.shippingAddress.trim()}`;
       if (payload.notes?.trim()) text += `\nCatatan: ${payload.notes.trim()}`;

       text += `\n\n${closing}`;
       return text;
     ```

### Step 3 — Shared Primitive (`src/components/common/WoodenBoxPackagingCard.tsx`) & Bespoke Reuse (`src/components/bespoke/ReviewStep.tsx`)

1. **Create `src/components/common/WoodenBoxPackagingCard.tsx`:**
   ```tsx
   'use client';

   import React from 'react';
   import Image from 'next/image';
   import { useLanguage } from '../../lib/i18n/language-context.ts';

   export interface WoodenBoxPackagingCardProps {
     variant?: 'showcase' | 'compact';
     label?: string;
     description?: string;
     imageAlt?: string;
     badge?: string;
   }

   export function WoodenBoxPackagingCard({
     variant = 'compact',
     label,
     description,
     imageAlt,
     badge,
   }: WoodenBoxPackagingCardProps) {
     const { t } = useLanguage();
     const pkg = t.common.packaging;

     const resolvedTitle = pkg.title;
     const resolvedDesc = description ?? pkg.description;
     const resolvedAlt = imageAlt ?? pkg.imageAlt;
     const resolvedBadge = badge ?? pkg.includedBadge;
     const isShowcase = variant === 'showcase';

     return (
       <div className={isShowcase ? 'space-y-3' : undefined}>
         {isShowcase && (
           <span className="block font-mono text-[11px] uppercase tracking-wider text-[var(--ink)]/80">
             {label ?? pkg.label}
           </span>
         )}
         <div
           className={
             isShowcase
               ? 'flex flex-col gap-4 rounded-xl border border-[var(--line)] bg-[var(--bg)]/60 p-3.5 sm:flex-row sm:items-center'
               : 'flex items-center gap-3.5 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/70 p-3'
           }
         >
           <div
             className={`relative aspect-[3/4] shrink-0 overflow-hidden rounded-lg border border-[var(--line)]/80 bg-[var(--bg)] ${
               isShowcase ? 'w-20 sm:w-24' : 'w-12 sm:w-14'
             }`}
           >
             <Image
               src="/images/brand/packaging.webp"
               alt={resolvedAlt}
               fill
               sizes={isShowcase ? '(min-width: 640px) 96px, 80px' : '56px'}
               className="object-cover"
             />
           </div>
           <div className="min-w-0 flex-1 space-y-1">
             <div className="flex flex-wrap items-center justify-between gap-2">
               <span
                 className={`font-serif font-medium text-[var(--ink)] ${
                   isShowcase ? 'text-sm' : 'text-xs sm:text-sm'
                 }`}
               >
                 {resolvedTitle}
               </span>
               <span className="rounded-full border border-[var(--gold)]/30 bg-[var(--gold-soft)] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[var(--gold-strong)]">
                 {resolvedBadge}
               </span>
             </div>
             <p className="text-xs leading-relaxed text-[var(--muted)]">
               {resolvedDesc}
             </p>
           </div>
         </div>
       </div>
     );
   }
   ```

2. **Refactor `src/components/bespoke/ReviewStep.tsx:4,65-94`:**
   - Remove unused `import Image from 'next/image';`, import `{ WoodenBoxPackagingCard } from '../common/WoodenBoxPackagingCard.tsx';`.
   - Replace lines 65–94 (`{/* Packaging Showcase */} ...`) cleanly with:
     ```tsx
     {/* Packaging Showcase */}
     <WoodenBoxPackagingCard
       variant="showcase"
       label={rv.packagingLabel}
       description={rv.woodenBoxDesc}
       imageAlt={rv.woodenBoxAlt}
       badge={rv.includedBadge}
     />
     ```

### Step 4 — Wire Product Detail, Direct Order Modal & Shopping Bag

1. **`src/components/product/ProductDetailClient.tsx:6-10,104-108`:**
   - Import `{ WoodenBoxPackagingCard } from '../common/WoodenBoxPackagingCard.tsx';`.
   - Between the Quantity Stepper (`L104`) and `{/* Dual CTAs */}` (`L106`), insert:
     ```tsx
     {/* Included Packaging */}
     <div className="border-b border-[var(--line)] py-4">
       <WoodenBoxPackagingCard variant="compact" />
     </div>
     ```

2. **`src/components/product/DirectOrderModal.tsx:106-122`:**
   - **Current snippet (`Selected Order Pill`):**
     ```tsx
        {/* Selected Order Pill */}
        <div className="my-4 flex items-center justify-between gap-3 rounded-2xl border border-[var(--line)] bg-[var(--bg)] px-4 py-3 text-xs">
          <div className="min-w-0">
            <p className="truncate font-serif text-sm text-[var(--ink)]">
              {quantity}x {productName} &middot; {variantName}
            </p>
            {isPreOrder && (
              <span className="mt-1 inline-block rounded-full border border-amber-500/40 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-amber-500">
                {m.preOrderBadge(preOrderLeadTime)}
              </span>
            )}
          </div>
          <span className="shrink-0 font-mono text-sm font-semibold text-[var(--accent)]">
            {formatRupiah(totalPrice)}
          </span>
        </div>
     ```
   - **Wrap the pill cleanly with an included packaging footer row inside the `my-4` box:**
     ```tsx
        {/* Selected Order Pill */}
        <div className="my-4 space-y-2.5 rounded-2xl border border-[var(--line)] bg-[var(--bg)] px-4 py-3 text-xs">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate font-serif text-sm text-[var(--ink)]">
                {quantity}x {productName} &middot; {variantName}
              </p>
              {isPreOrder && (
                <span className="mt-1 inline-block rounded-full border border-amber-500/40 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-amber-500">
                  {m.preOrderBadge(preOrderLeadTime)}
                </span>
              )}
            </div>
            <span className="shrink-0 font-mono text-sm font-semibold text-[var(--accent)]">
              {formatRupiah(totalPrice)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-[var(--line)]/70 pt-2 font-mono text-[10px]">
            <span className="text-[var(--muted)]">{t.common.packaging.title}</span>
            <span className="text-[var(--gold-strong)] uppercase tracking-wider">
              {t.common.packaging.includedBadge}
            </span>
          </div>
        </div>
     ```

3. **`src/components/cart/CartSummaryCard.tsx:12-16,52-68`:**
   - Import `{ WoodenBoxPackagingCard } from '../common/WoodenBoxPackagingCard.tsx';`.
   - Inside `{/* Breakdown */}` right after the Shipping row (`L61`), add:
     ```tsx
        <div className="flex justify-between gap-2 text-[var(--muted)]">
          <span>{t.common.packaging.title}</span>
          <span className="text-[var(--gold-strong)]">{t.common.packaging.complimentaryLabel}</span>
        </div>
     ```
   - Directly below `{/* Breakdown */}` and above `{/* Customer Shipping Information */}` (`L68`), add:
     ```tsx
      <WoodenBoxPackagingCard variant="compact" />
     ```

### Step 5 — Unit & Contract Tests (`tests/`)

1. **`tests/whatsapp.test.ts:31-41,137-146`:**
   - Inside `'generateWhatsAppOrderText: creates properly structured order message'`: add `assert.ok(text.includes('• Kemasan: Wooden Box Packaging (Termasuk)'));`.
   - Inside `'generateMultiItemWhatsAppOrderText: creates itemized list with subtotal and customer info'`: add `assert.ok(text.includes('Kemasan: Wooden Box Packaging (Termasuk)'));`.
   - Preserve line `203` (`decoded.endsWith('Hubungi saya kembali ya.')`) and `212`.

2. **`tests/i18n.test.ts:130-140`:**
   - Assert non-empty `common.packaging` parity (`enDict.common.packaging.title === 'Wooden Box Packaging'`, `idDict.common.packaging.title === 'Wooden Box Packaging'`, `includedBadge` `'Included'` / `'Termasuk'`).

3. **`tests/cart.test.ts:170-183`:**
   - Add source contract test confirming:
     - `WoodenBoxPackagingCard.tsx` `< 80` LOC, zero emojis, uses `/images/brand/packaging.webp`.
     - `ReviewStep.tsx`, `ProductDetailClient.tsx`, and `CartSummaryCard.tsx` all import and render `<WoodenBoxPackagingCard`.
     - `DirectOrderModal.tsx` displays `t.common.packaging.title` / `includedBadge`.

---

## 4. Acceptance Criteria Checklist

- [ ] `src/components/common/WoodenBoxPackagingCard.tsx` created (`< 80` LOC, zero emojis) and consumed by `ReviewStep.tsx`, `ProductDetailClient.tsx`, and `CartSummaryCard.tsx`.
- [ ] `DirectOrderModal.tsx` surfaces included `Wooden Box Packaging` cleanly inside the modal order summary.
- [ ] `src/lib/i18n/common.ts` exposes `common.packaging` across `en` & `id`.
- [ ] `generateWhatsAppOrderText` & `generateMultiItemWhatsAppOrderText` emit `Wooden Box Packaging (Termasuk)` ahead of buyer fields and closing text.
- [ ] `npx eslint src/components/common/WoodenBoxPackagingCard.tsx src/components/bespoke/ReviewStep.tsx src/components/product/ProductDetailClient.tsx src/components/product/DirectOrderModal.tsx src/components/cart/CartSummaryCard.tsx` exits `0`.
- [ ] `npm run drift:check` outputs `✅ No drift detected`.
- [ ] `npm test` passes with `0` failures.
- [ ] `npm run build:check` exits `0` (`/` and `/bespoke` remain `○` Static).
- [ ] `docs/SESSION_STATE.md` and `docs/adr/README.md` (`ADR-0065`) updated after all gates pass.



