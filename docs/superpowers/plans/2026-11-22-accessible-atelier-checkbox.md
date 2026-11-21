# Accessible Atelier Custom Checkbox Implementation Plan

- **Date:** 2026-11-22
- **Status:** Approved
- **Spec:** `docs/superpowers/specs/2026-11-22-accessible-atelier-checkbox-design.md`
- **ADR:** `docs/adr/0017-accessible-atelier-checkbox-component.md`

---

## 1. Executive Roadmap & Phased Implementation Tasks

### Phase 1: Component Scaffolding & Accessible Primitives
- [ ] Task 1.1: Create `src/components/ui/Checkbox.tsx` (< 75 LOC):
  - Interface `CheckboxProps` extending `Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'>`.
  - Outer `<label>` element with flex layout, cursor pointer, and touch target min-height >= 36px.
  - Hidden native `<input type="checkbox" className="sr-only peer" />` forwarding all standard input props.
  - Sibling indicator `<span>` with `h-4 w-4 rounded-[4px] border border-neutral-700 bg-neutral-900`.
  - Color variants: default `amber` (`peer-checked:bg-amber-500 peer-checked:border-amber-500`) and `emerald` (`peer-checked:bg-emerald-500 peer-checked:border-emerald-500`).
  - Inline SVG checkmark with smooth opacity transition.
  - High-contrast keyboard focus ring (`peer-focus-visible:ring-2 peer-focus-visible:ring-amber-400`).
  - Label text and optional secondary description support.

---

### Phase 2: Admin Call Sites Migration
- [ ] Task 2.1: Migrate `src/components/admin/journal/JournalFormCoordinator.tsx`:
  - Replace raw `<input type="checkbox">` with `<Checkbox label="Publikasikan langsung ke pembaca etalase (/journal)" accentColor="emerald" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} />`.
- [ ] Task 2.2: Migrate `src/components/admin/journal/JournalBasicInfoFields.tsx`:
  - Replace raw `<input type="checkbox">` with `<Checkbox label="Auto-generate" accentColor="amber" checked={isAutoSlug} onChange={(e) => onAutoSlugToggle(e.target.checked)} />`.
- [ ] Task 2.3: Migrate `src/components/admin/form/BasicInfoFields.tsx`:
  - Replace raw Featured checkbox with `<Checkbox label="Jadikan Koleksi Unggulan (Featured)" accentColor="amber" checked={isFeatured} onChange={(e) => onChange({ isFeatured: e.target.checked })} />`.
  - Replace raw Active visibility checkbox with `<Checkbox label="Tampilkan di Etalase Publik (Aktif)" accentColor="emerald" checked={isActive} onChange={(e) => onChange({ isActive: e.target.checked })} />`.

---

### Phase 3: Verification & Documentation Handoff
- [ ] Task 3.1: Execute `npm run drift:check` (verify all files < 250 LOC and zero emojis).
- [ ] Task 3.2: Execute `npm test` (verify 40/40 tests pass with zero regressions).
- [ ] Task 3.3: Execute `npm run build:check` (verify static prerendering succeeds).
- [ ] Task 3.4: Produce `docs/superpowers/handover-accessible-atelier-checkbox.md`.
- [ ] Task 3.5: Update `docs/SESSION_STATE.md`.

---

## 2. File Manifest with LOC Estimates

| File Path | Action | Estimated LOC | Responsibility |
| :--- | :--- | :--- | :--- |
| `src/components/ui/Checkbox.tsx` | Create | ~65 LOC | Atomic accessible checkbox component with amber/emerald styling |
| `src/components/admin/journal/JournalFormCoordinator.tsx` | Modify | ~240 LOC | Adopt `<Checkbox />` for publication status toggle |
| `src/components/admin/journal/JournalBasicInfoFields.tsx` | Modify | ~150 LOC | Adopt `<Checkbox />` for auto-slug generation toggle |
| `src/components/admin/form/BasicInfoFields.tsx` | Modify | ~170 LOC | Adopt `<Checkbox />` for featured and active visibility toggles |
| `docs/SESSION_STATE.md` | Modify | ~45 LOC | Track phase execution and verification gates |

---

## 3. Risks & Mitigations

| Risk | Impact | Mitigation Strategy |
| :--- | :--- | :--- |
| Broken keyboard accessibility | High | Retain real native `<input type="checkbox">` hidden via `sr-only` class; never replace with non-semantic `<div>`. |
| Focus ring clipping or invisible outline | Medium | Use `peer-focus-visible:ring-2 peer-focus-visible:ring-amber-400` with ring offset against dark background. |
| Invariant violation (> 250 LOC) | High | `Checkbox.tsx` is built as an ultra-compact primitive (~65 LOC), well below the 250 LOC threshold. |
| Layout stretch on multi-line labels | Low | Add `shrink-0` to the indicator box and `items-start` to the wrapper label to ensure steady geometry. |

---

## 4. Verification Checkpoints

1. Verify `npm run drift:check` passes with zero violations (all files < 250 LOC, zero emojis).
2. Verify `npm test` passes with 40/40 tests.
3. Verify `npm run build:check` succeeds with 30/30 static pages prerendered.
4. Verify checkbox renders amber accent for general toggles and emerald accent for live status.
5. Verify keyboard `Tab` navigation and `Space` toggle work seamlessly in the browser.


