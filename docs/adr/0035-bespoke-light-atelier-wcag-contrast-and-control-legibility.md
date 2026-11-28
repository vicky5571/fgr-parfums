# ADR-0035: Bespoke Light Atelier WCAG Contrast & Interactive Control Legibility

- **Status:** Accepted
- **Date:** 2026-11-28
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0003, ADR-0012, ADR-0025, ADR-0027, ADR-0029, ADR-0033, ADR-0034

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. Context & Business Problem

Following implementation of `ADR-0034` (`e74ed39`), `/bespoke` was converted onto the Light Atelier semantic token system (`--bg: #FAF8F5`, `--surface: #F2EFE9`, `--ink: #141210`, `--muted: #5C5954`, `--line: #E2DACF`, `--gold: #9A5B13`, `--gold-strong: #783F04`, `--gold-soft: rgba(154, 91, 19, 0.10)`). However, empirical WCAG contrast auditing of `/bespoke` and live visual inspection surfaced five contrast gaps plus one operational verification hazard:

1. **Stacked & Nested `--gold-soft` Text Below WCAG AA (`< 4.5:1`):** Because `--gold` (`#9A5B13`) achieves `5.11:1` against `#FAF8F5` and `4.72:1` against `#F2EFE9`, placing `text-[var(--gold)]` inside translucent `bg-[var(--gold-soft)]` cards or chips drops luminance contrast to **`4.46:1`** on `--bg`, **`4.15:1`** over `--surface/95` (`VesselStep.tsx` selected card price/concentration, `HarmonizationStep.tsx` selected preset ratio & total ratio pill, `PyramidStep.tsx` selected tier count badge, `ReviewStep.tsx` selected packaging surcharge & cold-maceration header), and **`3.94:1`** when double-nested (`PyramidNoteCard.tsx` `+50rb` fee chip inside a selected note card).
2. **Locked Stepper Labels Fail AA (`2.44:1`):** [BespokeStepperHeader.tsx](../../src/components/bespoke/BespokeStepperHeader.tsx) applies `text-[var(--muted)]/55` to locked `9px` numbers and `11px` uppercase labels, yielding **`2.44:1`** on `#FAF8F5`.
3. **Interactive Control Boundaries Below WCAG 1.4.11 (`< 3.0:1`):** [HarmonizationStep.tsx](../../src/components/bespoke/HarmonizationStep.tsx) range slider tracks use `h-1.5 bg-[var(--line)]` (`#E2DACF`, **`1.31:1`** vs `#FAF8F5`, **`1.21:1`** vs `--surface/95`), and [RecipientDetailsForm.tsx](../../src/components/common/RecipientDetailsForm.tsx) uses `border-[var(--line)]` (`1.31:1`) alongside `placeholder:text-[var(--muted)]/50` (**`2.21:1`**), obscuring address format examples needed by WhatsApp CS.
4. **Out-of-Stock Card Dimming & Heavy Paper Shadows:** [VesselStep.tsx](../../src/components/bespoke/VesselStep.tsx) dims disabled `"Sedang Habis"` cards with whole-element `opacity-55`, washing out availability messaging on ivory, while [BespokeCoordinator.tsx](../../src/components/bespoke/BespokeCoordinator.tsx) retains heavy black-alpha `shadow-xl`/`shadow-lg` suited to Dark Noir rather than warm Light Atelier paper.
5. **Dev Bundle Skew Operational Trap:** Evaluating `/bespoke` immediately after multi-file `ADR-0034` edits without a hard refresh exposed a split `.next/dev` bundle (new Light hero SSR HTML/CSS rendered over older `bg-neutral-950/60` client chunks), temporarily producing illegible dark-on-light overlays.

---

## 2. Options Considered

### Option 1: Additive Control-Contrast Tokens (`--control-line`, `--panel-shadow`) + `--gold-strong` Semantic Binding (Chosen)
- Keep existing `--line` (`#E2DACF` Light / `#2A2A2C` Dark) strictly intact for quiet 1px editorial layout hairlines across `/`, `/catalog`, `/journal`, and `/bespoke` (`ADR-0003`, `ADR-0012`).
- Introduce theme-scoped additive tokens in `src/app/globals.css`:
  - `--control-line`: `#8F877C` Light (`3.34:1` on `#FAF8F5`, `3.09:1` on `--surface/95`) / `#63636B` Dark (`3.53:1` on `#000000`, `3.17:1` on `#111113`), meeting WCAG 1.4.11 (`>= 3.0:1`) for range slider rails and unfocused text input borders.
  - `--panel-shadow`: calibrated subtle warm shadow on Light paper vs deep carbon shadow in Dark Noir (`[box-shadow:var(--panel-shadow)]` replacing heavy Tailwind `shadow-xl`/`shadow-lg` on bespoke coordinator cards).
- Bind text over `--gold-soft` surfaces/chips/badges cleanly to existing `var(--gold-strong)` (`#783F04` Light: `6.89:1` on `--bg`, `6.41:1` on `--surface/95`, `6.08:1` nested; `#FCD34D` Dark: `12.35:1` / `7.92:1`), restore locked stepper label opacity (`text-[var(--muted)]`), lift `RecipientDetailsForm` placeholders to `placeholder:text-[var(--muted)]` (`6.58:1` Light / `7.47:1` Dark on `--surface`), and replace whole-button `opacity-55` out-of-stock dimming in `VesselStep.tsx` with a muted `--surface` state and full-contrast `"Sedang Habis"` pill.

### Option 2: Global `--line` Darkening + Direct Token Adjustments
- Darken `--line` globally inside `:root` (`#E2DACF` $\rightarrow$ `#8F877C`) and `[data-theme="dark"]` (`#2A2A2C` $\rightarrow$ `#63636B`) so every border and slider rail meets `>= 3.0:1` with zero new tokens.
- Keeps token vocabulary smallest, but turns every delicate editorial divider, card frame, and `ProductCard` / `EditorialTeasers` rule heavy across the whole storefront, breaking `ADR-0005`, `ADR-0011`, and `ADR-0012` visual restraint.

### Option 3: Local Tailwind Opacity Modifiers Inside `/bespoke` (`globals.css` Frozen)
- Leave `src/app/globals.css` untouched and adjust contrast per component using Tailwind opacity syntax (`border-[var(--muted)]/55`, `bg-[var(--muted)]/60`, `text-[var(--gold-strong)]`).
- Avoids modifying shared stylesheets, but opacity-blended borders produce inconsistent luminance across ivory `#FAF8F5` vs `#000000` dark canvases, duplicate slider rail utilities across 3 inputs, and add class bloat near the strict `250` LOC cap (`PyramidStep.tsx` at `236`, `ReviewStep.tsx` at `231`).

---

## 3. Deep Trade-Off Matrix

| Evaluation Dimension | Option 1: Additive Control Tokens + `--gold-strong` (Chosen) | Option 2: Global `--line` Darkening | Option 3: Local Opacity Overrides |
| :--- | :--- | :--- | :--- |
| **Business & Operational Continuity** | **High** — Zero DB/schema impact; editorial storefront hairlines untouched; isolated 1:1 token edits easy to roll back | Medium — Visibly alters subtle framing across unrelated storefront routes | High — Isolated strictly inside `/bespoke` & form components |
| **Engineering Cost & `< 250 LOC` Budget** | **Low** — 2 CSS variables + clean 1:1 token replacements keep `PyramidStep` (`236`) & `ReviewStep` (`231`) safely `< 250 LOC` | **Lowest** — Fewer file diffs | Moderate — Longer utility strings & duplicated track modifiers |
| **Data Integrity & Dual-Theme WCAG Parity** | **Optimal** — Guarantees `>= 4.5:1` on text/gold badges (`6.08:1`–`6.89:1`) & `>= 3.0:1` on controls (`3.09:1`–`3.53:1`) in both Light & Dark modes | Breaks delicate hairline aesthetic across Light Atelier storefront | Asymmetric Light/Dark luminance degradation under alpha blending |

---

## 4. Decision & Architectural Contracts

We adopt **Option 1: Additive Control-Contrast Tokens (`--control-line`, `--panel-shadow`) + `--gold-strong` Semantic Binding**.

1. **Interactive Control & Panel Tokens (`src/app/globals.css`):**
   - Declare `--control-line: #8F877C;` (`:root`) and `--control-line: #63636B;` (`[data-theme="dark"]`) exclusively for interactive control boundaries (form input borders and slider tracks), leaving `--line` (`#E2DACF` / `#2A2A2C`) untouched for editorial layout rules.
   - Declare `--panel-shadow` in `:root` (subtle warm paper depth) and `[data-theme="dark"]` (deep carbon shadow) consumed cleanly via `[box-shadow:var(--panel-shadow)]`.
2. **`--gold-strong` Over `--gold-soft` & Locked Stepper Contrast (`src/components/bespoke/*`):**
   - Any text rendered inside `bg-[var(--gold-soft)]` badges, selected option metadata (`VesselStep.tsx`, `PyramidStep.tsx`, `PyramidNoteCard.tsx`, `HarmonizationStep.tsx`, `ReviewStep.tsx`), or alerts MUST bind `text-[var(--gold-strong)]` rather than `text-[var(--gold)]`, ensuring `>= 6.08:1` contrast even when nested.
   - `BespokeStepperHeader.tsx` drops `/55` (`2.44:1`) on inactive step numbers/labels in favor of `text-[var(--muted)]` (`6.58:1` Light / `8.32:1` Dark).
   - `VesselStep.tsx` removes card-wide `opacity-55` on `"Sedang Habis"` disabled vessels so status labels remain full-contrast while keeping visual disabled cues (`cursor-not-allowed`, muted card surface).
3. **Uniform Form Input & Range Track Contrast (`RecipientDetailsForm.tsx`, `HarmonizationStep.tsx`):**
   - `HarmonizationStep.tsx` binds slider tracks to `bg-[var(--control-line)]`.
   - `RecipientDetailsForm.tsx` applies `border-[var(--control-line)]` (unfocused) and `placeholder:text-[var(--muted)]` cleanly across **both** `'atelier'` (`/cart`, `DirectOrderModal`) and `'bespoke'` (`/bespoke`) variants so all checkout address inputs satisfy WCAG 1.4.3 and 1.4.11 equally.
4. **Clean Dev Build Verification Protocol:**
   - Operational specs and handovers for multi-file styling shifts MUST mandate clearing stale dev bundles (hard reload / clean `.next` dev restart) prior to visual QA to eliminate split SSR/client chunk artifacts.

---

## 5. Consequences & Accepted Technical Debt

### Positive
- Raises every `/bespoke` text label, nested gold surcharge chip, locked step indicator, slider rail, and recipient placeholder cleanly into WCAG 2.1 AA compliance (`>= 4.5:1` text, `>= 3.0:1` UI boundaries) across Light Atelier and Dark Noir.
- Preserves delicate `#E2DACF` / `#2A2A2C` 1px hairlines across the public storefront (`ADR-0003`, `ADR-0005`, `ADR-0012`) and maintains `< 250 LOC` invariants (`PyramidStep` at `236` LOC, `ReviewStep` at `231` LOC).
- Unifies input contrast across `/cart`, `/products/[slug]`, and `/bespoke` checkout flows (`ADR-0027`).

### Accepted Negative Consequences / Technical Debt
- Developers must consciously choose `border-[var(--control-line)]` for form fields/sliders and `border-[var(--line)]` for editorial dividers rather than relying on a single border token.
- `--gold` (`#9A5B13`, `5.11:1` on `--bg`, `4.72:1` on `--surface`) remains acceptable for standard borders, headings, and eyebrows directly over `#FAF8F5` / `#F2EFE9`, whereas small text over tinted `--gold-soft` depends strictly on `--gold-strong` (`#783F04`).

