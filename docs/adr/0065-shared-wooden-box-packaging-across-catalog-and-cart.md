# ADR-0065: Shared Wooden Box Packaging Primitive & Checkout Transparency Across Catalog and Cart

- **Status:** Accepted (`Checkpoint 1` Approved — Option 1 Selected)
- **Date:** 2026-12-04
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0008, ADR-0012, ADR-0027, ADR-0035, ADR-0041, ADR-0044, ADR-0059, ADR-0064

---

<!-- Sections added incrementally per file-first, content-second protocol -->

## 1. Context & Business Problem

Following implementation of [ADR-0064](0064-single-wooden-box-bespoke-packaging.md) (`Wooden Box Packaging`, `Rp 0`, `/images/brand/packaging.webp`) in `/bespoke` ([ReviewStep.tsx](../../src/components/bespoke/ReviewStep.tsx)), ready-made catalog fragrances on `/products/[slug]` ([ProductDetailClient.tsx](../../src/components/product/ProductDetailClient.tsx), [DirectOrderModal.tsx](../../src/components/product/DirectOrderModal.tsx)) and multi-item checkouts on `/cart` ([CartSummaryCard.tsx](../../src/components/cart/CartSummaryCard.tsx)), along with the retail single-product and cart WhatsApp message generators ([whatsapp.ts](../../src/lib/whatsapp.ts)), still display zero information about packaging.

In real store operations ([business-context.md](../business-context.md)), **every** ready-made catalog bottle ships in the exact same complimentary **Wooden Box Packaging (`Rp 0`)** as bespoke bottles. Omitting packaging visibility across retail product and cart flows causes two business problems and one architectural risk:
1. **Buyer Pre-Purchase Uncertainty:** Gift and blind-buy fragrance shoppers cannot tell on `/products/[slug]`, inside the quick-order modal, or at `/cart` checkout whether catalog bottles include presentation packaging or ship unboxed, driving unnecessary WhatsApp CS clarification messages.
2. **Retail vs Bespoke CS Message Divergence:** While bespoke WhatsApp orders print `• Kemasan: Wooden Box Packaging`, single-item and multi-item catalog WhatsApp payloads omit packaging completely.
3. **Duplication & Drift Risk:** Copying the inline `<Image src="/images/brand/packaging.webp" />` card block from `ReviewStep.tsx` across `ProductDetailClient.tsx`, `DirectOrderModal.tsx`, and `CartSummaryCard.tsx` would duplicate styling tokens, responsive sizing, and EN/ID labels across four client components and three separate i18n dictionaries.

### Architectural & Operational Constraints
- **Shared Component & Token Discipline:** Avoid copying inline JSX blocks (`ReviewStep.tsx` lines 66–94); extract one shared client primitive with strictly typed variants while preserving bespoke-only copy nuances (e.g., bespoke's `"formula certificate"` phrase does not wrongly appear on standard catalog bottles).
- **Zero Database Changes (`YAGNI`) & Static Storefront Rendering:** No packaging column is needed on `products`; `/`, `/catalog`, `/products/[slug]`, `/cart`, and `/bespoke` remain `○` Static (`ADR-0051`).
- **WhatsApp Contract & `< 250 LOC` Invariants:** Retail WhatsApp payloads must preserve existing buyer blocks and keep `retailOrderClosing` at the very end (`tests/whatsapp.test.ts`); all source modules stay `< 250` LOC with zero emojis (`scripts/drift-check.ts`).

---

## 2. Options Considered

### Option 1 (Chosen): Shared `<WoodenBoxPackagingCard />` Primitive + `COMMON_DICTIONARY.packaging` + Uniform Retail WhatsApp Templates
- **Shared Component (`src/components/common/WoodenBoxPackagingCard.tsx`):** Extract the static `packaging.webp` showcase markup into a single reusable `<WoodenBoxPackagingCard variant="showcase" | "compact" />` supporting optional `label` / `description` / `badge` overrides:
  - `/bespoke` ([ReviewStep.tsx](../../src/components/bespoke/ReviewStep.tsx)) delegates its `showcase` block cleanly to `<WoodenBoxPackagingCard variant="showcase" ... />`, shrinking `ReviewStep.tsx` (`226 -> ~205` LOC) while retaining bespoke's formula-certificate phrasing.
  - `/products/[slug]` ([ProductDetailClient.tsx](../../src/components/product/ProductDetailClient.tsx)) renders `<WoodenBoxPackagingCard variant="compact" />` below the quantity row (`155 -> ~162` LOC).
  - [DirectOrderModal.tsx](../../src/components/product/DirectOrderModal.tsx) and `/cart` [CartSummaryCard.tsx](../../src/components/cart/CartSummaryCard.tsx) render a compact included-packaging card/breakdown row showing `Wooden Box Packaging` -> `Included` / `Termasuk` cleanly before the WhatsApp CTA.
- **Shared Dictionary (`src/lib/i18n/common.ts`):** Centralize `packaging` (`label`, `title`, `description`, `imageAlt`, `includedBadge`, `complimentaryLabel`) once in `COMMON_DICTIONARY` (`155 -> ~172` LOC) rather than repeating identical `"Wooden Box Packaging"` keys in `product.ts` and `journal-cart.ts`.
- **Uniform WhatsApp Payloads (`src/lib/whatsapp.ts`):** Include `• Kemasan: Wooden Box Packaging` inside `generateWhatsAppOrderText` and `• Kemasan: Wooden Box Packaging (Termasuk)` inside `generateMultiItemWhatsAppOrderText` ahead of `retailOrderClosing`, automatically propagating to `/admin/settings` preview (`WhatsAppPreviewPanel.tsx`).

### Option 2: Leave `ReviewStep.tsx` Untouched — Separate Catalog/Cart Components & Copy
- Keep shipped `ReviewStep.tsx` (`ADR-0064`) isolated cleanly and duplicate standalone `packaging.webp` + copy inside `ProductDetailClient.tsx`, `DirectOrderModal.tsx`, `CartSummaryCard.tsx`, `i18n/product.ts`, and `i18n/journal-cart.ts`.
- *Pros:* Zero diffs in `src/components/bespoke/` or bespoke tests.
- *Cons / Risks:* Duplicates image layout, styling tokens (`border-[var(--gold)]/30 bg-[var(--gold-soft)] text-[var(--gold-strong)]`), and identical `Wooden Box Packaging` strings across four client components and three dictionary files.

### Option 3: Text-Only Checkout & WhatsApp Lines (No Image Outside `/bespoke`)
- Add plain text rows (`Packaging: Wooden Box Packaging — Included`) on product/cart UIs and WhatsApp templates, leaving `/images/brand/packaging.webp` displayed exclusively on `/bespoke`.
- *Pros:* Minimal component surface; avoids image rendering inside PDP/Cart/Modal.
- *Cons / Risks:* Leaves retail catalog gift buyers without visual proof of the forest-green wooden box with crimson wax seal unless they discover `/bespoke`.

---

## 3. Deep Trade-Off Matrix

| Evaluation Dimension | Option 1: Shared Primitive + `common.packaging` + Retail WA **(Chosen)** | Option 2: Duplicated Catalog/Cart Blocks | Option 3: Text-Only Outside `/bespoke` |
| :--- | :--- | :--- | :--- |
| **Business & Buyer Confidence** | **Highest** — Real box photography + clear `Rp 0` inclusion on PDP, Direct Modal, `/cart`, and WhatsApp CS | High on buyer clarity | Lower visual persuasion on retail/gift flows |
| **Engineering Cost & `< 250 LOC` Compliance** | **Cleanest** — Single `< 70` LOC shared component reduces `ReviewStep.tsx` (`226 -> ~205`), keeps `ProductDetailClient`, `DirectOrderModal`, `CartSummaryCard`, and `common.ts` well below `250` LOC | Introduces repeated markup & i18n keys | Smallest initial change |
| **Consistency & Long-Term Maintainability** | **Strong** — Updating packaging photography or wording later edits one file cleanly | 3x copy/UI maintenance surface | Splits visual vs text treatment between Bespoke & Retail |

---

## 4. Decision & Architectural Contracts

We adopt **Option 1: Shared `<WoodenBoxPackagingCard />` Primitive + `COMMON_DICTIONARY.packaging` + Uniform Retail WhatsApp Templates**.

1. **Shared Packaging UI Primitive (`src/components/common/WoodenBoxPackagingCard.tsx`):**
   - Author one `< 75` LOC `'use client'` component rendering `/images/brand/packaging.webp` (`next/image`, `object-cover`, explicit responsive `sizes`) alongside `"Wooden Box Packaging"` title and complimentary badge (`Included` / `Termasuk`).
   - Support two cohesive display variants:
     - `'showcase'`: Full editorial card with heading label and description (consumed by `/bespoke` [ReviewStep.tsx](../../src/components/bespoke/ReviewStep.tsx), accepting optional `label`/`description` props to preserve bespoke's formula-certificate mention).
     - `'compact'`: Tight horizontal strip with `48×64` / `56×64` thumbnail, `"Wooden Box Packaging"`, brief catalog tagline, and `"Included"` / `"Termasuk"` pill (consumed cleanly below Quantity in [ProductDetailClient.tsx](../../src/components/product/ProductDetailClient.tsx), inside [DirectOrderModal.tsx](../../src/components/product/DirectOrderModal.tsx), and inside [CartSummaryCard.tsx](../../src/components/cart/CartSummaryCard.tsx)).
2. **Shared Localization Slice (`src/lib/i18n/common.ts`):**
   - Add `packaging: { label: string; title: string; description: string; imageAlt: string; includedBadge: string; complimentaryLabel: string; }` to `CommonMessages` / `COMMON_DICTIONARY` (`en` & `id`), keeping bespoke-specific wording (`rv.packagingLabel`, `rv.woodenBoxDesc`) isolated cleanly to `bespoke.ts`.
   - Enforce `ADR-0061` non-empty string parity across both languages and zero emojis (`scripts/drift-check.ts`).
3. **Retail WhatsApp Order Payloads (`src/lib/whatsapp.ts`):**
   - `generateWhatsAppOrderText`: append `• Kemasan: Wooden Box Packaging` inside `*Detail Pesanan:*` right after `• Jumlah:` (before `• Harga:`).
   - `generateMultiItemWhatsAppOrderText`: append `• Kemasan: Wooden Box Packaging (Termasuk)` right after `Total (N botol): ...` and before buyer details / `retailOrderClosing` so `endsWith(closing)` (`tests/whatsapp.test.ts`) stays unchanged and `/admin/settings` live preview updates automatically.
4. **Database & Static Rendering Isolation (`YAGNI`):**
   - No database schema, Supabase RLS, or `Product` SSOT type fields added; all public storefront pages (`/`, `/catalog`, `/products/[slug]`, `/cart`, `/bespoke`) remain `○` Static (`ADR-0051`).

---

## 5. Consequences & Accepted Technical Debt

### Positive
- Delivers visual and textual checkout parity across `/products/[slug]`, `DirectOrderModal`, `/cart`, `/bespoke`, `/admin/settings` preview, and all three WhatsApp CS templates.
- Eliminates UI and dictionary duplication via `<WoodenBoxPackagingCard />` and `COMMON_DICTIONARY.packaging` while trimming `ReviewStep.tsx` LOC down (~`205` LOC).
- Zero DB migrations, zero extra runtime packages, and zero impact on page static prerendering.

### Accepted Negative Consequences & Technical Debt
- **Global Assumption of Identical Box Across Catalog SKUs:** Assumes all ready-made catalog products ship inside identical complimentary `Wooden Box Packaging` (`Rp 0`). If a future Discovery Set or travel vial excludes or changes the wooden box, a `packagingType` attribute on `Product` / `ProductVariant` will be needed later.
- **Touches Shipped Bespoke Component (`ReviewStep.tsx`):** Refactoring `ReviewStep.tsx` (`ADR-0064`) to reuse `<WoodenBoxPackagingCard />` requires running the bespoke regression tests cleanly alongside new catalog/cart/WhatsApp tests.



