# Handover: Accessible Atelier Custom Select Dropdown Component

- **Status:** Execution Ready
- **Date:** 2026-11-23
- **Author:** Antigravity AI
- **Related ADR:** [ADR-0022: Zero-Dependency Accessible Atelier Custom Select Dropdown Component](../../adr/0022-accessible-atelier-custom-select-dropdown-component.md)
- **Related Spec:** [Accessible Atelier Custom Select Technical Specification](../specs/2026-11-23-accessible-atelier-custom-select-design.md)
- **Related Plan:** [Accessible Atelier Custom Select Implementation Plan](../plans/2026-11-23-accessible-atelier-custom-select.md)

---

## 1. File Manifest & "Do Not Touch" Directives

### 1.1 Affected Files
| File Path | Action | Purpose |
| :--- | :--- | :--- |
| `src/components/ui/Select.tsx` | Create | Atomic accessible custom dropdown component (WAI-ARIA listbox) |
| `src/components/admin/form/BasicInfoFields.tsx` | Modify | Replaces native select for Gender Category |
| `src/components/admin/journal/JournalBasicInfoFields.tsx` | Modify | Replaces native select for Journal Category |
| `src/components/admin/form/VariantManagerTable.tsx` | Modify | Replaces native select for Variant Status |
| `src/components/admin/notes/FragranceNoteModal.tsx` | Modify | Replaces native select for Olfactory Family |

### 1.2 "Do Not Touch" Invariants
- **Do NOT modify domain schemas (`src/types/index.ts`):** All types (`GenderCategory`, `AvailabilityStatus`, `JournalCategory`) remain unchanged.
- **Do NOT modify data access layers or Server Actions:** `src/actions/` and `src/lib/` contracts remain strictly intact.
- **Do NOT install external npm packages:** Zero dependencies added to `package.json`.
- **Do NOT exceed 250 LOC:** All files must pass `npm run drift:check`.

---

## 2. Numbered Execution Order

1. **Step 1:** Create `src/components/ui/Select.tsx` with full keyboard navigation and dark atelier styling.
2. **Step 2:** Update `BasicInfoFields.tsx` to use `<Select>`.
3. **Step 3:** Update `JournalBasicInfoFields.tsx` to use `<Select>`.
4. **Step 4:** Update `VariantManagerTable.tsx` to use `<Select>`.
5. **Step 5:** Update `FragranceNoteModal.tsx` to use `<Select>`.
6. **Step 6:** Execute verification gates (`drift:check`, `test`, `build:check`).

---

## 3. Step 1: Create `src/components/ui/Select.tsx`

Create file `src/components/ui/Select.tsx` with the following implementation:

```tsx
'use client';

import React, { useState, useRef, useEffect, useId, useCallback } from 'react';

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
  size?: 'sm' | 'md';
  align?: 'bottom' | 'top';
}

export function Select({
  id,
  name,
  value,
  onChange,
  options,
  placeholder = 'Pilih opsi...',
  label,
  disabled = false,
  required = false,
  className = '',
  size = 'md',
  align = 'bottom',
}: SelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listboxRef = useRef<HTMLUListElement>(null);

  const generatedId = useId();
  const selectId = id || generatedId;
  const listboxId = `${selectId}-listbox`;

  const selectedOption = options.find((opt) => opt.value === value);

  const handleClose = useCallback(() => {
    setIsOpen(false);
    setFocusedIndex(-1);
  }, []);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        handleClose();
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, handleClose]);

  const handleSelect = (optValue: string, isDisabled?: boolean) => {
    if (disabled || isDisabled) return;
    onChange(optValue);
    handleClose();
    triggerRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (!isOpen) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault();
        setIsOpen(true);
        const idx = options.findIndex((o) => o.value === value);
        setFocusedIndex(idx >= 0 ? idx : 0);
      }
      return;
    }

    if (e.key === 'Escape' || e.key === 'Tab') {
      if (e.key === 'Escape') e.preventDefault();
      handleClose();
      triggerRef.current?.focus();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setFocusedIndex((prev) => (prev < options.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setFocusedIndex((prev) => (prev > 0 ? prev - 1 : options.length - 1));
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (focusedIndex >= 0 && focusedIndex < options.length) {
        handleSelect(options[focusedIndex].value, options[focusedIndex].disabled);
      }
    }
  };

  const isSm = size === 'sm';

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {name && <input type="hidden" name={name} value={value} required={required} />}
      {label && (
        <label
          id={`${selectId}-label`}
          htmlFor={selectId}
          className="block font-mono text-xs uppercase tracking-wider text-neutral-400 mb-1.5"
        >
          {label}
        </label>
      )}
      <button
        ref={triggerRef}
        id={selectId}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-labelledby={label ? `${selectId}-label` : undefined}
        disabled={disabled}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
        className={`w-full flex items-center justify-between rounded-xl border border-neutral-800 bg-neutral-900 text-neutral-100 transition-colors focus:border-amber-400 focus:outline-none cursor-pointer ${
          isSm ? 'px-2.5 py-1.5 text-xs' : 'px-4 py-2.5 text-sm'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:border-neutral-700'}`}
      >
        <span className="truncate">{selectedOption ? selectedOption.label : placeholder}</span>
        <svg
          className={`w-4 h-4 text-neutral-400 shrink-0 ml-2 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-amber-400' : ''
          }`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <ul
          ref={listboxRef}
          id={listboxId}
          role="listbox"
          tabIndex={-1}
          className={`absolute left-0 right-0 z-50 rounded-xl border border-neutral-800 bg-neutral-900/95 backdrop-blur-md py-1.5 shadow-2xl max-h-60 overflow-y-auto focus:outline-none ${
            align === 'top' ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
          }`}
        >
          {options.map((option, idx) => {
            const isSelected = option.value === value;
            const isFocused = idx === focusedIndex;
            return (
              <li
                key={option.value}
                role="option"
                aria-selected={isSelected}
                aria-disabled={option.disabled}
                onClick={() => handleSelect(option.value, option.disabled)}
                onMouseEnter={() => setFocusedIndex(idx)}
                className={`flex items-center justify-between px-3.5 py-2 cursor-pointer select-none transition-colors ${
                  isSm ? 'text-xs' : 'text-sm'
                } ${
                  isSelected
                    ? 'bg-amber-500/10 text-amber-400 font-medium'
                    : isFocused
                      ? 'bg-neutral-800/80 text-white'
                      : 'text-neutral-200'
                } ${option.disabled ? 'opacity-40 cursor-not-allowed' : ''}`}
              >
                <span className="truncate">{option.label}</span>
                {isSelected && (
                  <svg className="w-3.5 h-3.5 text-amber-400 shrink-0 ml-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
```

---

## 4. Step 2: Update `src/components/admin/form/BasicInfoFields.tsx`

Import `Select` at the top:
```tsx
import { Select } from '@/components/ui/Select';
```

Define gender options:
```tsx
const GENDER_OPTIONS = [
  { value: 'UNISEX', label: 'Unisex' },
  { value: 'MEN', label: 'Pria (Men)' },
  { value: 'WOMEN', label: 'Wanita (Women)' },
];
```

Replace lines 158-171:
```tsx
// DELETE:
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-1.5">
            Kategori Gender *
          </label>
          <select
            value={category}
            onChange={(e) => onChange({ category: e.target.value as GenderCategory })}
            className="w-full rounded-xl border border-neutral-800 bg-neutral-900 px-4 py-2.5 text-sm text-neutral-100 focus:border-amber-400 focus:outline-none cursor-pointer"
          >
            <option value="UNISEX">Unisex</option>
            <option value="MEN">Pria (Men)</option>
            <option value="WOMEN">Wanita (Women)</option>
          </select>
        </div>

// ADD:
        <Select
          label="Kategori Gender *"
          value={category}
          onChange={(val) => onChange({ category: val as GenderCategory })}
          options={GENDER_OPTIONS}
        />
```

---

## 5. Step 3: Update `src/components/admin/journal/JournalBasicInfoFields.tsx`

Import `Select` at the top:
```tsx
import { Select } from '@/components/ui/Select';
```

Replace lines 96-111:
```tsx
// DELETE:
        <div className="flex flex-col gap-1.5">
          <label className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
            Kategori Editorial <span className="text-amber-400">*</span>
          </label>
          <select
            value={category}
            onChange={(e) => onFieldChange('category', e.target.value)}
            className="rounded-xl border border-neutral-800 bg-neutral-950 px-4 py-2.5 text-sm text-neutral-100 focus:border-amber-400 focus:outline-none"
          >
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

// ADD:
        <Select
          label="Kategori Editorial *"
          value={category}
          onChange={(val) => onFieldChange('category', val as JournalCategory)}
          options={CATEGORIES}
        />
```

---

## 6. Step 4: Update `src/components/admin/form/VariantManagerTable.tsx`

Import `Select` at the top:
```tsx
import { Select } from '@/components/ui/Select';
```

Define status options:
```tsx
const STATUS_OPTIONS = [
  { value: 'IN_STOCK', label: 'Ready Stock' },
  { value: 'PRE_ORDER', label: 'Pre-Order' },
  { value: 'OUT_OF_STOCK', label: 'Habis' },
];
```

Replace lines 118-130:
```tsx
// DELETE:
                <td className="px-3 py-2">
                  <select
                    value={v.status}
                    onChange={(e) =>
                      handleUpdateVariant(idx, { status: e.target.value as AvailabilityStatus })
                    }
                    className="rounded-lg border border-neutral-800 bg-neutral-950 px-2.5 py-1.5 text-xs text-neutral-200 focus:border-amber-400 focus:outline-none cursor-pointer"
                  >
                    <option value="IN_STOCK">Ready Stock</option>
                    <option value="PRE_ORDER">Pre-Order</option>
                    <option value="OUT_OF_STOCK">Habis</option>
                  </select>
                </td>

// ADD:
                <td className="px-3 py-2">
                  <Select
                    size="sm"
                    value={v.status}
                    onChange={(val) =>
                      handleUpdateVariant(idx, { status: val as AvailabilityStatus })
                    }
                    options={STATUS_OPTIONS}
                    className="w-32"
                  />
                </td>
```

---

## 7. Step 5: Update `src/components/admin/notes/FragranceNoteModal.tsx`

Import `Select` at the top:
```tsx
import { Select } from '@/components/ui/Select';
```

Replace lines 115-130:
```tsx
// DELETE:
          <div>
            <label className="block font-mono text-xs text-neutral-400 mb-1">
              Famili Olfaktori
            </label>
            <select
              value={olfactoryFamily}
              onChange={(e) => setOlfactoryFamily(e.target.value)}
              className="w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 focus:border-amber-500/60 focus:outline-none"
            >
              {COMMON_FAMILIES.map((fam) => (
                <option key={fam} value={fam}>
                  {fam}
                </option>
              ))}
            </select>
          </div>

// ADD:
          <Select
            label="Famili Olfaktori"
            value={olfactoryFamily}
            onChange={(val) => setOlfactoryFamily(val)}
            options={COMMON_FAMILIES.map((fam) => ({ value: fam, label: fam }))}
          />
```

---

## 8. Step 6: Acceptance Criteria & Verification

Execute the following commands and confirm all gates pass cleanly:

```bash
npm run drift:check       # Must output: No drift detected. All architectural invariants satisfied.
npm test                  # Must output: 53 tests pass, 0 fail.
npm run build:check       # Must output: Successfully compiled all routes.
```

- [ ] All 4 native `<select>` dropdowns are replaced by custom Dark Atelier `Select`.
- [ ] No operating system light-gray popup menus appear on any desktop or mobile browser.
- [ ] Keyboard navigation (`ArrowUp`/`ArrowDown`, `Enter`, `Escape`, `Tab`) works seamlessly.
- [ ] All modified files and the new component strictly satisfy `< 250 LOC`. Zero emojis.
