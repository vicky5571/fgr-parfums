'use client';

import React from 'react';
import type {
  BespokeFormula,
  BespokePackaging,
  BespokePriceBreakdown,
  RecipientDetails,
} from '../../types/index.ts';
import { formatRupiah } from '../../lib/formatters.ts';
import { useRecipientValidation } from '../../lib/recipient-store.ts';
import { RecipientDetailsForm } from '../common/RecipientDetailsForm.tsx';

interface ReviewStepProps {
  formula: BespokeFormula;
  pricing: BespokePriceBreakdown;
  onSelectPackaging: (packaging: BespokePackaging) => void;
  onPrev: () => void;
  whatsAppOrderUrl: string;
  whatsAppInquiryUrl: string;
  recipient: RecipientDetails;
  onChangeRecipient: (field: keyof RecipientDetails, value: string) => void;
}

export function ReviewStep({
  formula,
  pricing,
  onSelectPackaging,
  onPrev,
  whatsAppOrderUrl,
  whatsAppInquiryUrl,
  recipient,
  onChangeRecipient,
}: ReviewStepProps) {
  const { displayedErrors, nameInputRef, addressInputRef, guardOrderAction } =
    useRecipientValidation(recipient);

  const concLabel =
    formula.concentration === 'EXTRAIT_DE_PARFUM'
      ? 'Extrait de Parfum (35%)'
      : 'Eau de Parfum (20%)';

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-amber-400">
          Tahap 05 / 05 — Penyerahan & Pemesanan
        </span>
        <h2 className="mt-1 font-serif text-2xl font-normal text-white sm:text-3xl">
          Tinjauan Resep Formula Privat
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-neutral-400 sm:text-sm">
          Periksa ringkasan formulasi aroma Anda, tentukan kemasan arsip, dan teruskan pesanan langsung ke Concierge Atelier via WhatsApp.
        </p>
      </div>

      {/* Packaging Selection */}
      <div className="space-y-3">
        <label className="block font-mono text-[11px] uppercase tracking-wider text-neutral-300">
          Pilihan Kemasan Arsip Koleksi
        </label>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => onSelectPackaging('RIGID_COFFRET')}
            className={`rounded-lg border p-3.5 text-left transition-all ${
              formula.boxPackaging === 'RIGID_COFFRET'
                ? 'border-amber-400/80 bg-neutral-900/90 shadow-[0_0_12px_rgba(251,191,36,0.1)]'
                : 'border-neutral-800 bg-neutral-950/60 hover:border-neutral-700'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-serif text-sm font-medium text-white">Atelier Rigid Coffret</span>
              <span className="font-mono text-[10px] text-neutral-400">Termasuk</span>
            </div>
            <p className="mt-1.5 text-xs text-neutral-400 leading-relaxed">
              Kotak kaku hitam berbalut kain beledu pelindung flacon resmi atelier.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onSelectPackaging('MAHOGANY_WOOD')}
            className={`rounded-lg border p-3.5 text-left transition-all ${
              formula.boxPackaging === 'MAHOGANY_WOOD'
                ? 'border-amber-400/80 bg-neutral-900/90 shadow-[0_0_12px_rgba(251,191,36,0.1)]'
                : 'border-neutral-800 bg-neutral-950/60 hover:border-neutral-700'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-serif text-sm font-medium text-white">Mahogany Wood Box</span>
              <span className="font-mono text-[10px] text-amber-400 font-semibold">+Rp 75.000</span>
            </div>
            <p className="mt-1.5 text-xs text-neutral-400 leading-relaxed">
              Kotak kayu mahoni solid berukir dengan engsel dan pengait kuningan artisan.
            </p>
          </button>
        </div>
      </div>

      {/* Recipe Details Card */}
      <div className="rounded-lg border border-neutral-800 bg-neutral-950/60 p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-neutral-800/80 pb-2.5">
          <span className="font-mono text-xs uppercase tracking-wider text-amber-300">
            Resep Formula: {formula.formulaTitle || 'Bespoke Flacon'}
          </span>
          <span className="font-mono text-[10px] text-neutral-400">
            {formula.vesselSize}ml | {concLabel}
          </span>
        </div>

        <div className="space-y-2 text-xs">
          <div className="flex gap-2">
            <span className="font-mono text-neutral-500 w-28 shrink-0">Top ({formula.ratios.top}%):</span>
            <span className="text-neutral-200">{formula.topNotes.join(', ') || '-'}</span>
          </div>
          <div className="flex gap-2">
            <span className="font-mono text-neutral-500 w-28 shrink-0">Heart ({formula.ratios.heart}%):</span>
            <span className="text-neutral-200">{formula.heartNotes.join(', ') || '-'}</span>
          </div>
          <div className="flex gap-2">
            <span className="font-mono text-neutral-500 w-28 shrink-0">Base ({formula.ratios.base}%):</span>
            <span className="text-neutral-200">{formula.baseNotes.join(', ') || '-'}</span>
          </div>
          {formula.inscription && (
            <div className="flex gap-2 pt-1 border-t border-neutral-900">
              <span className="font-mono text-neutral-500 w-28 shrink-0">Inskripsi:</span>
              <span className="text-neutral-300 italic">"{formula.inscription}"</span>
            </div>
          )}
        </div>
      </div>

      {/* Itemized Price Breakdown */}
      <div className="rounded-lg border border-neutral-800 bg-neutral-900/40 p-4 space-y-2.5">
        <span className="block font-mono text-[11px] uppercase tracking-wider text-neutral-400 border-b border-neutral-800 pb-2">
          Rincian Transparan Biaya
        </span>

        <div className="flex justify-between text-xs text-neutral-300">
          <span>Bejana {formula.vesselSize}ml Standard</span>
          <span className="font-mono">{formatRupiah(pricing.basePrice)}</span>
        </div>

        {pricing.concentrationSurcharge > 0 && (
          <div className="flex justify-between text-xs text-neutral-300">
            <span>Konsentrasi Extrait de Parfum (35%)</span>
            <span className="font-mono text-amber-400">+{formatRupiah(pricing.concentrationSurcharge)}</span>
          </div>
        )}

        {pricing.preciousNotesSurcharges.map((p, idx) => (
          <div key={`${p.noteName}-${idx}`} className="flex justify-between text-xs text-neutral-300">
            <span>Bahan Mentah Langka ({p.noteName})</span>
            <span className="font-mono text-amber-400">+{formatRupiah(p.surcharge)}</span>
          </div>
        ))}

        {pricing.packagingSurcharge > 0 && (
          <div className="flex justify-between text-xs text-neutral-300">
            <span>Kotak Kayu Mahoni Artisan</span>
            <span className="font-mono text-amber-400">+{formatRupiah(pricing.packagingSurcharge)}</span>
          </div>
        )}

        <div className="flex justify-between text-xs text-neutral-400">
          <span>Personalisasi Ukiran & Buku Sertifikat</span>
          <span className="font-mono text-neutral-400">Termasuk (Gratis)</span>
        </div>

        <div className="flex justify-between pt-3 border-t border-neutral-800 font-serif text-base text-white">
          <span>Total Estimasi Biaya</span>
          <span className="font-mono text-lg text-amber-400 font-semibold">
            {formatRupiah(pricing.totalPrice)}
          </span>
        </div>
      </div>

      {/* Maturation Notice */}
      <div className="rounded-lg border border-neutral-800/80 bg-neutral-950/40 p-3.5 text-xs text-neutral-400">
        <span className="font-mono text-[10px] uppercase tracking-wider text-amber-400 block mb-1">
          Waktu Maserasi Dingin: 3–7 Hari Kerja
        </span>
        Setiap botol diracik manual menggunakan teknik maserasi dingin (*cold aging*) agar molekul minyak alami berikatan sempurna sebelum penyerahan.
      </div>

      {/* Recipient & Shipping Details */}
      <div className="rounded-lg border border-neutral-800 bg-neutral-950/60 p-4 space-y-3">
        <span className="block font-mono text-[11px] uppercase tracking-wider text-neutral-300 border-b border-neutral-800 pb-2">
          Data Pemesan & Pengiriman
        </span>
        <RecipientDetailsForm
          values={recipient}
          errors={displayedErrors}
          onChange={onChangeRecipient}
          variant="bespoke"
          idPrefix="bespoke"
          firstInputRef={nameInputRef}
          addressInputRef={addressInputRef}
        />
      </div>

      {/* Action Buttons */}
      <div className="space-y-3 pt-2">
        <a
          href={whatsAppOrderUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={guardOrderAction}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-amber-400 px-6 py-3.5 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-black transition-transform hover:scale-[1.01] hover:bg-amber-300 text-center"
        >
          Pesan Formula Kustom ke Concierge
          <span aria-hidden="true">&rarr;</span>
        </a>

        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onPrev}
            className="font-mono text-xs uppercase tracking-wider text-neutral-400 hover:text-white"
          >
            &larr; Kembali ke Inskripsi
          </button>

          <a
            href={whatsAppInquiryUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono text-[11px] uppercase tracking-wider text-neutral-400 hover:text-amber-300 transition-colors"
          >
            Konsultasi Bersama Perfumer &rarr;
          </a>
        </div>
      </div>
    </div>
  );
}
