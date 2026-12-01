import type { HighlightSlotConfig, HighlightSlotId, ProductHighlightStory } from '../types/index.ts';
import { HIGHLIGHT_STORY_TRANSLATIONS } from './i18n/home-highlights.ts';

export const HIGHLIGHT_STORIES: ProductHighlightStory[] = [
  {
    id: 'hl-1',
    slotId: 1,
    slug: 'sello-cendana',
    chapterNumber: '01 / 04',
    chapterBadge: 'BABAK SATU · CHAPTER ONE',
    name: 'Sello Cendana',
    tagline: 'Keheningan sakral sebelum dunia terjaga.',
    storyProse:
      'Sejuknya pagi yang pelan-pelan merayap hangat. Kehangatan damar dan kayu cendana sakral berpadu dengan kapulaga liar, sebuah awal yang tenang untuk dibawa sepanjang hari.',
    accords: 'Mysore Sandalwood · Cardamom · White Amber',
    priceFormatted: 'Rp 189.000',
    volumeLabel: 'EAU DE PARFUM · 50 ML',
    heroImage: '/images/products/sello-cendana-01.webp',
    thumbnailImage: '/images/products/sello-cendana-01.webp',
    ambientBg: '#100d08',
    ambientAccent: '#EDAF65',
    journalSlug: 'kemewahan-cendana-nusantara',
  },
  {
    id: 'hl-2',
    slotId: 2,
    slug: 'noir-mystique',
    chapterNumber: '02 / 04',
    chapterBadge: 'BABAK DUA · CHAPTER TWO',
    name: 'Noir Mystique',
    tagline: 'Misteri malam pekat dalam hembusan oud dan nilam tua.',
    storyProse:
      'Ketika pintu masuk membuka lorong malam temaram. Aroma lada hitam tajam melarut ke dalam kemewahan kulit berasap dan oud Kalimantan yang tinggal dekat di kulit.',
    accords: 'Cambodian Oud · Incense · Dark Plum',
    priceFormatted: 'Rp 219.000',
    volumeLabel: 'EAU DE PARFUM · 50 ML',
    heroImage: '/images/products/noir-mystique-01.webp',
    thumbnailImage: '/images/products/noir-mystique-01.webp',
    ambientBg: '#0b0814',
    ambientAccent: '#C9A8FF',
    journalSlug: 'arsitektur-piramida-wewangian',
  },
  {
    id: 'hl-3',
    slotId: 3,
    slug: 'crimson-amber',
    chapterNumber: '03 / 04',
    chapterBadge: 'BABAK TIGA · CHAPTER THREE',
    name: 'Crimson Amber',
    tagline: 'Sentuhan mawar damask dalam pelukan ambergris beludru.',
    storyProse:
      'Satu gigitan kelopak mawar basah di tengah hening senja. Kelembutan bunga yang anggun, melunak oleh safron dan ambergris hangat, menciptakan jejak yang tak terlupakan.',
    accords: 'Damask Rose · Saffron · Warm Ambergris',
    priceFormatted: 'Rp 209.000',
    volumeLabel: 'EAU DE PARFUM · 50 ML',
    heroImage: '/images/products/crimson-amber-01.webp',
    thumbnailImage: '/images/products/crimson-amber-01.webp',
    ambientBg: '#16080a',
    ambientAccent: '#E88295',
    journalSlug: 'seni-ritual-aplikasi-parfum',
  },
  {
    id: 'hl-4',
    slotId: 4,
    slug: 'priyayi-heritage',
    chapterNumber: '04 / 04',
    chapterBadge: 'BABAK EMPAT · CHAPTER FOUR',
    name: 'Priyayi Heritage',
    tagline: 'Nostalgia manis madu dan tembakau bangsawan Jawa.',
    storyProse:
      'Aroma ruang kerja berkayu jati tua. Asap tembakau Virginia berpadu madu hutan liar dan vanila Jawa, menghadirkan wibawa yang tenang dan bersahaja.',
    accords: 'Virginia Tobacco · Java Vanilla · Spiced Honey',
    priceFormatted: 'Rp 199.000',
    volumeLabel: 'EAU DE PARFUM · 50 ML',
    heroImage: '/images/products/priyayi-heritage-01.webp',
    thumbnailImage: '/images/products/priyayi-heritage-01.webp',
    ambientBg: '#140a04',
    ambientAccent: '#D49A5B',
    journalSlug: 'kemewahan-cendana-nusantara',
  },
];

export const SEED_SLOT_LINKS: Record<
  HighlightSlotId,
  { productId: string; journalId: string; productSlug: string; journalSlug: string }
> = {
  1: { productId: 'prod-sello-cendana', journalId: 'art-cendana-nusantara', productSlug: 'sello-cendana', journalSlug: 'kemewahan-cendana-nusantara' },
  2: { productId: 'prod-noir-mystique', journalId: 'art-piramida-wewangian', productSlug: 'noir-mystique', journalSlug: 'arsitektur-piramida-wewangian' },
  3: { productId: 'prod-crimson-amber', journalId: 'art-ritual-aplikasi', productSlug: 'crimson-amber', journalSlug: 'seni-ritual-aplikasi-parfum' },
  4: { productId: 'prod-priyayi-heritage', journalId: 'art-cendana-nusantara', productSlug: 'priyayi-heritage', journalSlug: 'kemewahan-cendana-nusantara' },
};

export function buildSeedHighlightSlots(): HighlightSlotConfig[] {
  return ([1, 2, 3, 4] as const).map((id) => {
    const key = `hl-${id}`;
    const enCopy = HIGHLIGHT_STORY_TRANSLATIONS.en[key];
    const idCopy = HIGHLIGHT_STORY_TRANSLATIONS.id[key];
    return {
      id,
      productId: SEED_SLOT_LINKS[id].productId,
      journalId: SEED_SLOT_LINKS[id].journalId,
      isEnabled: true,
      locales: {
        en: { chapterBadge: enCopy.chapterBadge, tagline: enCopy.tagline, storyProse: enCopy.storyProse },
        id: { chapterBadge: idCopy.chapterBadge, tagline: idCopy.tagline, storyProse: idCopy.storyProse },
      },
    };
  });
}
