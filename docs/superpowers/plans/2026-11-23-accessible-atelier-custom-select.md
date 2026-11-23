# Implementation Plan: Accessible Atelier Custom Select Dropdown Component

- **Status:** Complete
- **Date:** 2026-11-23
- **Author:** Antigravity AI
- **Related ADR:** [ADR-0022: Zero-Dependency Accessible Atelier Custom Select Dropdown Component](../../adr/0022-accessible-atelier-custom-select-dropdown-component.md)
- **Related Spec:** [Accessible Atelier Custom Select Technical Specification](../specs/2026-11-23-accessible-atelier-custom-select-design.md)

---

## 1. Overview & File Manifest

This plan details the phased execution sequence for replacing native HTML `<select>` elements with an atomic, accessible, zero-dependency custom dropdown component (`src/components/ui/Select.tsx`).

### File Manifest & LOC Budget
| File Path | Action | Role | Estimated LOC | Actual LOC | Invariant Limit |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `src/components/ui/Select.tsx` | Create | Atomic custom select component (WAI-ARIA listbox) | ~140 LOC | 193 LOC | < 250 LOC |
| `src/components/admin/form/BasicInfoFields.tsx` | Modify | Replaces native select with `<Select>` for Gender Category | ~205 LOC | 216 LOC | < 250 LOC |
| `src/components/admin/journal/JournalBasicInfoFields.tsx` | Modify | Replaces native select with `<Select>` for Journal Category | ~130 LOC | 143 LOC | < 250 LOC |
| `src/components/admin/form/VariantManagerTable.tsx` | Modify | Replaces native select with `<Select>` for Variant Availability | ~160 LOC | 161 LOC | < 250 LOC |
| `src/components/admin/notes/FragranceNoteModal.tsx` | Modify | Replaces native select with `<Select>` for Olfactory Family | ~155 LOC | 155 LOC | < 250 LOC |

---

## 2. Phase 1: Component Scaffolding (`src/components/ui/Select.tsx`)

- [x] **Task 1.1:** Scaffold atomic `src/components/ui/Select.tsx` with `'use client'`.
- [x] **Task 1.2:** Implement `SelectProps` and `SelectOption` interfaces matching Spec Section 3.
- [x] **Task 1.3:** Build deterministic state machine: `isOpen`, `focusedIndex`, and container/trigger refs.
- [x] **Task 1.4:** Add outside click detection via `document.addEventListener('mousedown', ...)` with proper cleanup in `useEffect`.
- [x] **Task 1.5:** Implement comprehensive keyboard navigation:
  - `ArrowDown` / `ArrowUp`: Focus traversal across enabled options.
  - `Enter` / `Space`: Toggle popover or commit selection.
  - `Escape`: Close popover and return focus to trigger button.
  - `Tab`: Close popover without trapping focus.
  - `Home` / `End`: Jump to first or last enabled option.
- [x] **Task 1.6:** Render hidden input `<input type="hidden" name={name} value={value} />` for zero-refactor form submission compatibility.
- [x] **Task 1.7:** Apply Dark Atelier visual tokens (neutral-900 surface, amber-400 selection accents, SVG checkmark, rotating chevron).
- [x] **Verification Gate 1:** Verify file exists and has `< 250 LOC`.

---

## 3. Phase 2: Administrative Backoffice Integration

- [x] **Task 2.1: `BasicInfoFields.tsx` (Gender Category)**
  - Import `Select` from `@/components/ui/Select`.
  - Replace `<select ...>` block at lines 162-178 with `<Select options={GENDER_OPTIONS} value={category} onChange={(val) => onChange({ category: val as GenderCategory })} label="Kategori Gender *" />`.
  - Verify gender selection updates product state seamlessly.
- [x] **Task 2.2: `JournalBasicInfoFields.tsx` (Journal Category)**
  - Import `Select` from `@/components/ui/Select`.
  - Replace native `<select>` block at lines 100-116 with `<Select options={CATEGORIES} value={category} onChange={(val) => onFieldChange('category', val as JournalCategory)} label="Kategori Editorial *" />`.
  - Verify journal article state updates cleanly.
- [x] **Task 2.3: `VariantManagerTable.tsx` (Variant Availability Status)**
  - Import `Select` from `@/components/ui/Select`.
  - Replace native `<select>` block at lines 119-130 with `<Select size="sm" options={STATUS_OPTIONS} value={v.status} onChange={(val) => handleUpdateVariant(idx, { status: val as AvailabilityStatus })} className="w-32" />`.
  - Verify variant availability toggles correctly.
- [x] **Task 2.4: `FragranceNoteModal.tsx` (Olfactory Family)**
  - Import `Select` from `@/components/ui/Select`.
  - Replace native `<select>` block at lines 119-138 with `<Select options={COMMON_FAMILIES.map(f => ({ value: f, label: f }))} value={olfactoryFamily} onChange={(val) => setOlfactoryFamily(val)} label="Famili Olfaktori" />`.
  - Verify modal backdrop and dialog z-index stack cleanly without popover clipping.
- [x] **Verification Gate 2:** Verify all 4 modified files are `< 250 LOC`.

---

## 4. Phase 3: Triple-Layer Verification & Handover

- [x] **Task 3.1: Drift Check**
  - Run `npm run drift:check` and confirm 0 violations across all architectural invariants.
- [x] **Task 3.2: Automated Test Suite**
  - Run `npm test` and verify 0 failures across all 53 test cases.
- [x] **Task 3.3: Production Build Check**
  - Run `npm run build:check` and confirm clean TypeScript compilation and Next.js page generation.
- [x] **Task 3.4: Documentation & Session State**
  - Create execution-ready handover document: `docs/superpowers/handover-accessible-atelier-custom-select.md`.
  - Update `docs/SESSION_STATE.md` with completed plan and execution instructions.
