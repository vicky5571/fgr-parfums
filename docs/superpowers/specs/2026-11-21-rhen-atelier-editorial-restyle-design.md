# Spec: Rhen Atelier Editorial Restyle Design across Public Routes

- **Status:** Approved
- **Date:** 2026-11-21
- **Refs:** ADR-0012, ADR-0004, ADR-0005, ADR-0007, ADR-0010

---

## 1. Executive Summary

This specification defines the comprehensive presentational restructuring of FRG Parfume's public sub-routes (`/products/[slug]`, `/catalog`, `/bespoke`, `/journal`). Aligned with Architecture Decision Record ADR-0012, this design system upgrade eliminates nested grey container cards (`rounded-2xl/3xl border bg-surface`), replaces clipped horizontal scroll rails with responsive flex-wrapping tags, introduces monumental Playfair serif typography, and unifies navigational affordances using editorial diagonal arrows (`↗`).

---

## 2. Route-by-Route Specifications

### 2.1 Product Detail Route (`/products/[slug]`)
```
┌───────────────────────────────────────┬───────────────────────────────────────┐
│ [Gallery: Aspect 4:5]                 │ EAU DE PARFUM · 50 ML                 │
│ Full-bleed photography                │                                       │
│ No outer card frame                   │ Sello Cendana                         │
│ Clean rounded-2xl image corners       │ (font-serif text-5xl sm:text-7xl/8xl) │
│                                       │                                       │
│                                       │ Rp 195.000                            │
│                                       │                                       │
│                                       │ [Deskripsi Narasi]                    │
│                                       │                                       │
│                                       │ [ProductNotesTable: Inline Hairlines] │
│                                       │                                       │
│                                       │ [VariantSelector: Minimalist Chips]   │
│                                       │                                       │
│                                       │ [Dual WhatsApp Actions (WA / Bespoke)]│
└───────────────────────────────────────┴───────────────────────────────────────┘
```
- **Instant Shell Architecture**: Root page component delegates `params` resolution into `<Suspense fallback={<ProductDetailSkeleton />}>`, mounting `<ProductDetailContent />` to satisfy Next.js 16 Partial Prefetching requirements.
- **Gallery**: Eliminates the outer grey padded frame (`p-4 bg-surface border`). Images render borderless at native aspect-ratio 4:5 with rounded-2xl radii.
- **Editorial Typography**: Titles render in `font-serif text-5xl sm:text-7xl lg:text-8xl font-normal leading-[1.05] tracking-tight`.
- **Notes Presentation**: `<ProductNotesTable />` renders directly on the page background canvas using simple hairline horizontal borders (`border-b border-[var(--line)] py-3`).
- **Conversion Guardianship**: Preserves the dual WhatsApp CTA system: Primary order button (`WhatsAppOrderButton`) and secondary bespoke inquiry (`generateBespokeInquiryUrl`).

### 2.2 Catalog Route (`/catalog`)
- **Unboxed Header**: The title `"Koleksi Wewangian"` and count tally render flush on the canvas without card container wrappers.
- **Category Filter Tabs (`CategoryFilter.tsx`)**: Replaces heavy pill buttons with minimalist mono tabs featuring a shared gliding active underline indicator (`transform: translate3d(...)` with easing `cubic-bezier(0.16, 1, 0.3, 1)` and responsive window resize recalculation). Includes static SSR fallback and `motion-reduce:transition-none` for accessibility.
- **Olfactory Tag Wrap (`FragranceNoteFilter.tsx`)**: Replaces the overflowing horizontal scroll container with a responsive wrapping flexbox layout (`flex-wrap gap-2`). Implements a clean disclosure toggle (`"Tampilkan N aroma lainnya"`) defaulting to 14 tags, while ensuring any currently active tag is guaranteed visible. Incorporates an ink bleed / perfume droplet absorption active animation on note selection (`scale-0` to `scale-100` expansion of `bg-[var(--accent-soft)]`, `active:scale-[0.96]` tactile response, and subtle ambient halo).

### 2.3 Bespoke Route (`/bespoke`)
- **Atmospheric Hero**: Features an unconstrained radial glow (`radial-gradient(circle at 50% 30%, color-mix(in srgb, var(--accent-soft) 80%, transparent), transparent 70%)`) and an editorial two-line serif headline (`"Wewangian Eksklusif / Dibuat Khusus Untuk Anda"`).
- **Numbered Timeline**: Replaces separate process cards with an open 4-step vertical timeline connected by a continuous 1px hairline (`h-full w-px bg-[var(--line)]`).
- **Call-to-Action**: Replaces disparate concierge buttons with a unified pill button linking directly to bespoke WhatsApp consultation (`/bespoke` to WhatsApp generation).

### 2.4 Journal Archive & Detail (`/journal` and `/journal/[slug]`)
- **Data Hygiene (`mock-journal.ts`)**: Replaces mock `.svg` placeholder paths with verified product photography assets:
  - `sello-cendana-01.jpeg`
  - `noir-mystique-01.jpeg`
  - `crimson-amber-01.jpeg`
- **Pure Date Formatter (`src/lib/journal.ts`)**:
  ```typescript
  export function formatArticleDate(isoString: string): string {
    const d = new Date(isoString);
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(d);
  }
  ```
  Guarantees consistent, hydration-safe Indonesian date strings across server and client prerenders.
- **Archive Spread**: Replaces thick cards with a clean featured cover image followed by a hairline-divided list of historical essays with `↗` action indicators.

---

## 3. Architectural & Codebase Invariants

- **File Length Limit**: Every coordinator, client view, and helper file must strictly remain < 250 LOC.
- **SSOT Integrity**: No domain models modified; `src/types/index.ts` remains the single source of truth.
- **Zero Emojis**: Strictly enforced across all UI typography and button labels.
- **Hydration Safety**: Dates formatted in UTC to prevent locale divergence; dynamic styles guarded with `suppressHydrationWarning`.

---

## 4. Acceptance Criteria

- [x] Product detail page renders unboxed 4:5 aspect ratio gallery and inline `ProductNotesTable`.
- [x] Product detail page isolates `params` access inside `<Suspense>` for instant shell rendering.
- [x] Catalog filter renders tabs with bottom hairline indicator without card container box.
- [x] Olfactory note filter uses wrapping flex layout with 14-item disclosure toggle and active tag retention.
- [x] Bespoke page features atmospheric radial glow and unboxed 4-step vertical timeline.
- [x] Journal subsystem points to real JPEG product assets and formats dates in Indonesian locale.
- [x] All touched files strictly < 250 LOC.
- [x] Zero drift detected, 40/40 tests pass, and 30/30 pages prerender successfully.

---

## 5. Verification Results

- `npm run drift:check` → No drift detected (0 violations).
- `npm test` → 40/40 tests pass (0 failures).
- `npm run build:check` → Static page generation (30/30) succeeds with 0 errors.



