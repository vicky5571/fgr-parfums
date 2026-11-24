import type {
  WhatsAppOrderPayload,
  WhatsAppConfig,
  BespokeInquiryPayload,
  MultiItemWhatsAppOrderPayload,
  BespokeFormula,
  BespokePriceBreakdown,
  RecipientDetails,
} from '../types/index.ts';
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
  const statusNote = payload.isPreOrder ? '\n*Status Pesanan:* PRE-ORDER (Estimasi Pengiriman 3-7 Hari)' : '';

  return `Halo ${storeName}, saya ingin memesan wewangian berikut:

*Detail Pesanan:*
• Produk: ${payload.productName}
• Varian: ${payload.variantName}
• Jumlah: ${payload.qty} botol
• Harga: ${priceFormatted}${statusNote}

*Data Pembeli:*
• Nama: ${payload.customerName?.trim() || ''}
• Alamat Pengiriman: ${payload.shippingAddress?.trim() || ''}
• Catatan Tambahan: ${payload.notes?.trim() || '-'}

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

/**
 * Menghasilkan teks template pesanan WhatsApp untuk multiple items (keranjang belanja).
 */
export function generateMultiItemWhatsAppOrderText(
  config: WhatsAppConfig,
  payload: MultiItemWhatsAppOrderPayload
): string {
  if (!payload.items || payload.items.length === 0) {
    return `Halo ${config.storeName}, saya ingin menanyakan koleksi parfum.`;
  }

  let text = `Halo ${config.storeName}, saya ingin memesan:\n\n`;
  let subtotal = 0;
  let totalBottles = 0;

  payload.items.forEach((item, index) => {
    const lineTotal = item.unitPrice * item.quantity;
    subtotal += lineTotal;
    totalBottles += item.quantity;

    const sizeStr = item.sizeMl ? `${item.sizeMl}ml` : item.variantName;
    const poTag = item.isPreOrder ? ' [PRE-ORDER]' : '';
    text += `${index + 1}. ${item.productName} · ${sizeStr} (${item.quantity}x) — ${formatRupiah(lineTotal)}${poTag}\n`;
  });

  text += `\nTotal (${totalBottles} botol): ${formatRupiah(subtotal)}`;

  if (payload.customerName?.trim()) {
    text += `\n\nNama: ${payload.customerName.trim()}`;
  }
  if (payload.shippingAddress?.trim()) {
    text += `\nAlamat Pengiriman: ${payload.shippingAddress.trim()}`;
  }
  if (payload.notes?.trim()) {
    text += `\nCatatan: ${payload.notes.trim()}`;
  }

  text += `\n\nMohon konfirmasi ketersediaan stok, ongkir, dan nomor rekening pembayaran. Terima kasih.`;
  return text;
}

/**
 * Menghasilkan link wa.me terstruktur untuk pesanan multiple items.
 */
export function generateMultiItemWhatsAppOrderUrl(
  config: WhatsAppConfig,
  payload: MultiItemWhatsAppOrderPayload
): string {
  const text = generateMultiItemWhatsAppOrderText(config, payload);
  const sanitizedPhone = config.phoneNumber.replace(/[^0-9]/g, '');
  return `https://wa.me/${sanitizedPhone}?text=${encodeURIComponent(text)}`;
}

/**
 * Menghasilkan teks template pesanan formula kustom Bespoke Atelier.
 */
export function generateBespokeOrderText(
  formula: BespokeFormula,
  pricing: BespokePriceBreakdown,
  storeName: string = 'FRG Parfume',
  recipient?: RecipientDetails
): string {
  const preciousText = pricing.preciousNotesSurcharges.length > 0
    ? `\n• Bahan Langka: ${pricing.preciousNotesSurcharges.map((p) => `${p.noteName} (+${formatRupiah(p.surcharge)})`).join(', ')}`
    : '';

  const customerName = recipient?.customerName?.trim() || '';
  const shippingAddress = recipient?.shippingAddress?.trim() || '';
  const buyerNotes = recipient?.notes?.trim() || '-';
  const buyerBlock =
    customerName || shippingAddress
      ? `\n\n*Data Pembeli:*\n• Nama: ${customerName}\n• Alamat Pengiriman: ${shippingAddress}\n• Catatan Tambahan: ${buyerNotes}`
      : '';

  return `Halo ${storeName} Atelier, saya ingin memesan wewangian racikan kustom:

*Detail Formula Bespoke:*
• Nama Formula: "${formula.formulaTitle || 'Bespoke Atelier'}"
• Format: ${formula.vesselSize}ml ${formula.concentration === 'EXTRAIT_DE_PARFUM' ? 'Extrait de Parfum (35%)' : 'Eau de Parfum (20%)'}
• Inskripsi: "${formula.inscription || '-'}"
• Wax Seal: ${formula.waxSealColor}
• Kemasan: ${formula.boxPackaging === 'MAHOGANY_WOOD' ? 'Mahogany Wood Box' : 'Atelier Rigid Coffret Box'}

*Piramida Olfaktori:*
• Top Notes (${formula.ratios.top}%): ${formula.topNotes.join(', ') || '-'}
• Heart Notes (${formula.ratios.heart}%): ${formula.heartNotes.join(', ') || '-'}
• Base Notes (${formula.ratios.base}%): ${formula.baseNotes.join(', ') || '-'}

*Estimasi Biaya:*
• Format ${formula.vesselSize}ml: ${formatRupiah(pricing.basePrice + pricing.concentrationSurcharge)}${preciousText}
• Personalisasi & Sertifikat: Gratis (Atelier Privilege)
• Total Biaya: ${formatRupiah(pricing.totalPrice)}${buyerBlock}

*Estimasi Waktu Maserasi Dingin:* 3-7 Hari Kerja.
Mohon konfirmasi ketersediaan bahan mentah dan jadwal peracikan botol saya. Terima kasih.`;
}

/**
 * Menghasilkan link wa.me terstruktur untuk pesanan formula kustom Bespoke.
 */
export function generateBespokeOrderUrl(
  formula: BespokeFormula,
  pricing: BespokePriceBreakdown,
  config: WhatsAppConfig,
  recipient?: RecipientDetails
): string {
  const text = generateBespokeOrderText(formula, pricing, config.storeName, recipient);
  const cleanPhone = config.phoneNumber.replace(/[^0-9]/g, '');
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
}
