# ADR 0006: Chromatic Ambient Hover Glow Architecture

## Status
Accepted

## Date
2026-11-18

## Context & Business Problem
In ADR-0005, FRG Parfume adopted the minimalist haute perfumery product card structure inspired by Rhen Atelier (`https://rhenatelier.store/`), utilizing a full-bleed 4:5 image container with sharp corners and calm 4-line typography.

However, visual auditing of Rhen Atelier reveals a signature interaction feature: when the user hovers over a product card, an atmospheric chromatic glow orb (`.glow`) fades in smoothly behind the card, illuminating the dark canvas with a hue matching the fragrance's distinct olfactive character.

The challenge is to implement this atmospheric interaction without:
1. Causing horizontal scrollbar leaks (`overflow-x` blowout) due to wide blurred glow radiuses.
2. Introducing database schema churn or excessive SSOT mutations.
3. Degrading mobile performance or exceeding the architectural invariant of 250 LOC per module.

## Options Considered

### Option 1: Pure Deterministic Olfactive Color Derivation (Chosen)
- Derive the chromatic theme color `--c` purely through a standalone pure function `getProductThemeColor(product: Product): string` in `src/lib/formatters.ts`.
- Map fragrance notes / olfactive accords to atmospheric signature colors (e.g. Amber/Sandalwood -> `#C57A24`, Oud/Plum -> `#6E44B8`, Tobacco/Honey -> `#8C4320`, Vetiver/Moss -> `#336B4D`, Rose/Saffron -> `#9E2A2B`, Citrus/Bergamot -> `#D48B28`).
- **Trade-offs:**
  - *Pros:* Zero database migration, zero schema changes in `src/types/index.ts`, 100% testable pure logic.
  - *Cons:* Colors are rule-bound rather than individually hand-tuned per catalog entry via admin dashboard.

### Option 2: Explicit SSOT Property `themeColor?: string`
- Add optional `themeColor?: string` to `Product` interface in `src/types/index.ts` and populate in mock data and database schema.
- **Trade-offs:**
  - *Pros:* Granular hex color control per product in admin editor.
  - *Cons:* Requires updating SQL schemas, domain interfaces, admin forms, and mock dataset for a visual-only interaction detail.

### Option 3: Static Global Accent Glow
- Apply a single uniform brand accent glow (`var(--accent)`) on all cards regardless of fragrance notes.
- **Trade-offs:**
  - *Pros:* Simplest implementation.
  - *Cons:* Fails to capture the rich multi-hued storytelling that makes Rhen Atelier's Memory Line immersive.

## Decision & Implementation Details
Adopt **Option 1**: Pure Deterministic Olfactive Color Derivation with Rhen-Identical CSS Glow Orb.

1. **Pure Color Helper (`src/lib/formatters.ts`):**
   - Implement `getProductThemeColor(product: Product): string` mapping note keywords to distinct hex values, with `#1F3BD6` (Atelier Blue) as fallback.
2. **CSS Ambient Glow Construction (`src/components/catalog/ProductCard.tsx`):**
   - Inject an absolute positioned `.glow` element behind the image:
     ```css
     position: absolute;
     z-index: -1;
     left: -22%;
     right: -22%;
     top: 0;
     margin-top: -16%;
     aspect-ratio: 1 / 1.15;
     border-radius: 50%;
     filter: blur(20px);
     background: radial-gradient(closest-side, color-mix(in srgb, var(--c) 75%, transparent), color-mix(in srgb, var(--c) 35%, transparent) 60%, transparent);
     transition: opacity 0.7s ease, transform 0.7s ease;
     ```
   - Normal state: `opacity: 0; transform: scale(0.85); pointer-events: none;`
   - Hover state (`group-hover`): `opacity: 1; transform: scale(1);`
3. **Container Isolation & Overflow Guards:**
   - Card wrapper: `relative isolation: isolate;`
   - Global layout guard (`src/app/globals.css`): `html, body { overflow-x: clip; }`

## Consequences & Trade-offs
- **Positive:**
  - Identical visual fidelity to Rhen Atelier's luxury hover interaction.
  - Zero database or SSOT schema changes.
  - No CPU overhead on mobile devices (hover is naturally dormant).
  - Keeps `ProductCard.tsx` well under 120 LOC (< 250 limit).
- **Negative / Accepted Trade-off:**
  - `color-mix()` requires modern browser support (all modern evergreen browsers since 2023 support CSS Color Module Level 4).
  - Fragrance colors are derived by rule; manual override will require an explicit schema change in a future iteration if requested.
