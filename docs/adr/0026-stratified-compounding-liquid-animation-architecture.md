# ADR-0026: Stratified Compounding Liquid Animation Architecture

## Status
Accepted

## Context & Business Problem
Pada rute peracikan formula privat kustom (`/bespoke`), visualizer flacon SVG live (`LiveBottleMockup.tsx`) sebelumnya menampilkan cairan yang selalu terisi penuh 100% sejak tahap awal (Tahap 01: Bejana). Warna cairan hanya menggunakan gradasi linier statis 3 titik (`<linearGradient>`) umum yang tidak membedakan bahan mentah spesifik yang dipilih pelanggan.

Secara pengalaman pelanggan (*customer perceived value* dan ritual atelier Haute Parfumerie), pendekatan statis ini memiliki kelemahan:
1. **Kurang Imersif & Statis**: Pelanggan tidak merasakan sensasi peracikan (*live laboratory compounding*) di mana botol seharusnya mulai dalam keadaan kosong steril, lalu terisi sedikit demi sedikit seiring bahan mentah ditambahkan.
2. **Ketiadaan Diferensiasi Bahan**: Pelanggan tidak dapat melihat representasi visual dari masing-masing ekstrak/tingtur bahan alami yang dipilih (misal: *Damask Rose* merah mawar vs *Bergamot* kuning keemasan vs *Oud* resin cokelat gelap).
3. **Kebutuhan Fleksibilitas Komposisi Multi-Bahan**: Pengguna dapat memilih 1 hingga 2 bahan per tingkatan aroma (Top, Heart, Base), dan di masa mendatang arsitektur harus mampu menampung lebih dari 2 bahan per tingkatan secara modular tanpa penulisan ulang visualizer.

Tantangan teknisnya adalah menghadirkan visualisasi pengisian cairan bertingkat (*stratified compounding layers*) yang dihitung proporsional terhadap rasio akor dan jumlah bahan terpilih, terakselerasi GPU di 60 FPS, mematuhi batasan ketat arsitektur `< 250 LOC`, dan bebas dependensi runtime eksternal.

## Options Considered

### Option 1: Multi-Stop Diffuse Dynamic Gradient
- **Deskripsi**: Cairan dirender sebagai satu persegi panjang SVG `<rect>` yang menganimasikan `y` dan `height` dari dasar botol ke atas, diisi oleh `<linearGradient>` multi-stop yang memadukan seluruh warna bahan yang aktif.
- **Karakteristik**: Warna-warna bahan berdifusi lembut satu sama lain tanpa batas fisik yang tegas.
- **Trade-off**:
  - *Pros*: Sangat sedikit elemen SVG DOM, transisi warna halus.
  - *Cons*: Tidak ada pemisahan lapisan bahan yang tegas (*unstratified*); pelanggan sulit membedakan porsi visual tiap bahan individu jika warnanya mirip.

### Option 2: Stratified Compounding Layers with Dynamic Tier Subdivision (Terpilih)
- **Deskripsi**: Cairan dipecah menjadi lapisan-lapisan geometris terpisah (*stratified layers*) yang ditumpuk di dalam klip kontainer botol (`<clipPath>`). Setiap bahan terpilih mendapatkan balok lapisan cairan dengan warna tingtur spesifik. Ketinggian tiap lapisan dihitung berdasarkan persentase tier ($R_{\text{tier}}$) dibagi jumlah bahan aktif di tier tersebut ($N_{\text{tier}}$).
- **Karakteristik**:
  - Saat 0 bahan terpilih: botol kosong 0% (`height: 0`).
  - Saat bahan ditambahkan: cairan terisi dari dasar botol ke atas mengikuti susunan piramida anatomis (Base di dasar, Heart di tengah, Top di puncak).
  - Jika 1 tier memiliki 2 bahan (misal Top Notes berisi Bergamot dan Lemon), alokasi 30% dibagi rata menjadi dua sub-lapisan (15% Bergamot, 15% Lemon).
  - Skalabel untuk $>2$ bahan di masa depan secara matematis ($R_{\text{tier}} / N_{\text{tier}}$).
- **Trade-off**:
  - *Pros*: Efek visual laboratorium atelier sangat kuat; setiap bahan memiliki representasi warna jelas; proporsional terhadap rasio akor piramida; siap mendukung $N$ bahan di masa depan.
  - *Cons*: Memerlukan perhitungan matematika murni untuk koordinat tumpukan $Y$ dan ketinggian tiap lapisan di `src/lib/bespoke.ts`.

### Option 3: Canvas / WebGL Fluid Shader Simulation
- **Deskripsi**: Merender cairan interaktif menggunakan HTML5 Canvas 2D atau WebGL dengan simulasi partikel fluida fisika dan gelombang dinamis.
- **Trade-off**:
  - *Pros*: Efek riak air (*sloshing water*) sangat fotorealistik.
  - *Cons*: Menambah kompleksitas bundle, berpotensi menurunkan performa mobile, dan melanggar prinsip YAGNI serta beban pemeliharaan jangka panjang.

## Deep Trade-Off Matrix

| Kriteria Evaluasi | Opsi 1 (Diffuse Gradient) | Opsi 2 (Stratified Layers - Terpilih) | Opsi 3 (WebGL Shader) |
| :--- | :--- | :--- | :--- |
| **Diferensiasi Visual Bahan** | Sedang (warna saling berbaur) | **Tinggi (lapisan warna tegas per bahan)** | Tinggi |
| **Dukungan Multi-Bahan ($\ge 2$)** | Parsial (stops bertambah) | **Penuh ($R / N$ pembagian sub-lapisan)** | Kompleks |
| **Kesiapan Ekstensibilitas Masa Depan** | Terbatas | **Sangat Tinggi (algoritma generik $N$)** | Rendah |
| **Performa & Akselerasi GPU** | 60 FPS (Native SVG) | **60 FPS (Native SVG `<rect>` + CSS)** | Rentan frame-drop pada mobile |
| **Zero Runtime Dependencies** | Ya (100% Native) | **Ya (100% Native)** | Memerlukan runtime shader |
| **Kompleksitas & Batas `< 250 LOC`** | Rendah (~30 LOC) | **Terkontrol (~60 LOC di helper murni)** | Sangat Tinggi (> 300 LOC) |

## Decision
Kami mengadopsi **Option 2: Stratified Compounding Layers with Dynamic Tier Subdivision**.

### Detail Desain & Kontrak Matematis:
1. **Penumpukan Anatomis dari Dasar Botol (*Bottom-Up Compounding*)**:
   - Susunan lapisan dalam botol mengikuti anatomi piramida olfaktori:
     - Lapisan Paling Bawah: **Base Notes** (bobot molekul terberat / resin & kayu).
     - Lapisan Tengah: **Heart Notes** (tubuh wewangian / bunga & rempah).
     - Lapisan Teratas: **Top Notes** (minyak esensial atsiri teringan / sitrus).
2. **Sub-Lapisan per Tingkatan ($N \ge 1$)**:
   - Jika satu tingkatan memiliki $K$ bahan aktif:
     $$\text{Tinggi Sub-Lapisan } = \frac{R_{\text{tier}}}{K} \times H_{\text{liquid}}$$
   - Contoh: Pada rasio default (Top 30%, Heart 45%, Base 25%):
     - Jika pengguna memilih 2 Top Notes (misal: *Bergamot* & *Lemon*), masing-masing menempati $15\%$ dari total kapasitas cairan.
     - Jika di masa depan pengguna memilih 3 bahan pada satu tingkatan, algoritma secara otomatis membaginya menjadi $\frac{R_{\text{tier}}}{3}$ tanpa perlu perubahan kode visualizer.
3. **Botol Kosong (*Initial Empty State*)**:
   - Ketika tidak ada bahan yang dipilih (0 bahan terpilih), total tinggi cairan adalah 0. Botol kaca menampilkan kedalaman ruang kosong dengan refleksi dinding kaca belakang.
   - Saat bahan pertama ditambahkan, lapisan cairan mulai terisi dari dasar botol ke atas, dianimasikan menggunakan transisi CSS `500ms cubic-bezier(0.4, 0, 0.2, 1)`.
4. **Kamus Warna Tingtur SSOT (`INGREDIENT_COLOR_MAP`)**:
   - Menetapkan pemetaan warna heksadesimal spesifik untuk setiap bahan mentah resmi di atelier (misal: *Bergamot*: `#EAB308`, *Damask Rose*: `#BE185D`, *Oud*: `#1C1917`, *Cendana*: `#92400E`, *Vanilla*: `#D97706`, *Lavender*: `#8B5CF6`).
   - Menyediakan fallback deterministik berbasis famili olfaktori jika ada aroma baru yang dibuat di dashboard admin.
5. **Kliping Geometri Kontainer SVG**:
   - Semua lapisan cairan dibungkus dalam satu `<g clipPath="url(#liquidContainerClip)">` yang mengikuti lengkungan sudut kaca botol (`rx={b.liquidRx}`), sehingga lapisan cairan selalu pas di dalam botol baik untuk format 30ml maupun 50ml.

## Consequences & Accepted Trade-Offs
- **Positif**:
  - Peningkatan signifikan pada kepuasan visual pengguna (*aesthetic pleasure & gamification*).
  - Skalabel penuh untuk ekspansi masa depan (1, 2, atau $>2$ bahan per tingkatan).
  - 100% akselerasi GPU, tanpa penambahan dependensi npm.
  - Mematuhi invarian `< 250 LOC` dengan mengisolasi kalkulasi lapisan ke dalam fungsi murni `deriveStratifiedLiquidLayers` di `src/lib/bespoke.ts`.
- **Konsekuensi yang Diterima**:
  - SVG DOM memuat sejumlah $M$ elemen `<rect>` (di mana $M$ adalah total bahan terpilih, maks 6 bahan saat ini), yang secara performa sangat ringan untuk modern browser.

## References
- ADR-0025: Interactive Bespoke Custom Fragrance Formulation Architecture
- Spec: `docs/superpowers/specs/2026-11-24-stratified-compounding-liquid-animation-design.md`
- Plan: `docs/superpowers/plans/2026-11-24-stratified-compounding-liquid-animation.md`

