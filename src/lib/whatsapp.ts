import type { WhatsAppOrderPayload, WhatsAppConfig, BespokeInquiryPayload } from '../types/index.ts';
import { formatRupiah } from './formatters.ts';

/**
 * Menghasilkan teks template order WhatsApp yang rapi dan terstandarisasi.
 */
export function generateWhatsAppOrderText(
  payload: WhatsAppOrderPayload,
  storeName: string = 'FRG Parfume'
): string {
  const total = payload.totalPrice || payload.unitPrice * payload.qty;
  const priceFormatted = formatRupiah(total);
  const statusNote = payload.isPreOrder ? '\n⚠️ *Status Pesanan:* PRE-ORDER (Estimasi Pengiriman 3-7 Hari)' : '';

  return `Halo ${storeName}, saya ingin memesan wewangian berikut:

*Detail Pesanan:*
• Produk: ${payload.productName}
• Varian: ${payload.variantName}
• Jumlah: ${payload.qty} botol
• Harga: ${priceFormatted}${statusNote}

*Data Pembeli:*
• Nama: ${payload.customerName || ''}
• Alamat Pengiriman: ${payload.shippingAddress || ''}
• Catatan Tambahan: ${payload.notes || '-'}

Mohon konfirmasi ketersediaan dan total ongkos kirimnya. Terima kasih!`;
}

/**
 * Menghasilkan link WhatsApp terstruktur yang aman dari URL Encoding issue.
 */
export function generateWhatsAppOrderUrl(
  payload: WhatsAppOrderPayload,
  config: WhatsAppConfig
): string {
  const cleanPhone = config.phoneNumber.replace(/[^0-9]/g, '');
  const text = generateWhatsAppOrderText(payload, config.storeName);
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
}

/**
 * Menghasilkan link WhatsApp konsultasi privat Bespoke Perfumery.
 */
export function generateBespokeInquiryUrl(
  config: WhatsAppConfig,
  payload?: BespokeInquiryPayload
): string {
  let message = `Halo ${config.storeName}, saya ingin berkonsultasi mengenai layanan Bespoke Perfumery untuk pembuatan wewangian kustom.`;
  if (payload?.preferredAccords && payload.preferredAccords.length > 0) {
    message += `\n\nPreferensi Aroma: ${payload.preferredAccords.join(', ')}`;
  }
  if (payload?.occasion) {
    message += `\nTujuan Pemakaian: ${payload.occasion}`;
  }
  const sanitizedPhone = config.phoneNumber.replace(/[^0-9]/g, '');
  return `https://wa.me/${sanitizedPhone}?text=${encodeURIComponent(message)}`;
}
