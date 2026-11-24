import type { Product, WhatsAppConfig } from '../types/index.ts';
import { MOCK_NOTE_STORIES } from './mock-note-stories.ts';
export { HIGHLIGHT_STORIES } from './highlight-data.ts';

export const DEFAULT_STORE_CONFIG: WhatsAppConfig = {
  phoneNumber: '6283144995745',
  storeName: 'FRG Parfume Official',
};

export const MOCK_PRODUCTS: Product[] = [
  {
    id: 'prod-sello-cendana',
    slug: 'sello-cendana',
    name: 'Sello Cendana',
    tagline: 'Kehangatan damar dan kayu cendana sakral berstempel lilin merah',
    description:
      'Sello Cendana merajut kemewahan kayu cendana Jawa, kapulaga liar, dan kelembutan violet leaf yang ditutup dengan kemegahan resin kemenyan alami. Diracik tangan untuk mereka yang menatap dunia dengan ketenangan sakral.',
    gender: 'UNISEX',
    category: 'UNISEX',
    longevity: '8-12 Jam',
    sillage: 'Moderate to Strong',
    isFeatured: true,
    isActive: true,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    variants: [
      { id: 'var-sc-30', productId: 'prod-sello-cendana', name: '30ml', sizeMl: 30, price: 195000, status: 'IN_STOCK', sku: 'FRG-SC-30', displayOrder: 1 },
      { id: 'var-sc-50', productId: 'prod-sello-cendana', name: '50ml', sizeMl: 50, price: 295000, status: 'IN_STOCK', sku: 'FRG-SC-50', displayOrder: 2 },
    ],
    images: [
      { id: 'img-sc-1', productId: 'prod-sello-cendana', imageUrl: '/images/products/sello-cendana-01.jpeg', altText: 'Sello Cendana Botol Utama', displayOrder: 1, isPrimary: true },
      { id: 'img-sc-2', productId: 'prod-sello-cendana', imageUrl: '/images/products/sello-cendana-02.jpeg', altText: 'Sello Cendana Sudut Dekat', displayOrder: 2, isPrimary: false },
      { id: 'img-sc-3', productId: 'prod-sello-cendana', imageUrl: '/images/products/sello-cendana-03.jpeg', altText: 'Sello Cendana Di Lemari Kayu', displayOrder: 3, isPrimary: false },
    ],
    notes: {
      top: ['Cardamom', 'Bergamot'],
      middle: ['Iris', 'Violet Leaf'],
      base: ['Sandalwood', 'Cedarwood', 'Amber'],
    },
    noteStories: MOCK_NOTE_STORIES['prod-sello-cendana'],
  },
  {
    id: 'prod-noir-mystique',
    slug: 'noir-mystique',
    name: 'Noir Mystique',
    tagline: 'Misteri malam pekat dalam hembusan oud dan nilam basah',
    description:
      'Wewangian oriental gelap yang memikat indra. Dibuka dengan lada hitam tajam, melarut ke dalam kemewahan smoky leather, dan berakar pada kemurnian oud Kalimantan serta nilam tua.',
    gender: 'UNISEX',
    category: 'UNISEX',
    longevity: '10-14 Jam',
    sillage: 'Enormous',
    isFeatured: true,
    isActive: true,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    variants: [
      { id: 'var-nm-30', productId: 'prod-noir-mystique', name: '30ml', sizeMl: 30, price: 215000, status: 'IN_STOCK', sku: 'FRG-NM-30', displayOrder: 1 },
      { id: 'var-nm-50', productId: 'prod-noir-mystique', name: '50ml', sizeMl: 50, price: 325000, status: 'IN_STOCK', sku: 'FRG-NM-50', displayOrder: 2 },
    ],
    images: [
      { id: 'img-nm-1', productId: 'prod-noir-mystique', imageUrl: '/images/products/noir-mystique-01.jpeg', altText: 'Noir Mystique Botol Utama', displayOrder: 1, isPrimary: true },
      { id: 'img-nm-2', productId: 'prod-noir-mystique', imageUrl: '/images/products/noir-mystique-02.jpeg', altText: 'Noir Mystique Sudut Artistik', displayOrder: 2, isPrimary: false },
    ],
    notes: {
      top: ['Black Pepper', 'Nutmeg'],
      middle: ['Smoky Leather', 'Incense'],
      base: ['Oud', 'Patchouli', 'Dark Amber'],
    },
    noteStories: MOCK_NOTE_STORIES['prod-noir-mystique'],
  },
  {
    id: 'prod-priyayi-heritage',
    slug: 'priyayi-heritage',
    name: 'Priyayi Heritage',
    tagline: 'Aroma tembang macapat, tembakau manis, dan melati keraton',
    description:
      'Sebuah penghormatan pada wibawa bangsawan Nusantara. Perpaduan daun tembakau kering, cengkeh Maluku, dan keanggunan melati putih yang diikat oleh kehangatan madu dan kayu jati tua.',
    gender: 'MEN',
    category: 'MEN',
    longevity: '8-10 Jam',
    sillage: 'Moderate',
    isFeatured: false,
    isActive: true,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    variants: [
      { id: 'var-ph-30', productId: 'prod-priyayi-heritage', name: '30ml', sizeMl: 30, price: 189000, status: 'IN_STOCK', sku: 'FRG-PH-30', displayOrder: 1 },
      { id: 'var-ph-50', productId: 'prod-priyayi-heritage', name: '50ml', sizeMl: 50, price: 289000, status: 'IN_STOCK', sku: 'FRG-PH-50', displayOrder: 2 },
    ],
    images: [
      { id: 'img-ph-1', productId: 'prod-priyayi-heritage', imageUrl: '/images/products/priyayi-heritage-01.jpeg', altText: 'Priyayi Heritage Botol Utama', displayOrder: 1, isPrimary: true },
      { id: 'img-ph-2', productId: 'prod-priyayi-heritage', imageUrl: '/images/products/priyayi-heritage-02.jpeg', altText: 'Priyayi Heritage Pada Kayu Alami', displayOrder: 2, isPrimary: false },
    ],
    notes: {
      top: ['Clove', 'Bergamot'],
      middle: ['Tobacco Leaf', 'White Jasmine'],
      base: ['Teak Wood', 'Honey', 'Tonka Bean'],
    },
    noteStories: MOCK_NOTE_STORIES['prod-priyayi-heritage'],
  },
  {
    id: 'prod-akar-bumi',
    slug: 'akar-bumi',
    name: 'Akar Bumi',
    tagline: 'Kesegaran lumut hutan hujan dan vetiver tanah tropis',
    description:
      'Napas alam liar setelah hujan lebat. Kesegaran lumut basah, vetiver akar wangi Garut, dan petrichor yang menenangkan jiwa, menyatu harmonis dengan sentuhan kayu cemara purba.',
    gender: 'UNISEX',
    category: 'UNISEX',
    longevity: '6-8 Jam',
    sillage: 'Intimate to Moderate',
    isFeatured: false,
    isActive: true,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    variants: [
      { id: 'var-ab-30', productId: 'prod-akar-bumi', name: '30ml', sizeMl: 30, price: 179000, status: 'IN_STOCK', sku: 'FRG-AB-30', displayOrder: 1 },
      { id: 'var-ab-50', productId: 'prod-akar-bumi', name: '50ml', sizeMl: 50, price: 269000, status: 'IN_STOCK', sku: 'FRG-AB-50', displayOrder: 2 },
    ],
    images: [
      { id: 'img-ab-1', productId: 'prod-akar-bumi', imageUrl: '/images/products/akar-bumi-01.jpeg', altText: 'Akar Bumi Botol Utama', displayOrder: 1, isPrimary: true },
      { id: 'img-ab-2', productId: 'prod-akar-bumi', imageUrl: '/images/products/akar-bumi-02.jpeg', altText: 'Akar Bumi Flat Lay', displayOrder: 2, isPrimary: false },
    ],
    notes: {
      top: ['Grapefruit', 'Pine Needle'],
      middle: ['Petrichor', 'Green Moss'],
      base: ['Vetiver', 'Oakmoss', 'Cedar'],
    },
    noteStories: MOCK_NOTE_STORIES['prod-akar-bumi'],
  },
  {
    id: 'prod-crimson-amber',
    slug: 'crimson-amber',
    name: 'Crimson Amber',
    tagline: 'Kehangatan rempah pala Banda dan vanila Bourbon memikat',
    description:
      'Pesona sensualitas hangat yang merona. Dibuka dengan kesegaran mandarin dan pala Banda, disambut kelopak mawar merah yang ranum, dan bersemayam dalam kelembutan vanila Bourbon serta amber emas.',
    gender: 'WOMEN',
    category: 'WOMEN',
    longevity: '8-12 Jam',
    sillage: 'Strong',
    isFeatured: true,
    isActive: true,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    variants: [
      { id: 'var-ca-30', productId: 'prod-crimson-amber', name: '30ml', sizeMl: 30, price: 199000, status: 'IN_STOCK', sku: 'FRG-CA-30', displayOrder: 1 },
      { id: 'var-ca-50', productId: 'prod-crimson-amber', name: '50ml', sizeMl: 50, price: 299000, status: 'IN_STOCK', sku: 'FRG-CA-50', displayOrder: 2 },
    ],
    images: [
      { id: 'img-ca-1', productId: 'prod-crimson-amber', imageUrl: '/images/products/crimson-amber-01.jpeg', altText: 'Crimson Amber Botol Utama', displayOrder: 1, isPrimary: true },
      { id: 'img-ca-2', productId: 'prod-crimson-amber', imageUrl: '/images/products/crimson-amber-02.jpeg', altText: 'Crimson Amber Pada Latar Merah', displayOrder: 2, isPrimary: false },
    ],
    notes: {
      top: ['Mandarin', 'Banda Nutmeg'],
      middle: ['Damask Rose', 'Cinnamon'],
      base: ['Bourbon Vanilla', 'Golden Amber', 'Benzoin'],
    },
    noteStories: MOCK_NOTE_STORIES['prod-crimson-amber'],
  },
  {
    id: 'prod-dharma-surya',
    slug: 'dharma-surya',
    name: 'Dharma Surya',
    tagline: 'Kilau matahari tropis, sedap malam, dan seduhan teh melati',
    description:
      'Pancaran cahaya fajar khatulistiwa yang menghangatkan sukma. Keharuman sedap malam Jawa berpadu dengan segarnya jeruk purut dan aroma teh melati hangat yang abadi.',
    gender: 'UNISEX',
    category: 'UNISEX',
    longevity: '7-9 Jam',
    sillage: 'Moderate',
    isFeatured: false,
    isActive: true,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    variants: [
      { id: 'var-ds-30', productId: 'prod-dharma-surya', name: '30ml', sizeMl: 30, price: 189000, status: 'IN_STOCK', sku: 'FRG-DS-30', displayOrder: 1 },
      { id: 'var-ds-50', productId: 'prod-dharma-surya', name: '50ml', sizeMl: 50, price: 289000, status: 'IN_STOCK', sku: 'FRG-DS-50', displayOrder: 2 },
    ],
    images: [
      { id: 'img-ds-1', productId: 'prod-dharma-surya', imageUrl: '/images/products/dharma-surya-01.jpeg', altText: 'Dharma Surya Botol Utama', displayOrder: 1, isPrimary: true },
      { id: 'img-ds-2', productId: 'prod-dharma-surya', imageUrl: '/images/products/dharma-surya-02.jpeg', altText: 'Dharma Surya Sudut Cerah', displayOrder: 2, isPrimary: false },
    ],
    notes: {
      top: ['Kaffir Lime', 'Neroli'],
      middle: ['Tuberose', 'Jasmine Tea'],
      base: ['White Musk', 'Sandalwood', 'Cashmeran'],
    },
    noteStories: MOCK_NOTE_STORIES['prod-dharma-surya'],
  },
];
