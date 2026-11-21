# ADR 0017: Zero-Dependency Accessible Atelier Custom Checkbox Architecture

- **Status:** Accepted
- **Date:** 2026-11-22
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0002, ADR-0003, ADR-0007, ADR-0012, ADR-0016

---

## 1. Context & Business Problem

FRG Parfume's digital flagship embodies the quiet luxury and artisanal craftsmanship of an Indonesian Haute Parfumerie house, characterized by deep chromatic backgrounds (`var(--bg)`, `var(--surface)`), warm editorial typography, and refined amber/gold accents (`amber-500`, `amber-400`).

However, all form selection inputs across the admin dashboard (e.g., publishing journal articles, toggling featured perfumes, setting active catalog visibility, and auto-generating slugs) currently rely on native HTML checkboxes (`<input type="checkbox">`). This causes three significant brand and operational issues:
1. **Visual Disruption**: Browsers render unstyled checkboxes using native operating system widgets (bright blue `#0075FF` on macOS and Windows), creating an unpolished visual clash against the dark atelier theme.
2. **Cross-Platform Inconsistency**: Native checkboxes render with different sizes, border radii, and background tints across Windows, macOS, iOS Safari, and Android Chrome.
3. **Ergonomic Deficiencies**: Standard checkboxes have tiny interactive hitboxes (typically 13x13px or 16x16px), causing frequent mis-clicks when store operators manage products or articles on tablets and mobile screens.

### Technical & Operational Constraints
- **Zero Third-Party Component Dependencies**: Must not introduce Radix UI (`@radix-ui/react-checkbox`) or external form libraries that bloat bundle sizes or risk React 19 compatibility conflicts.
- **Strict Accessibility (WCAG 2.1 AA)**: Must retain native keyboard navigation (`Tab` to focus, `Space` to toggle), form validation, and screen reader announcements (`checked`, `disabled`, `required`).
- **File Size Invariant (< 250 LOC)**: The component must remain concise, modular, and self-contained (< 80 LOC).

---

## 2. Options Considered

### Option 1 (Selected): Zero-Dependency Accessible Atelier Checkbox (`sr-only` Native Input + Custom SVG Checkmark)
Build a bespoke React component (`src/components/ui/Checkbox.tsx`) utilizing the standard headless accessible pattern:
- A real native `<input type="checkbox" className="sr-only" ... />` is embedded inside a wrapping `<label>`.
- A styled indicator element (`h-4 w-4 rounded border border-neutral-700 bg-neutral-900 transition-colors`) displays the bespoke atelier visual design:
  - Unchecked: `border-neutral-700 bg-neutral-900/80 hover:border-neutral-500`
  - Checked (Amber Accent): `bg-amber-500 border-amber-500 text-neutral-950`
  - Checked (Emerald Accent for Active/Live): `bg-emerald-500 border-emerald-500 text-neutral-950`
  - Keyboard Focus: `peer-focus-visible:ring-2 peer-focus-visible:ring-amber-400 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-neutral-950`
  - Disabled: `opacity-50 cursor-not-allowed`
- Contains an inline minimal vector SVG checkmark that scales into view with micro-transition.

### Option 2: Radix UI Checkbox Primitive (`@radix-ui/react-checkbox`)
Install the `@radix-ui/react-checkbox` package commonly used in standard shadcn/ui distributions.
- *Trade-offs*:
  - *Pros*: Built-in indeterminate state support and Radix UI primitive standard.
  - *Cons*: Adds a runtime dependency to `package.json`, carries minor risk of peer dependency friction on React 19.3.0, and increases node_modules weight for a straightforward input requirement.

### Option 3: Pure CSS `accent-color` Customization
Retain standard `<input type="checkbox">` elements and apply the CSS `accent-color: #f59e0b` property via Tailwind utility `accent-amber-500`.
- *Trade-offs*:
  - *Pros*: Zero new component files, zero LOC additions.
  - *Cons*: Still delegates rendering to the host operating system. The box geometry, border thickness, unchecked background, and checkmark glyph vary drastically between Windows, macOS, and mobile browsers, failing to achieve an authentic bespoke luxury standard.

---

## 3. Deep Trade-Off Matrix

| Evaluation Criteria | Option 1: Zero-Dep Atelier Checkbox [WINNER] | Option 2: Radix UI Checkbox | Option 3: Pure CSS accent-color |
| :--- | :--- | :--- | :--- |
| **Atelier Brand & Visual Luxury** | **Highest (Custom SVG, exact palette)** | High (Tailwind-styled indicator) | Low (OS-rendered square & glyph) |
| **Cross-Platform Consistency** | **Identical across all OS/browsers** | Identical across all OS/browsers | Divergent (OS-dependent) |
| **Dependency Overhead** | **Zero (0 new packages)** | 1 npm package (`@radix-ui`) | Zero (0 new packages) |
| **Keyboard & a11y Compliance** | **Full (Native hidden input)** | Full (ARIA primitive) | Full (Native input) |
| **Implementation Footprint** | **~65 LOC in single UI component** | ~85 LOC + package install | ~4 inline class changes |

---

## 4. Decision: Option 1 — Zero-Dependency Accessible Atelier Checkbox

We adopt Option 1. We create a reusable, accessible custom checkbox component at `src/components/ui/Checkbox.tsx` and replace all raw `<input type="checkbox">` usages across the website.

### 4.1 Structural & Technical Contracts

1. **Component Interface (`src/components/ui/Checkbox.tsx`)**:
   ```typescript
   export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
     label?: React.ReactNode;
     description?: string;
     accentColor?: 'amber' | 'emerald';
   }
   ```
2. **DOM Geometry & a11y Architecture**:
   - Outermost element is an interactive `<label className="inline-flex items-start gap-3 cursor-pointer select-none">`.
   - Hidden native input: `<input type="checkbox" className="sr-only peer" {...props} />` ensuring keyboard `Tab` stops, native `Space` key toggles, form resets, and screen reader announcements operate out of the box.
   - Indicator box: A sibling `span` utilizing Tailwind's `peer` selector:
     - Default unchecked: `h-4 w-4 shrink-0 rounded-[4px] border border-neutral-700 bg-neutral-900 transition-all duration-150`
     - Checked state: `peer-checked:bg-amber-500 peer-checked:border-amber-500 text-neutral-950`
     - Emerald variant: `peer-checked:bg-emerald-500 peer-checked:border-emerald-500`
     - Keyboard focus: `peer-focus-visible:ring-2 peer-focus-visible:ring-amber-400 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-neutral-950`
     - Disabled state: `peer-disabled:opacity-50 peer-disabled:cursor-not-allowed`
   - Checkmark Glyph: Minimal inline SVG checkmark rendered with SVG `stroke-dashoffset` or opacity transition (`peer-checked:opacity-100 opacity-0`).

3. **Adoption Surface**:
   - `src/components/admin/journal/JournalFormCoordinator.tsx` (Publish toggle)
   - `src/components/admin/journal/JournalBasicInfoFields.tsx` (Auto-slug toggle)
   - `src/components/admin/form/BasicInfoFields.tsx` (Featured product & Active visibility toggles)

---

## 5. Failure & Edge-Case Behavior

| Failure Scenario | System Handling |
| :--- | :--- |
| Keyboard navigation (No mouse) | User navigates via `Tab`; the visual indicator displays high-contrast amber focus ring; pressing `Space` toggles checked state via native browser events. |
| Form reset event | Form `<form onReset>` automatically clears checked state through the native underlying input; visual indicator updates synchronously. |
| Long label wrapping on mobile screens | Flex layout with `items-start` and `shrink-0` on the indicator box prevents the checkbox from stretching or distorting when labels span multiple lines. |
| Disabled field interaction | Native `disabled` prop on the underlying input prevents user clicks, spacebar events, and form submission payloads. |

---

## 6. Consequences

### 6.1 Positive Consequences
- **Elevated Brand Cohesion**: Eliminates jarring blue OS controls in favor of warm, luxurious amber/gold atelier styling.
- **Flawless a11y & Performance**: 100% compliant with WCAG AA accessibility while maintaining zero runtime overhead and zero third-party dependencies.
- **Future-Proof Reusability**: Provides a standardized primitive for all future public and administrative forms across FRG Parfume.

### 6.2 Accepted Trade-Offs
- Tri-state / indeterminate checkboxes are not supported out of the box (unnecessary for current binary boolean toggles).



