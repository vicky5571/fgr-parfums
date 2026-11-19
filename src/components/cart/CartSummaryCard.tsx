'use client';

import React, { useState } from 'react';
import type { CartItem, MultiItemWhatsAppOrderPayload } from '../../types/index.ts';
import { formatRupiah } from '../../lib/formatters.ts';
import { generateMultiItemWhatsAppOrderUrl } from '../../lib/whatsapp.ts';
import { DEFAULT_STORE_CONFIG } from '../../lib/mock-data.ts';

interface CartSummaryCardProps {
  items: CartItem[];
  subtotal: number;
  totalCount: number;
  onClearCart: () => void;
}

export function CartSummaryCard({
  items,
  subtotal,
  totalCount,
  onClearCart,
}: CartSummaryCardProps) {
  const [customerName, setCustomerName] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [notes, setNotes] = useState('');

  const payload: MultiItemWhatsAppOrderPayload = {
    items,
    customerName,
    shippingAddress,
    notes,
  };

  const whatsappUrl = generateMultiItemWhatsAppOrderUrl(DEFAULT_STORE_CONFIG, payload);

  return (
    <div className="flex flex-col gap-6 rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-8">
      <h3 className="font-serif text-xl font-normal text-[var(--ink)]">
        Ringkasan Pesanan
      </h3>

      {/* Breakdown */}
      <div className="flex flex-col gap-3 border-b border-[var(--line)] pb-5 text-xs font-mono">
        <div className="flex justify-between text-[var(--muted)]">
          <span>Jumlah Botol</span>
          <span className="text-[var(--ink)]">{totalCount} botol</span>
        </div>
        <div className="flex justify-between text-[var(--muted)]">
          <span>Ongkos Kirim</span>
          <span className="text-[var(--ink)] italic text-[11px]">Dikonfirmasi via WA</span>
        </div>
        <div className="flex justify-between text-sm font-semibold pt-2 border-t border-[var(--line)]">
          <span className="text-[var(--ink)]">Subtotal</span>
          <span className="text-[var(--accent)] text-base">{formatRupiah(subtotal)}</span>
        </div>
      </div>

      {/* Customer Information (Optional before WA jump) */}
      <div className="flex flex-col gap-4 text-xs">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="customer-name" className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
            Nama Pemesan (Opsional)
          </label>
          <input
            id="customer-name"
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Contoh: Aditya Pratama"
            className="rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2.5 text-xs text-[var(--ink)] placeholder:text-[var(--muted)]/50 focus:border-[var(--accent)] focus:outline-none transition-colors"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="shipping-address" className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
            Alamat Pengiriman (Opsional)
          </label>
          <textarea
            id="shipping-address"
            rows={2}
            value={shippingAddress}
            onChange={(e) => setShippingAddress(e.target.value)}
            placeholder="Kota / Kecamatan / Alamat lengkap"
            className="rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2.5 text-xs text-[var(--ink)] placeholder:text-[var(--muted)]/50 focus:border-[var(--accent)] focus:outline-none transition-colors resize-none"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="order-notes" className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
            Catatan Tambahan (Opsional)
          </label>
          <input
            id="order-notes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Contoh: Titip pesan di kartu ucapan"
            className="rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2.5 text-xs text-[var(--ink)] placeholder:text-[var(--muted)]/50 focus:border-[var(--accent)] focus:outline-none transition-colors"
          />
        </div>
      </div>

      {/* WhatsApp Action Button */}
      <div className="flex flex-col gap-3 pt-2">
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 py-4 px-6 text-sm font-semibold text-white shadow-xl shadow-emerald-600/20 transition cursor-pointer"
        >
          <svg className="h-5 w-5 fill-current" viewBox="0 0 24 24">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.888 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.335-1.662c1.746.953 3.71 1.456 5.711 1.457h.005c6.554 0 11.89-5.335 11.893-11.893a11.82 11.82 0 00-3.487-8.414z" />
          </svg>
          <span>Pesan Semua lewat WhatsApp</span>
        </a>

        <button
          type="button"
          onClick={onClearCart}
          className="text-center font-mono text-[11px] text-[var(--muted)] hover:text-red-500 transition-colors py-1 cursor-pointer"
        >
          Kosongkan Keranjang
        </button>
      </div>

      <p className="text-center text-[10px] text-[var(--muted)] leading-normal">
        Stok wewangian, nomor rekening resmi, dan total ongkos kirim akan dikonfirmasi langsung oleh tim official FRG Parfume via WhatsApp.
      </p>
    </div>
  );
}
