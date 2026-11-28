import type { ProductVariant, AvailabilityStatus, FragrancePyramid, NoteStory } from '../types/index.ts';

/**
 * Memformat nominal angka ke format mata uang Rupiah Indonesia (contoh: Rp 189.000)
 */
export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Menghitung harga termurah dari daftar varian parfum untuk tampilan 'Mulai dari...'
 */
export function getStartingPrice(variants?: ProductVariant[]): number {
  if (!variants || variants.length === 0) return 0;
  return Math.min(...variants.map((v) => v.price));
}

/**
 * Menentukan status ketersediaan agregat produk:
 * - IN_STOCK jika minimal salah satu varian IN_STOCK
 * - PRE_ORDER jika tidak ada yang IN_STOCK tapi ada PRE_ORDER
 * - OUT_OF_STOCK jika semua varian habis atau tidak memiliki varian
 */
export function getOverallProductStatus(variants?: ProductVariant[]): AvailabilityStatus {
  if (!variants || variants.length === 0) return 'OUT_OF_STOCK';
  if (variants.some((v) => v.status === 'IN_STOCK')) return 'IN_STOCK';
  if (variants.some((v) => v.status === 'PRE_ORDER')) return 'PRE_ORDER';
  return 'OUT_OF_STOCK';
}

/**
 * Menghasilkan warna tema kromatik signature parfum berdasarkan olfactive notes
 * Digunakan untuk ambient hover glow di katalog produk (Rhen Atelier aesthetic)
 */
export function getProductThemeColor(product: { notes?: FragrancePyramid; name?: string }): string {
  if (!product.notes) {
    return '#1F3BD6'; // Fallback Atelier Blue
  }
  const allNotes = [...product.notes.top, ...product.notes.middle, ...product.notes.base].join(' ').toLowerCase();

  if (allNotes.includes('rose') || allNotes.includes('saffron') || allNotes.includes('crimson')) {
    return '#9E2A2B'; // Crimson Rose Amber
  }
  if (allNotes.includes('oud') || allNotes.includes('incense') || allNotes.includes('plum')) {
    return '#6E44B8'; // Mystic Deep Violet
  }
  if (allNotes.includes('tobacco') || allNotes.includes('honey')) {
    return '#8C4320'; // Spiced Honeyed Tobacco
  }
  if (allNotes.includes('sandalwood') || allNotes.includes('amber') || allNotes.includes('cedar')) {
    return '#C57A24'; // Warm Sandalwood Amber
  }
  if (allNotes.includes('vetiver') || allNotes.includes('moss') || allNotes.includes('patchouli')) {
    return '#336B4D'; // Earthy Vetiver Moss
  }
  if (allNotes.includes('bergamot') || allNotes.includes('citrus') || allNotes.includes('neroli')) {
    return '#D48B28'; // Solar Citrus Gold
  }
  return '#1F3BD6';
}

/**
 * Evaluates whether a product satisfies an instant search query across
 * title, slug, tagline, narrative description, or fragrance pyramid notes.
 */
export function matchesProductSearch(
  product: {
    name: string;
    slug: string;
    tagline?: string | null;
    description: string;
    notes?: FragrancePyramid | null;
    noteStories?: NoteStory[] | null;
  },
  rawQuery: string
): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;

  if (product.name.toLowerCase().includes(q) || product.slug.toLowerCase().includes(q)) return true;
  if (product.tagline?.toLowerCase().includes(q) || product.description.toLowerCase().includes(q)) return true;

  if (product.notes) {
    const allNotes = [...product.notes.top, ...product.notes.middle, ...product.notes.base];
    if (allNotes.some((n) => n.toLowerCase().includes(q))) return true;
  }

  if (product.noteStories?.some((s) => Boolean(s.displayName?.trim()) && s.displayName!.toLowerCase().includes(q))) {
    return true;
  }

  return false;
}
