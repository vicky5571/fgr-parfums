# Implementation Plan: Bespoke Vessel Separate Label & Subtitle Editing via Rename Modal

**Date:** 2026-11-28  
**Status:** Complete  
**Spec:** [2026-11-28-bespoke-vessel-rename-modal-design.md](../specs/2026-11-28-bespoke-vessel-rename-modal-design.md)  
**Refs:** ADR-0039 (Extends ADR-0029)

---

## 1. File Manifest & Complexity Budget (< 250 LOC Guard)

| File Path | Action | Verified LOC | Responsibility |
| :--- | :--- | :--- | :--- |
| `src/types/bespoke-vessels.ts` | Modify | 20 LOC | Add optional `label?: string` and `subtitle?: string` to `BespokeVesselUpdateInput` |
| `src/lib/bespoke-vessel-utils.ts` | Modify | 93 LOC | Add `formatVesselDisplayName()` and trim/length checks for optional `label`/`subtitle` in `normalizeVesselInput()` |
| `src/lib/bespoke-vessels.ts` | Modify | 129 LOC | Re-export `formatVesselDisplayName` and persist updated `label`/`subtitle` in Supabase & memory store |
| `src/lib/whatsapp.ts` | Modify | 178 LOC | Append optional `vesselDisplayName?: string` parameter to bespoke order text & URL helpers |
| `src/components/bespoke/ReviewStep.tsx` | Modify | 233 LOC | Replace hardcoded `"Bejana {vesselSize}ml Standard"` with optional `vesselDisplayName` prop |
| `src/components/bespoke/BespokeCoordinator.tsx` | Modify | 209 LOC | Derive `selectedVesselDisplayName` and pass into `ReviewStep` & `generateBespokeOrderUrl` |
| `src/components/admin/vessels/VesselRenameModal.tsx` | Create | 179 LOC | Portaled modal dialog with `Label Ukuran` & `Nama / Subjudul`, live preview, validation, & save CTA |
| `src/components/admin/vessels/BespokeVesselManager.tsx` | Modify | 228 LOC | Add inline SVG pencil button beside each vessel heading and wire `VesselRenameModal` |
| `tests/bespoke-vessels.test.ts`, `tests/bespoke.test.ts` | Modify | 170 / 325 LOC | Test `normalizeVesselInput` naming rules, persistence/preservation, and WhatsApp custom vessel label |
| `CHANGELOG.md`, `docs/SESSION_STATE.md`, Spec & Plan | Modify | — | Sync status and verification outcomes |

---

## 2. Dependency-Ordered Engineering Phases

### Phase 1: SSOT Types, Validation & Vessel Persistence
- [x] **1.1 Extend `BespokeVesselUpdateInput` (`src/types/bespoke-vessels.ts`):**
  - Add `label?: string;` and `subtitle?: string;`.
- [x] **1.2 Pure Formatter & Validator (`src/lib/bespoke-vessel-utils.ts`):**
  - Export `formatVesselDisplayName()`.
  - Extend `normalizeVesselInput()` to trim and validate `label` (1–30 chars) and `subtitle` (1–60 chars) when supplied.
- [x] **1.3 Persistence (`src/lib/bespoke-vessels.ts`):**
  - Update `updateBespokeVesselInDatabase()` to save normalized `label` & `subtitle` (keeping existing strings when omitted).
  - **Verification Gate 1:** Included in full `npm test` (`85/85` pass, `0` fail).

### Phase 2: Storefront `/bespoke` Stage 4 & WhatsApp Summary Sync
- [x] **2.1 Extend `src/lib/whatsapp.ts` (`generateBespokeOrderText`, `generateBespokeOrderUrl`):**
  - Append optional trailing `vesselDisplayName?: string` defaulting cleanly to `${formula.vesselSize}ml`.
- [x] **2.2 Connect Coordinator & Stage 4 (`BespokeCoordinator.tsx`, `ReviewStep.tsx`):**
  - Pass derived `selectedVesselDisplayName` into `ReviewStep` and WhatsApp order URL generator while maintaining `< 250 LOC` per file.

### Phase 3: Admin Pencil Action & Pop-Up Rename Modal
- [x] **3.1 Create `src/components/admin/vessels/VesselRenameModal.tsx`:**
  - Dialog portaled to `document.body` using Light/Dark semantic tokens, `Escape` / outside click dismissal, two inputs (`Label Ukuran`, `Nama / Subjudul`), live preview, and immediate `updateBespokeVesselAction` persistence.
- [x] **3.2 Wire Pencil Button in `src/components/admin/vessels/BespokeVesselManager.tsx`:**
  - Place compact accessible pencil SVG icon beside `{vessel.label} {vessel.subtitle}`, staying strictly `< 250 LOC` (`228` LOC).
  - **Verification Gate 3:** `npm run drift:check` passes (`0` files `> 250 LOC`, zero emojis).

### Phase 4: Test Coverage, Triple Verification Gates & Docs Sync
- [x] **4.1 Add Unit Tests (`tests/bespoke-vessels.test.ts`, `tests/bespoke.test.ts`):**
  - Validate valid/blank/oversized `label`/`subtitle` normalization, name preservation during price/readiness toggles, offline DB save/reset, and custom vessel label in `generateBespokeOrderText`.
- [x] **4.2 Run Full Verification Gates & Sync Documentation:**
  - Execute `npm run drift:check && npm test && npm run build:check`.
  - Mark Spec `Implemented`, Plan `Complete`, and update `CHANGELOG.md` + `docs/SESSION_STATE.md`.

---

## 3. Risks & Mitigations

| Risk | Mitigation |
| :--- | :--- |
| Exceeding `250 LOC` ceiling on `BespokeVesselManager.tsx` (`225` LOC) or `ReviewStep.tsx` (`231` LOC) | Isolate modal dialog cleanly into `VesselRenameModal.tsx` and keep `ReviewStep`/`BespokeVesselManager` additions minimal; verify with `npm run drift:check`. |
| Unsaved draft prices overwritten during modal rename | Modal calls `updateBespokeVesselAction` using `vessel.priceEdp`/`vessel.priceExtrait` (last persisted prices) instead of unsaved `draftPrices` state. |
| Breaking existing callers of `updateBespokeVesselInDatabase` or `generateBespokeOrderText` | All new input fields/parameters (`label?`, `subtitle?`, `vesselDisplayName?`) are optional with full fallback behavior. |
