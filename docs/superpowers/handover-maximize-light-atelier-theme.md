# Execution Handover: Storefront Light Atelier Theme Parity & Warm Canvas Calibration

**Date:** 2026-11-28  
**Target:** Maximize Storefront Light Atelier Parity Across Browser `color-scheme`, Warm Canvas/Gold Tokens, `/bespoke`, `BrandManifesto`, `HighlightControls`, `Header`, and `ProductCard`  
**Spec:** `docs/superpowers/specs/2026-11-28-maximize-light-atelier-theme-design.md`  
**Plan:** `docs/superpowers/plans/2026-11-28-maximize-light-atelier-theme.md`  
**Refs:** ADR-0034

---

## 1. Exact File Paths & One-Line Purpose

| File Path | Action | Purpose |
| :--- | :--- | :--- |
| `src/app/layout.tsx` | Modify | Declares `<meta name="color-scheme" content="light dark" />` for instant browser UI theme matching. |
| `src/app/globals.css` | Modify | Binds `color-scheme`, warm ivory Light tokens, dual-theme `--gold*` tokens, and Light `.pcard-glow` attenuation. |
| `src/app/bespoke/page.tsx` | Modify | Converts `/bespoke` root canvas, hero text, borders, and footer from dark-only to CSS theme variables. |
| `src/components/bespoke/BespokeStepperHeader.tsx` | Modify | Converts stepper background, pill borders, active `--gold` indicators, and connector lines to theme variables. |
| `src/components/bespoke/BespokeCoordinator.tsx` | Modify | Converts mobile preview button/frame and sticky/step cards from `bg-neutral-950` to `--surface` / `--line`. |
| `src/components/bespoke/VesselStep.tsx` | Modify | Converts vessel/concentration option cards, restock banner, and primary CTA button to `--bg`/`--surface`/`--gold*`. |
| `src/components/bespoke/PyramidStep.tsx` | Modify | Converts tier tabs, description box, empty card, and footer buttons to semantic Light/Dark tokens. |
| `src/components/bespoke/PyramidNoteCard.tsx` | Modify | Converts note card surfaces, ring outline, surcharge chip, and selected checkmark badge to semantic tokens. |
| `src/components/bespoke/HarmonizationStep.tsx` | Modify | Converts accord preset cards, ratio slider container, slider `accent-[var(--gold)]`, and footer CTA to theme tokens. |
| `src/components/bespoke/ReviewStep.tsx` | Modify | Converts packaging options, formula/cost ledger cards, maturation alert, and WhatsApp CTA to theme tokens. |
| `src/components/bespoke/LiveBottleMockup.tsx` | Modify | Adapts bottom vessel caption text and empty bottle idle glow while keeping the dark obsidian crystal silhouette crisp. |
| `src/components/common/RecipientDetailsForm.tsx` | Modify | Upgrades `VARIANT_STYLES.bespoke` inputs/labels from hardcoded `bg-neutral-950/80 text-white` to CSS tokens with `--gold` focus. |
| `src/components/home/BrandManifesto.tsx` | Modify | Converts canvas, orbital rings, watermark, floating artifact cards, marginalia, quote lines, and progress track to theme tokens while keeping `ADR-0023` motion intact. |
| `src/components/home/HighlightControls.tsx` | Modify | Replaces `dark:text-amber-400` pause styling with `[data-theme]`-reactive `var(--gold*)`. |
| `src/components/common/Header.tsx` | Modify | Updates post-hero active nav label & underline from hardcoded amber-500 to `var(--gold)`. |
| `src/components/catalog/ProductCard.tsx` | Modify | Replaces dark empty spotlight fallback (`rgba(12,12,16,0.98)`) with theme-aware soft tint over `--surface`. |

---

## 2. Explicit "Do Not Touch" List

1. **`src/app/admin/**`, `src/components/admin/**`, `src/components/ui/Checkbox.tsx`, `src/components/ui/Select.tsx`:** Internal backoffice stays Dark Console styled cleanly per `ADR-0021`/`ADR-0034`.
2. **`src/components/home/VideoStoryHero.tsx` & `src/components/home/HighlightSlideStage.tsx`:** Keep dark video scrim (`ADR-0015`) and dark studio photo seam blends (`ADR-0009`) untouched.
3. **`src/components/home/BrandManifesto.tsx` (lines 6–94 refs, `IntersectionObserver`, `rAF`, `manifesto-*` animation classes):** Do NOT modify scroll timeline math, refs, or CSS `@keyframes` (`ADR-0023`).
4. **`src/components/product/DirectOrderModal.tsx` modal overlay backdrop (`bg-black/80`):** Only the modal backdrop remains dim translucent dark; its inner modal card already uses `--surface`/`--ink`.
5. **`src/lib/note-defaults.ts`, `src/lib/bespoke-colors.ts`, `src/types/index.ts`, `supabase/`:** Zero data/logic/schema edits.

---

## 3. Exact Change Instructions — Phase 1: System `color-scheme`, Warm Paper & `--gold*` Tokens

### Step 1A: Declare `color-scheme` Meta Tag (`src/app/layout.tsx`, lines 37–44)

**Current (`src/app/layout.tsx` lines 37–44):**
```tsx
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('fgr_theme')||(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`,
          }}
        />
      </head>
```

**Replace with:**
```tsx
      <head>
        <meta name="color-scheme" content="light dark" />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('fgr_theme')||(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`,
          }}
        />
      </head>
```

### Step 1B: Update `:root`, `[data-theme="dark"]`, and `.pcard-glow` (`src/app/globals.css`)

**Current (`src/app/globals.css` lines 3–40):**
```css
:root {
  --page-gutter: clamp(20px, 4vw, 56px);
  --page-max: 1440px;
  --page-edge: max(var(--page-gutter), calc((100% - var(--page-max)) / 2));

  --bg: #FFFFFF;
  --surface: #F6F6F7;
  --surface-hover: #EEEEF0;
  --ink: #000000;
  --muted: #6B6B6A;
  --line: #E2E2E2;
  --accent: #1A00AA;
  --accent-soft: #E9E6F8;
  --danger: #B3261E;

  --f-citrus: #E0B232;
  --f-green: #86B46C;
  --f-spice: #DE7E52;
  --f-floral: #E08AA6;
  --f-woody: #B08A66;
  --f-sweet: #BE90C3;

  --l-top: #D3CCFF;
  --l-heart: #9A74E0;
  --l-base: #5A45E6;

  --brand-vermilion: #F02400;
  --brand-ember: #F76031;
  --brand-coral: #FF9C5A;
  --aura-alpha-1: 9%;
  --aura-alpha-2: 7%;
  --aura-alpha-3: 6%;
}

[data-theme="dark"] {
  --bg: #000000;
  --surface: #111113;
  --surface-hover: #1A1A1D;
  --ink: #FFFFFF;
  --muted: #A3A3A2;
  --line: #2A2A2C;
  --accent: #8F80FF;
  --accent-soft: #1D1640;
  --danger: #F2B8B5;

  --aura-alpha-1: 24%;
  --aura-alpha-2: 18%;
  --aura-alpha-3: 15%;
}
```

**Replace with:**
```css
:root {
  color-scheme: light;
  --page-gutter: clamp(20px, 4vw, 56px);
  --page-max: 1440px;
  --page-edge: max(var(--page-gutter), calc((100% - var(--page-max)) / 2));

  --bg: #FAF8F5;
  --surface: #F2EFE9;
  --surface-hover: #EAE4DB;
  --ink: #141210;
  --muted: #5C5954;
  --line: #E2DACF;
  --accent: #1A00AA;
  --accent-soft: #EAE6FA;
  --danger: #B3261E;

  --gold: #9A5B13;
  --gold-strong: #783F04;
  --gold-ink: #FFFFFF;
  --gold-soft: rgba(154, 91, 19, 0.10);
  --gold-border: rgba(154, 91, 19, 0.40);
  --pcard-glow-opacity: 0.42;

  --f-citrus: #E0B232;
  --f-green: #86B46C;
  --f-spice: #DE7E52;
  --f-floral: #E08AA6;
  --f-woody: #B08A66;
  --f-sweet: #BE90C3;

  --l-top: #D3CCFF;
  --l-heart: #9A74E0;
  --l-base: #5A45E6;

  --brand-vermilion: #F02400;
  --brand-ember: #F76031;
  --brand-coral: #FF9C5A;
  --aura-alpha-1: 9%;
  --aura-alpha-2: 7%;
  --aura-alpha-3: 6%;
}

[data-theme="dark"] {
  color-scheme: dark;
  --bg: #000000;
  --surface: #111113;
  --surface-hover: #1A1A1D;
  --ink: #FFFFFF;
  --muted: #A3A3A2;
  --line: #2A2A2C;
  --accent: #8F80FF;
  --accent-soft: #1D1640;
  --danger: #F2B8B5;

  --gold: #FBBF24;
  --gold-strong: #FCD34D;
  --gold-ink: #141210;
  --gold-soft: rgba(251, 191, 36, 0.12);
  --gold-border: rgba(251, 191, 36, 0.45);
  --pcard-glow-opacity: 0.95;

  --aura-alpha-1: 24%;
  --aura-alpha-2: 18%;
  --aura-alpha-3: 15%;
}
```

**Current (`src/app/globals.css` lines 146–149 & 356–361):**
```css
.group:hover .pcard-glow {
  opacity: 0.95;
  transform: scale(1.08);
}
```
And right after `.storefront-aurora-cart`:
```css
.storefront-aurora-cart {
  --aura-1-x: 68%; --aura-1-y: 24%; --aura-1-w: clamp(440px, 56vw, 840px); --aura-1-h: clamp(340px, 44vh, 600px);
  --aura-2-x: 22%; --aura-2-y: 48%; --aura-2-w: clamp(380px, 48vw, 720px); --aura-2-h: clamp(320px, 42vh, 560px);
  --aura-3-x: 55%; --aura-3-y: 88%; --aura-3-w: clamp(400px, 52vw, 780px); --aura-3-h: clamp(280px, 36vh, 480px);
}
```

**Replace with:**
```css
.group:hover .pcard-glow {
  opacity: var(--pcard-glow-opacity, 0.42);
  transform: scale(1.08);
}
```
And right after `.storefront-aurora-cart`, add `.storefront-aurora-bespoke` so `/bespoke` adapts both Light & Dark cleanly:
```css
.storefront-aurora-bespoke {
  --aura-1-x: 64%; --aura-1-y: 18%; --aura-1-w: clamp(500px, 64vw, 940px); --aura-1-h: clamp(380px, 50vh, 680px);
  --aura-2-x: 18%; --aura-2-y: 54%; --aura-2-w: clamp(400px, 52vw, 800px); --aura-2-h: clamp(360px, 48vh, 640px);
  --aura-3-x: 74%; --aura-3-y: 84%; --aura-3-w: clamp(440px, 56vw, 860px); --aura-3-h: clamp(320px, 42vh, 580px);
}
```

---

## 4. Exact Change Instructions — Phase 2: Full Light/Dark `/bespoke` Laboratory

### Step 2A: `src/app/bespoke/page.tsx` (lines 22–60)

**Current (`src/app/bespoke/page.tsx` lines 22–59):**
```tsx
  return (
    <div className="min-h-screen bg-neutral-950 storefront-aurora-noir text-neutral-100 selection:bg-amber-400 selection:text-black">
      <Header />
      <ApothecaryTicker />

      <main className="w-full pb-20">
        {/* Atelier Atmospheric Hero Header */}
        <section className="relative overflow-hidden border-b border-neutral-800/80 py-12 sm:py-16">
          <div
            className="pointer-events-none absolute inset-0 opacity-50"
            style={{
              background:
                'radial-gradient(ellipse 70% 60% at 50% 20%, color-mix(in oklab, var(--brand-vermilion) 14%, transparent) 0%, color-mix(in oklab, var(--brand-coral) 6%, transparent) 45%, transparent 70%)',
            }}
            aria-hidden="true"
          />
          <div className="page-container relative text-center">
            <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-amber-400">
              Atelier Peracikan Kustom &bull; Haute Parfumerie
            </span>
            <h1 className="mt-3 font-serif text-3xl sm:text-5xl lg:text-6xl font-normal tracking-tight text-white">
              Racik Formula Privat
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-xs sm:text-sm text-neutral-400 font-light leading-relaxed">
              Sebuah karya seni cair orisinal yang diciptakan eksklusif untuk Anda. Kurasi bejana, piramida aroma, serta harmonisasi rasio akor pribadi.
            </p>
          </div>
        </section>

        {/* 4-Stage Interactive Bespoke Laboratory */}
        <BespokeCoordinator activeNotes={activeNotes} vessels={vessels} />
      </main>

      <footer className="border-t border-neutral-900 bg-neutral-950 py-10 text-center text-xs text-neutral-500 font-sans">
```

**Replace with:**
```tsx
  return (
    <div className="min-h-screen bg-[var(--bg)] storefront-aurora storefront-aurora-bespoke text-[var(--ink)] selection:bg-[var(--gold)] selection:text-[var(--gold-ink)] transition-colors">
      <Header />
      <ApothecaryTicker />

      <main className="w-full pb-20">
        {/* Atelier Atmospheric Hero Header */}
        <section className="relative overflow-hidden border-b border-[var(--line)] py-12 sm:py-16">
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 70% 60% at 50% 20%, color-mix(in oklab, var(--brand-vermilion) calc(var(--aura-alpha-1) * 0.7), transparent) 0%, color-mix(in oklab, var(--brand-coral) calc(var(--aura-alpha-2) * 0.45), transparent) 45%, transparent 70%)',
            }}
            aria-hidden="true"
          />
          <div className="page-container relative text-center">
            <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-[var(--gold)]">
              Atelier Peracikan Kustom &bull; Haute Parfumerie
            </span>
            <h1 className="mt-3 font-serif text-3xl sm:text-5xl lg:text-6xl font-normal tracking-tight text-[var(--ink)]">
              Racik Formula Privat
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-xs sm:text-sm text-[var(--muted)] font-light leading-relaxed">
              Sebuah karya seni cair orisinal yang diciptakan eksklusif untuk Anda. Kurasi bejana, piramida aroma, serta harmonisasi rasio akor pribadi.
            </p>
          </div>
        </section>

        {/* 4-Stage Interactive Bespoke Laboratory */}
        <BespokeCoordinator activeNotes={activeNotes} vessels={vessels} />
      </main>

      <footer className="border-t border-[var(--line)] bg-[var(--surface)] py-10 text-center text-xs text-[var(--muted)] font-sans">
```

### Step 2B: `src/components/bespoke/BespokeStepperHeader.tsx` (lines 24–75)

**Current (`BespokeStepperHeader.tsx` lines 24, 40–55, 71):**
- Line 24: `className="w-full border-b border-neutral-800 bg-neutral-950/90"`
- Lines 40–45: `'text-amber-400 font-semibold'` / `'text-neutral-300 hover:text-amber-300'` / `'text-neutral-600'`
- Lines 50–55: `'border-amber-400 bg-amber-400/10 text-amber-300 shadow-[0_0_8px_rgba(251,191,36,0.2)]'` / `'border-neutral-700 bg-neutral-900 text-neutral-300'` / `'border-neutral-800 bg-neutral-950 text-neutral-600'`
- Line 71: `isCompleted ? 'bg-amber-400/40' : 'bg-neutral-800'`

**Replace classes cleanly with semantic tokens:**
- Line 24: `className="w-full border-b border-[var(--line)] bg-[var(--bg)]/90 transition-colors"`
- Lines 40–45: `'text-[var(--gold)] font-semibold'` / `'text-[var(--ink)]/80 hover:text-[var(--gold)]'` / `'text-[var(--muted)]/55'`
- Lines 50–55: `'border-[var(--gold)] bg-[var(--gold-soft)] text-[var(--gold)]'` / `'border-[var(--line)] bg-[var(--surface)] text-[var(--ink)]'` / `'border-[var(--line)] bg-[var(--bg)] text-[var(--muted)]/55'`
- Line 71: `isCompleted ? 'bg-[var(--gold-border)]' : 'bg-[var(--line)]'`

### Step 2C: `src/components/bespoke/BespokeCoordinator.tsx` (lines 110–145)

**Current (`BespokeCoordinator.tsx` lines 113, 119, 131, 133, 143):**
- Line 113: `className="flex w-full items-center justify-between rounded-lg border border-neutral-800 bg-neutral-900/80 px-4 py-3 font-mono text-xs uppercase tracking-wider text-amber-400"`
- Line 119: `<div className="mt-3 rounded-xl border border-neutral-800 bg-neutral-950 p-6 flex justify-center">`
- Line 131: `<div className="sticky top-28 rounded-2xl border border-neutral-800/80 bg-neutral-950/88 p-8 shadow-2xl">`
- Line 133: `<span className="font-mono text-[10px] uppercase tracking-[0.25em] text-neutral-500">`
- Line 143: `<div className="rounded-2xl border border-neutral-800/80 bg-neutral-950/90 p-6 sm:p-8 shadow-xl">`

**Replace with:**
- Line 113: `className="flex w-full items-center justify-between rounded-lg border border-[var(--line)] bg-[var(--surface)] px-4 py-3 font-mono text-xs uppercase tracking-wider text-[var(--gold)]"`
- Line 119: `<div className="mt-3 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-6 flex justify-center">`
- Line 131: `<div className="sticky top-28 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/85 p-8 shadow-xl transition-colors">`
- Line 133: `<span className="font-mono text-[10px] uppercase tracking-[0.25em] text-[var(--muted)]">`
- Line 143: `<div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)]/95 p-6 sm:p-8 shadow-lg transition-colors">`

### Step 2D: Shared Bespoke Step Pattern (`VesselStep.tsx`, `PyramidStep.tsx`, `PyramidNoteCard.tsx`, `HarmonizationStep.tsx`, `ReviewStep.tsx`, `LiveBottleMockup.tsx`, `RecipientDetailsForm.tsx`)

Apply the exact 1-to-1 Tailwind class token mapping below (preserves LOC limits `< 250` cleanly across every file):

| Legacy Hardcoded Class | Replacement Dual-Theme Token Class |
| :--- | :--- |
| `text-amber-400`, `text-amber-300`, `text-amber-400/90`, `text-amber-200/90` | `text-[var(--gold)]` (or `text-[var(--ink)]` for body restock notice in `VesselStep` line 111) |
| `text-white`, `hover:text-white` | `text-[var(--ink)]`, `hover:text-[var(--ink)]` |
| `text-neutral-200`, `text-neutral-300`, `text-neutral-400`, `text-neutral-500`, `text-neutral-600` | `text-[var(--ink)]/90`, `text-[var(--ink)]/80`, `text-[var(--muted)]`, `text-[var(--muted)]`, `text-[var(--muted)]/70` |
| `border-neutral-800`, `border-neutral-800/80`, `border-neutral-700` | `border-[var(--line)]`, `hover:border-[var(--muted)]/60` |
| `border-amber-400/80 bg-neutral-900/90 shadow-[0_0_15px_rgba(251,191,36,0.1)]`, `border-amber-400/80 bg-neutral-900/90 shadow-[0_0_12px_rgba(251,191,36,0.1)]`, `border-amber-400/80 bg-amber-400/10 ...` | `border-[var(--gold)] bg-[var(--gold-soft)]` |
| `border-neutral-800 bg-neutral-950/60 hover:border-neutral-700`, `bg-neutral-900/40`, `bg-neutral-950/40` | `border-[var(--line)] bg-[var(--bg)] hover:border-[var(--muted)]/50` |
| `bg-neutral-800 text-neutral-500 cursor-not-allowed` (disabled buttons / empty pill) | `bg-[var(--line)] text-[var(--muted)] cursor-not-allowed` (or `bg-[var(--bg)] border border-[var(--line)] text-[var(--muted)]`) |
| `bg-amber-400 text-black hover:scale-[1.02] hover:bg-amber-300` (primary gold CTA) | `bg-[var(--gold)] text-[var(--gold-ink)] hover:scale-[1.02] hover:bg-[var(--gold-strong)]` |
| `bg-amber-400/20 text-amber-300` (`PyramidStep` count badge & `PyramidNoteCard` fee badge) | `bg-[var(--gold-soft)] text-[var(--gold)]` |
| `border-amber-400 bg-amber-400 text-black` (`PyramidNoteCard` selected check) | `border-[var(--gold)] bg-[var(--gold)] text-[var(--gold-ink)]` |
| `border-neutral-700 bg-neutral-900 text-transparent` (`PyramidNoteCard` unselected check) | `border-[var(--line)] bg-[var(--bg)] text-transparent` |
| `border-white/20` (`PyramidNoteCard` liquid color dot ring) | `border-[var(--ink)]/20` |
| `accent-amber-400 h-1.5 bg-neutral-800` (`HarmonizationStep` sliders lines 117/133/149) | `accent-[var(--gold)] h-1.5 bg-[var(--line)]` |

- **Specific check on `VesselStep.tsx` (lines 110–122 out-of-stock alert):**
  Replace `border-amber-500/30 bg-amber-500/5` -> `border-[var(--gold-border)] bg-[var(--gold-soft)]`; `text-amber-200/90` -> `text-[var(--ink)]`; `border-amber-400/40 bg-amber-400/10 ... text-amber-300 hover:bg-amber-400/20` -> `border-[var(--gold-border)] bg-[var(--bg)] ... text-[var(--gold)] hover:bg-[var(--gold-soft)]`.
- **Specific check on `LiveBottleMockup.tsx` (lines 24, 195–199):**
  Replace `const activeGlow = hasLiquid ? glowColor : '#404040';` with `#8A8177` (soft mineral aura over light & dark canvases without leaving a heavy grey mud ring on ivory), and change line 195 `text-neutral-400` -> `text-[var(--muted)]`, line 196 `bg-amber-400/80` -> `bg-[var(--gold)]`, line 198 `text-neutral-600` -> `text-[var(--line)]`. Keep lines 112–173 obsidian flacon SVG silhouette (`#0C0D11` / `#262626`) untouched.
- **Specific check on `RecipientDetailsForm.tsx` (`VARIANT_STYLES.bespoke`, lines 26–34):**
  ```tsx
  bespoke: {
    label: 'font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]',
    required: 'text-[var(--gold)]',
    baseInput:
      'rounded-lg border bg-[var(--bg)] px-3.5 py-2.5 text-xs text-[var(--ink)] placeholder:text-[var(--muted)]/50 focus:outline-none transition-colors',
    validBorder: 'border-[var(--line)] focus:border-[var(--gold)]',
    invalidBorder: 'border-[var(--danger)] focus:border-[var(--danger)]',
    errorText: 'text-[11px] text-[var(--danger)]',
  },
  ```

---

## 5. Exact Change Instructions — Phase 3: Homepage & Catalog Light Continuity

### Step 3A: Theme-Adaptive `src/components/home/BrandManifesto.tsx` (lines 96–209)

> Preserve lines 6–94 (`useRef`, `IntersectionObserver`, `requestAnimationFrame`) and all `manifesto-*` animation class names strictly untouched (`ADR-0023`).

**Current (`BrandManifesto.tsx` lines 97–209, styling selections):**
- Line 99: `className="manifesto-section relative isolate border-b border-[var(--line)] bg-[#08080B]"`
- Line 112: `stroke-amber-400`
- Line 122: `text-amber-200/40`
- Line 127 & 142: `border-neutral-800 bg-neutral-900/95`
- Line 128 & 143 inner boxes: `bg-gradient-to-br from-amber-950/40 via-neutral-950 to-black border border-neutral-800` / `bg-gradient-to-tr from-neutral-950 via-neutral-900 to-amber-950/30 border border-neutral-800`
- Card inner labels: `text-amber-400/80`, `bg-amber-400`, `text-amber-200/90`, `text-neutral-500`, `text-neutral-400`, `text-amber-400`, `text-white`, `text-emerald-400`
- Marginalia (lines 157–168): `text-amber-500/70`, `border-amber-500/40 bg-neutral-950/90`, `text-neutral-500`
- Quote (lines 172–198): `bg-amber-400`, `text-white`, `text-neutral-400`, `text-amber-400`, `text-white/55`
- Progress track (lines 201–205): `bg-white/15`, `bg-[var(--accent)] shadow-[0_0_12px_rgba(251,191,36,0.6)]`

**Replace styling tokens with:**
- Line 99: `className="manifesto-section relative isolate border-b border-[var(--line)] bg-[var(--bg)] transition-colors"` *(add `storefront-aurora` if executed alongside ADR-0033)*
- Line 112: `stroke-[var(--gold)]` (parent opacity: `opacity-[0.16]`)
- Line 122: `text-[var(--gold)] opacity-35` (parent opacity: `opacity-[0.12]`)
- Cards 1 & 2 outer: `border-[var(--line)] bg-[var(--surface)]/95`
- Cards 1 & 2 inner box: `bg-[var(--bg)] border border-[var(--line)]`
- Card 1 & 2 text tokens: titles/values -> `text-[var(--ink)]`, accent badges -> `text-[var(--gold)]` / dot `bg-[var(--gold)]`, captions -> `text-[var(--muted)]`, batch tag -> `text-emerald-600` (Dark/Light readable vs emerald dark? Or `text-[var(--gold)]` for clean unified palette!)
- Marginalia: `text-[var(--gold)]`; inner box `border-[var(--gold-border)] bg-[var(--bg)]/95`, subtitle `text-[var(--muted)]`
- Center quote & copy: dots `bg-[var(--gold)]`; quote `text-[var(--ink)]`; line 3 muted base `text-[var(--muted)]`; illuminating overlay `text-[var(--gold)]`; body copy `text-[var(--muted)]`
- Progress track: `bg-[var(--line)]`, indicator `bg-[var(--gold)]` (drop bright yellow `shadow-[0_0_12px_rgba(251,191,36,0.6)]`)

### Step 3B: Replace `dark:` Utility in `src/components/home/HighlightControls.tsx` (lines 87–91)

**Current (`HighlightControls.tsx` lines 87–91):**
```tsx
          className={`h-11 w-11 rounded-full border flex items-center justify-center transition-all duration-200 cursor-pointer ${
            isPaused
              ? 'border-amber-500/60 bg-amber-500/15 text-amber-500 dark:text-amber-400 shadow-sm'
              : 'border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--ink)] hover:border-[var(--ink)]'
          }`}
```

**Replace paused class with:**
```tsx
            isPaused
              ? 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold)] shadow-sm'
```

### Step 3C: Bind Post-Hero Active Nav Link to `--gold` in `src/components/common/Header.tsx`

**Current (`Header.tsx` lines 102–118):**
```tsx
              className={`group relative py-1 transition-colors ${
                link.active
                  ? 'text-amber-500 font-medium'
                  : isHeroActive
                  ? 'text-white/70 hover:text-white'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              {link.label}
              <span
                className={`absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-amber-500 origin-center transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
```

**Replace with:**
```tsx
              className={`group relative py-1 transition-colors ${
                link.active
                  ? isHeroActive
                    ? 'text-amber-400 font-medium'
                    : 'text-[var(--gold)] font-medium'
                  : isHeroActive
                  ? 'text-white/70 hover:text-white'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              {link.label}
              <span
                className={`absolute bottom-0 left-0 right-0 h-0.5 rounded-full origin-center transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                  isHeroActive ? 'bg-amber-400' : 'bg-[var(--gold)]'
                } ${
```
*(Mirror `text-[var(--gold)] font-semibold` on the active link inside the mobile drawer too.)*

### Step 3D: Light-Safe Empty Spotlight Fallback in `src/components/catalog/ProductCard.tsx` (lines 11–14)

**Current (`ProductCard.tsx` lines 11–14):**
```tsx
function getMoodSpotlight(notes?: FragrancePyramid): string {
  if (!notes) {
    return 'radial-gradient(circle at 50% 65%, rgba(26, 0, 170, 0.22) 0%, rgba(12, 12, 16, 0.98) 75%)';
  }
```

**Replace with:**
```tsx
function getMoodSpotlight(notes?: FragrancePyramid): string {
  if (!notes) {
    return 'radial-gradient(circle at 50% 65%, color-mix(in oklab, var(--accent) 8%, var(--surface)) 0%, var(--surface) 75%)';
  }
```

---

## 6. Numbered Execution Order

1. Edit `src/app/layout.tsx` (`<meta name="color-scheme" content="light dark" />`).
2. Edit `src/app/globals.css` (`color-scheme`, warm ivory Light Atelier vars, `--gold*` dual-theme tokens, `--pcard-glow-opacity`).
3. Edit `src/app/bespoke/page.tsx` and the 8 bespoke subcomponents (`BespokeStepperHeader`, `BespokeCoordinator`, `VesselStep`, `PyramidStep`, `PyramidNoteCard`, `HarmonizationStep`, `ReviewStep`, `LiveBottleMockup`) + `src/components/common/RecipientDetailsForm.tsx`.
4. Edit `src/components/home/BrandManifesto.tsx` (surfaces & tokens only; preserve `ADR-0023` motion refs/keyframes).
5. Edit `src/components/home/HighlightControls.tsx`, `src/components/common/Header.tsx`, and `src/components/catalog/ProductCard.tsx`.
6. Run full verification: `npm run drift:check && npm test && npm run build:check`.
7. Visually confirm both `[data-theme="light"]` and `[data-theme="dark"]` across `/`, `/catalog`, `/bespoke`, `/products/[slug]`, `/journal`, and `/cart`.
8. Update `docs/SESSION_STATE.md` and `CHANGELOG.md`.

---

## 7. Acceptance Criteria Checklist

- [ ] `<meta name="color-scheme" content="light dark" />` present in `src/app/layout.tsx` and `color-scheme` CSS synced in `src/app/globals.css`.
- [ ] Light Atelier uses warm ivory/alabaster (`#FAF8F5` / `#F2EFE9`) with WCAG AA verified `--gold` bronze (`#9A5B13`) and `--gold-ink` (`#FFFFFF`).
- [ ] `/bespoke` switches seamlessly between Light Atelier and Dark Noir matching sticky `Header.tsx`, with obsidian flacon silhouette crisp on ivory.
- [ ] `BrandManifesto.tsx`, `HighlightControls.tsx`, `Header.tsx`, and `ProductCard.tsx` adapt smoothly without breaking `ADR-0023` animations or `HighlightSlideStage` dark studio photography.
- [ ] `/admin/*`, `VideoStoryHero.tsx`, and `HighlightSlideStage.tsx` remain untouched.
- [ ] Verification gates pass cleanly after final edit:
  - `npm run drift:check` (`✅ No drift detected`)
  - `npm test` (`fail 0`)
  - `npm run build:check` (`tsc --noEmit && next build`, `0` errors)


