# ADR 0011: Editorial Teasers Shared Canvas Architecture

- **Status:** Accepted
- **Date:** 2026-11-21
- **Deciders:** User & OpenCode AI
- **Refs:** ADR-0003, ADR-0004, ADR-0007, ADR-0009

---

## 1. Context & Business Problem

On the FRG Parfume homepage, two secondary brand destinations require teaser presence:
1. **Olfactory Journal (`/journal`)**: Educates consumers on Indonesian botanical raw materials (Sandalwood, Patchouli, Resins), formulation architecture, and application rituals.
2. **Bespoke Perfumery (`/bespoke`)**: Invites private clients to bespoke fragrance consultation via WhatsApp.

### The Problem
Previously, both teasers were rendered as separate, boxed card containers (`rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-8 sm:p-12`) separated by an arbitrary 32px grid gap.
This introduced several architectural and visual deficiencies:
- **Card Fragmentation**: Heavy boxed containers broke the continuous vertical rhythm of the homepage, feeling like a generic e-commerce/SaaS card grid rather than an haute parfumerie editorial spread.
- **Inconsistent CTA Patterns**: Buttons used inconsistent arrow markers (`→` vs `↗`), amber pills, and disconnected text styles.
- **Missing Asset References**: The journal teaser previously referenced non-existent SVG placeholder files in mock data instead of real product editorial imagery.

A decision was needed on how to present both teasers in a cohesive, luxury editorial layout that maintains strict structural separation while eliminating boxed card bloat.

---

## 2. Options Considered

### Option 1 (Selected): Shared Canvas with Hairline Divider (`divide-y lg:divide-y-0 lg:divide-x`)
Place both editorial teasers directly onto the page surface without wrapper cards. Divide the two columns with a subtle 1px hairline border (`border-[var(--line)]`).
- **Journal Column**: Displays a real product photography cover (`next/image`), small violet uppercase category eyebrow, serif headline, excerpt, and a clean `"Baca esai ↗"` link.
- **Bespoke Column**: Features a subtle atmospheric radial tint (`color-mix(in srgb, var(--accent) 4%, transparent)`), three concise editorial narrative points, and a `"Mulai konsultasi ↗"` link.
- **Trade-offs**:
  - *Pros*: Completely eliminates boxed card noise, creates seamless editorial continuity, naturally responsive (horizontal divide on desktop, vertical divide on mobile), zero external dependencies.
  - *Cons*: Requires relative visual balance in text length between the two columns to preserve symmetry.

### Option 2: Retain Boxed Containers with Visual Reskin
Keep the `rounded-3xl border bg-surface` cards but update fonts, colors, and asset paths inside them.
- **Trade-offs**:
  - *Pros*: Minimal DOM restructuring.
  - *Cons*: Retains the compartmentalized "card-heavy" look which conflicts with the borderless Rhen Atelier design language adopted across the catalog and product pages.

### Option 3: Full-Bleed Alternating Bands (Z-Pattern)
Render Journal as a full-width section, followed by Bespoke as a separate full-width section beneath it.
- **Trade-offs**:
  - *Pros*: Unlimited vertical space for each feature.
  - *Cons*: Greatly inflates page scroll depth for what are secondary navigation teasers, creating unnecessary scroll fatigue.

---

## 3. Trade-Off Matrix

| Criteria | Option 1: Shared Canvas Divide [WINNER] | Option 2: Boxed Cards | Option 3: Full-Bleed Bands |
| :--- | :--- | :--- | :--- |
| **Editorial Atelier Aesthetics** | **High (Seamless, Magazine-like)** | Low (Generic SaaS/E-comm) | Medium (Too bloated) |
| **Visual Rhythm & Flow** | **Continuous** | Fragmented | Elongated |
| **DOM & CSS Simplicity** | **High (< 80 LOC)** | Moderate | Low |
| **Information Hierarchy** | **Balanced 50/50 split** | Balanced 50/50 split | Over-emphasized |
| **Responsive Adaptability** | **Native CSS divide (x/y)** | Grid gap | Separate sections |

---

## 4. Decision: Option 1 — Shared Canvas with Hairline Divider

We adopt Option 1. The inline teaser blocks in `src/app/page.tsx` are extracted into a dedicated component: `src/components/home/EditorialTeasers.tsx`.

### 4.1 Structural Contract (`src/components/home/EditorialTeasers.tsx`)
```typescript
interface EditorialTeasersProps {
  latestArticle?: Article;
}
```
- **Grid Layout**: `grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[var(--line)] border-y border-[var(--line)]`.
- **Typographic Uniformity**:
  - Eyebrows: `font-mono text-xs uppercase tracking-[0.25em] text-[var(--accent)] font-semibold`.
  - Titles: `font-serif text-2xl sm:text-3xl text-[var(--ink)]`.
  - CTAs: Underlined or muted hover text with standard diagonal arrow `↗` (`text-sm font-mono text-[var(--ink)] hover:text-[var(--accent)]`).
- **Asset Integrity**: Real JPEG product assets (`/images/products/crimson-amber-01.jpeg`) replace broken `.svg` references.

---

## 5. Failure & Edge-Case Behavior

| Scenario | Handled Behavior |
| :--- | :--- |
| `latestArticle` is undefined or articles array is empty | Fallback hardcoded editorial copy ("Narasi Bahan Mentah Nusantara", standard excerpt) is rendered; layout never collapses or throws. |
| Cover image fails to load | Next.js image component renders with subtle `bg-[var(--surface)]` placeholder behind it. |
| Viewport width < 1024px (Mobile/Tablet) | Automatically switches to vertical stack with horizontal hairline divider (`divide-y lg:divide-y-0`). |
| Dark mode toggle | All borders use `var(--line)` and text uses `var(--ink)` / `var(--muted)` with CSS transitions. |

---

## 6. Consequences

### 6.1 Positive Consequences
- **Elevated Editorial Tone**: The homepage gains the clean, unconstrained feel of an atelier art publication.
- **Maintainable & Compact**: `EditorialTeasers.tsx` is only 75 LOC, keeping `src/app/page.tsx` lean (52 LOC) and well below the 250 LOC project limit.
- **Consistent Navigation Language**: Tautologies and misaligned arrow icons (`→`) are unified into diagonal exploration arrows (`↗`) across Journal and Bespoke.

### 6.2 Accepted Trade-Offs
- Column heights depend on content length parity; editorial copywriters must maintain similar paragraph lengths for Journal excerpts and Bespoke descriptions.


