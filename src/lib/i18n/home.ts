import type { AppLanguage } from '../../types/index.ts';
import {
  HIGHLIGHT_STORY_TRANSLATIONS,
  type HomeMessages,
} from './home-highlights.ts';

export type { HomeMessages };

export const HOME_DICTIONARY: Record<AppLanguage, HomeMessages> = {
  en: {
    hero: {
      pyramidNotes: [
        { level: 'Top', notes: 'Frosted Citrus, Bergamot' },
        { level: 'Heart', notes: 'White Floral, Rose Petal' },
        { level: 'Base', notes: 'Sandalwood, Tonka Bean, Musk' },
      ],
      act1Title: 'Scents that hold memory.',
      act1Body:
        'FGR Parfums crafts fragrances from quiet Indonesian moments worth keeping. Each bottle preserves one enduring memory.',
      exploreCollectionCta: 'Explore Full Collection',
      act2Eyebrow: 'Memory Line 01',
      act2Title: 'After Sunrise',
      act2Spec: 'Eau de Parfum, 50 ml',
      act2Body:
        'One morning in the blue hour, from crisp air before sunrise to lingering warmth that settles into skin.',
      act3Title: 'From chilled citrus to warm musk.',
      followJourneyCta: 'Trace the Scent Journey',
      scrollToContinue: 'Scroll to continue',
      pauseVideo: 'Pause video',
      playVideo: 'Play video',
      editHeroActAria: (actNumber) => `Edit Hero Act ${actNumber} in backoffice`,
    },
    highlights: {
      sectionAria: 'Product Highlights — Memory Chapters',
      viewProduct: 'View product',
      readStory: 'Read its story',
      chapterPrefix: 'Chapter',
      chooseChapterAria: (chapterNum: string, name: string) => `Select chapter ${chapterNum}: ${name}`,
      pauseAutoAria: 'Pause automatic rotation',
      playAutoAria: 'Resume automatic rotation',
      playTitle: 'Play',
      pauseTitle: 'Pause',
      prevAria: 'Previous chapter',
      prevTitle: 'Previous',
      nextAria: 'Next chapter',
      nextTitle: 'Next',
      editHighlightAria: (slotNumber) => `Edit Highlight Slot ${slotNumber} in backoffice`,
      stories: HIGHLIGHT_STORY_TRANSLATIONS.en,
    },
    manifesto: {
      sectionAria: 'FGR Parfums Manifesto',
      metaLeftLabel: 'CORE PHILOSOPHY',
      metaLeftValue: 'FGR PARFUMS',
      metaRightLabel: 'ATELIER CRAFT',
      metaRightValue: 'HAND-CRAFTED PURITY',
      eyebrow: 'FGR Parfums',
      quoteLine1: '\u201cAn extraordinary fragrance does not always arrive to seek the spotlight.',
      quoteLine2: 'It blends into stillness, warming with the skin,',
      quoteLine3: 'and leaves an impression not easily forgotten.\u201d',
      paragraph:
        'Every FGR Parfums formula is blended by hand using botanical distillations across the Nusantara archipelago and beyond, aged in small batches to preserve emotional clarity and depth.',
    },
    guide: {
      eyebrow: 'Olfactory Guide',
      heading: 'New to fine perfumery?',
      body: 'Explore the difference between Eau de Parfum & Extrait, the fragrance pyramid structure, and the art of choosing a signature scent that melts seamlessly into your skin.',
      cta: 'Open Fragrance Guide',
      editSectionAria: 'Edit Olfactory Guide section & curated articles',
      categories: {
        OLFACTIVE_GUIDE: 'OLFACTIVE GUIDE',
        RITUAL: 'RITUAL',
        CRAFT: 'CRAFT',
        PROVENANCE: 'PROVENANCE',
      },
    },
    teasers: {
      journalEyebrow: 'Olfactory Journal',
      journalFallbackTitle: 'Botanical Stories of the Archipelago',
      journalFallbackExcerpt:
        'Deep explorations into heirloom sandalwood sourcing, aged patchouli maceration, and the architecture of scent pyramids.',
      journalCta: 'Open journal archive',
      bespokeEyebrow: 'Private Atelier',
      bespokeTitle: 'Bespoke Perfumery',
      bespokeBody:
        'Collaborate directly with our master perfumers to compose an original, small-batch signature scent crafted exclusively for you.',
      bespokeCta: 'Explore bespoke service',
      editSectionAria: 'Edit Editorial Teasers section (Journal & Bespoke)',
    },
  },
  id: {
    hero: {
      pyramidNotes: [
        { level: 'Top', notes: 'Frosted Citrus, Bergamot' },
        { level: 'Heart', notes: 'White Floral, Rose Petal' },
        { level: 'Base', notes: 'Sandalwood, Tonka Bean, Musk' },
      ],
      act1Title: 'Wangi yang menyimpan ingatan.',
      act1Body:
        'FGR Parfums meracik wewangian dari momen-momen kecil Nusantara yang ingin kita simpan. Setiap botol membawa satu memori abadi.',
      exploreCollectionCta: 'Jelajahi Seluruh Koleksi',
      act2Eyebrow: 'Memory Line 01',
      act2Title: 'After Sunrise',
      act2Spec: 'Eau de Parfum, 50 ml',
      act2Body:
        'Satu pagi di blue hour, dari udara dingin sebelum matahari muncul sampai hangat yang menetap di kulit.',
      act3Title: 'Dari citrus dingin sampai musk.',
      followJourneyCta: 'Lihat Perjalanan Wanginya',
      scrollToContinue: 'Gulir untuk melanjutkan',
      pauseVideo: 'Jeda video',
      playVideo: 'Putar video',
      editHeroActAria: (actNumber) => `Edit Hero Act ${actNumber} di backoffice`,
    },
    highlights: {
      sectionAria: 'Highlight Produk — Babak Ingatan',
      viewProduct: 'Lihat produk',
      readStory: 'Baca ceritanya',
      chapterPrefix: 'Babak',
      chooseChapterAria: (chapterNum: string, name: string) => `Pilih babak ${chapterNum}: ${name}`,
      pauseAutoAria: 'Jeda rotasi otomatis',
      playAutoAria: 'Lanjutkan rotasi otomatis',
      playTitle: 'Putar',
      pauseTitle: 'Jeda',
      prevAria: 'Babak sebelumnya',
      prevTitle: 'Sebelumnya',
      nextAria: 'Babak selanjutnya',
      nextTitle: 'Selanjutnya',
      editHighlightAria: (slotNumber) => `Edit Highlight Slot ${slotNumber} di backoffice`,
      stories: HIGHLIGHT_STORY_TRANSLATIONS.id,
    },
    manifesto: {
      sectionAria: 'Manifesto FGR Parfums',
      metaLeftLabel: 'FILOSOFI INTI',
      metaLeftValue: 'FGR PARFUMS',
      metaRightLabel: 'METODE ATELIER',
      metaRightValue: 'HAND-CRAFTED PURITY',
      eyebrow: 'FGR Parfums',
      quoteLine1: '\u201cWewangian yang istimewa tak selalu hadir untuk menjadi pusat perhatian.',
      quoteLine2: 'Ia menyatu dalam keheningan, menghangat bersama kulit,',
      quoteLine3: 'dan meninggalkan jejak yang tak mudah dilupakan.\u201d',
      paragraph:
        'Setiap formula FGR Parfums diracik tangan dari distilasi bahan alami Nusantara dan belahan dunia. Diproduksi dalam batch terbatas untuk menjaga kemurnian dan kedalaman emosional aroma.',
    },
    guide: {
      eyebrow: 'Panduan Olfaktori',
      heading: 'Baru mengenal dunia parfum?',
      body: 'Pelajari perbedaan Eau de Parfum & Extrait, struktur piramida aroma, serta seni memilih wangi yang paling menyatu dengan kulitmu.',
      cta: 'Buka Panduan Parfum',
      editSectionAria: 'Edit bagian Panduan Olfaktori & artikel pilihan',
      categories: {
        OLFACTIVE_GUIDE: 'PANDUAN OLFAKTORI',
        RITUAL: 'RITUAL',
        CRAFT: 'KEAHLIAN',
        PROVENANCE: 'ASAL BAHAN',
      },
    },
    teasers: {
      journalEyebrow: 'Jurnal Olfaktori',
      journalFallbackTitle: 'Narasi Bahan Mentah Nusantara',
      journalFallbackExcerpt:
        'Eksplorasi mendalam mengenai asal-usul kayu cendana, maserasi minyak nilam, dan panduan piramida wewangian.',
      journalCta: 'Buka arsip jurnal',
      bespokeEyebrow: 'Layanan Privat',
      bespokeTitle: 'Bespoke Perfumery',
      bespokeBody:
        'Konsultasi eksklusif bersama master perfumer kami untuk merancang formula aroma pribadi yang diciptakan khusus hanya untuk Anda.',
      bespokeCta: 'Pelajari layanan bespoke',
      editSectionAria: 'Edit bagian Sorotan Editorial (Jurnal & Bespoke)',
    },
  },
};
