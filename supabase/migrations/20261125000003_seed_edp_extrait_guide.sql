INSERT INTO public.journal_articles (
  slug, title, subtitle, excerpt, content, cover_image, category, author, reading_time, published_at, is_published, related_product_slugs
)
VALUES (
  'memilih-edp-vs-extrait',
  'Eau de Parfum atau Extrait? Memahami Konsentrasi Aroma',
  'Panduan memilih kepadatan minyak esensial sesuai ritme keseharian Anda',
  'Memahami perbedaan struktur Eau de Parfum (20%) dan Extrait de Parfum (35%) dalam proyeksi udara, daya tahan di kulit, dan karakter keintiman wewangian.',
  E'Saat memilih botol parfum pertama atau merancang formula privat di atelier FRG Parfume, istilah Eau de Parfum dan Extrait de Parfum sering menjadi pertanyaan paling awal. Perbedaan keduanya bukan semata soal harga atau intensitas semprotan, melainkan proporsi konsentrasi minyak esensial murni yang dilarutkan dalam pelarut berkelas tinggi.\n\nEau de Parfum dengan kepadatan sekitar 20% menawarkan proyeksi udara yang lapang dan segar. Karakter volatilitasnya terasa seimbang untuk penggunaan sepanjang hari kerja maupun aktivitas di ruang terbuka, bertahan anggun sekitar 6 hingga 8 jam pada kulit lembap.\n\nSementara itu, Extrait de Parfum berada pada puncak keahlian haute parfumerie dengan konsentrasi 35%. Kandungan minyak aromatik yang lebih pekat membuat aroma menempel lebih intim di kulit, bertransisi lebih perlahan dari top notes ke base notes, dan meninggalkan jejak keharuman melebihi 12 jam.',
  '/images/products/dharma-surya-01.jpeg',
  'OLFACTIVE_GUIDE',
  'Dewan Kurator Aroma FRG',
  '4 min baca',
  '2026-03-02',
  true,
  ARRAY['dharma-surya', 'noir-mystique']
)
ON CONFLICT (slug) DO NOTHING;
