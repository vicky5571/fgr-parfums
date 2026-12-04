import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateWhatsAppOrderText,
  generateWhatsAppOrderUrl,
  generateBespokeInquiryUrl,
  generateMultiItemWhatsAppOrderText,
  generateMultiItemWhatsAppOrderUrl,
} from '../src/lib/whatsapp.ts';
import { formatRupiah } from '../src/lib/formatters.ts';
import type {
  WhatsAppOrderPayload,
  WhatsAppConfig,
  BespokeInquiryPayload,
  MultiItemWhatsAppOrderPayload,
} from '../src/types/index.ts';

test('generateWhatsAppOrderText: creates properly structured order message', () => {
  const payload: WhatsAppOrderPayload = {
    productName: 'Santal Royal',
    variantName: '50ml',
    qty: 1,
    unitPrice: 289000,
    totalPrice: 289000,
    customerName: 'Budi Pratama',
    shippingAddress: 'Jl. Sudirman No. 45, Jakarta Selatan',
    notes: 'Kirim pagi hari',
    isPreOrder: false,
  };

  const text = generateWhatsAppOrderText(payload, 'FGR Parfums');

  assert.ok(text.includes('Halo FGR Parfums'));
  assert.ok(text.includes('• Produk: Santal Royal'));
  assert.ok(text.includes('• Varian: 50ml'));
  assert.ok(text.includes('• Jumlah: 1 botol'));
  assert.ok(text.includes('• Kemasan: Wooden Box Packaging (Termasuk)'));
  assert.ok(text.includes('• Nama: Budi Pratama'));
  assert.ok(text.includes('• Alamat Pengiriman: Jl. Sudirman No. 45, Jakarta Selatan'));
  assert.ok(text.includes('• Catatan Tambahan: Kirim pagi hari'));
  assert.ok(!text.includes('Status Pesanan: PRE-ORDER'));
});

test('generateWhatsAppOrderText: appends pre-order tag when isPreOrder is true', () => {
  const payload: WhatsAppOrderPayload = {
    productName: 'Noir Elixir',
    variantName: '50ml',
    qty: 2,
    unitPrice: 320000,
    totalPrice: 640000,
    isPreOrder: true,
  };

  const text = generateWhatsAppOrderText(payload);
  assert.ok(text.includes('*Status Pesanan:* PRE-ORDER (Estimasi Pengiriman 3-7 Hari)'));
});

test('generateWhatsAppOrderUrl: generates clean wa.me URL with encoded payload and sanitized phone', () => {
  const payload: WhatsAppOrderPayload = {
    productName: 'Velvet Rose & Oud',
    variantName: '30ml',
    qty: 1,
    unitPrice: 199000,
    totalPrice: 199000,
  };

  const config: WhatsAppConfig = {
    phoneNumber: '+62 812-3456-7890',
    storeName: 'FGR Parfums Official',
  };

  const url = generateWhatsAppOrderUrl(payload, config);

  // Phone should be sanitized of '+', ' ', and '-'
  assert.ok(url.startsWith('https://wa.me/6281234567890?text='));

  // Ensure special characters are URI encoded
  assert.ok(!url.includes(' ')); // Spaces should be encoded
  assert.ok(url.includes('%20') || url.includes('+'));
  assert.ok(url.includes('Velvet%20Rose%20%26%20Oud') || decodeURIComponent(url).includes('Velvet Rose & Oud'));
});

test('generateBespokeInquiryUrl: creates tailored wa.me inquiry link for bespoke consultation', () => {
  const config: WhatsAppConfig = {
    phoneNumber: '+62 899-8888-7777',
    storeName: 'FGR Parfums Atelier',
  };

  const basicUrl = generateBespokeInquiryUrl(config);
  assert.ok(basicUrl.startsWith('https://wa.me/6289988887777?text='));
  assert.ok(decodeURIComponent(basicUrl).includes('Halo FGR Parfums Atelier, saya ingin berkonsultasi mengenai layanan Bespoke Perfumery'));

  const payload: BespokeInquiryPayload = {
    preferredAccords: ['Woody', 'Incense', 'Amber'],
    occasion: 'Pernikahan & Signature Harian',
  };

  const detailedUrl = generateBespokeInquiryUrl(config, payload);
  assert.ok(decodeURIComponent(detailedUrl).includes('Preferensi Aroma: Woody, Incense, Amber'));
  assert.ok(decodeURIComponent(detailedUrl).includes('Tujuan Pemakaian: Pernikahan & Signature Harian'));
});

test('generateMultiItemWhatsAppOrderText: creates itemized list with subtotal and customer info', () => {
  const config: WhatsAppConfig = {
    phoneNumber: '+62 812-9999-0000',
    storeName: 'FGR Parfums',
  };

  const payload: MultiItemWhatsAppOrderPayload = {
    items: [
      {
        productId: 'prod-1',
        productSlug: 'santal-royal',
        productName: 'Santal Royal',
        variantId: 'var-1',
        variantName: '50ml',
        sizeMl: 50,
        unitPrice: 289000,
        quantity: 2,
      },
      {
        productId: 'prod-2',
        productSlug: 'solivagant',
        productName: 'Solivagant',
        variantId: 'var-2',
        variantName: '30ml',
        sizeMl: 30,
        unitPrice: 199000,
        quantity: 1,
        isPreOrder: true,
      },
    ],
    customerName: 'Aditya Pratama',
    shippingAddress: 'Jl. Senopati No. 12, Jakarta',
    notes: 'Mohon bubble wrap tebal',
  };

  const text = generateMultiItemWhatsAppOrderText(config, payload);

  assert.ok(text.includes('Halo FGR Parfums, saya ingin memesan:'));
  assert.ok(text.includes(`1. Santal Royal · 50ml (2x) — ${formatRupiah(578000)}`));
  assert.ok(text.includes(`2. Solivagant · 30ml (1x) — ${formatRupiah(199000)} [PRE-ORDER]`));
  assert.ok(text.includes('Kemasan: Wooden Box Packaging (Termasuk)'));
  assert.ok(text.includes(`Total (3 botol): ${formatRupiah(777000)}`));
  assert.ok(text.includes('Nama: Aditya Pratama'));
  assert.ok(text.includes('Alamat Pengiriman: Jl. Senopati No. 12, Jakarta'));
  assert.ok(text.includes('Catatan: Mohon bubble wrap tebal'));
});

test('generateMultiItemWhatsAppOrderText: handles empty items gracefully', () => {
  const config: WhatsAppConfig = {
    phoneNumber: '+62 812-9999-0000',
    storeName: 'FGR Parfums',
  };

  const text = generateMultiItemWhatsAppOrderText(config, { items: [] });
  assert.ok(text.includes('Halo FGR Parfums, saya ingin menanyakan koleksi parfum.'));
});

test('generateMultiItemWhatsAppOrderUrl: generates clean wa.me URL for multi-item cart', () => {
  const config: WhatsAppConfig = {
    phoneNumber: '+62 812-9999-0000',
    storeName: 'FGR Parfums',
  };

  const payload: MultiItemWhatsAppOrderPayload = {
    items: [
      {
        productId: 'prod-1',
        productSlug: 'santal-royal',
        productName: 'Santal Royal',
        variantId: 'var-1',
        variantName: '50ml',
        unitPrice: 289000,
        quantity: 1,
      },
    ],
  };

  const url = generateMultiItemWhatsAppOrderUrl(config, payload);
  assert.ok(url.startsWith('https://wa.me/6281299990000?text='));
  assert.ok(decodeURIComponent(url).includes(`1. Santal Royal · 50ml (1x) — ${formatRupiah(289000)}`));
});

test('WhatsAppConfig Option A framing overrides and 08->62 phone normalization apply uniformly', () => {
  const custom: WhatsAppConfig = {
    phoneNumber: '0812-3456-7890',
    storeName: 'FGR Boutique',
    preOrderLeadTime: '5-10 Hari',
    bespokeLeadTime: '7 Hari Kerja',
    singleOrderIntro: 'tolong proses pesanan edisi khusus:',
    cartOrderIntro: 'berikut daftar keranjang saya:',
    retailOrderClosing: 'Hubungi saya kembali ya.',
    bespokeConsultIntro: 'saya tertarik konsultasi bespoke privat.',
  };

  const url = generateWhatsAppOrderUrl(
    { productName: 'Santal Royal', variantName: '50ml', qty: 1, unitPrice: 289000, totalPrice: 289000, isPreOrder: true },
    custom
  );
  assert.ok(url.startsWith('https://wa.me/6281234567890?text='));
  const decoded = decodeURIComponent(url.split('?text=')[1]);
  assert.ok(decoded.includes('Halo FGR Boutique, tolong proses pesanan edisi khusus:'));
  assert.ok(decoded.includes('(Estimasi Pengiriman 5-10 Hari)'));
  assert.ok(decoded.endsWith('Hubungi saya kembali ya.'));

  const cartText = generateMultiItemWhatsAppOrderText(custom, {
    items: [{
      productId: 'p1', productSlug: 'santal', productName: 'Santal Royal',
      variantId: 'v1', variantName: '50ml', unitPrice: 289000, quantity: 1,
    }],
  });
  assert.ok(cartText.startsWith('Halo FGR Boutique, berikut daftar keranjang saya:'));
  assert.ok(cartText.endsWith('Hubungi saya kembali ya.'));
});
