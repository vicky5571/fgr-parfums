# Execution Handover: Bespoke Light Atelier WCAG Contrast & Interactive Control Legibility

**Date:** 2026-11-28  
**Target:** Elevate `/bespoke` (and shared checkout inputs) to full WCAG 2.1 AA contrast (`>= 4.5:1` text/badges, `>= 3.0:1` interactive UI controls) across Light Atelier & Dark Noir  
**Spec:** `docs/superpowers/specs/2026-11-28-bespoke-light-atelier-wcag-contrast-design.md`  
**Plan:** `docs/superpowers/plans/2026-11-28-bespoke-light-atelier-wcag-contrast.md`  
**Refs:** ADR-0035

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. Exact File Paths & One-Line Purpose

| File Path | Action | Purpose |
| :--- | :--- | :--- |
| `src/app/globals.css` | Modify | Add `--control-line` (`#8F877C` Light / `#63636B` Dark) and `--panel-shadow` tokens to `:root` and `[data-theme="dark"]`. |
| `src/components/bespoke/BespokeStepperHeader.tsx` | Modify | Drop `/55` fade (`2.44:1`) on locked steps to `text-[var(--muted)]` (`6.58:1`) and use `--gold-strong` inside active step pill. |
| `src/components/bespoke/BespokeCoordinator.tsx` | Modify | Replace fixed dark-leaning `shadow-xl`/`shadow-lg` with theme-aware `[box-shadow:var(--panel-shadow)]`. |
| `src/components/bespoke/VesselStep.tsx` | Modify | Replace whole-card `opacity-55` out-of-stock dimming with readable `--surface/70` state; bind selected option metadata over `--gold-soft` to `--gold-strong`. |
| `src/components/bespoke/PyramidStep.tsx` | Modify | Change active tier count pill text inside `bg-[var(--gold-soft)]` from `--gold` to `--gold-strong`. |
| `src/components/bespoke/PyramidNoteCard.tsx` | Modify | Change fee badge text inside `bg-[var(--gold-soft)]` from `--gold` to `--gold-strong` (`6.08:1` nested contrast). |
| `src/components/bespoke/HarmonizationStep.tsx` | Modify | Use `--gold-strong` on selected preset ratio & `Total Rasio` badge; upgrade 3 range slider rails from `--line` to `--control-line`. |
| `src/components/bespoke/ReviewStep.tsx` | Modify | Use `--gold-strong` on selected Mahogany surcharge & Cold Maceration header inside `--gold-soft`. |
| `src/components/common/RecipientDetailsForm.tsx` | Modify | Upgrade unfocused border (`border-[var(--control-line)]`) and placeholder (`placeholder:text-[var(--muted)]`) on both `'atelier'` and `'bespoke'` variants. |

---

## 2. Explicit "Do Not Touch" List

1. **Global `--line` (`#E2DACF` / `#2A2A2C`) & `--gold` (`#9A5B13` / `#FBBF24`) values in `src/app/globals.css`:** Must remain unchanged so subtle editorial 1px borders across `/`, `/catalog`, `/journal`, and unselected cards stay intact (`ADR-0003`, `ADR-0012`).
2. **`src/components/bespoke/LiveBottleMockup.tsx` & `src/lib/bottle-geometry.ts`:** Obsidian vector flacon contrast against warm paper is already high; geometry & animation slots remain untouched (`ADR-0026`).
3. **`src/lib/bespoke.ts`, `src/lib/bespoke-reducer.ts`, `src/types/**`, `supabase/**`:** Zero domain logic, pricing, state machine, or schema mutations allowed.
4. **`src/app/bespoke/page.tsx`, `ApothecaryTicker.tsx`, `Header.tsx`, `BrandManifesto.tsx`, `HighlightControls.tsx`, `ProductCard.tsx`, `/admin/**`:** Outside scope; do not re-theme.

---

## 3. Exact Change Instructions — Phase 1: Control-Contrast Tokens & Frame Foundation

### Step 1A: Add `--control-line` and `--panel-shadow` (`src/app/globals.css`)

**Current (`src/app/globals.css`, lines 19–25):**
```css
  --gold: #9A5B13;
  --gold-strong: #783F04;
  --gold-ink: #FFFFFF;
  --gold-soft: rgba(154, 91, 19, 0.10);
  --gold-border: rgba(154, 91, 19, 0.40);
  --pcard-glow-opacity: 0.42;
```

**Replace with:**
```css
  --gold: #9A5B13;
  --gold-strong: #783F04;
  --gold-ink: #FFFFFF;
  --gold-soft: rgba(154, 91, 19, 0.10);
  --gold-border: rgba(154, 91, 19, 0.40);
  --control-line: #8F877C;
  --panel-shadow: 0 12px 32px -12px rgba(20, 18, 16, 0.08);
  --pcard-glow-opacity: 0.42;
```

**Current (`src/app/globals.css`, lines 57–63):**
```css
  --gold: #FBBF24;
  --gold-strong: #FCD34D;
  --gold-ink: #141210;
  --gold-soft: rgba(251, 191, 36, 0.12);
  --gold-border: rgba(251, 191, 36, 0.45);
  --pcard-glow-opacity: 0.95;
```

**Replace with:**
```css
  --gold: #FBBF24;
  --gold-strong: #FCD34D;
  --gold-ink: #141210;
  --gold-soft: rgba(251, 191, 36, 0.12);
  --gold-border: rgba(251, 191, 36, 0.45);
  --control-line: #63636B;
  --panel-shadow: 0 20px 44px -16px rgba(0, 0, 0, 0.65);
  --pcard-glow-opacity: 0.95;
```

### Step 1B: Remove `/55` Stepper Fade (`src/components/bespoke/BespokeStepperHeader.tsx`, lines 40–56)

**Current (`BespokeStepperHeader.tsx`, lines 40–56):**
```tsx
                  isActive
                    ? 'text-[var(--gold)] font-semibold'
                    : isCompleted
                    ? 'text-[var(--ink)]/80 hover:text-[var(--gold)]'
                    : 'text-[var(--muted)]/55'
                }`}
                aria-current={isActive ? 'step' : undefined}
              >
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full text-[9px] border transition-colors ${
                    isActive
                      ? 'border-[var(--gold)] bg-[var(--gold-soft)] text-[var(--gold)]'
                      : isCompleted
                      ? 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink)]'
                      : 'border-[var(--line)] bg-[var(--bg)] text-[var(--muted)]/55'
                  }`}
                >
```

**Replace with:**
```tsx
                  isActive
                    ? 'text-[var(--gold)] font-semibold'
                    : isCompleted
                    ? 'text-[var(--ink)]/85 hover:text-[var(--gold)]'
                    : 'text-[var(--muted)]'
                }`}
                aria-current={isActive ? 'step' : undefined}
              >
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full text-[9px] border transition-colors ${
                    isActive
                      ? 'border-[var(--gold)] bg-[var(--gold-soft)] text-[var(--gold-strong)]'
                      : isCompleted
                      ? 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink)]'
                      : 'border-[var(--line)] bg-[var(--bg)] text-[var(--muted)]'
                  }`}
                >
```

### Step 1C: Calibrate Panel Shadows (`src/components/bespoke/BespokeCoordinator.tsx`, lines 131 & 143)

**Current (`BespokeCoordinator.tsx`, line 131):**
```tsx
            <div className="sticky top-28 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/85 p-8 shadow-xl transition-colors">
```

**Replace with:**
```tsx
            <div className="sticky top-28 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/85 p-8 [box-shadow:var(--panel-shadow)] transition-colors">
```

**Current (`BespokeCoordinator.tsx`, line 143):**
```tsx
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)]/95 p-6 sm:p-8 shadow-lg transition-colors">
```

**Replace with:**
```tsx
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)]/95 p-6 sm:p-8 [box-shadow:var(--panel-shadow)] transition-colors">
```

---

## 4. Exact Change Instructions — Phase 2: Interactive Steps & Checkout Controls

### Step 2A: Fix Disabled Vessel Contrast & Selected `--gold-strong` (`src/components/bespoke/VesselStep.tsx`)

**Current (`VesselStep.tsx`, lines 77–98):**
```tsx
                className={`group rounded-lg border p-4 text-left transition-all ${
                  !vessel.isAvailable
                    ? 'border-[var(--line)] bg-[var(--bg)]/50 opacity-55 cursor-not-allowed'
                    : isSelected
                    ? 'border-[var(--gold)] bg-[var(--gold-soft)] cursor-pointer'
                    : 'border-[var(--line)] bg-[var(--bg)] hover:border-[var(--muted)]/60 cursor-pointer'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-serif text-lg text-[var(--ink)]">
                    {vessel.label} {vessel.subtitle}
                  </span>
                  {vessel.isAvailable ? (
                    <span className="font-mono text-xs text-[var(--gold)]">
                      {formatRupiah(price)}
                    </span>
                  ) : (
                    <span className="rounded-full border border-[var(--line)] bg-[var(--surface)] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                      Sedang Habis
                    </span>
                  )}
                </div>
```

**Replace with:**
```tsx
                className={`group rounded-lg border p-4 text-left transition-all ${
                  !vessel.isAvailable
                    ? 'border-[var(--line)] bg-[var(--surface)]/70 cursor-not-allowed'
                    : isSelected
                    ? 'border-[var(--gold)] bg-[var(--gold-soft)] cursor-pointer'
                    : 'border-[var(--line)] bg-[var(--bg)] hover:border-[var(--muted)]/60 cursor-pointer'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-serif text-lg ${vessel.isAvailable ? 'text-[var(--ink)]' : 'text-[var(--muted)]'}`}>
                    {vessel.label} {vessel.subtitle}
                  </span>
                  {vessel.isAvailable ? (
                    <span className={`font-mono text-xs ${isSelected ? 'text-[var(--gold-strong)] font-semibold' : 'text-[var(--gold)]'}`}>
                      {formatRupiah(price)}
                    </span>
                  ) : (
                    <span className="rounded-full border border-[var(--control-line)] bg-[var(--bg)] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                      Sedang Habis
                    </span>
                  )}
                </div>
```

**Current (`VesselStep.tsx`, lines 159–162):**
```tsx
            <div className="flex items-center justify-between">
              <span className="font-serif text-base text-[var(--ink)]">Extrait de Parfum</span>
              <span className="font-mono text-[11px] text-[var(--gold)] font-semibold">35% Konsentrasi</span>
            </div>
```

**Replace with:**
```tsx
            <div className="flex items-center justify-between">
              <span className="font-serif text-base text-[var(--ink)]">Extrait de Parfum</span>
              <span className={`font-mono text-[11px] font-semibold ${concentration === 'EXTRAIT_DE_PARFUM' ? 'text-[var(--gold-strong)]' : 'text-[var(--gold)]'}`}>35% Konsentrasi</span>
            </div>
```

### Step 2B: Harden Active Tier Badge (`src/components/bespoke/PyramidStep.tsx`, lines 155–158)

**Current (`PyramidStep.tsx`, lines 155–158):**
```tsx
              <span className={`ml-2 inline-flex min-w-[1.25rem] items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] ${
                count > 0 ? 'bg-[var(--gold-soft)] text-[var(--gold)]' : 'bg-[var(--bg)] border border-[var(--line)] text-[var(--muted)]'
              }`}>
                {count}
```

**Replace line 156 with (`1`-line swap preserving `236` LOC):**
```tsx
                count > 0 ? 'bg-[var(--gold-soft)] text-[var(--gold-strong)] font-semibold' : 'bg-[var(--bg)] border border-[var(--line)] text-[var(--muted)]'
```

### Step 2C: Harden Nested Note Surcharge Badge (`src/components/bespoke/PyramidNoteCard.tsx`, lines 44–48)

**Current (`PyramidNoteCard.tsx`, lines 44–48):**
```tsx
          {surcharge > 0 && (
            <span className="rounded bg-[var(--gold-soft)] px-1 py-0.5 font-mono text-[9px] text-[var(--gold)]">
              {feeLabel}
            </span>
          )}
```

**Replace with:**
```tsx
          {surcharge > 0 && (
            <span className="rounded bg-[var(--gold-soft)] px-1 py-0.5 font-mono text-[9px] font-semibold text-[var(--gold-strong)]">
              {feeLabel}
            </span>
          )}
```

### Step 2D: Harden Ratios, Presets & Slider Tracks (`src/components/bespoke/HarmonizationStep.tsx`)

**Current (`HarmonizationStep.tsx`, lines 83–85 & 100):**
```tsx
              <span className="mt-1 block font-mono text-[10px] text-[var(--gold)]">
                {preset.ratiosText}
              </span>
```
```tsx
          <span className="rounded bg-[var(--gold-soft)] px-2.5 py-1 font-mono text-[11px] text-[var(--gold)] border border-[var(--gold-border)]">
            Total Rasio: {sum}%
          </span>
```

**Replace with:**
```tsx
              <span className={`mt-1 block font-mono text-[10px] ${isSelected ? 'font-semibold text-[var(--gold-strong)]' : 'text-[var(--gold)]'}`}>
                {preset.ratiosText}
              </span>
```
```tsx
          <span className="rounded bg-[var(--gold-soft)] px-2.5 py-1 font-mono text-[11px] font-semibold text-[var(--gold-strong)] border border-[var(--gold-border)]">
            Total Rasio: {sum}%
          </span>
```

**Current (`HarmonizationStep.tsx`, lines 117, 133, 149 — all 3 `<input type="range">` sliders):**
```tsx
            className="w-full accent-[var(--gold)] h-1.5 bg-[var(--line)] rounded-lg cursor-pointer"
```

**Replace all 3 occurrences with:**
```tsx
            className="w-full accent-[var(--gold)] h-1.5 bg-[var(--control-line)] rounded-lg cursor-pointer"
```

### Step 2E: Harden Selected Packaging Surcharge & Maceration Box Header (`src/components/bespoke/ReviewStep.tsx`)

**Current (`ReviewStep.tsx`, lines 90–93):**
```tsx
            <div className="flex items-center justify-between">
              <span className="font-serif text-sm font-medium text-[var(--ink)]">Mahogany Wood Box</span>
              <span className="font-mono text-[10px] text-[var(--gold)] font-semibold">+Rp 75.000</span>
            </div>
```

**Replace line 92 with (`1`-line swap preserving `231` LOC):**
```tsx
              <span className={`font-mono text-[10px] font-semibold ${formula.boxPackaging === 'MAHOGANY_WOOD' ? 'text-[var(--gold-strong)]' : 'text-[var(--gold)]'}`}>+Rp 75.000</span>
```

**Current (`ReviewStep.tsx`, lines 173–179):**
```tsx
      {/* Maturation Notice */}
      <div className="rounded-lg border border-[var(--gold-border)] bg-[var(--gold-soft)] p-3.5 text-xs text-[var(--ink)]/80">
        <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--gold)] block mb-1">
          Waktu Maserasi Dingin: 3–7 Hari Kerja
        </span>
        Setiap botol diracik manual menggunakan teknik maserasi dingin (*cold aging*) agar molekul minyak alami berikatan sempurna sebelum penyerahan.
      </div>
```

**Replace line 175 with:**
```tsx
        <span className="font-mono text-[10px] uppercase tracking-wider font-semibold text-[var(--gold-strong)] block mb-1">
```

### Step 2F: Uniform Form Input Contrast Across Storefront Checkouts (`src/components/common/RecipientDetailsForm.tsx`, lines 16–35)

**Current (`RecipientDetailsForm.tsx`, lines 16–35):**
```tsx
const VARIANT_STYLES = {
  atelier: {
    label: 'font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]',
    required: 'text-[var(--accent)]',
    baseInput:
      'rounded-xl border bg-[var(--bg)] px-3.5 py-2.5 text-xs text-[var(--ink)] placeholder:text-[var(--muted)]/50 focus:outline-none transition-colors',
    validBorder: 'border-[var(--line)] focus:border-[var(--accent)]',
    invalidBorder: 'border-[var(--danger)] focus:border-[var(--danger)]',
    errorText: 'text-[11px] text-[var(--danger)]',
  },
  bespoke: {
    label: 'font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]',
    required: 'text-[var(--gold)]',
    baseInput:
      'rounded-lg border bg-[var(--bg)] px-3.5 py-2.5 text-xs text-[var(--ink)] placeholder:text-[var(--muted)]/50 focus:outline-none transition-colors',
    validBorder: 'border-[var(--line)] focus:border-[var(--gold)]',
    invalidBorder: 'border-[var(--danger)] focus:border-[var(--danger)]',
    errorText: 'text-[11px] text-[var(--danger)]',
  },
} as const;
```

**Replace with:**
```tsx
const VARIANT_STYLES = {
  atelier: {
    label: 'font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]',
    required: 'text-[var(--accent)]',
    baseInput:
      'rounded-xl border bg-[var(--bg)] px-3.5 py-2.5 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none transition-colors',
    validBorder: 'border-[var(--control-line)] focus:border-[var(--accent)]',
    invalidBorder: 'border-[var(--danger)] focus:border-[var(--danger)]',
    errorText: 'text-[11px] text-[var(--danger)]',
  },
  bespoke: {
    label: 'font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]',
    required: 'text-[var(--gold)]',
    baseInput:
      'rounded-lg border bg-[var(--bg)] px-3.5 py-2.5 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none transition-colors',
    validBorder: 'border-[var(--control-line)] focus:border-[var(--gold)]',
    invalidBorder: 'border-[var(--danger)] focus:border-[var(--danger)]',
    errorText: 'text-[11px] text-[var(--danger)]',
  },
} as const;
```

---

## 5. Numbered Execution Order

1. Edit `src/app/globals.css` (add `--control-line` & `--panel-shadow` inside `:root` and `[data-theme="dark"]`).
2. Edit `src/components/bespoke/BespokeStepperHeader.tsx` and `src/components/bespoke/BespokeCoordinator.tsx`, then run Gate 1: `npx tsc --noEmit`.
3. Edit `src/components/bespoke/VesselStep.tsx`, `src/components/bespoke/PyramidStep.tsx`, and `src/components/bespoke/PyramidNoteCard.tsx`.
4. Edit `src/components/bespoke/HarmonizationStep.tsx`, `src/components/bespoke/ReviewStep.tsx`, and `src/components/common/RecipientDetailsForm.tsx`, then run Gate 2: `npm run drift:check`.
5. Clear stale dev bundles and verify full pipeline: `rm -rf .next/dev && npm run drift:check && npm test && npm run build:check`.
6. Hard-refresh browser (`Cmd+Shift+R`) and visually inspect `/bespoke` (Steps 01–04 including disabled vessel & nested selected surcharge chip), `/cart`, and `/products/[slug]` (`DirectOrderModal`) in both Light Atelier (`data-theme="light"`) and Dark Noir (`data-theme="dark"`).
7. Mark Spec (`Status: Implemented`) & Plan (`Status: Complete`), and update `docs/SESSION_STATE.md` + `CHANGELOG.md`.

---

## 6. Acceptance Criteria Checklist

- [ ] `--control-line` and `--panel-shadow` declared in `:root` & `[data-theme="dark"]` (`src/app/globals.css`), with `--line` untouched.
- [ ] Locked steps in `BespokeStepperHeader.tsx` read `text-[var(--muted)]` (`>= 6.58:1`); active step badge uses `--gold-strong`.
- [ ] Disabled `"Sedang Habis"` card in `VesselStep.tsx` drops `opacity-55` while remaining clearly non-interactive (`>= 6.08:1`).
- [ ] All `--gold-soft`-backed badges, selected pricing/preset values, nested surcharge pills, and Cold Maceration header render `text-[var(--gold-strong)]` (`>= 6.08:1` Light, `>= 7.92:1` Dark).
- [ ] Slider tracks (`HarmonizationStep.tsx`) and both `'atelier'` / `'bespoke'` inputs (`RecipientDetailsForm.tsx`) render `border-[var(--control-line)]` / `bg-[var(--control-line)]` (`>= 3.09:1`) and `placeholder:text-[var(--muted)]` (`>= 6.58:1`).
- [ ] Clean dev reload visual check confirms zero split SSR/client chunk artifacts in Light & Dark modes.
- [ ] Verification gates pass after final edit:
  - `npm run drift:check` (`✅ No drift detected`, all files `< 250 LOC`, zero emojis)
  - `npm test` (`fail 0`)
  - `npm run build:check` (`tsc --noEmit && next build`, `0` errors)

