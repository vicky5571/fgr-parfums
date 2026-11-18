# Handover Document: Chromatic Ambient Hover Glow

- **Feature:** Chromatic Ambient Hover Glow (Rhen Atelier Mirroring)
- **Status:** Execution-Ready
- **Date:** 2026-11-18

---

## 1. Exact File Manifest & Changes

### A. `src/lib/formatters.ts`
**Change:** Add pure function `getProductThemeColor(product: Product): string`.

```typescript
export function getProductThemeColor(product: { notes?: FragrancePyramid; name?: string }): string {
  if (!product.notes) {
    return '#1F3BD6'; // Fallback Atelier Blue
  }
  const allNotes = [...product.notes.top, ...product.notes.middle, ...product.notes.base].join(' ').toLowerCase();

  if (allNotes.includes('rose') || allNotes.includes('saffron') || allNotes.includes('crimson')) {
    return '#9E2A2B'; // Crimson Rose Amber
  }
  if (allNotes.includes('oud') || allNotes.includes('incense') || allNotes.includes('plum')) {
    return '#6E44B8'; // Mystic Deep Violet
  }
  if (allNotes.includes('tobacco') || allNotes.includes('honey')) {
    return '#8C4320'; // Spiced Honeyed Tobacco
  }
  if (allNotes.includes('sandalwood') || allNotes.includes('amber') || allNotes.includes('cedar')) {
    return '#C57A24'; // Warm Sandalwood Amber
  }
  if (allNotes.includes('vetiver') || allNotes.includes('moss') || allNotes.includes('patchouli')) {
    return '#336B4D'; // Earthy Vetiver Moss
  }
  if (allNotes.includes('bergamot') || allNotes.includes('citrus') || allNotes.includes('neroli')) {
    return '#D48B28'; // Solar Citrus Gold
  }
  return '#1F3BD6';
}
```

---

### B. `src/app/globals.css`
**Change:** Add overflow-x guard and `.pcard-glow` utility.

```css
html, body {
  overflow-x: clip;
}

/* Rhen Atelier Atmospheric Chromatic Hover Glow */
.pcard-glow {
  position: absolute;
  z-index: -1;
  left: -22%;
  right: -22%;
  top: 0;
  margin-top: -16%;
  aspect-ratio: 1 / 1.15;
  border-radius: 50%;
  filter: blur(24px);
  pointer-events: none;
  background: radial-gradient(
    closest-side,
    color-mix(in srgb, var(--c, #1F3BD6) 75%, transparent),
    color-mix(in srgb, var(--c, #1F3BD6) 35%, transparent) 60%,
    transparent
  );
  opacity: 0;
  transform: scale(0.85);
  transition: opacity 0.7s cubic-bezier(0.16, 1, 0.3, 1), transform 0.7s cubic-bezier(0.16, 1, 0.3, 1);
  will-change: opacity, transform;
}

.group:hover .pcard-glow {
  opacity: 1;
  transform: scale(1);
}
```

---

### C. `src/components/catalog/ProductCard.tsx`
**Change:** Import `getProductThemeColor`, wrap in `relative isolate`, and mount `<span className="pcard-glow" ... />`.

```tsx
import { formatRupiah, getStartingPrice, getOverallProductStatus, getProductThemeColor } from '../../lib/formatters.ts';

// In ProductCard component:
const themeColor = getProductThemeColor(product);

return (
  <Link
    href={`/products/${product.slug}`}
    className="group relative isolate flex flex-col h-full transition-all duration-300"
  >
    {/* Atmospheric Chromatic Glow Orb */}
    <span
      className="pcard-glow"
      style={{ '--c': themeColor } as React.CSSProperties}
      aria-hidden="true"
    />

    {/* 4:5 Portrait Image Container — Rhen Atelier Minimalist Full-Bleed */}
    ...
```

---

## 2. Explicit "Do Not Touch" List
- `src/types/index.ts` — SSOT remains pristine.
- `src/lib/whatsapp.ts` — WhatsApp checkout engine remains untouched.
- `src/lib/mock-data.ts` — Data remains untouched.

---

## 3. Execution Order & Verification Gates
1. Update `src/lib/formatters.ts` & update tests in `tests/formatters.test.ts`. Run `npm test`.
2. Update `src/app/globals.css`.
3. Update `src/components/catalog/ProductCard.tsx`.
4. Run `npm run drift:check && npm test && npm run build:check`.
5. Update `docs/SESSION_STATE.md` and commit.
