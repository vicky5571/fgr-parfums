# ADR 0022: Zero-Dependency Accessible Atelier Custom Select Dropdown Component

- **Status:** Accepted
- **Date:** 2026-11-23
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0002, ADR-0003, ADR-0014, ADR-0017

---

## 1. Context & Business Problem

In FGR Parfums, selection inputs are used across the administrative backoffice (product gender category, journal article editorial category, variant inventory status, and olfactory fragrance family) and potentially in public storefront sorting.

Currently, these controls rely on the native HTML `<select>` element. While the collapsed trigger container can be styled with dark Tailwind classes, clicking the control invokes the host operating system's native popover window manager (e.g. macOS / Chromium system menu). This results in a jarring, un-themed light-gray popup with generic blue selection rectangles that contradicts the luxury Haute Parfumerie & Dark Atelier visual identity (ADR-0002, ADR-0003).

Furthermore, standard CSS cannot style native `<option>` popups across modern browser engines. The project requires a reusable, accessible custom dropdown component (`Select.tsx`) with zero third-party dependencies, full keyboard navigation (WCAG 2.1 AA), and dark atelier styling.

---

## 2. Options Considered

### Option 1: Zero-Dependency Accessible Atelier Custom Select (Chosen)
Build an atomic client component (`src/components/ui/Select.tsx`) using pure React (`useState`, `useRef`, `useEffect`, `useId`) styled with Tailwind CSS tokens matching the Dark Atelier aesthetic.
- Fully custom DOM tree implementing the WAI-ARIA 1.2 Combobox / Listbox pattern (`role="combobox"`, `role="listbox"`, `role="option"`, `aria-expanded`, `aria-activedescendant`).
- Complete keyboard interaction (ArrowUp/Down, Enter, Space, Escape, Tab, Home/End).
- Renders an internal hidden `<input type="hidden" name={name} value={value} />` to preserve zero-friction compatibility with native `<form>` submissions and Next.js Server Actions.
- Zero external runtime bundle footprint (0 new npm packages).

### Option 2: Radix UI / Headless UI Unstyled Primitives
Install `@radix-ui/react-select` or `@headlessui/react` to provide primitive headless state and portaling logic, then wrap it with FGR custom dark atelier Tailwind styling.
- Battle-tested accessibility and viewport boundary collision detection.
- Requires adding external dependencies (`@radix-ui/react-select` ~45kB unpacked) and dealing with React 19 peer dependency constraints and portaling z-index layering inside modals.

### Option 3: CSS-Only Pseudo-Styling Hacks (`appearance-none` with Custom Arrow)
Retain native HTML `<select>`, disable native styling with `appearance-none`, and overlay a custom SVG chevron.
- Trivial zero-JS implementation.
- Solves only the collapsed trigger appearance; the expanded options popup remains the unstylable native OS menu, failing the user's primary design requirement.

---

## 3. Deep Trade-Off Matrix

| Evaluation Criteria | Option 1: Zero-Dep Custom Select (Chosen) | Option 2: Radix UI Select Primitive | Option 3: CSS-Only `appearance-none` |
| :--- | :--- | :--- | :--- |
| **Visual Consistency (Dark Atelier)** | Full luxury styling across both trigger and options menu | Full luxury styling across both trigger and options menu | Fails completely on open state (OS default menu) |
| **A11y & Keyboard Navigation** | WCAG 2.1 AA compliant (full WAI-ARIA listbox) | Battle-tested WCAG AAA compliance | Native OS accessible defaults |
| **Dependency & Bundle Impact** | 0 new packages, ~2.5kB minified code | +45kB bundle, potential React 19 peer warnings | 0 additional bytes |
| **Form & Server Action Interop** | Built-in hidden `<input>` for zero-refactor form compatibility | Requires internal form state adapter | 100% native `<select>` form compatibility |
| **Codebase LOC & Maintenance** | Single atomic component `< 170 LOC` in `src/components/ui/Select.tsx` | Wrapper file + external library version maintenance | 0 new components |
| **Viewport Collision & Portaling** | Relative anchored dropdown with smart flip (`top-full` vs `bottom-full`) | Built-in React Portal with dynamic boundary calculation | Handled by OS window compositor |

---

## 4. Decision & Architectural Contracts

We adopt **Option 1: Zero-Dependency Accessible Atelier Custom Select**.

### 4.1 Component Contract (`src/components/ui/Select.tsx`)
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
  align?: 'bottom' | 'top' | 'auto';
}
```

### 4.2 Accessibility & Keyboard Specification
1. **Trigger Element:**
   - `<button type="button" role="combobox" aria-haspopup="listbox" aria-expanded={isOpen} aria-controls={listboxId} aria-labelledby={labelId}>`
2. **Options Popover:**
   - `<ul role="listbox" id={listboxId} tabIndex={-1} aria-activedescendant={focusedOptionId}>`
3. **Item Elements:**
   - `<li role="option" id={optionId} aria-selected={isSelected} aria-disabled={option.disabled}>`
4. **Keyboard Handlers:**
   - `Enter` / `Space`: Toggle popover open/close or select highlighted option.
   - `ArrowDown` / `ArrowUp`: Move focus across enabled options.
   - `Escape`: Close popover and return focus to trigger button.
   - `Tab`: Close popover cleanly without trapping focus.
   - `Home` / `End`: Jump to first or last enabled option.

### 4.3 Form Integration
- Hidden `<input type="hidden" name={name} value={value} />` rendered internally to guarantee native form submission and Server Action payload compatibility.

---

## 5. Failure Modes & Operational Resilience

1. **Modal / Dialog Stacking Context Collisions:**
   - Dropdown list inside `CategoryModal` or `FragranceNoteModal` must not be clipped by `overflow-hidden` or obscured by z-index stacking.
   - Popover is styled with `z-50 shadow-2xl` and dialog bodies use `overflow-visible` where dropdowns are mounted.
2. **Viewport Boundary Collision:**
   - If dropdown is placed near the bottom of viewport/modal, `align="auto"` flips menu above the trigger (`bottom-full mb-1.5`).
3. **Outside Click Detection:**
   - Standard `mousedown` event listener on `document` safely closes the dropdown when clicking elsewhere, with clean cleanup in `useEffect`.

---

## 6. Consequences & Technical Debt Accepted

### Positive
- Unified Dark Atelier visual polish across 100% of the administrative backoffice and future storefront dropdowns.
- Zero extra dependencies, protecting bundle size and preventing React 19 peer dependency conflicts.
- High accessibility rating with keyboard navigation and ARIA screen reader attributes.

### Accepted Technical Debt
- Does not use complex virtualized scrolling for massive lists (>500 items). For our current needs (categories, notes, status, families: 2 to 20 options), this is negligible and optimal.
- When nesting inside deep containers with `overflow: hidden`, careful overflow management is needed instead of automatic document-body portaling.
