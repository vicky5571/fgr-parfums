# Multi-Route Editorial Architecture Specification (Catalog, Journal, Bespoke)

- **Date:** 2026-11-19
- **Status:** Approved
- **Refs:** ADR-0007, ADR-0005, ADR-0004

---

## 1. Executive Summary
This specification defines the multi-route editorial architecture for FGR Parfums, transitioning the digital platform from a single-page layout into a comprehensive luxury Haute Parfumerie house.

The system expands into 4 core user-facing portals:
1. **Homepage (`/`):** Editorial Flagship & Brand Storytelling
2. **Catalog (`/catalog`):** Full Fragrance Showcase with Filtering
3. **Journal (`/journal` & `/journal/[slug]`):** Artisanal Essays & Olfactive Guides
4. **Bespoke (`/bespoke`):** Personal Fragrance Formulation Service ("Bespoke Perfumery")

---

## 2. Information Architecture & Navigation

### 2.1 Route Map
```
src/app/
├── page.tsx                     # Flagship Portal (Hero + 4 Highlights + Brand Manifesto + Teasers)
├── catalog/
│   └── page.tsx                 # Full Catalog Browser (CatalogViewer + Editorial Header)
├── journal/
│   ├── page.tsx                 # Journal Feed (Essays, Stories, Olfactive Guides)
│   └── [slug]/
│       └── page.tsx             # Journal Reader (Rich Prose, Product Links)
├── bespoke/
│   └── page.tsx                 # Bespoke Perfumery (Consultation Guide + WhatsApp Booking)
└── products/[slug]/
    └── page.tsx                 # Existing Product Detail View
```

### 2.2 Header Navigation System (`src/components/common/Header.tsx`)
- **Desktop Nav:**
  - `Home` (`/`)
  - `Katalog` (`/catalog`)
  - `Jurnal` (`/journal`)
  - `Bespoke` (`/bespoke`)
  - Active path indicator: Expanding amber underline bloom (`bg-amber-500 rounded-full h-0.5 origin-center`) with smooth transition and hover preview.
- **Mobile Nav:**
  - Minimal hamburger button opening a luxury full-screen or slide-down navigation drawer.

---

## 3. Page Specifications

### 3.1 Catalog Page (`src/app/catalog/page.tsx`)
- **Page Header:**
  - Eyebrow: `Haute Parfumerie · Koleksi Wewangian`
  - Title: `Eksplorasi Seluruh Formula`
  - Subtitle: `Enam wewangian artisanal yang diracik dari bahan baku terpilih Nusantara dan dunia.`
- **Content:**
  - `<CatalogViewer initialProducts={products} notes={notes} />` with full category and notes filtering.
  - Wrapped in `.page-container py-12`.

### 3.2 Journal Page & Reader (`src/app/journal/`)
- **Feed Page (`src/app/journal/page.tsx`):**
  - Grid of journal cards: 1 Featured large hero card + 2-column secondary cards.
  - Card components: Cover image, reading time, publication date, title, excerpt, and author.
- **Article Reader (`src/app/journal/[slug]/page.tsx`):**
  - Editorial reading view: Header, author byline, full prose with drop-caps, quotes, and related perfume spotlight banner linking to `/products/[slug]`.
- **SSOT Entity Contract (`src/types/index.ts`):**
  ```typescript
  export interface JournalArticle {
    id: string;
    slug: string;
    title: string;
    subtitle?: string;
    excerpt: string;
    content: string; // Markdown or rich HTML sections
    coverImage: string;
    category: 'PROVENANCE' | 'OLFACTIVE_GUIDE' | 'RITUAL' | 'CRAFT';
    author: string;
    readingTime: string; // e.g. "4 min baca"
    publishedAt: string; // ISO date
    relatedProductSlugs?: string[];
  }
  ```

### 3.3 Bespoke Perfumery Page (`src/app/bespoke/page.tsx`)
- **Header Section:**
  - Title: `Bespoke Perfumery`
  - Eyebrow: `Layanan Personalisasi Aroma Privat`
  - Description: `Formulasi aroma eksklusif yang dirancang khusus untuk mewakili narasi, kepribadian, dan karakter Anda.`
- **The 4-Step Formulation Process:**
  1. *01. Olfactive Interview:* Konsultasi mendalam preferensi aroma, memori personal, dan intensitas.
  2. *02. Accord Architecture:* Peracikan 3 kandidat formula awal oleh perfumer kami.
  3. *03. Maturation & Skin Trial:* Periode maserasi dan uji interaksi kimia aroma dengan kulit Anda.
  4. *04. The Private Bottle:* Pembotolan 50ml eksklusif dengan etiket personal dan ukiran nama.
- **WhatsApp Concierge Action Block:**
  - Pre-filled WhatsApp inquiry button via helper `generateBespokeInquiryUrl`:
    ```
    "Halo FGR Parfums, saya ingin berkonsultasi mengenai layanan Bespoke Perfumery untuk pembuatan wewangian kustom."
    ```

### 3.4 Homepage Flagship Refinement (`src/app/page.tsx`)
- **Hero Section:** Full-bleed editorial introduction with dual CTAs ("Jelajahi Katalog" $\rightarrow$ `/catalog`, "Bespoke Perfumery" $\rightarrow$ `/bespoke`).
- **Signature Line Selection:** Show 4 highlighted perfumes in Rhen Atelier product cards with a CTA button: `"Lihat Seluruh Koleksi (6 Wewangian) →"` linking to `/catalog`.
- **Brand Manifesto Block:** Minimalist typography block articulating the artisanal commitment of FGR Parfums.
- **Editorial Teaser Section:** 2-column cards promoting Journal essays and the Bespoke service.

---

## 4. Pure Logic Helpers & WhatsApp Contracts (`src/lib/whatsapp.ts`)
```typescript
export interface BespokeInquiryPayload {
  preferredAccords?: string[];
  occasion?: string;
  notes?: string;
}

export function generateBespokeInquiryUrl(config: WhatsAppConfig, payload?: BespokeInquiryPayload): string {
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

## 5. Architectural Invariants & Verification Checklist
- [ ] Every page module (`page.tsx`) must strictly stay under 250 LOC (use dedicated subcomponents).
- [ ] Core domain interfaces (`JournalArticle`, `BespokeInquiryPayload`) must be defined in `src/types/index.ts`.
- [ ] Pure WhatsApp generator must have unit tests with 0 failures (`npm test`).
- [ ] All pages must compile cleanly with Next.js Turbopack (`npm run build:check`).
- [ ] Architectural invariant check must pass (`npm run drift:check`).
