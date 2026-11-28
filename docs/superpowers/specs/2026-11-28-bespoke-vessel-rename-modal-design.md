# Technical Specification: Bespoke Vessel Separate Label & Subtitle Editing via Rename Modal

- **Status:** Implemented
- **Date:** 2026-11-28
- **Author:** Antigravity AI
- **Related ADR:** [ADR-0039: Bespoke Vessel Separate Label & Subtitle Editing via Rename Modal](../../adr/0039-bespoke-vessel-rename-modal-and-label-editing.md)
- **Extends:** [2026-11-25-bespoke-vessel-readiness-design.md](./2026-11-25-bespoke-vessel-readiness-design.md) (`ADR-0029`)

---

## 1. Executive Summary

Enable store administrators on `/admin/vessels` to rename each curated bespoke glass flacon (`30ml Travel Flacon`, `50ml Standard Atelier`) via a pencil icon button and dedicated modal dialog (`VesselRenameModal.tsx`), keeping both UI display names and persistent `public.bespoke_vessels` (`label`, `subtitle`) columns synchronized across admin and `/bespoke`:

1. **SSOT & Validator Extension (`src/types/bespoke-vessels.ts`, `src/lib/bespoke-vessel-utils.ts`):** Extends `BespokeVesselUpdateInput` with optional `label?: string` and `subtitle?: string`; `normalizeVesselInput()` trims and validates both strings when present without breaking price-only or readiness-toggle updates when omitted.
2. **Persistence Sync (`src/lib/bespoke-vessels.ts`):** `updateBespokeVesselInDatabase()` persists normalized `label` and `subtitle` to Supabase (`public.bespoke_vessels`) and `memoryVesselStore`.
3. **Admin Pencil Action & Rename Modal (`src/components/admin/vessels/VesselRenameModal.tsx`, `BespokeVesselManager.tsx`):** Places an accessible SVG pencil icon button beside each vessel heading, opening a `document.body`-portaled dialog with separate **`Label`** (`maxLength={30}`) and **`Subjudul / Varian`** (`maxLength={60}`) fields and live preview (`{label} {subtitle}`), strictly preserving `< 250 LOC` on `BespokeVesselManager.tsx`.
4. **Storefront Sync (`/bespoke` Stage 1 & 4 + WhatsApp):** Replaces hardcoded `"Bejana {formula.vesselSize}ml Standard"` in [ReviewStep.tsx](../../../src/components/bespoke/ReviewStep.tsx) and WhatsApp template format lines with the active vessel's configured display name (`{label} {subtitle}`).

---

## 2. Database & SSOT Contracts

### 2.1 Database Schema (Unchanged `ADR-0029`)
Uses existing `public.bespoke_vessels` columns from [20261125000002_create_bespoke_vessels.sql](../../../supabase/migrations/20261125000002_create_bespoke_vessels.sql):
- `size_ml SMALLINT PRIMARY KEY CHECK (size_ml IN (30, 50))`
- `label TEXT NOT NULL` (default `'30ml'` / `'50ml'`)
- `subtitle TEXT NOT NULL` (default `'Travel Flacon'` / `'Standard Atelier'`)

### 2.2 TypeScript SSOT (`src/types/bespoke-vessels.ts`)
```typescript
export interface BespokeVesselUpdateInput {
  sizeMl: BespokeVesselSize;
  isAvailable: boolean;
  priceEdp: number;
  priceExtrait: number;
  label?: string;
  subtitle?: string;
}
```

### 2.3 Pure Logic & Validation (`src/lib/bespoke-vessel-utils.ts`)
```typescript
export function formatVesselDisplayName(
  vessel: Pick<BespokeVesselConfig, 'label' | 'subtitle'>
): string
```
- Returns `${vessel.label.trim()} ${vessel.subtitle.trim()}`.

Updated `normalizeVesselInput(input: BespokeVesselUpdateInput)`:
- Retains strict checks for `sizeMl` (`30 | 50`) and non-negative integer `priceEdp` / `priceExtrait`.
- Validates optional naming fields independently:
  - If `input.label !== undefined`:
    - `label = input.label.trim()`
    - Reject empty (`label.length === 0`) or `label.length > 30` with `{ valid: false, error: 'Label ukuran bejana wajib diisi (maks. 30 karakter).' }`.
  - If `input.subtitle !== undefined`:
    - `subtitle = input.subtitle.trim()`
    - Reject empty (`subtitle.length === 0`) or `subtitle.length > 60` with `{ valid: false, error: 'Nama / subjudul bejana wajib diisi (maks. 60 karakter).' }`.
- Returns `{ valid: true, sizeMl, isAvailable, priceEdp, priceExtrait, label?, subtitle? }`.

### 2.4 Persistence (`src/lib/bespoke-vessels.ts`)
Inside `updateBespokeVesselInDatabase(input)`:
- Resolves `nextLabel = normalized.label ?? existing.label` and `nextSubtitle = normalized.subtitle ?? existing.subtitle`.
- Supabase branch persists `label: nextLabel`, `subtitle: nextSubtitle`.
- Memory branch persists `{ ...existing, label: nextLabel, subtitle: nextSubtitle, isAvailable, priceEdp, priceExtrait, updatedAt }`.
- `updateBespokeVesselAction()` (`src/actions/bespoke-vessels.ts`) continues calling `revalidatePath('/admin/vessels')` and `revalidatePath('/bespoke')`.

---

## 3. UI & Storefront Contracts

### 3.1 Pencil Action in `BespokeVesselManager.tsx`
- Card heading (`lines 124–126`) places a clean SVG pencil `<button type="button">` inline beside `{vessel.label} {vessel.subtitle}`:
  - `onClick={() => setRenamingVessel(vessel)}`
  - `disabled={isPending}`
  - `aria-label={\`Ubah nama bejana \${vessel.sizeMl}ml\`}`
  - `title="Ubah nama bejana"`
  - Visual tokens: `rounded-md p-1.5 text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--gold)] transition-colors cursor-pointer`.
- Tracks `renamingVessel: BespokeVesselConfig | null` state cleanly and mounts `<VesselRenameModal />` keeping `BespokeVesselManager.tsx` `<= 242` LOC (`< 250` LOC invariant).

### 3.2 New Dialog Component (`src/components/admin/vessels/VesselRenameModal.tsx`)
- Rendered via `createPortal(..., document.body)` when `vessel !== null` (matching `FragranceNoteModal.tsx` Light/Dark theme contract):
  - Scrim: `fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm`
  - Panel: `w-full max-w-md rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 text-[var(--ink)] [box-shadow:var(--panel-shadow)]`
- Header: Title `Ubah Nama Bejana ({vessel.sizeMl}ml)`, subtitle/badge showing bottle capacity stays `{vessel.sizeMl}ml` for SVG sizing clarity, plus Close button (`aria-label="Tutup modal"`).
- Form fields:
  1. `Label Ukuran *` (`id="vessel-label"`, `required`, `maxLength={30}`, initialized from `vessel.label`)
  2. `Nama / Subjudul Bejana *` (`id="vessel-subtitle"`, `required`, `maxLength={60}`, initialized from `vessel.subtitle`)
  3. Live preview strip: `Pratinjau Tampilan: {label.trim() || '...'} {subtitle.trim() || '...'}`
- Behavior & Guards:
  - Closes on `Escape` key or clicking outside panel (`onMouseDown` backdrop check when not `isSaving`).
  - On submit, validates non-empty trimmed values inline first (showing error banner `--danger-*` inside modal), then calls `updateBespokeVesselAction({ sizeMl: vessel.sizeMl, isAvailable: vessel.isAvailable, priceEdp: vessel.priceEdp, priceExtrait: vessel.priceExtrait, label, subtitle })` — strictly using saved `vessel` status & prices rather than unsaved draft price inputs.
  - On success: invokes `onSuccess(res.data)` (which updates `vessels` and sets `savedSize` + `router.refresh()`) and closes modal cleanly.

### 3.3 `/bespoke` & WhatsApp Consistency
- **Stage 1 ([VesselStep.tsx](../../../src/components/bespoke/VesselStep.tsx)):** Continues rendering `{vessel.label} {vessel.subtitle}` dynamically from `vessels` prop.
- **Stage 4 ([ReviewStep.tsx](../../../src/components/bespoke/ReviewStep.tsx)) & [BespokeCoordinator.tsx](../../../src/components/bespoke/BespokeCoordinator.tsx):**
  - Derive `selectedVesselName` inside `BespokeCoordinator` from `vessels.find((v) => v.sizeMl === state.formula.vesselSize)` via `formatVesselDisplayName`, falling back cleanly to `\`Bejana \${state.formula.vesselSize}ml\``.
  - Pass optional `vesselDisplayName?: string` into `ReviewStep` (replacing hardcoded `"Bejana {formula.vesselSize}ml Standard"` at line 135 cleanly).
- **WhatsApp Template (`src/lib/whatsapp.ts`):**
  - Append optional trailing `vesselDisplayName?: string` parameter to `generateBespokeOrderText` and `generateBespokeOrderUrl`:
    - Format line renders `vesselDisplayName?.trim() || `${formula.vesselSize}ml``.
    - Preserves `100%` backward compatibility with existing tests when omitted.

---

## 4. Failure & Recovery Modes

| Failure / Edge Case | System Behavior |
| :--- | :--- |
| Operator leaves `Label` or `Subjudul` blank or whitespace | `VesselRenameModal` blocks submit with inline Indonesian error banner; `normalizeVesselInput` also enforces on server/store layer. |
| Operator opens modal, edits text, then clicks `"Batal"` or presses `Escape` | Discards local modal draft cleanly; card heading and prices remain unchanged. |
| Operator has unsaved numbers typed in price inputs while renaming via modal | Modal sends persisted `vessel.priceEdp` / `vessel.priceExtrait`, keeping `draftPrices` intact in card inputs without accidental partial price commits. |
| Server Action error / network failure | Modal keeps user's typed `label` / `subtitle`, stays open, and displays `res.error` in `--danger-*` alert box. |

---

## 5. Non-Goals

- Adding or deleting bespoke bottle volumes outside `30ml` / `50ml`.
- Modifying `VESSEL_DESCRIPTIONS` paragraphs in `VesselStep.tsx` or glass geometry SVG inside `LiveBottleMockup.tsx`.
- Adding database migrations (`bespoke_vessels.label` & `subtitle` already exist).

---

## 6. Acceptance Criteria Checklist

- [ ] Pencil SVG button renders beside both `30ml Travel Flacon` and `50ml Standard Atelier` headings on `/admin/vessels` *(implemented in `BespokeVesselManager.tsx`; awaiting visual browser check)*.
- [ ] Clicking pencil opens modal dialog (`VesselRenameModal`) pre-filled with separated `Label` and `Subtitle` inputs plus live heading preview *(implemented in `VesselRenameModal.tsx`; awaiting interactive browser click QA)*.
- [x] Persistence & `/bespoke` Stage 4 + WhatsApp sync: `updateBespokeVesselInDatabase()`, `formatVesselDisplayName()`, `BespokeCoordinator.tsx`, `ReviewStep.tsx`, and `generateBespokeOrderText()`/`Url()` propagate renamed vessel names with fallback safety (verified by unit tests).
- [x] Updating Ready/Out-of-Stock toggle or prices via `"Simpan Harga"` preserves custom renamed `label` and `subtitle` (verified by unit tests in `tests/bespoke-vessels.test.ts`).
- [x] Every source file stays strictly `< 250 LOC` with zero emojis, and `npm run drift:check`, `npm test` (`85/85`), and `npm run build:check` (`40/40` routes) pass cleanly.
