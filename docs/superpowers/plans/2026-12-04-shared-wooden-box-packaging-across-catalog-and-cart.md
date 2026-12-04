# Shared Wooden Box Packaging Primitive & Checkout Transparency Implementation Plan

- **Date:** 2026-12-04
- **Status:** Approved (`Checkpoint 3` Approved — Ready for Execution)
- **Spec:** [docs/superpowers/specs/2026-12-04-shared-wooden-box-packaging-across-catalog-and-cart-design.md](../specs/2026-12-04-shared-wooden-box-packaging-across-catalog-and-cart-design.md)
- **ADR:** [docs/adr/0065-shared-wooden-box-packaging-across-catalog-and-cart.md](../../adr/0065-shared-wooden-box-packaging-across-catalog-and-cart.md)
- **Handover:** [docs/superpowers/plans/handover-shared-wooden-box-packaging-across-catalog-and-cart.md](handover-shared-wooden-box-packaging-across-catalog-and-cart.md)

---

<!-- Sections added incrementally per file-first, content-second protocol -->

## 1. Phased Implementation Plan

### Phase 1: Shared Localization & Retail WhatsApp Templates (+ TDD Tests First)
- [ ] Extend [src/lib/i18n/common.ts](../../../src/lib/i18n/common.ts) with the shared `packaging` block (`label`, `title`, `description`, `imageAlt`, `includedBadge`, `complimentaryLabel`) in both `en` and `id` (`155 -> ~175` LOC).
- [ ] Add failing assertions first in [tests/whatsapp.test.ts](../../../tests/whatsapp.test.ts) and [tests/i18n.test.ts](../../../tests/i18n.test.ts) verifying `Wooden Box Packaging (Termasuk)` on single-item and multi-item WhatsApp messages and non-empty `common.packaging` keys.
- [ ] Update `generateWhatsAppOrderText` (`• Kemasan: Wooden Box Packaging (Termasuk)`) and `generateMultiItemWhatsAppOrderText` (`Kemasan: Wooden Box Packaging (Termasuk)`) in [src/lib/whatsapp.ts](../../../src/lib/whatsapp.ts), keeping `retailOrderClosing` last.
- [ ] **Verification Gate 1:** Run `node --experimental-strip-types --test tests/whatsapp.test.ts tests/i18n.test.ts` and confirm `0` failures.

### Phase 2: Shared UI Primitive & Bespoke Deduplication
- [ ] Create [src/components/common/WoodenBoxPackagingCard.tsx](../../../src/components/common/WoodenBoxPackagingCard.tsx) (`< 75` LOC, `'use client'`, `showcase` & `compact` variants, `next/image` `/images/brand/packaging.webp`, contrast-safe `--gold-strong` badge).
- [ ] Refactor [src/components/bespoke/ReviewStep.tsx](../../../src/components/bespoke/ReviewStep.tsx) (`226 -> ~205` LOC) to replace inline packaging showcase markup with `<WoodenBoxPackagingCard variant="showcase" label={rv.packagingLabel} description={rv.woodenBoxDesc} imageAlt={rv.woodenBoxAlt} badge={rv.includedBadge} />`.
- [ ] **Verification Gate 2:** Run `node --experimental-strip-types --test tests/bespoke.test.ts tests/account-portal.test.ts` and verify `/bespoke` bespoke review & packaging tests pass unchanged.

### Phase 3: Product Detail, Direct Order Modal & Shopping Bag Integration
- [ ] Mount `<WoodenBoxPackagingCard variant="compact" />` cleanly below the Quantity stepper in [src/components/product/ProductDetailClient.tsx](../../../src/components/product/ProductDetailClient.tsx) (`155 -> ~160` LOC).
- [ ] Add an included `Wooden Box Packaging` summary line inside [src/components/product/DirectOrderModal.tsx](../../../src/components/product/DirectOrderModal.tsx) (`161 -> ~168` LOC).
- [ ] Add the complimentary packaging breakdown row (`t.common.packaging.label` / `t.common.packaging.title` / `t.common.packaging.complimentaryLabel`) and `<WoodenBoxPackagingCard variant="compact" />` in [src/components/cart/CartSummaryCard.tsx](../../../src/components/cart/CartSummaryCard.tsx) (`108 -> ~116` LOC).
- [ ] **Verification Gate 3:** Run `npx eslint` on all touched client components (`WoodenBoxPackagingCard.tsx`, `ReviewStep.tsx`, `ProductDetailClient.tsx`, `DirectOrderModal.tsx`, `CartSummaryCard.tsx`) with `0` errors.

### Phase 4: Contract Tests & Full Verification Gates
- [ ] Extend [tests/cart.test.ts](../../../tests/cart.test.ts) (plus contract assertions checking `WoodenBoxPackagingCard` reuse across `ReviewStep.tsx`, `ProductDetailClient.tsx`, `CartSummaryCard.tsx`, and packaging mention in `DirectOrderModal.tsx`).
- [ ] **Verification Gate 4:** Run `npm run drift:check && npm test && npm run build:check` (`0` drift, `< 250` LOC everywhere, zero emojis, `0` test failures, `next build` exit `0`, `/` & `/bespoke` `○` Static), then update [docs/SESSION_STATE.md](../../SESSION_STATE.md) and [docs/adr/README.md](../../adr/README.md).

---

## 2. File Manifest & LOC Estimates

| File Path | Action | Current -> Est. LOC | Purpose |
| :--- | :--- | :--- | :--- |
| `src/lib/i18n/common.ts` | Modify | `155 -> ~175` | Shared EN/ID `packaging` dictionary block |
| `src/lib/whatsapp.ts` | Modify | `194 -> ~196` | Single-item and multi-item retail WA packaging lines |
| `src/components/common/WoodenBoxPackagingCard.tsx` | Create | `0 -> ~70` | Shared `showcase` & `compact` card primitive using `packaging.webp` |
| `src/components/bespoke/ReviewStep.tsx` | Modify | `226 -> ~205` | Reuse `<WoodenBoxPackagingCard variant="showcase" />` |
| `src/components/product/ProductDetailClient.tsx` | Modify | `155 -> ~160` | Show `<WoodenBoxPackagingCard variant="compact" />` below Quantity |
| `src/components/product/DirectOrderModal.tsx` | Modify | `161 -> ~168` | Show included packaging row inside order summary pill |
| `src/components/cart/CartSummaryCard.tsx` | Modify | `108 -> ~116` | Show complimentary packaging breakdown line + compact preview card |
| `tests/{whatsapp,i18n,cart}.test.ts` | Modify | — | TDD & component-sharing regression coverage |

---

## 3. Risks & Mitigations

| Risk | Mitigation |
| :--- | :--- |
| Moving copy into `common.ts` drops Bespoke's `"formula certificate"` wording | Pass bespoke's `rv.packagingLabel`, `rv.woodenBoxDesc`, `rv.woodenBoxAlt`, `rv.includedBadge` as props into `<WoodenBoxPackagingCard />` inside `ReviewStep.tsx`. |
| Changing `generateMultiItemWhatsAppOrderText` breaks `endsWith(closing)` assertions | Append `Kemasan: Wooden Box Packaging (Termasuk)` strictly ahead of customer fields and `${closing}`. |
| Modal height overflow on compact phones (`DirectOrderModal.tsx`) | Render a slim hairline text/badge row inside the existing order summary pill instead of adding another large photo card inside `max-h-[90dvh]`. |

