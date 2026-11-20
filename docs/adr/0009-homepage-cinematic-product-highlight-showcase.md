# ADR 0009: Homepage Cinematic Product Highlight Showcase

## Status
Accepted

## Date
2026-11-19

## Context & Business Problem
With the completion of ADR-0007 (Multi-Route Editorial Architecture), FRG Parfume established a dedicated `/catalog` page containing the complete interactive catalog with category and olfactive filters.

Consequently, having a static 4-card grid ("Signature Selection") on the Homepage (`src/app/page.tsx`) became redundant and underutilized the homepage's primary mission: **to immerse visitors in brand prestige, olfactive storytelling, and emotional connection**.

Benchmarking against luxury boutique perfumery houses like Rhen Atelier (`rhenatelier.store`), we observe that premier perfume brands use a **cinematic, full-width Product Highlight Showcase** featuring:
1. Narrative chapter titles ("Memory Line 01 · Chapter One").
2. Poetic storytelling taglines and emotional memories behind each fragrance.
3. Giant heroic bottle presentation with rich chromatic background atmosphere.
4. Interactive multi-tab pagination with animated progress bars (6-second auto-rotation) and play/pause/prev/next controls.

The architectural challenge is to incorporate this showcase into the Homepage without causing layout bloat, violating LOC invariants (< 250 LOC), or creating performance degradation on mobile devices.

## Options Considered

### Option 1: Replace Static Signature Grid on Homepage with Cinematic Product Showcase (Chosen)
- Replace the static 4-card grid below the Hero on `src/app/page.tsx` with `<ProductHighlightShowcase />`.
- Maintain a prominent CTA button below the showcase: `"Jelajahi Seluruh Koleksi (6 Wewangian) →"` linking to `/catalog`.
- **Trade-offs:**
  - *Pros:* Elevates the homepage from a standard web shop to a luxury brand gallery. Eliminates redundancy with `/catalog`. Maximizes visual and emotional impact immediately below the fold.
  - *Cons:* Replaces the static product cards on the homepage (which is desirable since `/catalog` now owns the complete browsing experience).

### Option 2: Add Showcase in Addition to the Static Grid
- Place the showcase between Hero and the existing 4-card grid.
- **Trade-offs:**
  - *Pros:* Retains both presentations.
  - *Cons:* High redundancy—displays the same perfumes twice consecutively on the homepage, causing visual fatigue and excessive page length.

### Option 3: Place Showcase Near Page Footer (Below Manifesto)
- Place the showcase after the Brand Manifesto block before the footer.
- **Trade-offs:**
  - *Pros:* Hero and initial sections remain unchanged.
  - *Cons:* Placed too far down the page; many visitors will bounce before ever reaching the brand's most impressive storytelling asset.

## Decision & Implementation Details
Adopt **Option 1**: Replace the static grid on `src/app/page.tsx` with `<ProductHighlightShowcase />`.

1. **Component Decomposition (Strangler Pattern on God Files):**
   - Coordinator: `src/components/home/ProductHighlightShowcase.tsx` (< 150 LOC)
   - Slide Stage: `src/components/home/HighlightSlideStage.tsx` (< 120 LOC)
   - Controls & Progress Track: `src/components/home/HighlightControls.tsx` (< 100 LOC)
2. **Data Enrichment (Zero Schema Churn):**
   - Add optional chapter storytelling attributes to highlighted products or define a curated highlight list `HIGHLIGHT_STORIES` in `src/lib/mock-data.ts`:
     - `chapter`: e.g. "Babak Pertama", "Babak Kedua"
     - `moodTagline`: e.g. "Keheningan pagi yang membekas sebelum dunia terjaga."
     - `storyProse`: Poetic paragraph describing the scent's emotional inspiration.
     - `ambientBg`: Atmospheric hex / dark gradient matching Rhen Atelier (e.g. `#080c1e`, `#1b0e2b`, `#1a1008`).
     - `accords`: e.g. "Sandalwood · Cardamom · White Amber".
3. **Autoplay & Interaction Logic:**
   - 6000ms duration per slide with linear progress bar indicator.
   - Pause on hover / pause on focus to prevent jarring transitions while reading.
   - Respect `prefers-reduced-motion` media query.

## Consequences & Trade-offs
- **Positive:**
  - Delivers a flagship luxury brand experience mirroring premier haute perfumeries.
  - Balances storytelling with clear commerce pathways (`Lihat produk` $\rightarrow$ `/products/[slug]`, `Jelajahi Koleksi` $\rightarrow$ `/catalog`).
  - Modular decomposition keeps all files strictly under 250 LOC.
- **Negative / Accepted Trade-off:**
  - Requires maintaining curated highlight story copy in addition to baseline product descriptions.

---

## Post-Implementation Refinement & Interaction Boundaries (Addendum 2026-11-21)

1. **Rhen Atelier Visual Convergence (`cd8f2f6`)**:
   - The standalone header block (`HIGHLIGHT PRODUK`, `Temukan ingatanmu.`) was removed; the carousel now renders as a seamless full-width dark canvas hero section.
   - Thumbnails evolved from floating pills into structured 56px flat cards with chapter markers (`BABAK 0X`) and ambient accent progress bars.
2. **Hover Pause Event Boundary Correction**:
   - *Problem*: `onMouseEnter` and `onMouseLeave` were originally bound to the outermost `<section>` element. Because `<section>` spans 100vw with `py-10 sm:py-16` padding, hovering on the vast empty gutters/margins outside the card triggered `isHovered = true` and paused rotation unexpectedly.
   - *Fix*: The hover listener boundary was moved from `<section>` to the inner content wrapper inside `.page-container`, strictly bounding pause detection to the active stage card and the 4 thumbnail controls.
3. **Dynamic Play/Pause Button State Highlighting (`HighlightControls.tsx`)**:
   - *Problem*: The play/pause toggle button previously retained an identical neutral styling (`border-[var(--line)] bg-[var(--surface)]`) regardless of status, providing weak visual feedback when playback was held.
   - *Fix*: The button dynamically transitions based on `isPaused`:
     - Playing: neutral outline (`border-[var(--line)] bg-[var(--surface)] text-[var(--muted)]`) with `||` icon.
     - Paused: high-visibility amber accent (`border-amber-500/60 bg-amber-500/15 text-amber-500 dark:text-amber-400 shadow-sm`) with `▶` play icon, providing immediate tactile clarity.
