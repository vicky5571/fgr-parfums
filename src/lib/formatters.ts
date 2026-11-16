import type { ProductVariant, AvailabilityStatus } from '../types/index.ts';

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
