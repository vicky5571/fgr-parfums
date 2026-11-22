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
**Change:** Add overflow-x guard and calibrated `.pcard-glow` utility.

```css
html, body {
  overflow-x: clip;
}

/* Rhen Atelier Atmospheric Chromatic Hover Glow */
.pcard-glow {
  position: absolute;
  z-index: 0;
  left: -12%;
  right: -12%;
  top: 0;
  margin-top: -10%;
  aspect-ratio: 1 / 1.1;
  border-radius: 50%;
  filter: blur(28px);
  pointer-events: none;
  background: radial-gradient(
    closest-side,
    color-mix(in srgb, var(--c, #1F3BD6) 75%, transparent),
    color-mix(in srgb, var(--c, #1F3BD6) 38%, transparent) 65%,
    color-mix(in srgb, var(--c, #1F3BD6) 12%, transparent) 85%,
    transparent
  );
  opacity: 0;
  transform: scale(0.9);
  transition: opacity 0.6s cubic-bezier(0.16, 1, 0.3, 1), transform 0.6s cubic-bezier(0.16, 1, 0.3, 1);
  will-change: opacity, transform;
}

.group:hover .pcard-glow {
  opacity: 0.95;
  transform: scale(1.08);
}
```

---

### C. `src/components/catalog/ProductCard.tsx` & `src/components/catalog/CatalogViewer.tsx`
**Change:** Stacking context separation and foreground elevation.

1. **`CatalogViewer.tsx`**: Add `isolate` to the product grid `<div className="grid ... isolate">` so all cards share one stacking context.
2. **`ProductCard.tsx`**: Remove card-level `isolate` from `<Link className="group relative flex flex-col h-full ...">`, mount `<span className="pcard-glow" />` at background layer, and wrap foreground elements (portrait image container and typography block) with `relative z-10`.

```tsx
import { formatRupiah, getStartingPrice, getOverallProductStatus, getProductThemeColor } from '../../lib/formatters.ts';

// In ProductCard component:
const themeColor = getProductThemeColor(product);

return (
  <Link
    href={`/products/${product.slug}`}
    className="group relative flex flex-col h-full transition-all duration-300"
  >
    {/* Atmospheric Chromatic Glow Orb — Stays in background layer */}
    <span
      className="pcard-glow"
      style={{ '--c': themeColor } as React.CSSProperties}
      aria-hidden="true"
    />

    {/* 4:5 Portrait Image Container — Elevated to z-10 to prevent neighboring card occlusion */}
    <div className="relative z-10 aspect-[4/5] w-full overflow-hidden bg-black/60">
      ...
    </div>

    {/* Typography & Pricing Block — Elevated to z-10 */}
    <div className="relative z-10 flex flex-1 flex-col pt-3.5 pb-2">
      ...
    </div>
  </Link>
);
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
