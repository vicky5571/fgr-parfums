# ADR 0012: Unified Rhen Atelier Editorial Surface Architecture across Public Routes

- **Status:** Accepted
- **Date:** 2026-11-21
- **Deciders:** User & OpenCode AI
- **Refs:** ADR-0002, ADR-0003, ADR-0004, ADR-0005, ADR-0007, ADR-0009, ADR-0010, ADR-0011

---

## 1. Context & Business Problem

As FGR Parfums matured from initial functional scaffolding toward its brand identity (Haute Parfumerie Indonesia), a stark aesthetic inconsistency emerged between the homepage and the sub-routes (`/products/[slug]`, `/catalog`, `/bespoke`, `/journal`).

### The Deficiencies
1. **Pervasive Grey Card Enclosures**: Pages were dominated by generic nested card boxes (`rounded-2xl/3xl border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-8`). On `/products/[slug]`, the primary photo gallery sat inside an artificial grey box that shrank the imagery; on `/catalog`, filters were trapped in an elevated card; on `/bespoke`, the bespoke process was broken into isolated boxes.
2. **Horizontal Overflow & Truncation**: On `/catalog`, olfactory notes were placed in a single horizontal chip scroller that overflowed awkwardly on narrow viewports, hiding essential notes from users.
3. **Clashing Accent Tokens**: Routes used competing accent colors without unified rationale (e.g. amber pills next to green concierge tags, or unstandardized arrow glyphs like `→` vs `↗`).
4. **Data Drift in Mock Content**: In `mock-journal.ts`, article `coverImage` attributes pointed to non-existent `.svg` filenames, resulting in broken image placeholders.

The architectural challenge: how to unify the presentation layer across all public sub-routes under a singular, borderless editorial design language (inspired by Rhen Atelier) without destabilizing core business flows (WhatsApp checkout, note filter state, and SEO metadata).

---

## 2. Options Considered

### Option 1 (Selected): Unified Atelier Editorial Surface across All Routes
Systematically eliminate grey card wrappers across all 4 public routes in favor of continuous canvas surfaces with hairline grid borders:
- **Product Detail (`/products/[slug]`)**:
  - Remove the gallery outer card; make photography full-bleed with aspect ratio 4:5.
  - Scale product titles up to high-impact serif `text-5xl sm:text-7xl lg:text-8xl`.
  - Present `ProductNotesTable` directly on the white/black canvas with clean hairline rows instead of a nested box.
  - Retain dual WhatsApp action buttons (instant order vs bespoke consultation) to protect business conversion.
- **Catalog Page (`/catalog`)**:
  - Remove the filter card container; render the title and result count directly on the canvas.
  - Convert category pills into minimalist mono tabs with an active bottom hairline indicator.
  - Replace the horizontal scrolling chip rail with a flex-wrapping tag list and a disclosure button (`"Tampilkan N aroma lainnya"`, default 14 tags, active tag always visible).
- **Bespoke Page (`/bespoke`)**:
  - Replace disparate cards with an atmospheric hero featuring radial ambient glow (`var(--accent-soft)`).
  - Transform the 4-step creation process into an unboxed, numbered hairline vertical timeline.
  - Unify CTAs into minimalist pill buttons with diagonal arrow `↗`.
- **Journal Pages (`/journal` and `/journal/[slug]`)**:
  - Correct mock data image paths to point to real product JPEGs (`sello-cendana-01.jpeg`, etc.).
  - Replace heavy article cards with a full-bleed featured essay cover and a clean hairline archive list.
  - Unify date formatting via pure helper `formatArticleDate()` (UTC-stable, Indonesian locale).

### Option 2: Isolated Per-Route Architectural Refactoring
Address each page independently across multiple disparate sprints, allowing each route to maintain bespoke presentation containers.
- *Trade-offs*:
  - *Pros*: Scopes each page to a separate isolated commit.
  - *Cons*: Perpetuates design drift and inconsistent customer journeys; creates 4 duplicate architectural discussions for identical visual solutions.

### Option 3: Status Quo (Retain Boilerplate Card Layout)
Keep the original `rounded-2xl border bg-surface` cards.
- *Trade-offs*:
  - *Pros*: Zero refactoring work.
  - *Cons*: Severe brand dilution; violates the atelier design directives set forth in ADR-0003 and ADR-0004.

---

## 3. Trade-Off Matrix

| Evaluation Criteria | Option 1: Unified Surface [WINNER] | Option 2: Disparate Sprints | Option 3: Status Quo |
| :--- | :--- | :--- | :--- |
| **Brand Cohesion (Atelier Identity)** | **High (100% unified)** | Low (Fragmented) | Very Low (Generic SaaS) |
| **Visual Hierarchy & Clutter** | **Zero card noise; whitespace-led** | Inconsistent across routes | Heavy visual noise |
| **Mobile Responsiveness** | **High (Flex wrap, natural stack)** | Mixed | Overflow on chip scroller |
| **DOM Nesting Depth** | **Reduced by 1–2 wrapper levels** | No change | Heavy wrapper nesting |
| **Implementation Scope** | **Comprehensive presentational** | High coordination overhead | None |

---

## 4. Decision: Option 1 — Unified Atelier Editorial Surface across All Routes

We adopt Option 1. The public presentation layer is unified under borderless, hairline-divided atelier surfaces.

### 4.1 Route-Specific Structural Contracts

#### A. Product Detail (`src/app/products/[slug]/page.tsx`)
- Container: Borderless grid `grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16`.
- Typography: Headline `font-serif text-5xl sm:text-7xl lg:text-8xl font-normal tracking-tight`.
- Notes Representation: Rendered via `<ProductNotesTable notes={product.notes} />` with pure hairline rows; no outer container card.
- Instant Shell Navigation: Wrapped with `<Suspense fallback={<ProductDetailSkeleton />}>` to comply with Next.js 16 Partial Prefetching requirements.

#### B. Catalog Viewer (`src/components/catalog/`)
- `CatalogViewer.tsx`: Header and result tally rendered directly onto the background canvas.
- `CategoryFilter.tsx`: Tab-based navigation with `border-b border-[var(--line)]` and a shared gliding active indicator (`transform: translate3d(...)` and width transition `cubic-bezier(0.16, 1, 0.3, 1)`) with SSR static fallback and `motion-reduce:transition-none`.
- `FragranceNoteFilter.tsx`: Wrapping flex list with disclosure toggle (`maxTags = 14`), preserving active note state during collapse, with ink bleed / perfume droplet absorption active animation (`scale-0` to `scale-100` expansion of `var(--accent-soft)` layer with subtle ambient halo).

#### C. Bespoke Experience (`src/app/bespoke/page.tsx`)
- Hero: Atmospheric radial gradient using `color-mix(in srgb, var(--accent) 6%, transparent)`.
- Timeline: Vertical sequence with continuous `h-full w-px bg-[var(--line)]` and active step numbers.
- Action: Unifying duplicate concierge buttons into a single primary action link with `↗`.

#### D. Journal Archives (`src/app/journal/`)
- Data Hygiene: `mock-journal.ts` updated to reference real JPEG product assets.
- Helper: Added `formatArticleDate(isoDate: string): string` in `src/lib/journal.ts` for UTC-stable, Indonesian locale rendering.

---

## 5. Failure & Edge-Case Behavior

| Condition | System Behavior |
| :--- | :--- |
| Fragrance notes count > 14 | Collapsed by default into clean wrap; pressing "Tampilkan N aroma lainnya" expands all without layout shifting. Selected note is guaranteed visible even when collapsed. |
| Missing product image | Image container provides clean neutral fallback background (`bg-[var(--surface)]`) with standard aspect-ratio constraints. |
| Client-side hydration | Dynamic styles and active states use `suppressHydrationWarning` and hydration state gates to prevent flash of unstyled content or hydration mismatch errors. |

---

## 6. Consequences

### 6.1 Positive Consequences
- **Complete Visual Harmony**: The entire shopping and discovery journey feels cohesive, quiet, and premium.
- **Improved Usability**: Olfactory note chips are no longer clipped horizontally; users can explore all notes cleanly on any mobile device.
- **Architectural Health**: Removed dead container wrappers, maintaining all coordinator and view files strictly under 250 LOC.
- **Data Correctness**: Eradicated broken SVG image references across the journal subsystem.

### 6.2 Accepted Trade-Offs
- Without heavy card shadows and backgrounds, visual hierarchy relies strictly on typographic scale, whitespace discipline, and 1px hairlines.



