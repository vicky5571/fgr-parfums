# Handover Document: Homepage Cinematic Product Highlight Showcase

- **Feature:** Product Highlight Showcase (Rhen Atelier Mirroring on Homepage)
- **Status:** Execution-Ready
- **Date:** 2026-11-19

---

## 1. Exact File Manifest & Change Instructions

### A. `src/types/index.ts`
**Instruction:** Append `ProductHighlightStory` interface:
```typescript
export interface ProductHighlightStory {
  id: string;
  slug: string;
  chapterNumber: string;
  chapterBadge: string;
  name: string;
  tagline: string;
  storyProse: string;
  accords: string;
  priceFormatted: string;
  volumeLabel: string;
  heroImage: string;
  thumbnailImage: string;
  ambientBg: string;
  ambientAccent: string;
  journalSlug?: string;
}
```

---

### B. `src/lib/mock-data.ts`
**Instruction:** Export `HIGHLIGHT_STORIES: ProductHighlightStory[]` featuring:
1. Sello Cendana (`01 / 04`, `#100d08`, `#EDAF65`)
2. Noir Mystique (`02 / 04`, `#0b0814`, `#C9A8FF`)
3. Crimson Amber (`03 / 04`, `#16080a`, `#E88295`)
4. Priyayi Heritage (`04 / 04`, `#140a04`, `#D49A5B`)

---

### C. `src/lib/catalog.ts`
**Instruction:** Export query helper:
```typescript
import { HIGHLIGHT_STORIES } from './mock-data.ts';
import type { ProductHighlightStory } from '../types/index.ts';

export function getHighlightStories(): ProductHighlightStory[] {
  return HIGHLIGHT_STORIES;
}
```

---

### D. `src/components/home/HighlightSlideStage.tsx`
**Instruction:** Create slide stage:
- Split 2-column layout.
- Left: Chapter badge, Display Serif name, italic tagline, story prose, accords, price, dual buttons (`Lihat produk`, `Baca ceritanya ↗`).
- Right: Large bottle hero image with ambient chromatic spotlight, `01 / 04` top-right, `EAU DE PARFUM · 50 ML` bottom-right.
- Smooth crossfade transitions between slides.

---

### E. `src/components/home/HighlightControls.tsx`
**Instruction:** Create control track:
- 4 thumbnail tabs with thumbnail image, chapter badge, and animated linear progress line.
- Play/Pause toggle button (pure SVG icons).
- Circular Prev (`<`) and Next (`>`) SVG buttons.

---

### F. `src/components/home/ProductHighlightShowcase.tsx`
**Instruction:** Create coordinator:
- Section header: `HIGHLIGHT PRODUK`, `Temukan ingatanmu.`, subtitle on the right.
- Manages `currentIndex`, `isPaused`, `progress`.
- 6000ms timer with pause on hover/focus.
- Assembles `<HighlightSlideStage />` and `<HighlightControls />`.

---

### G. `src/app/page.tsx`
**Instruction:**
- Replace the static 4-card grid below Hero with `<ProductHighlightShowcase />`.
- Maintain wide CTA button to `/catalog`.

---

## 2. Explicit "Do Not Touch" List
- `src/lib/whatsapp.ts` — Order formatting logic remains untouched.
- `src/app/cart/*` — Cart system remains untouched.
- `src/app/catalog/*` — Catalog route remains untouched.
- `src/app/products/[slug]/*` — Product detail view remains untouched.

---

## 3. Numbered Execution Order
1. Update `src/types/index.ts` with `ProductHighlightStory`.
2. Add `HIGHLIGHT_STORIES` in `src/lib/mock-data.ts` and `getHighlightStories()` in `src/lib/catalog.ts`. Add unit test in `tests/catalog.test.ts`. Run `npm test`.
3. Create `src/components/home/HighlightSlideStage.tsx`.
4. Create `src/components/home/HighlightControls.tsx`.
5. Create `src/components/home/ProductHighlightShowcase.tsx`.
6. Update `src/app/page.tsx` to mount `<ProductHighlightShowcase />`.
7. Run verification gates: `npm run drift:check && npm test && npm run build:check`.
8. Update `docs/SESSION_STATE.md` and commit to git.

---

## 4. Acceptance Criteria Checklist
- [ ] 4 stories cycle automatically every 6 seconds with an animated progress line.
- [ ] Hovering over the stage pauses the rotation.
- [ ] Clicking any thumbnail tab switches to that story immediately.
- [ ] Pause/Play button toggles autoplay cleanly.
- [ ] Prev and Next buttons cycle through slides with wraparound.
- [ ] Zero emojis anywhere in UI (enforced by `drift:check`).
- [ ] Every component strictly < 250 LOC.
- [ ] All pages compile cleanly in Next.js Turbopack (`npm run build:check`).
