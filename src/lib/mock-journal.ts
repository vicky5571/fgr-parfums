import type { JournalArticle } from '../types/index.ts';

export const MOCK_JOURNAL_ARTICLES: JournalArticle[] = [
  {
    id: 'art-cendana-nusantara',
    slug: 'kemewahan-cendana-nusantara',
    title: 'Menyusuri Jejak Emas Cendana Nusantara',
    subtitle: 'Dari hutan tropis Timor hingga distilasi aromatik berkelas dunia',
    excerpt:
      'Eksplorasi mendalam kayu cendana (Santalum album) sebagai jantung formulasi wewangian hangat dan meditatif yang menjadi identitas kemewahan oriental.',
    content: [
      'Kayu cendana bukan sekadar bahan baku wewangian; ia adalah simbol keabadian dan ketenangan spiritual yang telah mengakar dalam peradaban Nusantara selama ribuan tahun. Di kepulauan Nusa Tenggara, pohon cendana tumbuh di tanah kapur yang kering, menyerap mineral alami perlahan selama berpuluh-puluh tahun sebelum inti kayunya menghasilkan minyak atsiri bernilai emas.',
      'Dalam seni haute parfumerie, distilasi uap dari inti kayu cendana menghasilkan aroma kayu yang lembut, kaya susu, dengan sentuhan hangat rempah yang tidak dapat direplikasi oleh senyawa sintetis mana pun. Ia berfungsi sebagai pengikat memori yang menetap berjam-jam di kulit, meluluhkan batas antara aroma tubuh dan aroma alamiah semesta.',
      'Pada karya Santal Royal dan Sello Cendana, kami menggabungkan minyak cendana Nusantara ini dengan kapulaga Jawa dan damar amber putih, menciptakan siluet aroma yang anggun, intim, dan bersahaja.',
    ],
    coverImage: '/images/products/sello-cendana-01.webp',
    category: 'PROVENANCE',
    author: 'Dewan Kurator Aroma FGR',
    readingTime: '4 min baca',
    publishedAt: '2026-02-10',
    relatedProductSlugs: ['santal-royal', 'sello-cendana'],
  },
  {
    id: 'art-piramida-wewangian',
    slug: 'arsitektur-piramida-wewangian',
    title: 'Membedah Arsitektur Piramida Wewangian',
    subtitle: 'Panduan memahami transisi Top, Heart, dan Base notes pada kulit Anda',
    excerpt:
      'Mengapa sebuah parfum dapat berubah aroma setelah 30 menit pemakaian? Pelajari mekanisme volatilitas molekul aromatik dan evolusi piramida olfaktori.',
    content: [
      'Satu semprotan parfum bukanlah sensasi statis, melainkan sebuah simfoni tiga babak yang berevolusi seiring waktu dan panas tubuh Anda. Struktur ini dikenal sebagai piramida wewangian (olfactive pyramid), sebuah kerangka arsitektural yang dirancang oleh perfumer berdasarkan tingkat penguapan molekul minyak esensial.',
      'Babak pertama adalah Top Notes — nada pembuka yang meledak segar seperti sitrus, bergamot, atau herbal ringan. Molekulnya kecil dan menguap dalam 15 hingga 30 menit pertama untuk memberi sambutan yang memikat. Di baliknya tersembunyi Heart Notes, jiwa sejati dari wewangian yang merekah dari bunga, rempah, atau daun aromatik, bertahan selama 2 hingga 4 jam berikutnya.',
      'Puncaknya berlabuh pada Base Notes — fondasi damar, oud, kayu, dan amber yang molekulnya berat dan lambat terlepas. Inilah impresi abadi yang tertinggal pada syal, kemeja, dan ingatan orang-orang yang Anda temui sepanjang hari.',
    ],
    coverImage: '/images/products/noir-mystique-01.webp',
    category: 'OLFACTIVE_GUIDE',
    author: 'Master Perfumer FGR',
    readingTime: '5 min baca',
    publishedAt: '2026-02-28',
    relatedProductSlugs: ['noir-mystique', 'velvet-rose'],
  },
  {
    id: 'art-ritual-aplikasi',
    slug: 'seni-ritual-aplikasi-parfum',
    title: 'Seni dan Ritual Pemakaian Parfum Berdaya Tahan Lama',
    subtitle: 'Teknik aplikasi titik nadi, hidrasi kulit, dan manajemen sillage',
    excerpt:
      'Menghidupkan aroma bukan hanya soal seberapa banyak Anda menyemprotkannya. Temukan ritual harian para penikmat parfum untuk proyeksi sillage yang elegan.',
    content: [
      'Kemewahan wewangian haute parfumerie ditentukan bukan oleh kerasnya suara aroma yang dipancarkan, melainkan oleh kehalusan jejak sillage yang ditinggalkan di udara saat Anda melangkah. Keahlian mengenakan parfum adalah seni menciptakan aura pribadi yang hanya terungkap dalam jarak intim.',
      'Kunci utama ketahanan wewangian bertumpu pada kelembapan kulit. Minyak esensial membutuhkan lipid alami untuk mengikat molekul wewangian; kulit yang kering akan menyerap dan menguapkan aroma lebih cepat. Mengaplikasikan pelembap tanpa aroma sebelum menyemprotkan parfum pada titik nadi — pergelangan tangan, lekuk leher, dan belakang telinga — akan memperpanjang umur wewangian hingga dua kali lipat.',
      'Hindari menggosok kedua pergelangan tangan setelah menyemprot. Gesekan menghasilkan panas berlebih yang memecah molekul halus top notes, mengacaukan transisi alami formula yang telah diracik dengan presisi oleh sang perfumer.',
    ],
    coverImage: '/images/products/crimson-amber-01.webp',
    category: 'RITUAL',
    author: 'Atelier Fragrance Specialist',
    readingTime: '3 min baca',
    publishedAt: '2026-03-05',
    relatedProductSlugs: ['dharma-surya', 'akar-bumi'],
  },
  {
    id: 'art-konsentrasi-edp-extrait',
    slug: 'memilih-edp-vs-extrait',
    title: 'Eau de Parfum atau Extrait? Memahami Konsentrasi Aroma',
    subtitle: 'Panduan memilih kepadatan minyak esensial sesuai ritme keseharian Anda',
    excerpt:
      'Memahami perbedaan struktur Eau de Parfum (20%) dan Extrait de Parfum (35%) dalam proyeksi udara, daya tahan di kulit, dan karakter keintiman wewangian.',
    content: [
      'Saat memilih botol parfum pertama atau merancang formula privat di atelier FGR Parfums, istilah Eau de Parfum dan Extrait de Parfum sering menjadi pertanyaan paling awal. Perbedaan keduanya bukan semata soal harga atau intensitas semprotan, melainkan proporsi konsentrasi minyak esensial murni yang dilarutkan dalam pelarut berkelas tinggi.',
      'Eau de Parfum dengan kepadatan sekitar 20% menawarkan proyeksi udara yang lapang dan segar. Karakter volatilitasnya terasa seimbang untuk penggunaan sepanjang hari kerja maupun aktivitas di ruang terbuka, bertahan anggun sekitar 6 hingga 8 jam pada kulit lembap.',
      'Sementara itu, Extrait de Parfum berada pada puncak keahlian haute parfumerie dengan konsentrasi 35%. Kandungan minyak aromatik yang lebih pekat membuat aroma menempel lebih intim di kulit, bertransisi lebih perlahan dari top notes ke base notes, dan meninggalkan jejak keharuman melebihi 12 jam.',
    ],
    coverImage: '/images/products/dharma-surya-01.webp',
    category: 'OLFACTIVE_GUIDE',
    author: 'Dewan Kurator Aroma FGR',
    readingTime: '4 min baca',
    publishedAt: '2026-03-02',
    relatedProductSlugs: ['dharma-surya', 'noir-mystique'],
  },
];
