# Zero-Dependency Accessible Atelier Custom Checkbox Specification

- **Date:** 2026-11-22
- **Status:** Approved
- **Refs:** ADR-0017, ADR-0002, ADR-0003, ADR-0007, ADR-0012, ADR-0016

---

## 1. Executive Summary & Goals

This specification defines the architectural design, DOM geometry, visual state machine, and accessibility (a11y) standards for the **Accessible Atelier Custom Checkbox** component (`src/components/ui/Checkbox.tsx`) across FRG Parfume.

### Objectives
1. **Atelier Visual Luxury**: Eliminate intrusive browser-native blue controls (`#0075FF`), replacing them with bespoke dark atelier checkboxes utilizing amber-gold (`amber-500`) and emerald (`emerald-500`) accents.
2. **Accessible Native Primitives**: Retain full keyboard operability (`Tab` navigation, `Space` toggle) and screen reader compliance using a visually hidden `<input type="checkbox" className="sr-only peer" />`.
3. **Zero Dependencies**: Pure React 19 + Tailwind CSS implementation without external library dependencies (`@radix-ui`, `aria-hidden` runtimes).
4. **Ergonomic Touch Targets**: Expand interactive tap areas to >= 36px to prevent mis-clicks on mobile and tablet devices.
5. **Strict System Invariants**: All files strictly `< 250 LOC`, zero emojis, and full TypeScript strictness.

---

## 2. State Machine & Visual States

### 2.1 State Transition Diagram

```mermaid
stateDiagram-v2
    [*] --> Unchecked : Initial mount (checked=false)
    [*] --> Checked : Initial mount (checked=true)
    Unchecked --> Checked : Click / Tap / Spacebar
    Checked --> Unchecked : Click / Tap / Spacebar
    Unchecked --> Disabled : disabled=true
    Checked --> Disabled : disabled=true
    Disabled --> Unchecked : disabled=false (checked=false)
    Disabled --> Checked : disabled=false (checked=true)
```

### 2.2 Visual Token Mapping

| State | Indicator Border | Indicator Background | Checkmark Glyph | Focus Ring | Cursor |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Unchecked** | `border-neutral-700` | `bg-neutral-900` | Opacity `0` | None | `pointer` |
| **Unchecked (Hover)** | `border-neutral-500` | `bg-neutral-800` | Opacity `0` | None | `pointer` |
| **Checked (Amber)** | `border-amber-500` | `bg-amber-500` | Opacity `1` (`text-neutral-950`) | None | `pointer` |
| **Checked (Emerald)** | `border-emerald-500` | `bg-emerald-500` | Opacity `1` (`text-neutral-950`) | None | `pointer` |
| **Focused (Keyboard)** | Preserved state | Preserved state | Preserved state | `ring-2 ring-amber-400 ring-offset-2 ring-offset-neutral-950` | `pointer` |
| **Disabled** | `border-neutral-800` | `bg-neutral-900/40` | `opacity-30` | None | `not-allowed` |

---

## 3. Component Architecture & API Contracts

### 3.1 Interface Specification (`src/components/ui/Checkbox.tsx`)
```typescript
import React from 'react';

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: React.ReactNode;
  description?: string;
  accentColor?: 'amber' | 'emerald';
  containerClassName?: string;
}
```

### 3.2 DOM Geometry & CSS Architecture
```html
<label className="inline-flex items-start gap-3 cursor-pointer select-none group min-h-[36px] py-1">
  <!-- Hidden native input preserving full keyboard/form mechanics -->
  <input type="checkbox" className="sr-only peer" {...props} />

  <!-- Styled visual indicator -->
  <span className="relative flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border border-neutral-700 bg-neutral-900 transition-all duration-150 peer-checked:bg-amber-500 peer-checked:border-amber-500 peer-checked:text-neutral-950 peer-focus-visible:ring-2 peer-focus-visible:ring-amber-400 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-neutral-950 peer-disabled:opacity-50 peer-disabled:cursor-not-allowed">
    <!-- Inline SVG Checkmark Glyph -->
    <svg className="h-3 w-3 opacity-0 transition-opacity duration-150 peer-checked:opacity-100" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="2.5 6 4.5 8.5 9.5 3.5" />
    </svg>
  </span>

  <!-- Label & optional description -->
  <div className="flex flex-col">
    <span className="text-xs sm:text-sm text-neutral-300 font-sans group-hover:text-neutral-100 transition-colors">
      {label}
    </span>
    {description && (
      <span className="font-mono text-[10px] text-neutral-500">
        {description}
      </span>
    )}
  </div>
</label>
```

### 3.3 Target Adoption Sites & Prop Configuration

1. **`src/components/admin/journal/JournalFormCoordinator.tsx` (Line 218)**:
   - Current: `<input type="checkbox" checked={isPublished} onChange={...} />`
   - Target: `<Checkbox label="Publikasikan langsung ke pembaca etalase (/journal)" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} accentColor="emerald" />`
2. **`src/components/admin/journal/JournalBasicInfoFields.tsx` (Line 64)**:
   - Current: `<input type="checkbox" checked={isAutoSlug} onChange={...} />`
   - Target: `<Checkbox label="Auto-generate" checked={isAutoSlug} onChange={(e) => onAutoSlugToggle(e.target.checked)} accentColor="amber" />`
3. **`src/components/admin/form/BasicInfoFields.tsx` (Line 159)**:
   - Current: `<input type="checkbox" checked={isFeatured} onChange={...} />`
   - Target: `<Checkbox label="Jadikan Koleksi Unggulan (Featured)" checked={isFeatured} onChange={(e) => onChange({ isFeatured: e.target.checked })} accentColor="amber" />`
4. **`src/components/admin/form/BasicInfoFields.tsx` (Line 169)**:
   - Current: `<input type="checkbox" checked={isActive} onChange={...} />`
   - Target: `<Checkbox label="Tampilkan di Etalase Publik (Aktif)" checked={isActive} onChange={(e) => onChange({ isActive: e.target.checked })} accentColor="emerald" />`

---

## 4. Failure Modes & Edge-Case Handling

| Failure Scenario | Detection Mechanism | System Behavior |
| :--- | :--- | :--- |
| Non-mouse / Keyboard-only users | `Tab` key navigation | Native focus hits hidden input; visual indicator displays high-contrast amber ring; `Space` key toggles checked state synchronously. |
| Multi-line label text on small mobile screens | Layout shrink | Indicator uses `shrink-0 items-start` so the 16x16px box never stretches or collapses vertically when text wraps. |
| Form reset event (`form.reset()`) | Native DOM reset | Hidden native input fires reset lifecycle; UI updates without desynchronization. |
| Disabled state interaction | `disabled={true}` prop | Pointer events are disabled; visual opacity drops to 50%; input is non-focusable and excluded from form submission payloads. |

---

## 5. Non-Goals

1. **No External Packages**: Do not add `@radix-ui/react-checkbox` or `@tailwindcss/forms` to `package.json`.
2. **No Indeterminate State**: Tri-state logic is excluded as all application requirements are strictly binary boolean flags.
3. **No Dynamic Layout Shift**: Component geometry retains fixed 16x16px footprint across checked and unchecked transitions.

---

## 6. Verification Checklist & Acceptance Criteria

- [ ] `src/components/ui/Checkbox.tsx` created and strictly `< 100 LOC`.
- [ ] Visual indicator renders dark neutral box when unchecked and amber/emerald box with SVG checkmark when checked.
- [ ] Keyboard navigation (`Tab`, `Space`) works cleanly without focus trapping.
- [ ] Clicking label text toggles checked state.
- [ ] All 4 call sites in admin migrated to `<Checkbox />`.
- [ ] `npm run drift:check` passes with zero violations (all files < 250 LOC, zero emojis).
- [ ] `npm test` passes with zero regressions.
- [ ] `npm run build:check` succeeds with clean static pre-rendering.



