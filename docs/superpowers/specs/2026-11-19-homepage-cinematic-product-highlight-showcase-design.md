# Homepage Cinematic Product Highlight Showcase Specification

- **Date:** 2026-11-19
- **Status:** Approved
- **Refs:** ADR-0009, ADR-0007, ADR-0005, ADR-0004

---

## 1. Executive Summary
This specification defines the visual architecture, data model, and interaction mechanics for the **Homepage Cinematic Product Highlight Showcase** (`<ProductHighlightShowcase />`) on FRG Parfume. Mirroring Rhen Atelier's flagship product showcase (`rhenatelier.store/#produk`), this component replaces the static 4-card grid on the Homepage with an immersive, chapter-based carousel stage that rotates through 4 signature fragrances with ambient chromatic lighting, poetic narrative memories, and interactive progress-bar pagination.

---

## 2. Information & UX Architecture

### 2.1 Section Anatomy
```
┌────────────────────────────────────────────────────────────────────────┐
│ HIGHLIGHT PRODUK                                                       │
│ Temukan ingatanmu.               Empat wangi. Empat cerita yang dekat. │
├───────────────────────────────────┬────────────────────────────────────┤
│ — BABAK SATU · CHAPTER ONE        │                            01 / 04 │
│ Sello Cendana                     │                                    │
│ Keheningan sakral sebelum dunia   │            [ HERO BOTTLE ]         │
│ terjaga.                          │         (Atmospheric Studio Glow)  │
│                                   │                                    │
│ Sejuknya pagi yang pelan-pelan    │                                    │
│ merayap hangat...                 │                                    │
│                                   │                                    │
│ Sandalwood · Cardamom · Amber     │                                    │
│ Rp 195.000                        │                                    │
│ [Lihat produk] [Baca ceritanya ↗] │             EAU DE PARFUM · 50 ML  │
├───────────────────────────────────┴────────────────────────────────────┤
│ [img] 01 Sello Cendana ===   [img] 02 Noir Mystique   ...   [||] [<] [>]│
└────────────────────────────────────────────────────────────────────────┘
```

### 2.2 Autoplay & Progress Mechanics
- **Slide Duration:** 6000ms (`HL_DURATION = 6000`).
- **Progress Track:** Active tab shows an animated horizontal bar growing linearly from `0%` to `100%` over 6000ms using CSS transition or requestAnimationFrame.
- **Smart Pause on Interaction:**
  - Timer pauses when mouse hovers over the active content container (`HighlightSlideStage` and `HighlightControls`) or when any control button receives focus.
  - Hovering on empty viewport gutters or outer section vertical padding does **not** pause the slideshow.
  - Clicking a thumbnail tab or `<` / `>` button immediately transitions to that slide and resets the progress timer to 0.
  - Clicking the pause button `||` toggles autoplay on/off (icon toggles to `▶`).
- **Motion Accessibility:** Honors `prefers-reduced-motion` by disabling automatic slide transitions and crossfade effects.

---

## 3. Data Contracts & Content Model

### 3.1 Domain Interface (`src/types/index.ts`)
```typescript
export interface ProductHighlightStory {
  id: string;
  slug: string;
  chapterNumber: string; // e.g. "01 / 04"
  chapterBadge: string;  // e.g. "BABAK SATU · CHAPTER ONE"
  name: string;
  tagline: string;
  storyProse: string;
  accords: string;
  priceFormatted: string;
  volumeLabel: string;
  heroImage: string;
  thumbnailImage: string;
  ambientBg: string;     // e.g. "#03061A", "#1B0E2B", "#271007", "#15112D"
  ambientAccent: string; // e.g. "#8FA4FF", "#C9A8FF", "#EDAF65", "#C6B6F1"
  journalSlug?: string;
}
```

### 3.2 Curated 4 Highlight Stories (`src/lib/mock-data.ts`)
1. **Sello Cendana (`sello-cendana`):**
   - Chapter: `01 / 04` · `BABAK SATU · CHAPTER ONE`
   - Tagline: `Keheningan sakral sebelum dunia terjaga.`
   - Story: `Sejuknya pagi yang pelan-pelan merayap hangat. Kehangatan damar dan kayu cendana sakral berpadu dengan kapulaga liar, sebuah awal yang tenang untuk dibawa sepanjang hari.`
   - Accords: `Mysore Sandalwood · Cardamom · White Amber`
   - Ambient Bg: `#100d08`, Accent: `#EDAF65`
2. **Noir Mystique (`noir-mystique`):**
   - Chapter: `02 / 04` · `BABAK DUA · CHAPTER TWO`
   - Tagline: `Misteri malam pekat dalam hembusan oud dan nilam tua.`
   - Story: `Ketika pintu masuk membuka lorong malam temaram. Aroma lada hitam tajam melarut ke dalam kemewahan kulit berasap dan oud Kalimantan yang tinggal dekat di kulit.`
   - Accords: `Cambodian Oud · Incense · Dark Plum`
   - Ambient Bg: `#0b0814`, Accent: `#C9A8FF`
3. **Crimson Amber (`crimson-amber`):**
   - Chapter: `03 / 04` · `BABAK TIGA · CHAPTER THREE`
   - Tagline: `Sentuhan mawar damask dalam pelukan ambergris beludru.`
   - Story: `Satu gigitan kelopak mawar basah di tengah hening senja. Kelembutan bunga yang anggun, melunak oleh safron dan ambergris hangat, menciptakan jejak yang tak terlupakan.`
   - Accords: `Damask Rose · Saffron · Warm Ambergris`
   - Ambient Bg: `#16080a`, Accent: `#E88295`
4. **Priyayi Heritage (`priyayi-heritage`):**
   - Chapter: `04 / 04` · `BABAK EMPAT · CHAPTER FOUR`
   - Tagline: `Nostalgia manis madu dan tembakau bangsawan Jawa.`
   - Story: `Aroma ruang kerja berkayu jati tua. Asap tembakau Virginia berpadu madu hutan liar dan vanila Jawa, menghadirkan wibawa yang tenang dan bersahaja.`
   - Accords: `Virginia Tobacco · Java Vanilla · Spiced Honey`
   - Ambient Bg: `#140a04`, Accent: `#D49A5B`

---

## 4. Component Architecture & Decomposition

To prevent god files and strictly maintain all files under the 250 LOC invariant, the feature is decomposed into 3 atomic modules:

1. **`src/components/home/ProductHighlightShowcase.tsx` (< 120 LOC):**
   - Main container with section header (`HIGHLIGHT PRODUK`, `Temukan ingatanmu.`).
   - Manages state: `currentIndex`, `isPaused`, `progress`.
   - Handles `setInterval` / `requestAnimationFrame` logic and keyboard navigation (`ArrowLeft`, `ArrowRight`).
2. **`src/components/home/HighlightSlideStage.tsx` (< 120 LOC):**
   - Renders the split 2-column cinematic stage for the active story.
   - Smooth crossfade transitions between slides (`opacity`, `transform`).
   - Ambient CSS background gradient with `linear-gradient(90deg, var(--bg) 0%, transparent 85%)`.
   - Action buttons: Primary white pill `"Lihat produk"` linking to `/products/[slug]`, Secondary text link `"Baca ceritanya ↗"` linking to `/journal` or product detail.
3. **`src/components/home/HighlightControls.tsx` (< 110 LOC):**
   - Renders the 4 thumbnail tabs with progress bars.
   - Play/Pause toggle button (pure SVG icons).
   - Prev/Next circular navigation buttons.

---

## 5. Mobile Layout Specifications (< 640px)
- Stacks vertically into a seamless editorial card:
  - Hero bottle shot placed at the top (aspect ratio 4:5, height ~380px).
  - Background overlay gradient `linear-gradient(0deg, var(--bg) 0%, transparent 60%)` fading smoothly into the text.
  - Story text and dual CTAs flow naturally underneath.
  - Controls row at the bottom: 4 compact progress dots + Prev/Next buttons.

---

## 6. Verification Checklist
- [x] Autoplay cycles every 6000ms with a smooth linear progress bar.
- [x] Hovering over the stage pauses the timer cleanly.
- [x] Clicking any thumbnail tab immediately activates that slide.
- [x] Mobile view stacks vertically with 0 horizontal overflow.
- [x] Zero emojis used anywhere in the component (strict project invariant).
- [x] All 3 components strictly < 250 LOC (`npm run drift:check`).
- [x] Clean build and prerender on Next.js Turbopack (`npm run build:check`).

---

## 7. Post-Implementation Refinement (Addendum 2026-11-20, Commit `cd8f2f6`)

Selama penyempurnaan desain visual agar selaras dengan estetika Rhen Atelier, diterapkan perubahan berikut:
1. **Penyatuan Kanvas Gelap Kontinu**:
   - Blok header editorial mandiri (`HIGHLIGHT PRODUK`, `Temukan ingatanmu.`) di atas carousel dihapus. Seluruh showcase kini menjadi satu section hero berlatar belakang gelap pekat kontinu tanpa jeda header terpisah.
2. **Refinement Stage (`HighlightSlideStage.tsx`)**:
   - Judul parfum diformat serif besar dengan batasan lebar `max-w-[9ch]` untuk wrap 2 baris yang teratur.
   - Penambahan radial glow `ambientAccent`, counter chapter `01 / 04` besar di pojok kanan atas, serta label volume di pojok kanan bawah.
   - Hero image produk diberi blend `mix-blend-screen` dan filter `brightness-[0.78]` agar menyatu dengan latar belakang gelap.
3. **Refinement Kontrol Thumbnail (`HighlightControls.tsx`)**:
   - Bentuk pill diganti dengan kartu datar 56px dengan teks `BABAK 0X`, bar progres berwarna `ambientAccent`, dan transisi opacity untuk kartu aktif.
   - Tombol jeda/putar dan navigasi panah tetap dipertahankan dengan icon SVG native.
4. **Koreksi Boundary Hover Listener (`ProductHighlightShowcase.tsx`)**:
   - Listener `onMouseEnter` dan `onMouseLeave` dipindahkan dari elemen terluar `<section>` ke wrapper konten di dalam `.page-container`.
   - Mencegah jeda palsu (*false pause*) saat kursor mouse berada di gutter kosong layar lebar atau padding vertikal di luar kartu highlight dan thumbnail.
5. **State-Driven Styling pada Tombol Play/Pause (`HighlightControls.tsx`)**:
   - Tombol play/pause bertransisi dinamis mengikuti status `isPaused`:
     - Playing (`isPaused = false`): Subtle outline netral `border-[var(--line)] bg-[var(--surface)] text-[var(--muted)]` dengan icon `||`.
     - Paused (`isPaused = true`): High-visibility amber accent `border-amber-500/60 bg-amber-500/15 text-amber-500 dark:text-amber-400 shadow-sm` dengan icon `▶` (play).
