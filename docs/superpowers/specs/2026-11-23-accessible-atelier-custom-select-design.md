# Technical Specification: Accessible Atelier Custom Select Dropdown Component

- **Status:** Draft
- **Date:** 2026-11-23
- **Author:** Antigravity AI
- **Related ADR:** [ADR-0022: Zero-Dependency Accessible Atelier Custom Select Dropdown Component](../../adr/0022-accessible-atelier-custom-select-dropdown-component.md)

---

## 1. Executive Summary

This specification defines the architectural design, API contracts, accessibility state machine, and integration details for an atomic, reusable, zero-dependency custom dropdown component (`Select.tsx`).

The component replaces native HTML `<select>` elements across the administrative backoffice and storefront. By implementing the WAI-ARIA 1.2 Combobox/Listbox specification in pure React and Tailwind CSS, it eliminates the jarring native OS light-gray menu popups on macOS and Windows, maintaining strict alignment with FGR Parfums's Haute Parfumerie Dark Atelier design language (ADR-0002, ADR-0003, ADR-0022).

---

## 2. UX Flow & State Machine

### 2.1 State Diagram
The component operates as a deterministic finite state machine with three core sub-states:

```
[ Closed (Idle) ]
      |
      |-- Click Trigger / Space / Enter / ArrowDown / ArrowUp
      v
[ Open (Active) ] <----------------------------+
      |                                        |
      |-- ArrowDown / ArrowUp                  |
      v                                        |
[ Traversing Options (focusedIndex updated) ] -+
      |
      |-- Click Option / Enter / Space
      |   (commit selected value, update hidden input, close popover)
      |
      |-- Click Outside / Escape / Tab / Blur
      |   (discard uncommitted focus, close popover, restore trigger focus)
      v
[ Closed (Value Selected) ]
```

### 2.2 Guard Conditions & Edge Cases
1. **Disabled Options:** Options with `disabled: true` are skipped during `ArrowUp` / `ArrowDown` traversal and do not respond to click or `Enter`/`Space` events.
2. **Empty State / Zero Options:** If `options.length === 0`, popover renders a subtle disabled message ("Tidak ada opsi tersedia") and prevents keyboard selection.
3. **Outside Click:** A document-level `mousedown` listener detects clicks outside the component container (`containerRef`) and invokes `setIsOpen(false)` without losing the active selection.
4. **Form Reset Event:** When an enclosing `<form>` receives a `reset` event, the component synchronizes internal state with the default value.

---

## 3. Component Contract & Interfaces

The component is located at `src/components/ui/Select.tsx`.

```typescript
export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps {
  id?: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  label?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  menuClassName?: string;
  align?: 'bottom' | 'top' | 'auto';
}
```

---

## 4. Accessibility & WAI-ARIA Specification

The component adheres to the WAI-ARIA 1.2 Combobox / Listbox pattern:

1. **Trigger Button:**
   - Tag: `<button type="button">`
   - Attributes:
     - `id={triggerId}`
     - `role="combobox"`
     - `aria-haspopup="listbox"`
     - `aria-expanded={isOpen}`
     - `aria-controls={listboxId}`
     - `aria-labelledby={label ? labelId : undefined}`
     - `aria-activedescendant={isOpen && focusedIndex >= 0 ? `${optionIdPrefix}-${focusedIndex}` : undefined}`
     - `disabled={disabled}`

2. **Options Popover List:**
   - Tag: `<ul role="listbox">`
   - Attributes:
     - `id={listboxId}`
     - `tabIndex={-1}`
     - `aria-labelledby={label ? labelId : undefined}`

3. **Individual Option Items:**
   - Tag: `<li role="option">`
   - Attributes:
     - `id={`${optionIdPrefix}-${index}`}`
     - `aria-selected={option.value === value}`
     - `aria-disabled={option.disabled}`

---

## 5. Dark Atelier Visual Tokens

| Element | Tailwind Token Classes | Visual Purpose |
| :--- | :--- | :--- |
| **Container** | `relative w-full` | Anchors positioning context for popover |
| **Label** | `block text-xs font-mono uppercase tracking-widest text-neutral-400 mb-2` | Technical backoffice aesthetic |
| **Trigger (Default)** | `w-full bg-neutral-900 border border-neutral-800 rounded-xl px-4 py-3 text-neutral-100 flex items-center justify-between text-sm transition-colors hover:border-neutral-700 focus:outline-none focus:border-amber-500/60` | Dark tactile surface matching inputs |
| **Trigger (Disabled)** | `opacity-50 cursor-not-allowed bg-neutral-900/50` | Clear visual affordance for disabled state |
| **Chevron Icon** | `w-4 h-4 text-neutral-400 transition-transform duration-200` + `rotate-180` when open | Directional cue for popover state |
| **Popover Menu** | `absolute left-0 right-0 z-50 bg-neutral-900/95 backdrop-blur-md border border-neutral-800 rounded-xl py-1.5 shadow-2xl overflow-y-auto max-h-60 animate-in fade-in-0 zoom-in-95 duration-150` | Glassmorphic floating menu |
| **Option Item** | `px-4 py-2.5 text-sm flex items-center justify-between cursor-pointer select-none transition-colors` | Ergonomic hit target (40px) |
| **Option (Active/Hover)** | `bg-neutral-800/80 text-white` | Keyboard traversal and pointer hover |
| **Option (Selected)** | `bg-amber-500/10 text-amber-400 font-medium` | Refined luxury selection highlight |
| **Checkmark SVG** | `w-4 h-4 text-amber-400 shrink-0 ml-2` | Explicit selection confirmation without emojis |

---

## 6. Integration Manifest (Target Replacement Points)

The custom `Select` component will replace raw HTML `<select>` elements in the following 4 files:

1. **`src/components/admin/form/BasicInfoFields.tsx` (Line ~162):**
   - Replaces Gender Category native select (`unisex`, `men`, `women`).
   - Prop: `value={product.category || 'unisex'}` -> `onChange={(val) => setProduct({ ...product, category: val as any })}`.
2. **`src/components/admin/journal/JournalBasicInfoFields.tsx` (Line ~100):**
   - Replaces Journal Article Category select (`editorial`, `craftsmanship`, `heritage`, `notes`, `events`).
   - Prop: `value={article.category}` -> `onChange={(val) => setArticle({ ...article, category: val as any })}`.
3. **`src/components/admin/form/VariantManagerTable.tsx` (Line ~119):**
   - Replaces Variant Availability Status select (`true` / `false` as strings or booleans).
   - Prop: `value={variant.is_available ? 'true' : 'false'}` -> `onChange={(val) => onUpdate(variant.id, { is_available: val === 'true' })}`.
4. **`src/components/admin/notes/FragranceNoteModal.tsx` (Line ~119):**
   - Replaces Olfactory Family select (Citrus, Floral, Woody, Oriental, Fresh, Spicy, Gourmand, Leather, Aromatic, Earthy).
   - Prop: `value={family}` -> `onChange={(val) => setFamily(val)}`.

---

## 7. Acceptance Criteria

- [ ] **Visual Parity:** Open dropdown popover renders dark atelier palette (`bg-neutral-900/95`, border `neutral-800`, amber accent) on all platforms, with zero native OS light-gray popup menus.
- [ ] **Keyboard Navigability:** Full traversal via keyboard (`ArrowUp`, `ArrowDown`, `Enter`, `Space`, `Escape`, `Tab`, `Home`, `End`) tested and verified.
- [ ] **Screen Reader Support:** Valid WAI-ARIA roles (`combobox`, `listbox`, `option`) and attributes (`aria-expanded`, `aria-selected`, `aria-activedescendant`) properly present in DOM.
- [ ] **Form Compatibility:** Enclosed hidden input `<input type="hidden" name={name} value={value} />` emits correct form payloads on native submit.
- [ ] **Zero Regressions:** All 4 existing select locations in admin continue to update their respective states and forms cleanly.
- [ ] **Invariant Conformance:** `src/components/ui/Select.tsx` and all modified files remain strictly `< 250 LOC`. Zero emojis.

---

## 8. Non-Goals & Architectural Boundaries

- No multi-select dropdown mode (multi-category is managed via interactive pill selectors).
- No external packages (zero new dependencies in `package.json`).
- No changes to database schemas or domain interfaces (`src/types/index.ts`).

---

## 9. Verification Checklist

1. `npm run drift:check` passes with 0 drift and all files `< 250 LOC`.
2. `npm test` passes 100% (all existing and new tests pass).
3. `npm run build:check` compiles with 0 TypeScript and Next.js build errors.
