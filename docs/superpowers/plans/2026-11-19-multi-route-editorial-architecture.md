# Implementation Plan: Multi-Route Editorial Architecture

- **Date:** 2026-11-19
- **Status:** Approved
- **Refs:** ADR-0007, Spec-2026-11-19-multi-route-editorial-architecture-design.md

---

## 1. Phased Tasks & Checklists

### Phase 1: Domain SSOT Types & Pure Logic Contracts
- [ ] Add `JournalArticle` and `BespokeInquiryPayload` interfaces to `src/types/index.ts`.
- [ ] Add pure helper `generateBespokeInquiryUrl(config, payload)` to `src/lib/whatsapp.ts`.
- [ ] Add unit test in `tests/whatsapp.test.ts` verifying bespoke WhatsApp payload generation.
- [ ] Create static dataset `src/lib/mock-journal.ts` containing 3 artisanal articles with rich prose, categories, and reading times.
- [ ] Create `src/lib/journal.ts` with lookup helpers (`getAllArticles()`, `getArticleBySlug(slug)`).
- [ ] Verification gate: `npm test` (0 failures).

### Phase 2: Dedicated Catalog Page (`/catalog`)
- [ ] Create `src/app/catalog/page.tsx`:
  - Mount `<Header />`, `<ApothecaryTicker />`.
  - Add editorial page header ("Koleksi Wewangian / Haute Parfumerie").
  - Mount `<CatalogViewer initialProducts={products} notes={notes} />` inside `.page-container py-12`.
  - Add shared footer.
- [ ] Verify file LOC < 80 lines.
- [ ] Verification gate: `npm run build:check`.

### Phase 3: Bespoke Perfumery Page (`/bespoke`)
- [ ] Create `src/app/bespoke/page.tsx`:
  - Editorial hero section introducing the bespoke formulation philosophy.
  - 4-step process cards: *Olfactive Interview*, *Accord Architecture*, *Maturation & Trial*, *The Private Bottle*.
  - Pricing & VIP concierge expectations block.
  - Pre-filled WhatsApp booking CTA button using `generateBespokeInquiryUrl`.
- [ ] Verify file LOC < 180 lines.
- [ ] Verification gate: `npm run build:check`.

### Phase 4: Journal Feed & Reader (`/journal` & `/journal/[slug]`)
- [ ] Create `src/app/journal/page.tsx`:
  - Editorial magazine hero article + 2-column feed grid.
  - Article cards with cover image, category badge, read time, and excerpt.
- [ ] Create `src/app/journal/[slug]/page.tsx`:
  - Dynamic route rendering full article text, drop-caps, pull quotes, author signature, and related perfumes banner.
  - Implement `generateStaticParams` for pre-rendering.
- [ ] Verify each file LOC < 200 lines.
- [ ] Verification gate: `npm run build:check`.

### Phase 5: Homepage Refinement & Navigation Header
- [ ] Update `src/components/common/Header.tsx`:
  - Multi-route navigation links: `Katalog` (`/catalog`), `Jurnal` (`/journal`), `Bespoke` (`/bespoke`).
  - Active path indicator via `usePathname()`.
  - Responsive mobile drawer navigation.
- [ ] Update `src/app/page.tsx`:
  - Transform homepage into a flagship portal: Hero Section $\rightarrow$ *Signature Selection* (4 highlight bottles with Rhen cards) $\rightarrow$ *Brand Manifesto* $\rightarrow$ *Journal & Bespoke Teasers*.
  - Link directly to full catalog with `"Lihat Seluruh Koleksi (6 Wewangian) →"`.
- [ ] Verification gate: `npm run drift:check && npm test && npm run build:check`.

---

## 2. File Manifest & LOC Estimates

| File Path | Responsibility | Estimated LOC | Invariant Limit |
| :--- | :--- | :--- | :--- |
| `src/types/index.ts` | Add `JournalArticle` & `BespokeInquiryPayload` | +25 LOC (~115 LOC total) | < 250 LOC |
| `src/lib/whatsapp.ts` | Add `generateBespokeInquiryUrl` | +20 LOC (~60 LOC total) | < 250 LOC |
| `src/lib/mock-journal.ts` | Static dataset for 3 artisanal journal essays | ~120 LOC | < 250 LOC |
| `src/lib/journal.ts` | Query helpers for journal articles | ~35 LOC | < 250 LOC |
| `src/app/catalog/page.tsx` | Full catalog browsing page | ~65 LOC | < 250 LOC |
| `src/app/bespoke/page.tsx` | Bespoke Perfumery consultation page | ~160 LOC | < 250 LOC |
| `src/app/journal/page.tsx` | Journal magazine feed | ~110 LOC | < 250 LOC |
| `src/app/journal/[slug]/page.tsx` | Rich article reader view | ~140 LOC | < 250 LOC |
| `src/components/common/Header.tsx` | Multi-route nav with active state & mobile drawer | ~120 LOC | < 250 LOC |
| `src/app/page.tsx` | Flagship portal (curated highlights + teasers) | ~110 LOC | < 250 LOC |
| `tests/whatsapp.test.ts` | Unit tests for bespoke WhatsApp URL | +20 LOC (~65 LOC total) | < 250 LOC |
| `tests/journal.test.ts` | Unit tests for journal queries | ~40 LOC | < 250 LOC |

---

## 3. Strict Invariants
- No coordinator file > 250 LOC.
- SSOT maintained exclusively in `src/types/index.ts`.
- Zero broken links; all internal links use Next.js `<Link>`.
- All pages must pass Turbopack static generation (`npm run build:check`).

