# Handover Document: Multi-Route Editorial Architecture (Catalog, Journal, Bespoke)

- **Feature:** Multi-Route Editorial Architecture
- **Status:** Execution-Ready
- **Date:** 2026-11-19

---

## 1. Exact File Manifest & Change Instructions

### A. `src/types/index.ts`
**Purpose:** SSOT data contract additions for Journal and Bespoke.
**Instruction:** Append `JournalArticle` and `BespokeInquiryPayload` to `src/types/index.ts`:

```typescript
export interface JournalArticle {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  excerpt: string;
  content: string[];
  coverImage: string;
  category: 'PROVENANCE' | 'OLFACTIVE_GUIDE' | 'RITUAL' | 'CRAFT';
  author: string;
  readingTime: string;
  publishedAt: string;
  relatedProductSlugs?: string[];
}

export interface BespokeInquiryPayload {
  customerName?: string;
  preferredAccords?: string[];
  occasion?: string;
  notes?: string;
}
```

---

### B. `src/lib/whatsapp.ts`
**Purpose:** Pure WhatsApp URL generators.
**Instruction:** Append `generateBespokeInquiryUrl`:

```typescript
import type { WhatsAppConfig, BespokeInquiryPayload } from '../types/index.ts';

export function generateBespokeInquiryUrl(
  config: WhatsAppConfig,
  payload?: BespokeInquiryPayload
): string {
  let message = `Halo ${config.storeName}, saya ingin berkonsultasi mengenai layanan Bespoke Perfumery untuk pembuatan wewangian kustom.`;
  if (payload?.preferredAccords && payload.preferredAccords.length > 0) {
    message += `\n\nPreferensi Aroma: ${payload.preferredAccords.join(', ')}`;
  }
  if (payload?.occasion) {
    message += `\nTujuan Pemakaian: ${payload.occasion}`;
  }
  const sanitizedPhone = config.phoneNumber.replace(/[^0-9]/g, '');
  return `https://wa.me/${sanitizedPhone}?text=${encodeURIComponent(message)}`;
}
```

---

### C. `src/lib/mock-journal.ts`
**Purpose:** Static dataset containing 3 artisanal journal essays.
**Instruction:** Create file with articles on Mysore Sandalwood & Patchouli, Fragrance Pyramid Guide, and Sillage Rituals.

---

### D. `src/lib/journal.ts`
**Purpose:** Query helpers for journal articles.
**Instruction:** Export `getAllArticles()` and `getArticleBySlug(slug: string)`.

---

### E. `src/app/catalog/page.tsx`
**Purpose:** Dedicated full-catalog browsing page.
**Instruction:** Mount `<Header />`, `<ApothecaryTicker />`, editorial header, `<CatalogViewer />`, and footer.

---

### F. `src/app/bespoke/page.tsx`
**Purpose:** Bespoke Perfumery landing and consultation portal.
**Instruction:** Mount 4-step formulation guide, VIP concierge card, and direct WhatsApp booking button.

---

### G. `src/app/journal/page.tsx` & `src/app/journal/[slug]/page.tsx`
**Purpose:** Journal feed and dynamic article reader.
**Instruction:** Feed with 1 hero + 2 secondary cards; article view with drop-cap, quotes, and related perfume spotlight.

---

### H. `src/components/common/Header.tsx`
**Purpose:** Multi-route navigation bar.
**Instruction:** Replace single `#katalog` anchor with links to `/catalog`, `/journal`, and `/bespoke` with active route highlights.

---

### I. `src/app/page.tsx`
**Purpose:** Flagship editorial portal.
**Instruction:** Keep Hero, render 4 highlight perfumes, Brand Manifesto, and Teaser Cards linking to Journal & Bespoke.

---

## 2. Explicit "Do Not Touch" List
- `src/lib/mock-data.ts` — Existing 6 perfume records remain pristine.
- `src/app/products/[slug]/page.tsx` — Product detail page logic remains untouched.
- `src/components/catalog/ProductCard.tsx` — Product card architecture remains untouched.
- `src/app/admin/*` — Admin coordinator routes remain untouched.

---

## 3. Numbered Execution Order
1. Update `src/types/index.ts` with `JournalArticle` and `BespokeInquiryPayload`.
2. Update `src/lib/whatsapp.ts` and add tests in `tests/whatsapp.test.ts`. Run `npm test`.
3. Create `src/lib/mock-journal.ts` and `src/lib/journal.ts`. Add `tests/journal.test.ts`. Run `npm test`.
4. Create `src/app/catalog/page.tsx`. Run `npm run build:check`.
5. Create `src/app/bespoke/page.tsx`. Run `npm run build:check`.
6. Create `src/app/journal/page.tsx` and `src/app/journal/[slug]/page.tsx`. Run `npm run build:check`.
7. Update `src/components/common/Header.tsx` and `src/app/page.tsx`.
8. Run full verification gates: `npm run drift:check && npm test && npm run build:check`.
9. Update `docs/SESSION_STATE.md` and commit.

---

## 4. Acceptance Criteria Checklist
- [ ] `/catalog` renders full catalog with working gender & notes filters.
- [ ] `/journal` displays 3 editorial essays with working links to `/journal/[slug]`.
- [ ] `/journal/[slug]` renders article body and related perfume cards.
- [ ] `/bespoke` renders 4-step formulation guide and working WhatsApp concierge button.
- [ ] Header active state correctly highlights current route on desktop & mobile.
- [ ] Homepage `/` displays Hero, 4 highlights, Brand Manifesto, and Teasers to Journal & Bespoke.
- [ ] All files strictly < 250 LOC (`npm run drift:check`).
- [ ] All tests pass (`npm test`).
- [ ] Turbopack compiles all static pages with zero errors (`npm run build:check`).
