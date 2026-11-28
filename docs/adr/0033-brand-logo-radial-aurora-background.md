# ADR-0033: Brand Logo Radial Aurora Storefront Background Architecture

- **Status:** Accepted
- **Date:** 2026-11-28
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0003, ADR-0004, ADR-0006, ADR-0011, ADR-0012, ADR-0018, ADR-0023

---

## 1. Context & Business Problem

With the addition of the brand emblem [frg-logo.jpeg](../../public/images/brand/frg-logo.jpeg) into `Header.tsx`, the navbar now introduces FRG Parfume's warm scarlet-to-coral brand spectrum (`#F02400` / `#F23D15` -> `#F76031` -> `#FB8249` / `#FF9C5A`) alongside the Adaptive Dual-Canvas (`ADR-0003`: `--bg: #FFFFFF` Light Atelier / `#000000` Dark Noir, `--accent: #1A00AA` / `#8F80FF`).

Adding blurred atmospheric shapes tinted with the logo's palette directly to storefront backgrounds raises four architectural and visual constraints:

1. **GPU Compositor & Mobile Safari FPS (`ADR-0023`):** Full-viewport or scroll-pinned elements using large CSS `filter: blur(...)` radii or `feTurbulence` force offscreen rasterization and per-frame GPU texture uploads, risking dropped frames on mobile Safari and low-power devices.
2. **Dual-Canvas Legibility & WCAG Contrast (`ADR-0003`, WCAG 1.4.3):** Applying saturated vermilion-orange hues across bright Light Atelier canvases (`#FFFFFF` with `--muted: #6B6B6A`) can drop secondary body contrast below `4.5:1` unless lightness and alpha opacity are tightly bounded per theme.
3. **Color Harmony & Editorial Restraint (`ADR-0012`):** Public pages use restrained borderless surfaces, subtle corner glows (`BrandManifesto.tsx`, `bespoke/page.tsx`), and `.pcard-glow` (`ADR-0006`). Cluttered shapes over admin data tables (`/admin/*`) or product specification grids would dilute the haute parfumerie aesthetic.
4. **In-Gamut Color Interpolation Safety:** Browser `color-mix()` / gradient fades using polar `oklch` toward transparent/neutral edges can trigger Chromium low-chroma hue-angle shifts; `in oklab` alpha interpolation preserves true warm ember hues cleanly.

---

## 2. Options Considered

### Option 1: Pure CSS Multi-Stop Radial Aurora Layer on Storefront Shell (Chosen)
Define semantic brand aurora tokens (`--brand-vermilion: #F02400`, `--brand-ember: #F76031`, `--brand-coral: #FF9C5A`) in `src/app/globals.css` paired with theme-adaptive opacity levels, rendered as overlapping asymmetric elliptical `radial-gradient(... in oklab)` spots inside a passive utility/layer (`pointer-events: none`, zero `filter: blur()`) scoped to public storefront routes while keeping `/admin/*` crisp.

### Option 2: Asymmetric Organic Blurred SVG/CSS Blob Backdrop
Mount a fixed viewport backdrop (`pointer-events-none fixed inset-0 -z-10 overflow-clip`) containing 2–4 irregular SVG/clip-path organic shapes colored from `#F02400`–`#FF9C5A` softened with large `filter: blur(...)` radii.

### Option 3: Selective Replacement of Existing Section Glows Only
Leave root `#FFFFFF` / `#000000` canvases plain and swap the existing localized radial halos inside `BrandManifesto.tsx`, `bespoke/page.tsx`, and `EditorialTeasers.tsx` from `--accent`/amber to `#F02400`–`#FF9C5A` with zero storefront-wide atmospheric backdrop.

---

## 3. Deep Trade-Off Matrix

| Evaluation Dimension | Option 1: Pure CSS Multi-Stop Radial Aurora (Chosen) | Option 2: Blurred SVG/DOM Organic Blobs | Option 3: Section-Only Glow Swap |
| :--- | :--- | :--- | :--- |
| **Business & Operational Continuity** | **High** — Zero DB/CMS changes; CSS-token driven; trivial to dial intensity up/down or roll back without touching route markup or `/admin/*` | Moderate — Global fixed overlay harder to exclude cleanly from high-contrast modals or custom section backgrounds | High — Narrow surface footprint, zero risk to other routes |
| **Engineering Cost & `< 250 LOC` Compliance** | **Lowest** — Centralized tokens + single CSS utility/tiny wrapper `< 50 LOC`; 0 external dependencies | Moderate — Extra SVG coordinate maintenance + clipping guards against horizontal overflow | Low — Per-component CSS tweaks across 3–4 files |
| **Data Integrity & Runtime Performance** | **Optimal** — Native CSS multi-layer `radial-gradient(in oklab)` without `filter: blur()` offscreen texture passes; 0px CLS; Forced Colors safe | Poorer on mobile/Safari — Large fixed `filter: blur()` elements cause continuous overdraw and layer memory bloat | Optimal — Only repaints localized static sections |

---

## 4. Decision & Architectural Contracts

We adopt **Option 1: Pure CSS Multi-Stop Radial Aurora Layer on Storefront Shell**.

1. **Token Architecture (`src/app/globals.css`):**
   - Extract fixed logo spectrum tokens (`#F02400`, `#F76031`, `#FF9C5A`) alongside theme-scoped tint levels (`--aura-alpha-*`) so Light Atelier maintains strict `>= 4.5:1` text contrast while Dark Noir carries atmospheric depth.
   - Use `color-mix(in oklab, ...)` fades to `transparent` (never `in oklch` against neutrals/transparent) cleanly inside CSS variable + radial utilities.
2. **Rendering & GPU Contract:**
   - Strictly multi-stop layered `radial-gradient()` backgrounds (no full-viewport `filter: blur()`, no `feTurbulence`, no `mix-blend-mode: soft-light` full-page passes).
   - Decorative background layer remains strictly `pointer-events-none`, `aria-hidden="true"`, and contained within `overflow-x: clip` (`0px` CLS, zero pointer capture).
   - Admin routes (`/admin/*`) are explicitly excluded so operational CRUD consoles keep pure crisp contrast.
3. **Granular Scope Parameters Locked in Spec (Checkpoint 2):**
   - Exact public route coverage (`/` vs `/catalog`, `/bespoke`, `/journal`, `/products/[slug]`, `/cart`), Light vs Dark mode visibility intensity, and coexistence vs alignment with existing `--accent` glows are governed explicitly in the companion Spec upon Checkpoint 2 approval.

---

## 5. Consequences & Accepted Technical Debt

### Positive
- Connects the public visual canvas emotionally with the warm scarlet-to-coral logo (`public/images/brand/frg-logo.jpeg`) with zero bundle overhead and zero `filter: blur()` GPU paint penalties.
- Preserves existing `< 250 LOC` invariants, dual-theme switching, and admin clarity.

### Accepted Negative Consequences / Technical Debt
- Elliptical multi-stop gradients create smooth ambient clouds rather than crisp irregular polygon edges; introducing custom geometric shapes later would require switching to an SVG backdrop under explicit performance gating.
- Maintaining dual brand hues (`#1A00AA` / `#8F80FF` indigo UI accent alongside `#F02400`–`#FF9C5A` warm ambient aura) requires discipline during UI additions so secondary accents do not clash.

