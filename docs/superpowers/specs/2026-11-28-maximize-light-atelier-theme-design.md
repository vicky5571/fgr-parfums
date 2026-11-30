# Technical Specification: Storefront Light Atelier Theme Parity & Warm Canvas Calibration

- **Status:** Implemented
- **Date:** 2026-11-28
- **Author:** Antigravity AI
- **Related ADR:** [ADR-0034: Storefront Light Atelier Theme Parity & Warm Canvas Calibration](../../adr/0034-maximize-light-atelier-theme-parity.md)

---

## 1. Executive Summary

This specification defines full Light Atelier parity and warm palette calibration across FGR Parfums's public storefront (`src/app/**` excluding `/admin/**`) under [ADR-0034](../../adr/0034-maximize-light-atelier-theme-parity.md) and harmonizes `/bespoke` with [ADR-0033](../../adr/0033-brand-logo-radial-aurora-background.md):

1. **System `color-scheme` Sync & Warm Ivory Canvas (`src/app/layout.tsx`, `src/app/globals.css`):** Declares `<meta name="color-scheme" content="light dark">` and binds CSS `color-scheme` on `:root` (`light`) and `[data-theme="dark"]` (`dark`), shifts Light Mode surfaces to warm ivory/alabaster (`--bg: #FAF8F5`, `--surface: #F2EFE9`, `--ink: #141210`, `--muted: #5C5954`), adds WCAG-calibrated semantic `--gold*` tokens (`--gold: #9A5B13` / `--gold-ink: #FFFFFF` on Light; `--gold: #FBBF24` / `--gold-ink: #141210` on Dark), and attenuates `.pcard-glow` hover intensity in Light Mode.
2. **Full Light/Dark Parity on `/bespoke` (`src/app/bespoke/page.tsx`, `src/components/bespoke/*`, `src/components/common/RecipientDetailsForm.tsx`):** Eliminates all hardcoded `bg-neutral-950`, `bg-neutral-900`, `border-neutral-800`, `text-white`, and bright `amber-400` classes in favor of dual-theme tokens, uniting `/bespoke` cleanly with sticky `Header.tsx` and upgrading `/bespoke` to `.storefront-aurora` (simplifying `ADR-0033`).
3. **Theme-Adaptive `BrandManifesto.tsx` & `Dark:` Utility Cleanup:** Adapts `BrandManifesto` (keeping `ADR-0023` scroll-driven compositor animations untouched) and replaces OS-bound `dark:` variants in `HighlightControls.tsx` and active nav styling in `Header.tsx` with `[data-theme]` CSS variables, leaving only `VideoStoryHero`, `HighlightSlideStage` dark studio photography (`ADR-0009`), modal overlay scrims, and `/admin/*` dark.

---

## 2. State Machine, Theme Resolution & Token Contracts

### 2.1 Theme State Transitions & Precedence
1. **Initial SSR/Hydration (`src/app/layout.tsx`):** Inline `<head>` script resolves `localStorage.getItem('fgr_theme') || matchMedia('(prefers-color-scheme: dark)')` and sets `document.documentElement.setAttribute('data-theme', t)` before body paint (zero FOUC), while `<meta name="color-scheme" content="light dark">` primes initial browser UI.
2. **Manual Switch (`src/components/common/ThemeSwitcher.tsx`):** Sets `data-theme="light" | "dark"` on `<html>`, automatically updating CSS `color-scheme: light` (`:root`) vs `color-scheme: dark` (`[data-theme="dark"]`), all semantic `--*` tokens, scrollbars, and native controls without relying on Tailwind `dark:` OS media queries.

### 2.2 Verified WCAG Color & Contrast Token Contract (`src/app/globals.css`)
| Token | Light Atelier (`:root`) | Dark Noir (`[data-theme="dark"]`) | Verified Contrast Pair |
| :--- | :--- | :--- | :--- |
| `--bg` / `--ink` | `#FAF8F5` / `#141210` | `#000000` / `#FFFFFF` | `17.63:1` (Light) / `21.0:1` (Dark) |
| `--surface` / `--surface-hover` | `#F2EFE9` / `#EAE4DB` | `#111113` / `#1A1A1D` | Warm tactile paper vs Dark carbon |
| `--muted` / `--line` | `#5C5954` / `#E2DACF` | `#A3A3A2` / `#2A2A2C` | `6.58:1` on `--bg`, `6.08:1` on `--surface` |
| `--accent` / `--accent-soft` | `#1A00AA` / `#EAE6FA` | `#8F80FF` / `#1D1640` | `12.20:1` (Light) |
| `--gold` / `--gold-strong` | `#9A5B13` / `#783F04` | `#FBBF24` / `#FCD34D` | `5.11:1` (`--gold`) & `7.89:1` (`--gold-strong`) on `#FAF8F5`; `11.30:1` dark |
| `--gold-ink` | `#FFFFFF` | `#141210` | `5.38:1` button text on `--gold` fill (both modes > 4.5:1) |
| `--gold-soft` / `--gold-border` | `rgba(154,91,19,0.10)` / `rgba(154,91,19,0.38)` | `rgba(251,191,36,0.12)` / `rgba(251,191,36,0.45)` | Active pill tint & card border focus |
| `--pcard-glow-opacity` | `0.42` | `0.95` | Soft watercolor wash in Light vs bright dark-mode aura |

---

## 3. Component & Route Specifications

### 3.1 Foundation (`src/app/layout.tsx`, `src/app/globals.css`)
- `src/app/layout.tsx`: Add `<meta name="color-scheme" content="light dark" />` inside `<head>` before inline theme init script.
- `src/app/globals.css`:
  - Add `color-scheme: light;` inside `:root` and `color-scheme: dark;` inside `[data-theme="dark"]` (preserving existing `--brand-vermilion`, `--brand-ember`, `--brand-coral`, and `--aura-alpha-1..3` from `ADR-0033`).
  - Update `.group:hover .pcard-glow { opacity: var(--pcard-glow-opacity, 0.42); }`.
  - Add `.storefront-aurora-bespoke` coordinate preset (`64% 18%`, `18% 54%`, `74% 84%` mirroring the bespoke stage geometry of `.storefront-aurora-noir`) so `/bespoke` switches to `.storefront-aurora storefront-aurora-bespoke` cleanly and respects `--aura-alpha-1..3` across both Light and Dark themes.

### 3.2 Full Light/Dark Bespoke Laboratory (`src/app/bespoke/page.tsx` & `src/components/bespoke/*`)
- `src/app/bespoke/page.tsx`: Root wrapper uses `min-h-screen bg-[var(--bg)] storefront-aurora storefront-aurora-bespoke text-[var(--ink)] selection:bg-[var(--gold)] selection:text-[var(--gold-ink)] transition-colors`; hero glow keeps the `ADR-0033` vermilion/coral halo scaled cleanly via `var(--aura-alpha-1)` / `var(--aura-alpha-2)`; hero eyebrow uses `text-[var(--gold)]`, heading `text-[var(--ink)]`, subcopy `text-[var(--muted)]`, section & footer borders `border-[var(--line)]`, footer surface `bg-[var(--surface)]`.
- `BespokeStepperHeader.tsx`: Surface `bg-[var(--bg)]/90 border-[var(--line)]`; active circle & label `text-[var(--gold)]`, `border-[var(--gold)] bg-[var(--gold-soft)]`; inactive steps `text-[var(--muted)]`; connectors `bg-[var(--gold-border)]` vs `bg-[var(--line)]`.
- `BespokeCoordinator.tsx`: Mobile preview toggle button, left sticky preview panel (`bg-[var(--surface)]/85 border-[var(--line)]`), and right stage card (`bg-[var(--surface)]/95 border-[var(--line)]`) adapt seamlessly to Light Ivory (`#F2EFE9`) and Dark Carbon (`#111113`).
- `VesselStep.tsx`, `PyramidStep.tsx`, `PyramidNoteCard.tsx`, `HarmonizationStep.tsx`, `ReviewStep.tsx`:
  - Option buttons & cards: selected -> `border-[var(--gold)] bg-[var(--gold-soft)]`; unselected -> `border-[var(--line)] bg-[var(--bg)] hover:border-[var(--muted)]/60`; disabled vessel -> `border-[var(--line)] bg-[var(--bg)]/50 opacity-55`.
  - Primary Gold CTAs (`Lanjut...`, `Pesan Formula Kustom ke Concierge`) -> `bg-[var(--gold)] text-[var(--gold-ink)] hover:bg-[var(--gold-strong)]`.
  - Range sliders (`HarmonizationStep.tsx`): `accent-[var(--gold)] bg-[var(--line)]`.
  - `PyramidNoteCard.tsx`: Color dot keeps distinct swatch with `border-[var(--ink)]/20` (always crisp on ivory OR black!), note title `text-[var(--ink)]`, family label `text-[var(--muted)]`, surcharge chip `bg-[var(--gold-soft)] text-[var(--gold)]`.
- `LiveBottleMockup.tsx`: Keep the obsidian crystal bottle (`#0C0D11` body, `#262626` border) untouched so it stands dramatically against Light Ivory paper; adapt empty glow tint cleanly via `var(--line)` / fallback neutral and bottom caption pill text to `text-[var(--muted)]`.
- `src/components/common/RecipientDetailsForm.tsx`: Update `VARIANT_STYLES.bespoke` from hardcoded `bg-neutral-950/80 text-white border-neutral-800` to semantic tokens (`bg-[var(--bg)] text-[var(--ink)] border-[var(--line)] focus:border-[var(--gold)]`, label `text-[var(--muted)]`, required dot `text-[var(--gold)]`) so `ReviewStep.tsx` keeps gold focus accents in both themes without duplicating dark classes.

### 3.3 Homepage & Storefront Surface Polish
- `src/components/home/BrandManifesto.tsx`:
  - Root section uses `bg-[var(--bg)]` (dropping hardcoded `bg-[#08080B]`), keeping `ADR-0023` scroll-driven keyframes & rAF fallback 100% intact.
  - Watermark text (`text-[var(--gold)] opacity-[0.14]`), SVG celestial rings (`stroke-[var(--gold)]`), floating botanical & alembic cards (`bg-[var(--surface)] border-[var(--line)]`, inner card gradient & text mapped cleanly to `--ink`/`--muted`/`--gold`), marginalia panels (`bg-[var(--bg)]/95 border-[var(--gold-border)] text-[var(--gold)]`), quote lines (`text-[var(--ink)]` for lines 1–2, `text-[var(--muted)]` for unilluminated line 3 fading cleanly into `text-[var(--gold)]`), and bottom progress track (`bg-[var(--line)]`, fill `bg-[var(--gold)]`).
- `src/components/home/HighlightControls.tsx`: Replace paused class `text-amber-500 dark:text-amber-400` with `border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold)]` so Light Atelier and Dark Noir react directly to `[data-theme]`, never OS media query.
- `src/components/common/Header.tsx`: Uses warm frosted theme surfaces uniformly (`border-b border-[var(--line)] bg-[var(--bg)]/85 backdrop-blur-md text-[var(--ink)]`) — even on the homepage hero (`dynamicHero` removed from `src/app/page.tsx`) — with active nav link and underline indicator bound strictly to `var(--gold)`.
- `src/components/catalog/ProductCard.tsx`: Update empty spotlight fallback background (`!notes` -> neutral translucent radial overlay `color-mix(in oklab, var(--accent) 8%, var(--surface))` rather than fixed near-black `rgba(12,12,16,0.98)` square on light cards) while preserving subtle chromatic spotlighting when notes exist.

---

## 4. Failure Modes & Operational Resilience

| Failure Mode | Handled Behavior |
| :--- | :--- |
| Native `<input type="range">` or scrollbars stay dark on macOS Light Mode | `color-scheme: light` on `:root` + `<meta name="color-scheme" content="light dark">` forces native controls & scrollbars immediately when `data-theme="light"`. |
| Unreadable gold/yellow labels over ivory `#FAF8F5` (`< 4.5:1`) | Dedicated `--gold: #9A5B13` (`5.11:1`) & `--gold-ink: #FFFFFF` (`5.38:1`) guarantee AA legibility on every card, price tag, and primary CTA. |
| Bespoke glass bottle disappears against pale ivory canvas | Smoked dark obsidian flacon `#0C0D11` with `#262626` contour contrasts naturally on `#FAF8F5` / `#F2EFE9`. |
| `dark:` Tailwind classes ignore `ThemeSwitcher` manual toggle | All public theme-dependent highlights use CSS variables scoped to `[data-theme="dark"]` instead of `@media (prefers-color-scheme: dark)`. |

---

## 5. Non-Goals

- Re-theming `VideoStoryHero.tsx`, `HighlightSlideStage.tsx` (`ADR-0009` dark photography blends), or `DirectOrderModal` dark backdrop (`bg-black/80`).
- Converting `/admin/*`, `Checkbox.tsx`, or `Select.tsx` (strictly internal Dark Backoffice UI).
- Altering domain models (`src/types/`), pricing calculations, or Supabase schemas.

---

## 6. Acceptance Criteria & Verification Checklist

- [x] `<meta name="color-scheme" content="light dark">` in `layout.tsx` and `color-scheme: light`/`dark` synced to `:root` / `[data-theme="dark"]` in `globals.css`.
- [x] Zero hardcoded `bg-neutral-950`, `bg-[#08080B]`, or `text-white` remaining in `/bespoke` UI containers/steps or `BrandManifesto.tsx`.
- [x] Theme toggle cleanly switches `/`, `/catalog`, `/bespoke`, `/journal`, `/products/[slug]`, and `/cart` cleanly between warm Light Atelier (`#FAF8F5` / `#F2EFE9` / `#9A5B13` bronze) and Dark Noir (`#000000` / `#111113` / `#FBBF24` amber) with zero FOUC or contrast degradation (`>= 4.5:1`).
- [x] All modified `.tsx`/`.ts` files remain strictly `< 250 LOC` with zero emojis.
- [x] All verification gates pass: `npm run drift:check`, `npm test` (`85/85` pass, 0 failures), `npm run build:check` (`tsc --noEmit && next build`, 41/41 routes, 0 errors).

