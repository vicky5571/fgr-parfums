# Execution Handover: Brand Logo Radial Aurora Storefront Background

**Date:** 2026-11-28  
**Target:** Apply Pure CSS Multi-Stop Radial Aurora Brand Background (`#F02400` / `#F76031` / `#FF9C5A`) Across Public Storefront Routes & Harmonize Section Halos  
**Spec:** `docs/superpowers/specs/2026-11-28-brand-logo-radial-aurora-design.md`  
**Plan:** `docs/superpowers/plans/2026-11-28-brand-logo-radial-aurora.md`  
**Refs:** ADR-0033

---

## 1. Exact File Paths & One-Line Purpose

| File Path | Action | Purpose |
| :--- | :--- | :--- |
| `src/app/globals.css` | Modify | Adds logo palette tokens, theme-adaptive alpha stops, `.storefront-aurora`, `.storefront-aurora-noir`, and Forced Colors guard. |
| `src/app/page.tsx` | Modify | Adds `storefront-aurora` class to homepage root container. |
| `src/app/catalog/page.tsx` | Modify | Adds `storefront-aurora` class to catalog root container. |
| `src/app/products/[slug]/page.tsx` | Modify | Adds `storefront-aurora` class to product detail root container. |
| `src/app/journal/page.tsx` | Modify | Adds `storefront-aurora` class to journal index root container. |
| `src/app/journal/[slug]/page.tsx` | Modify | Adds `storefront-aurora` class to journal article root container. |
| `src/app/cart/page.tsx` | Modify | Adds `storefront-aurora` class to shopping cart root container. |
| `src/app/bespoke/page.tsx` | Modify | Adds `storefront-aurora-noir` to bespoke root container and shifts hero highlight to brand vermilion/coral. |
| `src/components/home/BrandManifesto.tsx` | Modify | Shifts `.manifesto-glow` radial wash from `--accent` to brand vermilion/ember. |
| `src/components/home/EditorialTeasers.tsx` | Modify | Replaces Bespoke column `bg-[var(--accent)]/[0.04]` wash with subtle brand ember radial tint. |

---

## 2. Explicit "Do Not Touch" List

1. **`src/app/admin/**` & `src/components/admin/**`:** Admin dashboard remains clean, dark, high-contrast utility UI with zero aurora background overlays.
2. **`src/app/globals.css` (`.pcard-glow`, `.manifesto-*` keyframes):** Keep product card chromatic hover glow (`ADR-0006`) and compositor scroll animations (`ADR-0023`) untouched.
3. **`src/lib/formatters.ts` (`getProductThemeColor`) & `src/lib/highlight-data.ts`:** Per-product olfactive hover colors and `ProductHighlightShowcase` chapters must keep their signature fragrance palettes.
4. **`src/app/layout.tsx`:** Do NOT inject `.storefront-aurora` onto `<body>`, because `layout.tsx` wraps `/admin/*` as well as public routes.
5. **`src/types/index.ts` & `supabase/`:** Purely visual/CSS feature — zero domain schema or SQL changes.

---

## 3. Exact Change Instructions (Steps 1–3)

### Step 1: Add Brand Tokens & Radial Aurora Utilities in `src/app/globals.css`

**Current `src/app/globals.css` (lines 18–41):**
```css
  --f-citrus: #E0B232;
  --f-green: #86B46C;
  --f-spice: #DE7E52;
  --f-floral: #E08AA6;
  --f-woody: #B08A66;
  --f-sweet: #BE90C3;

  --l-top: #D3CCFF;
  --l-heart: #9A74E0;
  --l-base: #5A45E6;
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
}
```

**Change in `:root` & `[data-theme="dark"]` (`src/app/globals.css`):**
Add brand spectrum and theme opacity tokens immediately after `--l-base` inside `:root`, and dark overrides inside `[data-theme="dark"]`:
```css
  --brand-vermilion: #F02400;
  --brand-ember: #F76031;
  --brand-coral: #FF9C5A;
  --aura-alpha-1: 6.5%;
  --aura-alpha-2: 5.5%;
  --aura-alpha-3: 4.5%;
```
And inside `[data-theme="dark"]`:
```css
  --aura-alpha-1: 16%;
  --aura-alpha-2: 14%;
  --aura-alpha-3: 11%;
```

**Current `src/app/globals.css` (end of file, lines 271–280):**
```css
@media (prefers-reduced-motion: reduce) {
  .manifesto-line-1,
  .manifesto-line-2,
  .manifesto-line-3,
  .manifesto-line-3-gold {
    animation: none !important;
    opacity: 1 !important;
    transform: none !important;
  }
}
```

**Append at end of `src/app/globals.css`:**
```css
/* Brand Logo Radial Aurora Storefront Backdrop (ADR-0033, zero filter:blur) */
.storefront-aurora {
  background-repeat: no-repeat;
  background-image:
    radial-gradient(
      clamp(340px, 50vw, 760px) clamp(260px, 36vh, 500px) at 10% 8%,
      color-mix(in oklab, var(--brand-vermilion) var(--aura-alpha-1), transparent) 0%,
      color-mix(in oklab, var(--brand-ember) calc(var(--aura-alpha-1) * 0.45), transparent) 38%,
      transparent 72%
    ),
    radial-gradient(
      clamp(320px, 46vw, 680px) clamp(280px, 40vh, 540px) at 88% 28%,
      color-mix(in oklab, var(--brand-coral) var(--aura-alpha-2), transparent) 0%,
      color-mix(in oklab, var(--brand-ember) calc(var(--aura-alpha-2) * 0.4), transparent) 42%,
      transparent 74%
    ),
    radial-gradient(
      clamp(360px, 52vw, 780px) clamp(260px, 38vh, 520px) at 20% 78%,
      color-mix(in oklab, var(--brand-ember) var(--aura-alpha-3), transparent) 0%,
      color-mix(in oklab, var(--brand-coral) calc(var(--aura-alpha-3) * 0.35), transparent) 40%,
      transparent 72%
    );
}

.storefront-aurora-noir {
  background-repeat: no-repeat;
  background-image:
    radial-gradient(
      clamp(340px, 50vw, 760px) clamp(260px, 36vh, 500px) at 10% 8%,
      color-mix(in oklab, var(--brand-vermilion) 16%, transparent) 0%,
      color-mix(in oklab, var(--brand-ember) 7%, transparent) 38%,
      transparent 72%
    ),
    radial-gradient(
      clamp(320px, 46vw, 680px) clamp(280px, 40vh, 540px) at 88% 28%,
      color-mix(in oklab, var(--brand-coral) 12%, transparent) 0%,
      transparent 74%
    ),
    radial-gradient(
      clamp(360px, 52vw, 780px) clamp(260px, 38vh, 520px) at 20% 78%,
      color-mix(in oklab, var(--brand-ember) 14%, transparent) 0%,
      transparent 72%
    );
}

@media (forced-colors: active) {
  .storefront-aurora,
  .storefront-aurora-noir {
    background-image: none;
  }
}
```

### Step 2: Attach Storefront Shell Classes on the 7 Public Routes

For each of the 6 dual-theme routes below, append `storefront-aurora` to the root container:
- `src/app/page.tsx` (line 19)
- `src/app/catalog/page.tsx` (line 19)
- `src/app/products/[slug]/page.tsx` (line 145)
- `src/app/journal/page.tsx` (line 24)
- `src/app/journal/[slug]/page.tsx` (line 51)
- `src/app/cart/page.tsx` (line 13)

**Current root wrapper in all 6 files:**
```tsx
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] transition-colors">
```

**Replace with:**
```tsx
    <div className="min-h-screen bg-[var(--bg)] storefront-aurora text-[var(--ink)] transition-colors">
```

For `src/app/bespoke/page.tsx` (line 23):
**Current:**
```tsx
    <div className="min-h-screen bg-neutral-950 text-neutral-100 selection:bg-amber-400 selection:text-black">
```

**Replace with:**
```tsx
    <div className="min-h-screen bg-neutral-950 storefront-aurora-noir text-neutral-100 selection:bg-amber-400 selection:text-black">
```

### Step 3: Harmonize Existing Localized Glows (3 Editorial Sections)

#### 3A. `src/components/home/BrandManifesto.tsx` (lines 102–109)
**Current:**
```tsx
      <div
        ref={glowRef}
        className="manifesto-glow pointer-events-none absolute -inset-x-1/4 -top-1/4 h-[150%]"
        style={{
          background: 'radial-gradient(ellipse 55% 55% at 50% 45%, color-mix(in srgb, var(--accent) 20%, transparent) 0%, transparent 70%)',
        }}
        aria-hidden="true"
      />
```

**Replace with:**
```tsx
      <div
        ref={glowRef}
        className="manifesto-glow pointer-events-none absolute -inset-x-1/4 -top-1/4 h-[150%]"
        style={{
          background:
            'radial-gradient(ellipse 55% 55% at 50% 45%, color-mix(in oklab, var(--brand-vermilion) 16%, transparent) 0%, color-mix(in oklab, var(--brand-ember) 8%, transparent) 42%, transparent 70%)',
        }}
        aria-hidden="true"
      />
```

#### 3B. `src/app/bespoke/page.tsx` (lines 30–37)
**Current:**
```tsx
          <div
            className="pointer-events-none absolute inset-0 opacity-40"
            style={{
              background:
                'radial-gradient(ellipse 70% 60% at 50% 20%, rgba(251,191,36,0.12) 0%, transparent 70%)',
            }}
            aria-hidden="true"
          />
```

**Replace with:**
```tsx
          <div
            className="pointer-events-none absolute inset-0 opacity-50"
            style={{
              background:
                'radial-gradient(ellipse 70% 60% at 50% 20%, color-mix(in oklab, var(--brand-vermilion) 14%, transparent) 0%, color-mix(in oklab, var(--brand-coral) 6%, transparent) 45%, transparent 70%)',
            }}
            aria-hidden="true"
          />
```

#### 3C. `src/components/home/EditorialTeasers.tsx` (line 57)
**Current:**
```tsx
          {/* Bespoke */}
          <div className="flex flex-col justify-between gap-10 bg-[var(--accent)]/[0.04] py-10 lg:py-14 lg:pl-12">
```

**Replace with:**
```tsx
          {/* Bespoke */}
          <div
            className="flex flex-col justify-between gap-10 py-10 lg:py-14 lg:pl-12"
            style={{
              background:
                'radial-gradient(ellipse 85% 75% at 88% 18%, color-mix(in oklab, var(--brand-ember) 7%, transparent), transparent 72%)',
            }}
          >
```

---

## 4. Numbered Execution Order

1. Edit `src/app/globals.css`: add `--brand-vermilion`, `--brand-ember`, `--brand-coral`, `--aura-alpha-1..3` in `:root` & `[data-theme="dark"]`, then append `.storefront-aurora`, `.storefront-aurora-noir`, and `@media (forced-colors: active)`.
2. Edit `src/app/page.tsx`, `src/app/catalog/page.tsx`, `src/app/products/[slug]/page.tsx`, `src/app/journal/page.tsx`, `src/app/journal/[slug]/page.tsx`, `src/app/cart/page.tsx`: append `storefront-aurora` on each root `min-h-screen` container.
3. Edit `src/app/bespoke/page.tsx`: append `storefront-aurora-noir` on root container and update the top hero `radial-gradient`.
4. Edit `src/components/home/BrandManifesto.tsx`: update `glowRef` radial gradient to brand vermilion/ember stops.
5. Edit `src/components/home/EditorialTeasers.tsx`: swap `bg-[var(--accent)]/[0.04]` for warm brand ember radial tint.
6. Run full verification gates: `npm run drift:check && npm test && npm run build:check`.
7. Update `docs/SESSION_STATE.md` and `CHANGELOG.md`.

---

## 5. Acceptance Criteria Checklist

- [ ] Brand palette variables (`#F02400`, `#F76031`, `#FF9C5A`) and adaptive `--aura-alpha-1..3` defined in `src/app/globals.css` with zero `filter: blur()` added to backdrops.
- [ ] All 7 public storefront routes display balanced multi-stop radial aurora behind content in both Light Mode (subtle coral/ember whisper, `<= 6.5%` peak opacity) and Dark Mode (richer atmospheric ember).
- [ ] Localized glows on `BrandManifesto.tsx`, `/bespoke` hero, and `EditorialTeasers.tsx` harmonise seamlessly with the logo aurora while retaining `--accent` UI controls and `.pcard-glow`.
- [ ] `/admin/*` pages remain untouched and unstyled by `.storefront-aurora*`.
- [ ] All verification gates pass cleanly after final edit:
  - `npm run drift:check` (`✅ No drift detected`)
  - `npm test` (`fail 0`)
  - `npm run build:check` (`tsc --noEmit && next build`, `0` errors)

