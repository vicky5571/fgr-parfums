# Spec: Editorial Teasers Shared Canvas Design

- **Status:** Approved
- **Date:** 2026-11-21
- **Refs:** ADR-0011, ADR-0004, ADR-0007

---

## 1. Executive Summary

This specification defines the layout, typographic rules, and component implementation for the **Editorial Teasers** section (`<EditorialTeasers />`) on the FRG Parfume homepage. Replacing the previous compartmentalized card boxes, this component presents the Olfactory Journal and Bespoke Perfumery teasers on a unified page canvas divided by a subtle 1px hairline border, establishing an editorial aesthetic that mirrors luxury print publications and Rhen Atelier's digital design language.

---

## 2. Visual Architecture & Anatomy

### 2.1 Wireframe Layout
```
┌────────────────────────────────────────────────────────────────────────────┐
│ [border-t border-[var(--line)]]                                            │
├─────────────────────────────────────┬──────────────────────────────────────┤
│ JURNAL OLFAKTORI                    │ BESPOKE PERFUMERY                    │
│ [next/image 16:9 Aspect Cover]      │ [Subtle Radial Ambient Violet Glow]  │
│                                     │                                      │
│ Judul Esai Terbaru (Serif 2xl/3xl)  │ Racikan Personal · Identitas Abadi   │
│                                     │                                      │
│ Cuplikan esai narasi bahan mentah...│ Eksplorasi aroma personal bersama    │
│ (font-sans text-sm line-clamp-3)    │ perfumer kami...                     │
│                                     │                                      │
│ Baca esai ↗                         │ Mulai konsultasi ↗                   │
├─────────────────────────────────────┴──────────────────────────────────────┤
│ [border-b border-[var(--line)]]                                            │
└────────────────────────────────────────────────────────────────────────────┘
```

### 2.2 Responsive Behavior
- **Desktop (>= 1024px / `lg`)**: 2-column equal split with vertical hairline divider (`divide-x divide-[var(--line)]`).
- **Mobile / Tablet (< 1024px)**: Stacked single column with horizontal hairline divider (`divide-y divide-[var(--line)]`).
- **Full Bleed Grid Alignment**: Uses `.page-container` padding bounds to align flush with the site navigation and ticker.

---

## 3. Data Contracts & Component Interface

### 3.1 Component Signature
```typescript
// src/components/home/EditorialTeasers.tsx
import type { Article } from '@/types';

export interface EditorialTeasersProps {
  latestArticle?: Article;
}

export function EditorialTeasers({ latestArticle }: EditorialTeasersProps): React.JSX.Element;
```

### 3.2 Props Resolution & Server Fetching
In `src/app/page.tsx`:
```typescript
const latestArticle = getAllArticles()[0];

// Rendered in JSX:
<EditorialTeasers latestArticle={latestArticle} />
```

### 3.3 Fallback Values
When `latestArticle` is `undefined`:
- `title`: `'Narasi Bahan Mentah Nusantara'`
- `excerpt`: `'Eksplorasi mendalam mengenai asal-usul kayu cendana, maserasi minyak nilam, dan panduan piramida wewangian.'`
- `coverImage`: `'/images/products/crimson-amber-01.jpeg'`
- `slug`: `'seni-ritual-aplikasi-parfum'`

---

## 4. Design Token & Typographic Standards

| Element | CSS Classes & Rules | Purpose |
| :--- | :--- | :--- |
| **Section Wrapper** | `border-y border-[var(--line)] py-16 sm:py-20` | Seamless horizontal frame on canvas |
| **Column Container** | `flex flex-col justify-between p-6 sm:p-10 lg:p-12` | Consistent interior padding |
| **Category Eyebrow** | `font-mono text-xs uppercase tracking-[0.25em] text-[var(--accent)] font-semibold` | Visual hierarchy anchor |
| **Headline** | `font-serif text-2xl sm:text-3xl text-[var(--ink)] font-normal leading-snug` | Playfair Display editorial title |
| **Body Excerpt** | `font-sans text-sm text-[var(--muted)] font-light leading-relaxed line-clamp-3` | High legibility reading copy |
| **Action Link** | `inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-[var(--ink)] hover:text-[var(--accent)] transition-colors` | Minimalist exploration link with `↗` |
| **Bespoke Glow** | `radial-gradient(ellipse at 80% 20%, color-mix(in srgb, var(--accent) 6%, transparent), transparent 70%)` | Atmospheric mood layer |

---

## 5. Architectural Invariants

- **LOC Limit**: `EditorialTeasers.tsx` must strictly remain under 120 LOC (implemented at 75 LOC).
- **Single Source of Truth**: All `Article` types imported exclusively from `src/types/index.ts`.
- **Zero Emojis**: Navigation affordance uses Unicode arrow `↗` (`\u2197`), strictly zero emoji characters.
- **Server Component**: Pure React Server Component with 0 client JS hydration payload.

---

## 6. Acceptance Criteria

- [x] Old boxed cards (`rounded-3xl border bg-surface p-8 sm:p-12`) completely eliminated from `src/app/page.tsx`.
- [x] Component extracted into `src/components/home/EditorialTeasers.tsx` (< 120 LOC).
- [x] Cover image utilizes valid real JPEG assets instead of broken SVG files.
- [x] Link affordances uniformly use diagonal arrow `↗` with `var(--accent)` hover state.
- [x] Responsive layout collapses to vertical stack on screens < 1024px with horizontal hairline divider.
- [x] Zero hydration warnings and 0 drift detected.

---

## 7. Verification Results

- `npm run drift:check` → No drift detected (0 violations).
- `npm test` → 40/40 tests passing.
- `npm run build:check` → Static page generation (30/30) succeeds with 0 errors.



