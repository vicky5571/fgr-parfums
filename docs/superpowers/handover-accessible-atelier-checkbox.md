# Handover: Accessible Atelier Custom Checkbox Implementation

- **Date:** 2026-11-22
- **Status:** Execution-Ready
- **Refs:** ADR-0017, Spec (`docs/superpowers/specs/2026-11-22-accessible-atelier-checkbox-design.md`), Plan (`docs/superpowers/plans/2026-11-22-accessible-atelier-checkbox.md`)

---

## 1. Exact File Paths with One-Line Purpose

1. `src/components/ui/Checkbox.tsx` (New)
   - Reusable, accessible custom checkbox with hidden native input, SVG checkmark, and amber/emerald color accents.
2. `src/components/admin/journal/JournalFormCoordinator.tsx` (Modify)
   - Replaces raw publication status checkbox with `<Checkbox accentColor="emerald" />`.
3. `src/components/admin/journal/JournalBasicInfoFields.tsx` (Modify)
   - Replaces raw auto-slug generation checkbox with `<Checkbox accentColor="amber" />`.
4. `src/components/admin/form/BasicInfoFields.tsx` (Modify)
   - Replaces raw Featured and Active product checkboxes with `<Checkbox />` components.
5. `docs/SESSION_STATE.md` (Modify)
   - Synchronizes session state, active phase, and completed verification gates.

---

## 2. Exact Current Code Snippets (Current Base State)

### Current `src/components/admin/journal/JournalFormCoordinator.tsx` (Lines 216-226)
```tsx
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={isPublished}
            onChange={(e) => setIsPublished(e.target.checked)}
            className="h-4 w-4 rounded border-neutral-700 bg-neutral-900 text-amber-500 focus:ring-0"
          />
          <span className="text-xs sm:text-sm text-neutral-300">
            Publikasikan langsung ke pembaca etalase (/journal)
          </span>
        </label>
```

### Current `src/components/admin/journal/JournalBasicInfoFields.tsx` (Lines 62-70)
```tsx
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isAutoSlug}
                onChange={(e) => onAutoSlugToggle(e.target.checked)}
                className="rounded border-neutral-700 bg-neutral-900 text-amber-500 focus:ring-0"
              />
              <span className="font-mono text-[10px] text-neutral-500">Auto-generate</span>
            </label>
```

### Current `src/components/admin/form/BasicInfoFields.tsx` (Lines 156-176)
```tsx
      <div className="flex items-center gap-6 pt-2">
        <label className="flex items-center gap-2 cursor-pointer text-xs text-neutral-300">
          <input
            type="checkbox"
            checked={isFeatured}
            onChange={(e) => onChange({ isFeatured: e.target.checked })}
            className="rounded border-neutral-700 bg-neutral-800 text-amber-500 focus:ring-amber-400"
          />
          <span>Jadikan Koleksi Unggulan (Featured)</span>
        </label>

        <label className="flex items-center gap-2 cursor-pointer text-xs text-neutral-300">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => onChange({ isActive: e.target.checked })}
            className="rounded border-neutral-700 bg-neutral-800 text-emerald-500 focus:ring-emerald-400"
          />
          <span>Tampilkan di Etalase Publik (Aktif)</span>
        </label>
      </div>
```

---

## 3. Exact Change Instructions

### Step 1: Create `src/components/ui/Checkbox.tsx`
Create `src/components/ui/Checkbox.tsx` (~65 LOC) with this exact codebase-grounded implementation:

```tsx
import React from 'react';

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: React.ReactNode;
  description?: string;
  accentColor?: 'amber' | 'emerald';
  containerClassName?: string;
}

export function Checkbox({
  label,
  description,
  accentColor = 'amber',
  containerClassName = '',
  className = '',
  disabled,
  checked,
  id,
  ...props
}: CheckboxProps) {
  const generatedId = React.useId();
  const inputId = id || generatedId;

  const accentStyles =
    accentColor === 'emerald'
      ? 'peer-checked:bg-emerald-500 peer-checked:border-emerald-500 text-neutral-950'
      : 'peer-checked:bg-amber-500 peer-checked:border-amber-500 text-neutral-950';

  return (
    <label
      htmlFor={inputId}
      className={`inline-flex items-start gap-2.5 cursor-pointer select-none group ${
        disabled ? 'opacity-50 cursor-not-allowed' : ''
      } ${containerClassName}`}
    >
      <div className="relative flex items-center pt-0.5">
        <input
          type="checkbox"
          id={inputId}
          disabled={disabled}
          checked={checked}
          className="sr-only peer"
          {...props}
        />
        <span
          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border border-neutral-700 bg-neutral-900 transition-all duration-150 peer-focus-visible:ring-2 peer-focus-visible:ring-amber-400 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-neutral-950 ${accentStyles} ${className}`}
        >
          <svg
            className={`h-3 w-3 transition-opacity duration-150 ${checked ? 'opacity-100' : 'opacity-0'}`}
            viewBox="0 0 12 12"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="2.5 6 4.5 8.5 9.5 3.5" />
          </svg>
        </span>
      </div>

      {(label || description) && (
        <div className="flex flex-col">
          {label && (
            <span className="text-xs sm:text-sm text-neutral-300 font-sans group-hover:text-neutral-100 transition-colors">
              {label}
            </span>
          )}
          {description && (
            <span className="font-mono text-[10px] text-neutral-500 mt-0.5">
              {description}
            </span>
          )}
        </div>
      )}
    </label>
  );
}
```

### Step 2: Modify `src/components/admin/journal/JournalFormCoordinator.tsx`
1. Import `Checkbox`:
   ```tsx
   import { Checkbox } from '../../ui/Checkbox.tsx';
   ```
2. Replace raw checkbox on line 216:
   ```tsx
   // Replace:
   <label className="flex items-center gap-3 cursor-pointer">
     <input
       type="checkbox"
       checked={isPublished}
       onChange={(e) => setIsPublished(e.target.checked)}
       className="h-4 w-4 rounded border-neutral-700 bg-neutral-900 text-amber-500 focus:ring-0"
     />
     <span className="text-xs sm:text-sm text-neutral-300">
       Publikasikan langsung ke pembaca etalase (/journal)
     </span>
   </label>

   // With:
   <Checkbox
     label="Publikasikan langsung ke pembaca etalase (/journal)"
     checked={isPublished}
     onChange={(e) => setIsPublished(e.target.checked)}
     accentColor="emerald"
   />
   ```

### Step 3: Modify `src/components/admin/journal/JournalBasicInfoFields.tsx`
1. Import `Checkbox`:
   ```tsx
   import { Checkbox } from '../../ui/Checkbox.tsx';
   ```
2. Replace raw checkbox on line 62:
   ```tsx
   // Replace:
   <label className="flex items-center gap-2 cursor-pointer">
     <input
       type="checkbox"
       checked={isAutoSlug}
       onChange={(e) => onAutoSlugToggle(e.target.checked)}
       className="rounded border-neutral-700 bg-neutral-900 text-amber-500 focus:ring-0"
     />
     <span className="font-mono text-[10px] text-neutral-500">Auto-generate</span>
   </label>

   // With:
   <Checkbox
     label={<span className="font-mono text-[10px] text-neutral-400">Auto-generate</span>}
     checked={isAutoSlug}
     onChange={(e) => onAutoSlugToggle(e.target.checked)}
     accentColor="amber"
   />
   ```

### Step 4: Modify `src/components/admin/form/BasicInfoFields.tsx`
1. Import `Checkbox`:
   ```tsx
   import { Checkbox } from '../../ui/Checkbox.tsx';
   ```
2. Replace raw checkboxes on lines 156-176:
   ```tsx
   // Replace:
   <div className="flex items-center gap-6 pt-2">
     <label className="flex items-center gap-2 cursor-pointer text-xs text-neutral-300">
       <input
         type="checkbox"
         checked={isFeatured}
         onChange={(e) => onChange({ isFeatured: e.target.checked })}
         className="rounded border-neutral-700 bg-neutral-800 text-amber-500 focus:ring-amber-400"
       />
       <span>Jadikan Koleksi Unggulan (Featured)</span>
     </label>

     <label className="flex items-center gap-2 cursor-pointer text-xs text-neutral-300">
       <input
         type="checkbox"
         checked={isActive}
         onChange={(e) => onChange({ isActive: e.target.checked })}
         className="rounded border-neutral-700 bg-neutral-800 text-emerald-500 focus:ring-emerald-400"
       />
       <span>Tampilkan di Etalase Publik (Aktif)</span>
     </label>
   </div>

   // With:
   <div className="flex flex-wrap items-center gap-6 pt-2">
     <Checkbox
       label="Jadikan Koleksi Unggulan (Featured)"
       checked={isFeatured}
       onChange={(e) => onChange({ isFeatured: e.target.checked })}
       accentColor="amber"
     />
     <Checkbox
       label="Tampilkan di Etalase Publik (Aktif)"
       checked={isActive}
       onChange={(e) => onChange({ isActive: e.target.checked })}
       accentColor="emerald"
     />
   </div>
   ```

---

## 4. Explicit "Do Not Touch" List

1. **`package.json`**:
   - Do not install `@radix-ui/react-checkbox` or external form libraries.
2. **`src/types/index.ts` SSOT**:
   - Do not mutate domain entities; component consumes standard React HTML input attributes.
3. **Admin Form Logic & State Handlers**:
   - Do not modify how `isPublished`, `isAutoSlug`, `isFeatured`, or `isActive` states are handled; only replace the presentation element.

---

## 5. Numbered Execution Order

1. Create `src/components/ui/Checkbox.tsx` using the code specified in Section 3, Step 1.
2. Edit `src/components/admin/journal/JournalFormCoordinator.tsx` as instructed in Section 3, Step 2.
3. Edit `src/components/admin/journal/JournalBasicInfoFields.tsx` as instructed in Section 3, Step 3.
4. Edit `src/components/admin/form/BasicInfoFields.tsx` as instructed in Section 3, Step 4.
5. Execute verification commands:
   ```bash
   npm run drift:check
   npm test
   npm run build:check
   ```
6. Update `docs/SESSION_STATE.md` with completed phase results and commit.

---

## 6. Acceptance Criteria Checklist

- [ ] `npm run drift:check` passes with zero violations (all files strictly < 250 LOC, zero emojis).
- [ ] `npm test` passes with 40/40 tests.
- [ ] `npm run build:check` succeeds with 30/30 static pages prerendered.
- [ ] Visual indicator renders dark neutral box when unchecked.
- [ ] Checked state displays amber box for general toggles and emerald box for publication/active toggles.
- [ ] Keyboard navigation (`Tab`, `Space`) works cleanly without focus trapping.
- [ ] Clicking label text toggles checked state.


