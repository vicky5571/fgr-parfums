# ADR 0007: Multi-Route Editorial Architecture (Catalog, Journal, Bespoke)

## Status
Accepted

## Date
2026-11-19

## Context & Business Problem
FGR Parfums started with a single-page architecture where the Hero Section, Category Filter, and full Product Grid were all rendered directly on the Homepage (`src/app/page.tsx`).

As the brand transitions into an authentic Haute Parfumerie house inspired by Solivagant and Rhen Atelier, the single-page layout becomes constrained:
1. **Brand Storytelling Dilution:** The homepage cannot effectively articulate brand provenance, artisanal raw materials, and high-touch bespoke perfumery without turning into an excessively long, overwhelming vertical scroll.
2. **Distinct Customer Intents:** Visitors have divergent missions:
   - *Casual shoppers* want to browse, filter, and buy standard bottles (`/catalog`).
   - *Fragrance enthusiasts* seek olfactive education and ingredient provenance stories (`/journal`).
   - *VIP / Corporate / Connoisseurs* want personalized signature scent design (`/bespoke`).
3. **Information Hierarchy:** Treating all offerings as uniform catalog items undervalues the Bespoke service and hides editorial knowledge.

## Options Considered

### Option 1: Pure Multi-Route Editorial Architecture (Chosen)
- **Homepage (`/`):** Luxury flagship portal featuring full-bleed Hero, Curated Signature Line (4 highlight bottles), Brand Manifesto, and Teaser Cards linking to Journal & Bespoke.
- **Catalog (`/catalog`):** Dedicated full-catalog browsing with category filter, fragrance notes search, and product grid.
- **Journal (`/journal` & `/journal/[slug]`):** Editorial magazine layout with storytelling on raw Indonesian ingredients (Mysore Sandalwood, Aceh Patchouli, Benzoin) and olfactive guides.
- **Bespoke (`/bespoke`):** High-touch consultation landing explaining custom formulation steps, notes lab, and a specialized pre-filled WhatsApp Concierge booking CTA.
- **Trade-offs:**
  - *Pros:* Clear separation of concerns, high brand prestige, optimal SEO architecture, clean modular code.
  - *Cons:* Requires updating Header navigation with active state indicators and restructuring the homepage layout.

### Option 2: Single-Page Multi-Section Architecture (Anchor Links)
- Keep all sections on `/` and use smooth scrolling anchor links (`#katalog`, `#journal`, `#bespoke`).
- **Trade-offs:**
  - *Pros:* Minimal routing changes.
  - *Cons:* Heavy initial page load, difficult to index individual journal essays for search, creates a cluttered single-page scroll.

### Option 3: Catalog-Centric with Modal/Drawer Panels
- Keep `/` as the catalog and open Journal essays and Bespoke consultations inside slide-over sheets or modals.
- **Trade-offs:**
  - *Pros:* User remains on catalog.
  - *Cons:* Fragile URL state, poor mobile UX, feels like an administrative dashboard rather than an editorial luxury house.

## Decision & Implementation Details
Adopt **Option 1**: Pure Multi-Route Editorial Architecture.

1. **Routing Hierarchy (Next.js App Router):**
   - `src/app/page.tsx` $\rightarrow$ Editorial Flagship Portal (Hero + 4 Highlights + Story Teasers)
   - `src/app/catalog/page.tsx` $\rightarrow$ Complete Catalog Browser (`<CatalogViewer />`)
   - `src/app/journal/page.tsx` $\rightarrow$ Editorial Journal Feed
   - `src/app/journal/[slug]/page.tsx` $\rightarrow$ Rich Article Reader
   - `src/app/bespoke/page.tsx` $\rightarrow$ Custom Perfumery Concierge
2. **SSOT Data Contract (`src/types/index.ts`):**
   - Add `JournalArticle` entity to SSOT for article metadata (title, slug, excerpt, readingTime, publishedAt, coverImage, author).
   - Mock articles stored in `src/lib/mock-journal.ts` (YAGNI, static first).
3. **Navigation & Header (`src/components/common/Header.tsx`):**
   - Multi-link navigation bar: `Home` (`/`), `Katalog` (`/catalog`), `Jurnal` (`/journal`), `Bespoke` (`/bespoke`).
   - Responsive desktop & mobile drawer/menu.
   - Clean active path state highlighting with expanding underline bloom animation.
4. **Bespoke WhatsApp Integration (`src/lib/whatsapp.ts`):**
   - Add pure helper `generateBespokeInquiryUrl(payload: BespokeInquiryPayload): string` generating tailored concierge messages for custom orders.

## Consequences & Trade-offs
- **Positive:**
  - Establishes a true Haute Perfumerie brand stature matching Le Labo, Aesop, and Rhen Atelier.
  - Improves site architecture and scalability for ongoing content additions.
  - Protects file LOC limits (< 250 lines) by cleanly distributing views across dedicated page modules.
- **Negative / Accepted Trade-off:**
  - Multiple routes require maintaining unified metadata, shared page-containers, and responsive navigation across all pages.
