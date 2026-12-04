-- ==============================================================================
-- Seed Data: supabase/seed.sql
-- Description: Idempotent seed for FGR Parfums matching storefront showcase & editorial data
-- Aligned with: ADR-0042 (6 products + 4 journal essays + 10 notes + 2 bespoke vessels)
-- ==============================================================================

-- 1. Seed Fixed Note Categories (must exist before fragrance_notes FK insert)
INSERT INTO public.note_categories (code, label, display_order)
VALUES
  ('ALL', 'All', 0),
  ('TOP', 'Top', 1),
  ('HEART', 'Heart', 2),
  ('BASE', 'Base', 3)
ON CONFLICT (code) DO NOTHING;

-- 2. Upsert Curated 10-Note Master Fragrance List (non-destructive if product_notes exist)
INSERT INTO public.fragrance_notes (
  name,
  olfactory_family,
  description,
  note_category_code,
  bespoke_surcharge,
  liquid_color,
  is_bespoke_active
)
VALUES
  ('Bergamont', 'Citrus', 'Catatan aroma Bergamont berkualitas tinggi.', 'TOP', 0, NULL, true),
  ('Melon', 'Fruity / Fresh', 'Catatan aroma Melon berkualitas tinggi.', 'TOP', 0, NULL, true),
  ('Eucalyptus', 'Aromatic / Fresh', 'Catatan aroma Eucalyptus berkualitas tinggi.', 'TOP', 0, NULL, true),
  ('Green', 'Earthy / Green', 'Catatan aroma Green berkualitas tinggi.', 'TOP', 0, NULL, true),
  ('Jasmine', 'Floral', 'Catatan aroma Jasmine berkualitas tinggi.', 'HEART', 0, NULL, true),
  ('Tuberose Absolut', 'Floral', 'Catatan aroma Tuberose Absolut berkualitas tinggi.', 'HEART', 0, NULL, true),
  ('Guaiacwood', 'Woody / Smoky', 'Catatan aroma Guaiacwood berkualitas tinggi.', 'BASE', 0, NULL, true),
  ('Patcholi Sumatra Vanila', 'Earthy / Gourmand', 'Catatan aroma Patcholi Sumatra Vanila berkualitas tinggi.', 'BASE', 0, NULL, true),
  ('Skin Scent', 'Musky', 'Catatan aroma Skin Scent berkualitas tinggi.', 'BASE', 0, NULL, true),
  ('Animalik', 'Animalic', 'Catatan aroma Animalik berkualitas tinggi.', 'BASE', 0, NULL, true)
ON CONFLICT (name) DO UPDATE
SET
  olfactory_family = EXCLUDED.olfactory_family,
  description = EXCLUDED.description,
  note_category_code = EXCLUDED.note_category_code,
  bespoke_surcharge = EXCLUDED.bespoke_surcharge,
  liquid_color = EXCLUDED.liquid_color,
  is_bespoke_active = EXCLUDED.is_bespoke_active;

-- 3. Insert 6 Active Storefront Showcase Products (using column gender per 20261123000001)
INSERT INTO public.products (slug, name, tagline, description, gender, longevity, sillage, is_featured, is_active)
SELECT v.slug, v.name, v.tagline, v.description, v.gender, v.longevity, v.sillage, v.is_featured, v.is_active
FROM (
  VALUES
    (
      'sello-cendana',
      'Sello Cendana',
      'Kehangatan damar dan kayu cendana sakral berstempel lilin merah',
      'Sello Cendana merajut kemewahan kayu cendana Jawa, kapulaga liar, dan kelembutan violet leaf yang ditutup dengan kemegahan resin kemenyan alami. Diracik tangan untuk mereka yang menatap dunia dengan ketenangan sakral.',
      'UNISEX',
      '8-12 Jam',
      'Moderate to Strong',
      true,
      true
    ),
    (
      'noir-mystique',
      'Noir Mystique',
      'Misteri malam pekat dalam hembusan oud dan nilam basah',
      'Wewangian oriental gelap yang memikat indra. Dibuka dengan lada hitam tajam, melarut ke dalam kemewahan smoky leather, dan berakar pada kemurnian oud Kalimantan serta nilam tua.',
      'UNISEX',
      '10-14 Jam',
      'Enormous',
      true,
      true
    ),
    (
      'priyayi-heritage',
      'Priyayi Heritage',
      'Aroma tembang macapat, tembakau manis, dan melati keraton',
      'Sebuah penghormatan pada wibawa bangsawan Nusantara. Perpaduan daun tembakau kering, cengkeh Maluku, dan keanggunan melati putih yang diikat oleh kehangatan madu dan kayu jati tua.',
      'MEN',
      '8-10 Jam',
      'Moderate',
      false,
      true
    ),
    (
      'akar-bumi',
      'Akar Bumi',
      'Kesegaran lumut hutan hujan dan vetiver tanah tropis',
      'Napas alam liar setelah hujan lebat. Kesegaran lumut basah, vetiver akar wangi Garut, dan petrichor yang menenangkan jiwa, menyatu harmonis dengan sentuhan kayu cemara purba.',
      'UNISEX',
      '6-8 Jam',
      'Intimate to Moderate',
      false,
      true
    ),
    (
      'crimson-amber',
      'Crimson Amber',
      'Kehangatan rempah pala Banda dan vanila Bourbon memikat',
      'Pesona sensualitas hangat yang merona. Dibuka dengan kesegaran mandarin dan pala Banda, disambut kelopak mawar merah yang ranum, dan bersemayam dalam kelembutan vanila Bourbon serta amber emas.',
      'WOMEN',
      '8-12 Jam',
      'Strong',
      true,
      true
    ),
    (
      'dharma-surya',
      'Dharma Surya',
      'Kilau matahari tropis, sedap malam, dan seduhan teh melati',
      'Pancaran cahaya fajar khatulistiwa yang menghangatkan sukma. Keharuman sedap malam Jawa berpadu dengan segarnya jeruk purut dan aroma teh melati hangat yang abadi.',
      'UNISEX',
      '7-9 Jam',
      'Moderate',
      false,
      true
    )
) AS v(slug, name, tagline, description, gender, longevity, sillage, is_featured, is_active)
WHERE NOT EXISTS (SELECT 1 FROM public.products)
ON CONFLICT (slug) DO NOTHING;

-- 4. Idempotent Initial Variants (inserted only if target product has zero variants)
INSERT INTO public.product_variants (product_id, name, size_ml, price, status, sku, display_order)
SELECT p.id, v.name, v.size_ml, v.price, v.status, v.sku, v.display_order
FROM public.products p
JOIN (
  VALUES
    ('sello-cendana', '30ml', 30, 195000, 'IN_STOCK', 'FGR-SC-30', 1),
    ('sello-cendana', '50ml', 50, 295000, 'IN_STOCK', 'FGR-SC-50', 2),
    ('noir-mystique', '30ml', 30, 215000, 'IN_STOCK', 'FGR-NM-30', 1),
    ('noir-mystique', '50ml', 50, 325000, 'IN_STOCK', 'FGR-NM-50', 2),
    ('priyayi-heritage', '30ml', 30, 189000, 'IN_STOCK', 'FGR-PH-30', 1),
    ('priyayi-heritage', '50ml', 50, 289000, 'IN_STOCK', 'FGR-PH-50', 2),
    ('akar-bumi', '30ml', 30, 179000, 'IN_STOCK', 'FGR-AB-30', 1),
    ('akar-bumi', '50ml', 50, 269000, 'IN_STOCK', 'FGR-AB-50', 2),
    ('crimson-amber', '30ml', 30, 199000, 'IN_STOCK', 'FGR-CA-30', 1),
    ('crimson-amber', '50ml', 50, 299000, 'IN_STOCK', 'FGR-CA-50', 2),
    ('dharma-surya', '30ml', 30, 189000, 'IN_STOCK', 'FGR-DS-30', 1),
    ('dharma-surya', '50ml', 50, 289000, 'IN_STOCK', 'FGR-DS-50', 2)
) AS v(slug, name, size_ml, price, status, sku, display_order)
  ON v.slug = p.slug
WHERE NOT EXISTS (
  SELECT 1 FROM public.product_variants pv WHERE pv.product_id = p.id
);

-- 5. Idempotent Product Images (inserted only if target product has zero images; uses valid public/images/products/*.webp paths)
INSERT INTO public.product_images (product_id, image_url, alt_text, display_order, is_primary)
SELECT p.id, img.image_url, img.alt_text, img.display_order, img.is_primary
FROM public.products p
JOIN (
  VALUES
    ('sello-cendana', '/images/products/sello-cendana-01.webp', 'Sello Cendana Botol Utama', 1, true),
    ('sello-cendana', '/images/products/sello-cendana-02.webp', 'Sello Cendana Sudut Dekat', 2, false),
    ('sello-cendana', '/images/products/sello-cendana-03.webp', 'Sello Cendana Di Lemari Kayu', 3, false),
    ('noir-mystique', '/images/products/noir-mystique-01.webp', 'Noir Mystique Botol Utama', 1, true),
    ('noir-mystique', '/images/products/noir-mystique-02.webp', 'Noir Mystique Sudut Artistik', 2, false),
    ('priyayi-heritage', '/images/products/priyayi-heritage-01.webp', 'Priyayi Heritage Botol Utama', 1, true),
    ('priyayi-heritage', '/images/products/priyayi-heritage-02.webp', 'Priyayi Heritage Pada Kayu Alami', 2, false),
    ('akar-bumi', '/images/products/akar-bumi-01.webp', 'Akar Bumi Botol Utama', 1, true),
    ('akar-bumi', '/images/products/akar-bumi-02.webp', 'Akar Bumi Flat Lay', 2, false),
    ('crimson-amber', '/images/products/crimson-amber-01.webp', 'Crimson Amber Botol Utama', 1, true),
    ('crimson-amber', '/images/products/crimson-amber-02.webp', 'Crimson Amber Pada Latar Merah', 2, false),
    ('dharma-surya', '/images/products/dharma-surya-01.webp', 'Dharma Surya Botol Utama', 1, true),
    ('dharma-surya', '/images/products/dharma-surya-02.webp', 'Dharma Surya Sudut Cerah', 2, false)
) AS img(slug, image_url, alt_text, display_order, is_primary)
  ON img.slug = p.slug
WHERE NOT EXISTS (
  SELECT 1 FROM public.product_images pi WHERE pi.product_id = p.id
);

-- 6. Seed Default Bespoke Vessels
INSERT INTO public.bespoke_vessels (id, size_ml, label, subtitle, is_available, price_edp, price_extrait)
VALUES
  (1, 30, '30ml', 'Travel Flacon', true, 219000, 249000),
  (2, 50, '50ml', 'Standard Atelier', true, 319000, 369000)
ON CONFLICT (id) DO NOTHING;

-- 7. Seed All 4 Editorial Journal Essays
INSERT INTO public.journal_articles (
  slug, title, subtitle, excerpt, content, cover_image, category, author, reading_time, published_at, is_published, related_product_slugs
)
SELECT j.slug, j.title, j.subtitle, j.excerpt, j.content, j.cover_image, j.category, j.author, j.reading_time, j.published_at::date, j.is_published, j.related_product_slugs
FROM (
  VALUES
    (
      'kemewahan-cendana-nusantara',
      'Menyusuri Jejak Emas Cendana Nusantara',
      'Dari hutan tropis Timor hingga distilasi aromatik berkelas dunia',
      'Eksplorasi mendalam kayu cendana (Santalum album) sebagai jantung formulasi wewangian hangat dan meditatif yang menjadi identitas kemewahan oriental.',
      E'Kayu cendana bukan sekadar bahan baku wewangian; ia adalah simbol keabadian dan ketenangan spiritual yang telah mengakar dalam peradaban Nusantara selama ribuan tahun. Di kepulauan Nusa Tenggara, pohon cendana tumbuh di tanah kapur yang kering, menyerap mineral alami perlahan selama berpuluh-puluh tahun sebelum inti kayunya menghasilkan minyak atsiri bernilai emas.\n\nDalam seni haute parfumerie, distilasi uap dari inti kayu cendana menghasilkan aroma kayu yang lembut, kaya susu, dengan sentuhan hangat rempah yang tidak dapat direplikasi oleh senyawa sintetis mana pun. Ia berfungsi sebagai pengikat memori yang menetap berjam-jam di kulit, meluluhkan batas antara aroma tubuh dan aroma alamiah semesta.\n\nPada karya Santal Royal dan Sello Cendana, kami menggabungkan minyak cendana Nusantara ini dengan kapulaga Jawa dan damar amber putih, menciptakan siluet aroma yang anggun, intim, dan bersahaja.',
      '/images/products/sello-cendana-01.webp',
      'PROVENANCE',
      'Dewan Kurator Aroma FGR',
      '4 min baca',
      '2026-02-10',
      true,
      ARRAY['santal-royal', 'sello-cendana']
    ),
    (
      'arsitektur-piramida-wewangian',
      'Membedah Arsitektur Piramida Wewangian',
      'Panduan memahami transisi Top, Heart, dan Base notes pada kulit Anda',
      'Mengapa sebuah parfum dapat berubah aroma setelah 30 menit pemakaian? Pelajari mekanisme volatilitas molekul aromatik dan evolusi piramida olfaktori.',
      E'Satu semprotan parfum bukanlah sensasi statis, melainkan sebuah simfoni tiga babak yang berevolusi seiring waktu dan panas tubuh Anda. Struktur ini dikenal sebagai piramida wewangian (olfactive pyramid), sebuah kerangka arsitektural yang dirancang oleh perfumer berdasarkan tingkat penguapan molekul minyak esensial.\n\nBabak pertama adalah Top Notes — nada pembuka yang meledak segar seperti sitrus, bergamot, atau herbal ringan. Molekulnya kecil dan menguap dalam 15 hingga 30 menit pertama untuk memberi sambutan yang memikat. Di baliknya tersembunyi Heart Notes, jiwa sejati dari wewangian yang merekah dari bunga, rempah, atau daun aromatik, bertahan selama 2 hingga 4 jam berikutnya.\n\nPuncaknya berlabuh pada Base Notes — fondasi damar, oud, kayu, dan amber yang molekulnya berat dan lambat terlepas. Inilah impresi abadi yang tertinggal pada syal, kemeja, dan ingatan orang-orang yang Anda temui sepanjang hari.',
      '/images/products/noir-mystique-01.webp',
      'OLFACTIVE_GUIDE',
      'Master Perfumer FGR',
      '5 min baca',
      '2026-02-28',
      true,
      ARRAY['noir-mystique', 'velvet-rose']
    ),
    (
      'seni-ritual-aplikasi-parfum',
      'Seni dan Ritual Pemakaian Parfum Berdaya Tahan Lama',
      'Teknik aplikasi titik nadi, hidrasi kulit, dan manajemen sillage',
      'Menghidupkan aroma bukan hanya soal seberapa banyak Anda menyemprotkannya. Temukan ritual harian para penikmat parfum untuk proyeksi sillage yang elegan.',
      E'Kemewahan wewangian haute parfumerie ditentukan bukan oleh kerasnya suara aroma yang dipancarkan, melainkan oleh kehalusan jejak sillage yang ditinggalkan di udara saat Anda melangkah. Keahlian mengenakan parfum adalah seni menciptakan aura pribadi yang hanya terungkap dalam jarak intim.\n\nKunci utama ketahanan wewangian bertumpu pada kelembapan kulit. Minyak esensial membutuhkan lipid alami untuk mengikat molekul wewangian; kulit yang kering akan menyerap dan menguapkan aroma lebih cepat. Mengaplikasikan pelembap tanpa aroma sebelum menyemprotkan parfum pada titik nadi — pergelangan tangan, lekuk leher, dan belakang telinga — akan memperpanjang umur wewangian hingga dua kali lipat.\n\nHindari menggosok kedua pergelangan tangan setelah menyemprot. Gesekan menghasilkan panas berlebih yang memecah molekul halus top notes, mengacaukan transisi alami formula yang telah diracik dengan presisi oleh sang perfumer.',
      '/images/products/crimson-amber-01.webp',
      'RITUAL',
      'Atelier Fragrance Specialist',
      '3 min baca',
      '2026-03-05',
      true,
      ARRAY['dharma-surya', 'akar-bumi']
    ),
    (
      'memilih-edp-vs-extrait',
      'Eau de Parfum atau Extrait? Memahami Konsentrasi Aroma',
      'Panduan memilih kepadatan minyak esensial sesuai ritme keseharian Anda',
      'Memahami perbedaan struktur Eau de Parfum (20%) dan Extrait de Parfum (35%) dalam proyeksi udara, daya tahan di kulit, dan karakter keintiman wewangian.',
      E'Saat memilih botol parfum pertama atau merancang formula privat di atelier FGR Parfums, istilah Eau de Parfum dan Extrait de Parfum sering menjadi pertanyaan paling awal. Perbedaan keduanya bukan semata soal harga atau intensitas semprotan, melainkan proporsi konsentrasi minyak esensial murni yang dilarutkan dalam pelarut berkelas tinggi.\n\nEau de Parfum dengan kepadatan sekitar 20% menawarkan proyeksi udara yang lapang dan segar. Karakter volatilitasnya terasa seimbang untuk penggunaan sepanjang hari kerja maupun aktivitas di ruang terbuka, bertahan anggun sekitar 6 hingga 8 jam pada kulit lembap.\n\nSementara itu, Extrait de Parfum berada pada puncak keahlian haute parfumerie dengan konsentrasi 35%. Kandungan minyak aromatik yang lebih pekat membuat aroma menempel lebih intim di kulit, bertransisi lebih perlahan dari top notes ke base notes, dan meninggalkan jejak keharuman melebihi 12 jam.',
      '/images/products/dharma-surya-01.webp',
      'OLFACTIVE_GUIDE',
      'Dewan Kurator Aroma FGR',
      '4 min baca',
      '2026-03-02',
      true,
      ARRAY['dharma-surya', 'noir-mystique']
    )
) AS j(slug, title, subtitle, excerpt, content, cover_image, category, author, reading_time, published_at, is_published, related_product_slugs)
WHERE NOT EXISTS (SELECT 1 FROM public.journal_articles)
ON CONFLICT (slug) DO NOTHING;

-- 7. Seed 3 Editable Homepage Hero Acts (idempotent)
INSERT INTO public.hero_acts (
  id, eyebrow_en, eyebrow_id, title_en, title_id, spec_en, spec_id,
  body_en, body_id, primary_cta_label_en, primary_cta_label_id, primary_cta_href,
  secondary_cta_label_en, secondary_cta_label_id, secondary_cta_href,
  pyramid_rows_en, pyramid_rows_id
)
VALUES
  (
    1, '', '', 'Scents that hold memory.', 'Wangi yang menyimpan ingatan.', '', '',
    'FGR Parfums crafts fragrances from quiet Indonesian moments worth keeping. Each bottle preserves one enduring memory.',
    'FGR Parfums meracik wewangian dari momen-momen kecil Nusantara yang ingin kita simpan. Setiap botol membawa satu memori abadi.',
    'Explore Full Collection', 'Jelajahi Seluruh Koleksi', '/catalog', '', '', '',
    '[]'::jsonb, '[]'::jsonb
  ),
  (
    2, 'Memory Line 01', 'Memory Line 01', 'After Sunrise', 'After Sunrise',
    'Eau de Parfum, 50 ml', 'Eau de Parfum, 50 ml',
    'One morning in the blue hour, from crisp air before sunrise to lingering warmth that settles into skin.',
    'Satu pagi di blue hour, dari udara dingin sebelum matahari muncul sampai hangat yang menetap di kulit.',
    'Explore Full Collection', 'Jelajahi Seluruh Koleksi', '/catalog', '', '', '',
    '[]'::jsonb, '[]'::jsonb
  ),
  (
    3, '', '', 'From chilled citrus to warm musk.', 'Dari citrus dingin sampai musk.', '', '',
    '', '', 'Explore Full Collection', 'Jelajahi Seluruh Koleksi', '/catalog',
    'Trace the Scent Journey', 'Lihat Perjalanan Wanginya', '/journal',
    '[{"level":"Top","notes":"Frosted Citrus, Bergamot"},{"level":"Heart","notes":"White Floral, Rose Petal"},{"level":"Base","notes":"Sandalwood, Tonka Bean, Musk"}]'::jsonb,
    '[{"level":"Top","notes":"Frosted Citrus, Bergamot"},{"level":"Heart","notes":"White Floral, Rose Petal"},{"level":"Base","notes":"Sandalwood, Tonka Bean, Musk"}]'::jsonb
  )
ON CONFLICT (id) DO NOTHING;

-- 8. Seed 4 Curated Homepage Highlight Slots (idempotent slug-resolved FKs)
INSERT INTO public.highlight_slots (
  id, product_id, journal_id, is_enabled,
  chapter_badge_en, chapter_badge_id, tagline_en, tagline_id, story_prose_en, story_prose_id
)
SELECT
  s.id,
  (SELECT p.id FROM public.products p WHERE p.slug = s.product_slug LIMIT 1),
  (SELECT j.id FROM public.journal_articles j WHERE j.slug = s.journal_slug LIMIT 1),
  EXISTS (SELECT 1 FROM public.products p WHERE p.slug = s.product_slug),
  s.chapter_badge_en, s.chapter_badge_id, s.tagline_en, s.tagline_id, s.story_prose_en, s.story_prose_id
FROM (
  VALUES
    (
      1, 'sello-cendana', 'kemewahan-cendana-nusantara',
      'CHAPTER ONE · MEMORY 01', 'BABAK SATU · CHAPTER ONE',
      'Sacred stillness before the world awakens.',
      'Keheningan sakral sebelum dunia terjaga.',
      'A cool morning slowly warming along the pulse. Resinous calm and sacred sandalwood meet wild cardamom — a serene companion crafted to carry through the day.',
      'Sejuknya pagi yang pelan-pelan merayap hangat. Kehangatan damar dan kayu cendana sakral berpadu dengan kapulaga liar, sebuah awal yang tenang untuk dibawa sepanjang hari.'
    ),
    (
      2, 'noir-mystique', 'arsitektur-piramida-wewangian',
      'CHAPTER TWO · MEMORY 02', 'BABAK DUA · CHAPTER TWO',
      'Midnight enigma wrapped in dark oud and aged patchouli.',
      'Misteri malam pekat dalam hembusan oud dan nilam tua.',
      'When dim passageways unfold into the evening stillness. Sharp black pepper melts into smoky leather and Kalimantan oud resting close against bare skin.',
      'Ketika pintu masuk membuka lorong malam temaram. Aroma lada hitam tajam melarut ke dalam kemewahan kulit berasap dan oud Kalimantan yang tinggal dekat di kulit.'
    ),
    (
      3, 'crimson-amber', 'seni-ritual-aplikasi-parfum',
      'CHAPTER THREE · MEMORY 03', 'BABAK TIGA · CHAPTER THREE',
      'Dewy damask rose held in velvety ambergris.',
      'Sentuhan mawar damask dalam pelukan ambergris beludru.',
      'A glistening rose petal caught in twilight calm. Graceful floral presence softened by saffron and warm ambergris leaves an unforgettable silken trail.',
      'Satu gigitan kelopak mawar basah di tengah hening senja. Kelembutan bunga yang anggun, melunak oleh safron dan ambergris hangat, menciptakan jejak yang tak terlupakan.'
    ),
    (
      4, 'priyayi-heritage', 'kemewahan-cendana-nusantara',
      'CHAPTER FOUR · MEMORY 04', 'BABAK EMPAT · CHAPTER FOUR',
      'Sweet nostalgia of wild honey and heirloom Javanese tobacco.',
      'Nostalgia manis madu dan tembakau bangsawan Jawa.',
      'A study steeped in seasoned Javanese teakwood. Cured Virginia leaf meets wild forest honey and Javanese vanilla for composed, understated authority.',
      'Aroma ruang kerja berkayu jati tua. Asap tembakau Virginia berpadu madu hutan liar dan vanila Jawa, menghadirkan wibawa yang tenang dan bersahaja.'
    )
) AS s(
  id, product_slug, journal_slug,
  chapter_badge_en, chapter_badge_id, tagline_en, tagline_id, story_prose_en, story_prose_id
)
WHERE NOT EXISTS (SELECT 1 FROM public.highlight_slots)
ON CONFLICT (id) DO NOTHING;

-- 9. Seed Singleton Homepage Olfactory Guide Settings (id = 1)
INSERT INTO public.olfactory_guide_settings (
  id, eyebrow_en, eyebrow_id, heading_en, heading_id, body_en, body_id,
  cta_label_en, cta_label_id, cta_href,
  slot_1_article_id, slot_2_article_id, slot_3_article_id
)
SELECT
  1,
  'Olfactory Guide',
  'Panduan Olfaktori',
  'New to fine perfumery?',
  'Baru mengenal dunia parfum?',
  'Explore the difference between Eau de Parfum & Extrait, the fragrance pyramid structure, and the art of choosing a signature scent that melts seamlessly into your skin.',
  'Pelajari perbedaan Eau de Parfum & Extrait, struktur piramida aroma, serta seni memilih wangi yang paling menyatu dengan kulitmu.',
  'Open Fragrance Guide',
  'Buka Panduan Parfum',
  '/journal',
  (SELECT id FROM public.journal_articles WHERE slug = 'memilih-edp-vs-extrait' LIMIT 1),
  (SELECT id FROM public.journal_articles WHERE slug = 'arsitektur-piramida-wewangian' LIMIT 1),
  (SELECT id FROM public.journal_articles WHERE slug = 'seni-ritual-aplikasi-parfum' LIMIT 1)
ON CONFLICT (id) DO NOTHING;

-- 10. Seed Singleton Homepage Editorial Teasers Settings (id = 1)
INSERT INTO public.editorial_teasers_settings (
  id, featured_article_id,
  journal_eyebrow_en, journal_eyebrow_id,
  journal_fallback_title_en, journal_fallback_title_id,
  journal_fallback_excerpt_en, journal_fallback_excerpt_id,
  journal_cta_label_en, journal_cta_label_id, journal_cta_href,
  bespoke_eyebrow_en, bespoke_eyebrow_id,
  bespoke_title_en, bespoke_title_id,
  bespoke_body_en, bespoke_body_id,
  bespoke_cta_label_en, bespoke_cta_label_id, bespoke_cta_href
)
SELECT
  1,
  NULL,
  'Olfactory Journal',
  'Jurnal Olfaktori',
  'Botanical Stories of the Archipelago',
  'Narasi Bahan Mentah Nusantara',
  'Deep explorations into heirloom sandalwood sourcing, aged patchouli maceration, and the architecture of scent pyramids.',
  'Eksplorasi mendalam mengenai asal-usul kayu cendana, maserasi minyak nilam, dan panduan piramida wewangian.',
  'Open journal archive',
  'Buka arsip jurnal',
  '/journal',
  'Private Atelier',
  'Layanan Privat',
  'Bespoke Perfumery',
  'Bespoke Perfumery',
  'Collaborate directly with our master perfumers to compose an original, small-batch signature scent crafted exclusively for you.',
  'Konsultasi eksklusif bersama master perfumer kami untuk merancang formula aroma pribadi yang diciptakan khusus hanya untuk Anda.',
  'Explore bespoke service',
  'Pelajari layanan bespoke',
  '/bespoke'
ON CONFLICT (id) DO NOTHING;

-- 11. Seed Singleton Store Checkout Settings (id = 1)
INSERT INTO public.store_checkout_settings (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;
