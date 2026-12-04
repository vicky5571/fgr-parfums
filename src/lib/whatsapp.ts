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
import { buildDefaultStoreCheckoutSettings } from './store-settings-defaults.ts';
import { normalizeWhatsAppPhone } from './store-settings-validation.ts';

function resolveFramingConfig(storeNameOrConfig?: string | WhatsAppConfig) {
  const defaults = buildDefaultStoreCheckoutSettings();
  if (!storeNameOrConfig || typeof storeNameOrConfig === 'string') {
    return {
      storeName: storeNameOrConfig || 'FGR Parfums',
      preOrderLeadTime: defaults.preOrderLeadTime,
      bespokeLeadTime: defaults.bespokeLeadTime,
      singleOrderIntro: defaults.singleOrderIntro,
      retailOrderClosing: 'Mohon konfirmasi ketersediaan dan total ongkos kirimnya. Terima kasih!',
      bespokeOrderIntro: defaults.bespokeOrderIntro,
      bespokeOrderClosing: defaults.bespokeOrderClosing,
    };
  }
  return {
    storeName: storeNameOrConfig.storeName || defaults.storeName,
    preOrderLeadTime: storeNameOrConfig.preOrderLeadTime?.trim() || defaults.preOrderLeadTime,
    bespokeLeadTime: storeNameOrConfig.bespokeLeadTime?.trim() || defaults.bespokeLeadTime,
    singleOrderIntro: storeNameOrConfig.singleOrderIntro?.trim() || defaults.singleOrderIntro,
    retailOrderClosing: storeNameOrConfig.retailOrderClosing?.trim() || defaults.retailOrderClosing,
    bespokeOrderIntro: storeNameOrConfig.bespokeOrderIntro?.trim() || defaults.bespokeOrderIntro,
    bespokeOrderClosing: storeNameOrConfig.bespokeOrderClosing?.trim() || defaults.bespokeOrderClosing,
  };
}

/** Menghasilkan teks template order WhatsApp single-product yang rapi dan terstandarisasi. */
export function generateWhatsAppOrderText(
  payload: WhatsAppOrderPayload,
  storeNameOrConfig?: string | WhatsAppConfig
): string {
  const cfg = resolveFramingConfig(storeNameOrConfig);
  const total = payload.totalPrice || payload.unitPrice * payload.qty;
  const priceFormatted = formatRupiah(total);
  const statusNote = payload.isPreOrder
    ? `\n*Status Pesanan:* PRE-ORDER (Estimasi Pengiriman ${cfg.preOrderLeadTime})`
    : '';

  return `Halo ${cfg.storeName}, ${cfg.singleOrderIntro}

*Detail Pesanan:*
• Produk: ${payload.productName}
• Varian: ${payload.variantName}
• Jumlah: ${payload.qty} botol
• Kemasan: Wooden Box Packaging (Termasuk)
• Harga: ${priceFormatted}${statusNote}

*Data Pembeli:*
• Nama: ${payload.customerName?.trim() || ''}
• Alamat Pengiriman: ${payload.shippingAddress?.trim() || ''}
• Catatan Tambahan: ${payload.notes?.trim() || '-'}

${cfg.retailOrderClosing}`;
}

/** Menghasilkan link WhatsApp single-product terstruktur yang aman dari URL Encoding issue. */
export function generateWhatsAppOrderUrl(
  payload: WhatsAppOrderPayload,
  config: WhatsAppConfig
): string {
  const cleanPhone = normalizeWhatsAppPhone(config.phoneNumber);
  const text = generateWhatsAppOrderText(payload, config);
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
}

/** Menghasilkan link WhatsApp konsultasi privat Bespoke Perfumery. */
export function generateBespokeInquiryUrl(
  config: WhatsAppConfig,
  payload?: BespokeInquiryPayload
): string {
  const defaults = buildDefaultStoreCheckoutSettings();
  const intro = config.bespokeConsultIntro?.trim() || defaults.bespokeConsultIntro;
  let message = `Halo ${config.storeName}, ${intro}`;
  if (payload?.preferredAccords && payload.preferredAccords.length > 0) {
    message += `\n\nPreferensi Aroma: ${payload.preferredAccords.join(', ')}`;
  }
  if (payload?.occasion) {
    message += `\nTujuan Pemakaian: ${payload.occasion}`;
  }
  const sanitizedPhone = normalizeWhatsAppPhone(config.phoneNumber);
  return `https://wa.me/${sanitizedPhone}?text=${encodeURIComponent(message)}`;
}

/** Menghasilkan teks template pesanan WhatsApp untuk multiple items (keranjang belanja). */
export function generateMultiItemWhatsAppOrderText(
  config: WhatsAppConfig,
  payload: MultiItemWhatsAppOrderPayload
): string {
  const defaults = buildDefaultStoreCheckoutSettings();
  if (!payload.items || payload.items.length === 0) {
    return `Halo ${config.storeName}, saya ingin menanyakan koleksi parfum.`;
  }

  const intro = config.cartOrderIntro?.trim() || defaults.cartOrderIntro;
  const closing = config.retailOrderClosing?.trim() || defaults.retailOrderClosing;
  let text = `Halo ${config.storeName}, ${intro}\n\n`;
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

  text += `\nKemasan: Wooden Box Packaging (Termasuk)`;
  text += `\nTotal (${totalBottles} botol): ${formatRupiah(subtotal)}`;

  if (payload.customerName?.trim()) text += `\n\nNama: ${payload.customerName.trim()}`;
  if (payload.shippingAddress?.trim()) text += `\nAlamat Pengiriman: ${payload.shippingAddress.trim()}`;
  if (payload.notes?.trim()) text += `\nCatatan: ${payload.notes.trim()}`;

  text += `\n\n${closing}`;
  return text;
}

/** Menghasilkan link wa.me terstruktur untuk pesanan multiple items. */
export function generateMultiItemWhatsAppOrderUrl(
  config: WhatsAppConfig,
  payload: MultiItemWhatsAppOrderPayload
): string {
  const text = generateMultiItemWhatsAppOrderText(config, payload);
  const sanitizedPhone = normalizeWhatsAppPhone(config.phoneNumber);
  return `https://wa.me/${sanitizedPhone}?text=${encodeURIComponent(text)}`;
}

/** Menghasilkan teks template pesanan formula kustom Bespoke Atelier. */
export function generateBespokeOrderText(
  formula: BespokeFormula,
  pricing: BespokePriceBreakdown,
  storeNameOrConfig?: string | WhatsAppConfig,
  recipient?: RecipientDetails,
  vesselDisplayName?: string
): string {
  const cfg = resolveFramingConfig(storeNameOrConfig);
  const formatLabel = vesselDisplayName?.trim() || `${formula.vesselSize}ml`;
  const preciousText =
    pricing.preciousNotesSurcharges.length > 0
      ? `\n• Bahan Langka: ${pricing.preciousNotesSurcharges.map((p) => `${p.noteName} (+${formatRupiah(p.surcharge)})`).join(', ')}`
      : '';

  const customerName = recipient?.customerName?.trim() || '';
  const shippingAddress = recipient?.shippingAddress?.trim() || '';
  const buyerNotes = recipient?.notes?.trim() || '-';
  const buyerBlock =
    customerName || shippingAddress
      ? `\n\n*Data Pembeli:*\n• Nama: ${customerName}\n• Alamat Pengiriman: ${shippingAddress}\n• Catatan Tambahan: ${buyerNotes}`
      : '';

  return `Halo ${cfg.storeName} Atelier, ${cfg.bespokeOrderIntro}

*Detail Formula Bespoke:*
• Format: ${formatLabel} ${formula.concentration === 'EXTRAIT_DE_PARFUM' ? 'Extrait de Parfum (35%)' : 'Eau de Parfum (20%)'}
• Kemasan: Wooden Box Packaging

*Piramida Olfaktori:*
• Top Notes (${formula.ratios.top}%): ${formula.topNotes.join(', ') || '-'}
• Heart Notes (${formula.ratios.heart}%): ${formula.heartNotes.join(', ') || '-'}
• Base Notes (${formula.ratios.base}%): ${formula.baseNotes.join(', ') || '-'}

*Estimasi Biaya:*
• Format ${formatLabel}: ${formatRupiah(pricing.basePrice + pricing.concentrationSurcharge)}${preciousText}
• Kartu Resep Formula: Gratis (Atelier Privilege)
• Total Biaya: ${formatRupiah(pricing.totalPrice)}${buyerBlock}

*Estimasi Waktu Maserasi Dingin:* ${cfg.bespokeLeadTime}.
${cfg.bespokeOrderClosing}`;
}

/** Menghasilkan link wa.me terstruktur untuk pesanan formula kustom Bespoke. */
export function generateBespokeOrderUrl(
  formula: BespokeFormula,
  pricing: BespokePriceBreakdown,
  config: WhatsAppConfig,
  recipient?: RecipientDetails,
  vesselDisplayName?: string
): string {
  const text = generateBespokeOrderText(formula, pricing, config, recipient, vesselDisplayName);
  const cleanPhone = normalizeWhatsAppPhone(config.phoneNumber);
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
}
