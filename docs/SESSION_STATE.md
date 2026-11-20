# Session State — FRG Parfume

## Current Status
- **Active Phase:** Full-Bleed Video Scrollytelling Hero (ADR-0015) — Complete
- **Date:** 2026-11-21
- **Status:** Komponen VideoStoryHero telah berhasil diimplementasikan di homepage (/), menggantikan HeroSection lama. Menyajikan scrollytelling 300vh dengan pinned stage 100dvh, continuous background video loop dengan poster fallback resolusi tinggi, scrim gelap berstandar WCAG AA, tombol playback di pojok kanan bawah, dan narasi 3 babak yang bertransisi mulus via scroll. Seluruh verification gates lulus (40/40 tests, drift check, build 30/30 halaman sukses).

---

## Full-Bleed Video Scrollytelling Hero (ADR-0015) — Implemented
- [x] `src/components/home/VideoStoryHero.tsx` (209 LOC) — komponen scrollytelling setinggi 300vh dengan pinned stage 100dvh terisolasi, pemutar video latar loop + fallback poster gambar produk resolusi tinggi (`sello-cendana-01.jpeg`), scrim gelap `bg-black/45` untuk kontras WCAG AA, tombol toggle playback di pojok kanan bawah ("Jeda video" / "Putar video"), dan interpolasi matematis rAF progress scroll untuk transisi 3 babak narasi (Brand Manifesto, After Sunrise Spotlight, Inline Pyramid Notes Breakdown).
- [x] `src/app/page.tsx` (52 LOC) — menggantikan import dan mount `<HeroSection />` lama dengan `<VideoStoryHero />` di paling atas halaman depan, mempertahankan `ProductHighlightShowcase` tepat di bawahnya.
- [x] ADR-0015, Spec, Plan, dan Handover telah lengkap dan tersinkronisasi.
- [x] Verifikasi: drift check lolos, 40/40 tests lolos, build 30/30 halaman sukses.

---

## Header Home Link & Expanding Underline Active Animation — Implemented
- [x] `src/components/common/Header.tsx` (167 LOC) — menambahkan link navigasi `Home` (`href="/"`, aktif saat `pathname === '/'`) di desktop nav dan mobile drawer menu. Memperbarui animasi underline indikator aktif menjadi expanding bloom dari titik tengah (`origin-center`, `scale-x-100 opacity-100` saat aktif, dan `scale-x-0 opacity-0 group-hover:scale-x-100 group-hover:opacity-50` saat hover) dengan transisi `cubic-bezier(0.16, 1, 0.3, 1)` durasi 300ms serta `motion-reduce:transition-none`.
- [x] ADR-0007 dan Spec disinkronkan.
- [x] Verifikasi: drift check lolos, 40/40 tests lolos, build 30/30 halaman sukses.

---

## Fragrance Note Filter Ink Bleed Active Animation — Implemented
- [x] `src/components/catalog/FragranceNoteFilter.tsx` (107 LOC) — mengintegrasikan subkomponen `NotePill` dengan efek penyerapan tetesan wewangian (ink bleed): lapisan latar `span` terisolasi mekar dari tengah (`scale-0` ke `scale-100` dengan `bg-[var(--accent-soft)]`), feedback taktil klik (`active:scale-[0.96]`), ambient halo glow lembut, dan hover pre-tint lembut. Zero layout shift pada multi-row flex-wrap, 100% pure CSS Tailwind v4, dan aman prefers-reduced-motion.
- [x] ADR-0012 dan Spec disinkronkan dengan deskripsi ink bleed active animation.
- [x] Verifikasi: drift check lolos, 40/40 tests lolos, build 30/30 halaman sukses.

---

## Catalog Category Filter Gliding Active Indicator — Implemented
- [x] `src/components/catalog/CategoryFilter.tsx` (100 LOC) — menggantikan pergantian hard-cut garis bawah statis dengan indikator underline tunggal yang meluncur mulus (gliding) antar tab menggunakan `translate3d(x, y, 0)` dan `transition: all 300ms cubic-bezier(0.16, 1, 0.3, 1)`. Lebar dan posisi X/Y dihitung secara reaktif dari bounding layout tab aktif, lengkap dengan event listener resize window dan fallback SSR statis saat initial prerender untuk mencegah hydration mismatch.
- [x] ADR-0012 dan Spec disinkronkan dengan deskripsi indikator aktif dinamis.
- [x] Verifikasi: drift check lolos, 40/40 tests lolos, build 30/30 halaman sukses.

---

## Highlight Showcase Hover Pause Boundary & Button State — Implemented
- [x] `src/components/home/ProductHighlightShowcase.tsx` (99 LOC) — memindahkan listener `onMouseEnter` dan `onMouseLeave` dari `<section>` terluar ke wrapper `div` di dalam `.page-container` yang tepat membungkus kartu highlight dan 4 thumbnail controls. Mencegah rotasi otomatis terjeda saat kursor berada di area kosong/gutter hitam di luar kartu.
- [x] `src/components/home/HighlightControls.tsx` (132 LOC) — tombol play/pause kini bertransisi visual dinamis: saat autoplay aktif (`isPaused = false`) tampil netral subtle dengan icon `||`, saat dijeda (`isPaused = true`) tampil ter-highlight warna aksen amber (`border-amber-500/60 bg-amber-500/15 text-amber-500`) dengan icon `▶`.
- [x] ADR-0009, Spec, dan Plan diperbarui dengan addendum koreksi event listener boundary dan play/pause button state styling.
- [x] Verifikasi: drift check lolos, 40/40 tests lolos, build 30/30 halaman sukses.

---

## Process Audit & ADR/Spec/Plan Formalization — Completed
- [x] ADR-0011 (`docs/adr/0011-editorial-teasers-shared-canvas-architecture.md`), Spec, dan Plan untuk Editorial Teasers 2-kolom shared canvas.
- [x] ADR-0012 (`docs/adr/0012-unified-atelier-editorial-surface-architecture.md`), Spec, dan Plan untuk Rhen Atelier Editorial Surface di seluruh rute publik (/products/[slug], /catalog, /bespoke, /journal).
- [x] ADR-0013 (`docs/adr/0013-parallax-brand-manifesto-architecture.md`), Spec, dan Plan untuk Parallax Brand Manifesto (3-tier layering, IntersectionObserver-gated rAF).
- [x] ADR-0014 (`docs/adr/0014-polymorphic-interactive-hover-button-and-cart-action.md`), Spec, dan Plan untuk Polymorphic Interactive Hover Button & Header Cart action.
- [x] ADR-0010 & Spec Storytelling disinkronkan dengan fixed sky ramp (`getSkyPalette`), continuous sun arc (`sunProgress`), dan single canvas (`NoteStorySky.tsx`).
- [x] ADR-0009 & Spec Showcase disinkronkan dengan Rhen Atelier dark canvas hero dan thumbnail flat cards.
- [x] Index `docs/adr/README.md` diperbarui lengkap (ADR-0001 s.d. ADR-0014).
- [x] Seluruh verification gates lulus: drift check lolos, 40/40 tests lolos, build 30/30 halaman lolos.

---

## Hero Catalog Interactive Hover Button — Implemented
- [x] `src/components/ui/InteractiveHoverButton.tsx` (125 LOC) — ditingkatkan menjadi polymorphic (mendukung `href` SPA Link dan native `<button>`), zero-dependency dengan inline SVG panah native (menggantikan kebutuhan `lucide-react` dan `@/lib/utils`), varian token (`amber`, `default`, `accent`), dan animasi ekspansi dot `scale-[100.8]`.
- [x] `src/components/catalog/HeroSection.tsx` (70 LOC) — tombol utama "Jelajahi Katalog" diganti dari `<Link>` statis menjadi `<InteractiveHoverButton href="/catalog" variant="amber">` dengan titik amber yang mekar memenuhi pill saat hover.
- [x] Verifikasi: drift check lolos, 40/40 test lolos, build 30/30 halaman lolos.

---

## Editorial Teasers Restyle — Implemented
- [x] Plan: `docs/superpowers/plans/2026-11-21-editorial-teasers-restyle.md` (checkpoint 3 disetujui).
- [x] `src/components/home/EditorialTeasers.tsx` (baru, 75 LOC) — dua kolom hairline (divide-x/y) tanpa kartu; eyebrow violet, judul serif, link `↗` konsisten; thumbnail cover jurnal dari JPEG nyata; kolom bespoke dengan tint `var(--accent)` halus.
- [x] `src/app/page.tsx` — blok teaser lama diganti `<EditorialTeasers latestArticle={latestArticle} />`; import `Link` yang sudah tidak dipakai dihapus (52 LOC).
- [x] Verifikasi: drift ✅, test 40/40 ✅, build ✅, runtime HTML ✅ (tidak ada kartu lama/arrow `→`, cover `crimson-amber-01.jpeg` tampil).

---

## Parallax Brand Manifesto — Implemented
- [x] `src/components/home/BrandManifesto.tsx` (baru, 159 LOC) — section full-bleed ~85vh dengan tiga layer parallax: radial glow ungu (`var(--accent)` via `color-mix`, drift 0.25×), orbit rings (drift 0.10×), dan grain SVG `feTurbulence` statis. Copy identik, eyebrow violet (amber dihapus), quote 3 baris, progress hairline mengikuti scroll.
- [x] Scroll listener passive + rAF, di-gate `IntersectionObserver` (tidak bekerja saat offscreen), di-disconnect saat unmount. `prefers-reduced-motion` mematikan transform & entrance animation.
- [x] `src/app/page.tsx` — blok manifesto statis diganti `<BrandManifesto />`.
- [x] Keputusan user: abstract gradient (bukan foto produk), motivasi parallax (bukan scrollytelling panjang).
- [x] Verifikasi: drift ✅, test 40/40 ✅, build ✅, runtime HTML ✅ (glow, rings, grain, copy baru tampil).

---

## Journal Restyle — Implemented
- [x] `src/lib/mock-journal.ts` — perbaikan bug: `coverImage` pointing ke file `.svg` yang tidak ada → JPEG produk nyata (`sello-cendana-01`, `noir-mystique-01`, `crimson-amber-01`).
- [x] `src/lib/journal.ts` — helper murni `formatArticleDate()` (UTC-stable, Bahasa Indonesia) dipakai feed & detail.
- [x] `src/app/journal/page.tsx` — placeholder "FRG Atelier Archives" diganti `next/image` full-bleed; kartu featured/secondary dihapus → artikel unggulan + daftar arsip bercahaya hairline; amber → `var(--accent)`; CTA disatukan jadi "Baca esai ↗".
- [x] `src/app/journal/[slug]/page.tsx` — cover image ditambahkan, tanggal diformat, drop cap & related banner memakai `var(--accent)`.
- [x] Verifikasi: drift ✅, test 40/40 ✅, build ✅, runtime HTML ✅ (tidak ada placeholder/.svg/ISO date; gambar & CTA baru tampil).

---

## Bespoke Page Restyle — Implemented
- [x] `src/app/bespoke/page.tsx` — kartu process & concierge dihapus; hero atmospheric dengan radial glow `var(--accent-soft)` + headline serif dua baris; 4 langkah jadi editorial numbered timeline dengan hairline (tanpa box); CTA tunggal berulang (pill `var(--ink)` + `↗`) — amber & hijau dihapus, badge "Slot Terbatas" dihapus. Copy dipecah jadi paragraf pendek. 182 LOC.
- [x] Verifikasi: drift ✅, test 40/40 ✅, build ✅, runtime HTML ✅ (tidak ada amber/green CTA, kartu, atau badge lama).

---

## Catalog Filter Restyle — Implemented
- [x] `src/components/catalog/CatalogViewer.tsx` — kartu filter `rounded-2xl border bg-surface` dihapus; judul "Koleksi / Katalog Wewangian" + jumlah hasil jadi header editorial langsung di kanvas.
- [x] `src/components/catalog/CategoryFilter.tsx` — tombol pill ungu terisi → tab editorial mono dengan underline accent, hairline border bawah.
- [x] `src/components/catalog/FragranceNoteFilter.tsx` — chip scroll horizontal yang terpotong → tag wrap hairline; label "Filter Aroma (Fragrance Note):" → "Telusuri Aroma"; disclosure "Tampilkan N aroma lainnya" (default 14 tag, selected note selalu tampil).
- [x] Logika filter & SSOT tidak berubah; `aria-pressed` + focus-visible dipertahankan. Verifikasi: drift ✅, test 40/40 ✅, build ✅, runtime HTML ✅.

---

## Product Note Storytelling (ADR-0010) — Implemented
- [x] **Planning artifacts:** `docs/adr/0010-per-product-note-storytelling.md`, spec `2026-11-20-product-note-storytelling-design.md`, plan `2026-11-20-product-note-storytelling.md`, handover `handover-product-note-storytelling.md`.
- [x] **SSOT (`src/types/index.ts`):** `NoteLayer`, `NoteStory`, `Product.noteStories?`.
- [x] **DB (`supabase/migrations/20261120000001_add_product_note_stories.sql`):** kolom nullable `story_tagline` & `story_paragraph` di `product_notes`.
- [x] **Data:** mapper `catalog.ts` + nested select; seed 42 story di `src/lib/mock-note-stories.ts` (dipakai `mock-data.ts`); persistence Supabase diekstrak ke `src/lib/note-persistence.ts` agar `catalog-mutations.ts` tetap < 250 LOC.
- [x] **Pure logic:** `getNoteStory()` dengan fallback Bahasa Indonesia; `getSkyPalette(progress)` dengan fixed sky ramp ala Rhen (`#C9A3C1` → `#C884A2` → `#A64EA4` → `#743B94` → `#3B2159`) dan foreground kontras maksimal (>= 4.5:1). Tidak bergantung pada produk/notes, sehingga warna awal & akhir identik untuk semua parfum berapa pun jumlah step-nya. File lama `product-story-colors.ts` dihapus; 6 unit test.
- [x] **Admin:** `NoteStoryFields.tsx` (textarea tagline/paragraf), `FragrancePyramidFields.tsx` sinkron tambah/hapus note, `ProductFormCoordinator.tsx` state & payload.
- [x] **UI:** `NoteStoryStage.tsx` (teks note aktif), `NoteStorySky.tsx` (orb + wave SVG dalam satu lapisan visual penuh panel, `suppressHydrationWarning`), dan `NoteStoryScrollytelling.tsx` (sticky + IntersectionObserver + scroll progress via rAF, desktop-first SSR, mode statis untuk mobile & reduced-motion), dipasang di `src/app/products/[slug]/page.tsx` setelah grid. Rail kiri & stage kanan kini berbagi satu kanvas langit tanpa pemisah gelap (layout ala Rhen); teks memakai `currentColor` + opacity agar adaptif terhadap terang/gelapnya langit.
- [x] **Verifikasi:** `drift:check` ✅, `npm test` 40/40 ✅, `build:check` 30/30 ✅, runtime HTML ✅ (zero hydration mismatch).
- [ ] **Prerequisite eksternal:** Supabase belum terhubung — edit story di admin masih in-memory (reset saat restart). Perlu `.env.local` agar persist.

---

## Redesign This Session — Rhen Atelier-inspired Highlight
- [x] `src/components/home/ProductHighlightShowcase.tsx` — blok header editorial (`HIGHLIGHT PRODUK`, `Temukan ingatanmu.`) dihapus; panel kini jadi hero satu section. Timer rotasi & smart-pause tidak berubah.
- [x] `src/components/home/HighlightSlideStage.tsx` — kartu bersektor diganti kanvas gelap kontinu: eyebrow dengan garis tipis, judul serif `max-w-[9ch]` (wrap 2 baris), glow radial `ambientAccent`, gambar `object-cover` + `brightness-[0.78]` + overlay `mix-blend-screen`, counter `01 / 04` besar serif kanan-atas, volume label kanan-bawah.
- [x] `src/components/home/HighlightControls.tsx` — thumbnail pill diganti kartu datar: gambar 56px, label `BABAK 0X`, progress bar berwarna `ambientAccent`, active state via opacity. Tombol pause/prev/next dipertahankan.
- [x] Invariants: tanpa field domain baru (memakai `chapterNumber`, `chapterBadge`, dll.), semua file < 250 LOC, zero-emoji, responsif, pause control tetap ada.
- [x] `src/components/common/Header.tsx` — cart button di-upgrade: pill tipis → icon button lingkaran 44px dengan badge jumlah di pojok (`9+` cap), `active:scale-95`, `focus-visible` outline, badge hanya muncul setelah hidrasi & count > 0 (menghilangkan flash `0`). "WA Ready" direduksi jadi status dot + teks ghost tanpa pill. Urutan utilitas: WA Ready → theme → cart → menu.
- [x] **Product Detail Page redesign (Rhen Atelier-inspired):**
  - `src/app/products/[slug]/page.tsx` — editorial borderless right column: ikon botanis SVG, eyebrow `KATEGORI · EAU DE PARFUM · {varian}`, judul serif 7xl, tabel notes inline; section "Piramida Aroma" bawah dihapus.
  - `src/components/product/ProductNotesTable.tsx` (baru) — baris Top/Heart/Base dengan divider accent + link edukatif ke journal `arsitektur-piramida-wewangian`; longevity/sillage jadi baris ringkas.
  - `src/components/product/ProductGallery.tsx` — frame full-bleed `aspect-4/5` + `object-cover`; thumbnail persegi panjang rapat tanpa padding.
  - `src/components/product/ProductDetailClient.tsx` — kartu besar dilepas; harga serif inline, varian/qty pakai divider, dua CTA tetap (pill) + toast.
  - `src/components/product/VariantSelector.tsx` — pill → teks serif minimal dengan underline accent; status HABIS/PO tetap.
  - `src/components/product/WhatsAppOrderButton.tsx` — `rounded-2xl` → `rounded-full`.
  - Keputusan user: dua tombol besar tetap (checkout WhatsApp adalah channel utama sesuai business-context); dropdown "Kirim ke" **tidak** dibuat (tidak ada data ongkir internasional); notes digabung inline & section bawah dihapus.
  - Next.js 16 Partial Prefetching fix: membungkus pembacaan `params` di dalam `<Suspense fallback={<ProductDetailSkeleton />}>` di `src/app/products/[slug]/page.tsx` sehingga rute instant shell prerender dapat dieksekusi tanpa error `instant-shell-url-data`.
  - Verifikasi: `drift:check` ✅, `npm test` 33/33 ✅, `build:check` 30/30 ✅, runtime HTML ✅ (CTA WA & keranjang hadir, "Piramida Aroma" hilang).

---

## Completed This Session
- [x] **SSOT Domain Types (`src/types/index.ts`):**
  - Ditambahkan interface `ProductHighlightStory` (chapterNumber, chapterBadge, narrative, accords, ambientBg, ambientAccent, heroImage, dll.).
- [x] **Highlight Story Dataset & Query Helper (`src/lib/highlight-data.ts`, `src/lib/mock-data.ts`, `src/lib/catalog.ts`):**
  - 4 babak narasi puitis:
    1. Sello Cendana (`01 / 04`, `#100d08`, `#EDAF65`)
    2. Noir Mystique (`02 / 04`, `#0b0814`, `#C9A8FF`)
    3. Crimson Amber (`03 / 04`, `#16080a`, `#E88295`)
    4. Priyayi Heritage (`04 / 04`, `#140a04`, `#D49A5B`)
  - Export `getHighlightStories()` terverifikasi dengan unit test di `tests/catalog.test.ts`.
- [x] **Cinematic Slide Stage (`src/components/home/HighlightSlideStage.tsx`):**
  - Layout split 2-kolom: Left (babak naratif, accords, harga, dual CTAs: "Lihat produk" + "Baca ceritanya ↗"), Right (heroic bottle shot berbayang dengan chromatic atmospheric glow & label volume).
- [x] **Control Track & Progress Stepper (`src/components/home/HighlightControls.tsx`):**
  - 4 thumbnail tabs dengan progress bar linier teranimasi secara reaktif.
  - Tombol Pause/Play (ikon SVG murni) dan Prev/Next circular chevrons.
- [x] **Showcase Coordinator (`src/components/home/ProductHighlightShowcase.tsx`):**
  - Header editorial sinematik: `HIGHLIGHT PRODUK`, `Temukan ingatanmu.`.
  - Timer rotasi otomatis 6000ms dengan fitur smart pause saat hover/focus.
- [x] **Homepage Integration (`src/app/page.tsx`):**
  - Menggantikan grid 4 kartu statis di bawah Hero dengan `<ProductHighlightShowcase />`.
  - Mempertahankan callout CTA menuju `/catalog` (seluruh koleksi wewangian).
- [x] **Verification:**
  - `npm run drift:check`: ✅ Passed (0 drift detected, semua file < 250 LOC, zero emojis).
  - `npm test`: ✅ Passed (33/33 tests pass).
  - `npm run build:check`: ✅ Passed (Turbopack 30/30 static pages prerendered).

---

## Pickup Instructions for Next Session
1. Seluruh fitur utama (Milestone 1 s.d. Milestone 10) telah selesai dan terintegrasi secara modular.
2. Siap untuk pengujian pengguna atau penambahan fitur lanjutan.

---

## Blockers / Open Questions
- None.
