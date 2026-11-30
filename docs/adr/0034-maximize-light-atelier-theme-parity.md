# ADR-0034: Storefront Light Atelier Theme Parity & Warm Canvas Calibration

- **Status:** Accepted
- **Date:** 2026-11-28
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0003, ADR-0006, ADR-0009, ADR-0012, ADR-0013, ADR-0018, ADR-0023, ADR-0025, ADR-0033

---

## 1. Context & Business Problem

Although `ADR-0003` established an Adaptive Dual-Canvas (`data-theme="light"` and `data-theme="dark"`) with `ThemeSwitcher.tsx`, auditing the current public storefront reveals five structural gaps preventing Light Atelier mode from delivering cohesive luxury parity across the site:

1. **`/bespoke` Permanently Hardcoded Dark (`ADR-0025`):** Switching to Light Atelier turns sticky `Header.tsx` white while the entire `/bespoke` page (`src/app/bespoke/page.tsx`, `BespokeStepperHeader.tsx`, `BespokeCoordinator.tsx`, `VesselStep.tsx`, `PyramidStep.tsx`, `PyramidNoteCard.tsx`, `HarmonizationStep.tsx`, `ReviewStep.tsx`, `LiveBottleMockup.tsx` captions, `RecipientDetailsForm` `'bespoke'` variant) stays hardcoded in `bg-neutral-950`, `border-neutral-800`, `text-white`, and `text-neutral-400`.
2. **Dark Dominance Across Homepage `/` (~80% Initial Scroll):** After `VideoStoryHero` (dark film) and `HighlightSlideStage` (`ADR-0009` dark photo stages using `mix-blend-screen` + `brightness-[0.78]`), `BrandManifesto.tsx` (`bg-[#08080B]`, `bg-neutral-900/95`) keeps nearly four viewports dark in Light Mode before `OlfactoryGuideSection` and `EditorialTeasers`.
3. **Missing Browser `color-scheme` Synchronization (`layout.tsx`, `globals.css`):** Neither `<meta name="color-scheme" content="light dark">` nor root `color-scheme: light` / `dark` exists, leaving native scrollbars and form controls matching OS dark mode even when Light Atelier is active.
4. **Stark Canvas & Low-Contrast Warm Accents (`globals.css`, `ProductCard.tsx`):** Pure flat `--bg: #FFFFFF` / `--surface: #F6F6F7` feels stark beside crisp haute perfumery typography and `fgr-logo` aurora washes (`ADR-0033`); bright Tailwind `amber-400` / `amber-500` highlights fail WCAG `4.5:1` contrast over white/ivory surfaces; `.pcard-glow` (`opacity: 0.95`) and `getMoodSpotlight` dark backing need light-canvas toning.
5. **Dual Theme Dark-Utility Trap:** Tailwind `dark:` variants (e.g., `dark:text-amber-400` in `HighlightControls.tsx`) follow OS `@media (prefers-color-scheme: dark)` rather than `[data-theme="dark"]` toggled by `ThemeSwitcher`.

---

## 2. Options Considered

### Option 1: Storefront Light Atelier Parity + Warm Paper Calibration + Dark-Studio Isolation (Chosen)
- **System Chrome & Warm Paper Tokens (`layout.tsx`, `globals.css`):** Add `<meta name="color-scheme" content="light dark">` and explicit `color-scheme: light` / `dark` rules tied to `:root` and `[data-theme="dark"]`; shift Light Mode from flat `#FFFFFF`/`#F6F6F7` to warm ivory/alabaster paper (`#FAF8F5`/`#F2EFE9`) paired with theme-adaptive gold/bronze variables (`--gold` passing `>= 4.5:1` contrast on ivory and luminous amber on dark) and damped Light-mode `.pcard-glow`.
- **Full Light/Dark Parity on `/bespoke` & `BrandManifesto.tsx`:** Replace hardcoded `bg-neutral-950`, `text-white`, `border-neutral-800`, and `text-amber-400` across `bespoke/page.tsx`, all 8 bespoke components, and `BrandManifesto.tsx` with semantic dual-theme tokens (`--bg`, `--surface`, `--ink`, `--muted`, `--line`, `--gold`), keeping `LiveBottleMockup` smoked obsidian flacon silhouette bold against light ivory paper.
- **Studio Stage & Admin Isolation:** Retain cinematic darkness strictly for full-bleed `<video>` (`VideoStoryHero`), dark photography seam blends (`HighlightSlideStage`, `ADR-0009`), and backoffice `/admin/*`.

### Option 2: Full Light-Everywhere Conversion Including `HighlightSlideStage`
Convert `HighlightSlideStage` photo cards (`brightness-[0.78]`, `mix-blend-screen`, dark edge seam gradients) to pastel light cards alongside `/bespoke` and `BrandManifesto`. Avoided because product photography edge blends were calibrated for dark studio canvases and degrade without asset retouching.

### Option 3: Token & Header Polish Only (Bespoke & Manifesto Remain Hardcoded Dark)
Leave `/bespoke` and `BrandManifesto` hardcoded dark while only polishing `--bg` tokens and `.pcard-glow`. Rejected because toggling Light Mode on `/bespoke` leaves an abrupt white header over a black page and leaves ~80% of `/` dark.

---

## 3. Deep Trade-Off Matrix

| Evaluation Dimension | Option 1: Storefront Parity + Dark-Studio Isolation (Chosen) | Option 2: Full Light Incl. Photo Stages | Option 3: Token Polish Only |
| :--- | :--- | :--- | :--- |
| **Business & Visual Cohesion** | **Highest** — `/bespoke`, manifesto, catalog, journal, and cart unify cleanly around Light Atelier paper while dark cinema slots stay intentional | High uniformly light, but risks cheapening product photo cutouts | Low — `/bespoke` stays glaringly split header vs body |
| **Accessibility & Contrast Integrity** | **Strong** — Dedicated `--gold` light bronze (`>= 4.5:1` on ivory) + `color-scheme` sync fixes Safari/Chrome controls & text contrast | Strong text if re-themed, weak photo edge blending | Incomplete (dark islands ignore theme toggle) |
| **Engineering Cost & Risk** | **Balanced** — Pure CSS/Tailwind class migration across existing bespoke & manifesto files; zero DB/type changes | Highest (requires retouching/reframing 4 studio highlight photos) | Lowest |

---

## 4. Decision & Architectural Contracts

We adopt **Option 1: Storefront Light Atelier Parity + Warm Paper Calibration + Dark-Studio Isolation**.

1. **System `color-scheme` & Light Paper Tokens (`src/app/layout.tsx`, `src/app/globals.css`):**
   - Declare `<meta name="color-scheme" content="light dark">` in `RootLayout` and bind `color-scheme: light` on `:root` (`[data-theme="dark"]` -> `color-scheme: dark`).
   - Calibrate Light Atelier tokens to warm alabaster ivory (`--bg`, `--surface`, `--surface-hover`, `--line`, `--muted`) paired cleanly with `ADR-0033` coral/ember radial aurora washes, plus semantic dual-theme warm accent tokens (`--gold`, `--gold-strong`, `--gold-soft`, `--gold-border`, `--gold-glow`) replacing uncalibrated `amber-*` & OS-bound `dark:` utilities.
2. **Unified Adaptive `/bespoke` (`ADR-0025` + `ADR-0033` alignment):**
   - Convert `bespoke/page.tsx`, `BespokeStepperHeader`, `BespokeCoordinator`, `VesselStep`, `PyramidStep`, `PyramidNoteCard`, `HarmonizationStep`, `ReviewStep`, and `LiveBottleMockup` caption/glow to CSS variables; switch `ReviewStep`'s `RecipientDetailsForm` to adaptive styling; upgrade `bespoke/page.tsx` root from `.storefront-aurora-noir` to `.storefront-aurora` so both themes work cleanly across the laboratory.
3. **Theme-Adaptive `BrandManifesto.tsx`, Uniform Frosted Header & Catalog Micro-Polishes:**
   - Adapt `BrandManifesto` section, watermark, orbital rings, floating artifact cards, quote lines, and `shadow` glow cleanly to Light Ivory (`--bg`, `--surface`, `--ink`, `--gold`) / Dark Noir.
   - Remove the `dynamicHero` dark-over-hero navbar override (`ADR-0018` superseded) so `<Header isFixed />` uses `bg-[var(--bg)]/85 backdrop-blur-md text-[var(--ink)]` uniformly across homepage hero and all inner routes, binding active nav links strictly to `--gold`.
   - Attenuate `.pcard-glow` on light surfaces and tune `ProductCard` empty spotlight fallback & `HighlightControls` pause state so no `dark:` mismatch or dark smudge appears in Light Mode.
4. **Intentional Dark Boundaries Preserved:**
   - `VideoStoryHero`, `HighlightSlideStage` dark studio photography canvases, `DirectOrderModal` scrim (`bg-black/80` modal backdrop), and `/admin/*` backoffice remain untouched dark surfaces.

---

## 5. Consequences & Accepted Technical Debt

### Positive
- Eliminates theme whiplash when browsing `/` or toggling Light Atelier on `/bespoke`.
- Restores WCAG-compliant gold/bronze contrast in Light Mode without losing luminous amber warmth in Dark Noir.
- Keeps native scrollbars, range sliders, and selection controls aligned with the active theme via browser `color-scheme`.

### Accepted Negative Consequences / Technical Debt
- `ProductHighlightShowcase` stage cards (`HighlightSlideStage`) remain moody studio islands inside the bright homepage canvas to protect product photo edge blends (`mix-blend-screen`).
- Admin UI primitives (`Checkbox.tsx`, `Select.tsx`) remain Dark Console styled; any future public reuse of those two primitives outside `/admin/*` will require theming them cleanly first.

