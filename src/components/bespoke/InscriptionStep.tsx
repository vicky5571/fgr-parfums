'use client';

import React from 'react';
import type { BespokeWaxSeal } from '../../types/index.ts';

interface InscriptionStepProps {
  formulaTitle: string;
  inscription: string;
  waxSealColor: BespokeWaxSeal;
  onChangeTitle: (title: string) => void;
  onChangeInscription: (text: string) => void;
  onSelectWaxSeal: (color: BespokeWaxSeal) => void;
  onNext: () => void;
  onPrev: () => void;
}

const WAX_SEAL_OPTIONS: Array<{
  id: BespokeWaxSeal;
  name: string;
  colorHex: string;
  tagline: string;
}> = [
  {
    id: 'BURGUNDY',
    name: 'Burgundy Crimson',
    colorHex: '#7B1818',
    tagline: 'Merah anggur klasik warisan aristokrat atelier.',
  },
  {
    id: 'OBSIDIAN',
    name: 'Obsidian Black',
    colorHex: '#1A1A1A',
    tagline: 'Hitam pekat monolitik berwibawa dan modern.',
  },
  {
    id: 'AMBER',
    name: 'Imperial Amber',
    colorHex: '#C28422',
    tagline: 'Keemasan resin hangat lambang kemewahan abadi.',
  },
];

export function InscriptionStep({
  formulaTitle,
  inscription,
  waxSealColor,
  onChangeTitle,
  onChangeInscription,
  onSelectWaxSeal,
  onNext,
  onPrev,
}: InscriptionStepProps) {
  const isTitleValid = formulaTitle.trim().length > 0 && formulaTitle.length <= 28;

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-amber-400">
          Tahap 04 / 05 — Inskripsi & Segel
        </span>
        <h2 className="mt-1 font-serif text-2xl font-normal text-white sm:text-3xl">
          Ukiran Nama & Segel Lilin
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-neutral-400 sm:text-sm">
          Beri nama formula orisinal Anda dan tentukan warna segel lilin tradisional (*wax seal*) yang dilekatkan pada pundak flacon.
        </p>
      </div>

      {/* Formula Title Field */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label htmlFor="formulaTitle" className="font-mono text-[11px] uppercase tracking-wider text-neutral-300">
            Nama Formula Wewangian *
          </label>
          <span className="font-mono text-[10px] text-neutral-500">
            {formulaTitle.length} / 28 Karakter
          </span>
        </div>
        <input
          id="formulaTitle"
          type="text"
          maxLength={28}
          value={formulaTitle}
          onChange={(e) => onChangeTitle(e.target.value)}
          placeholder="Contoh: Nocturne No. 9"
          className="w-full rounded-lg border border-neutral-800 bg-neutral-950/80 px-4 py-3 font-serif text-base text-white placeholder-neutral-600 focus:border-amber-400 focus:outline-none"
        />
        <p className="text-[11px] text-neutral-500">
          Akan diukir di tengah etiket label utama flacon botol dan buku sertifikat formula.
        </p>
      </div>

      {/* Inscription / Dedication Field */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label htmlFor="inscription" className="font-mono text-[11px] uppercase tracking-wider text-neutral-300">
            Inskripsi Dedikasi (Opsional)
          </label>
          <span className="font-mono text-[10px] text-neutral-500">
            {inscription.length} / 40 Karakter
          </span>
        </div>
        <input
          id="inscription"
          type="text"
          maxLength={40}
          value={inscription}
          onChange={(e) => onChangeInscription(e.target.value)}
          placeholder="Contoh: Formulated for Adrian W."
          className="w-full rounded-lg border border-neutral-800 bg-neutral-950/80 px-4 py-3 font-sans text-sm text-white placeholder-neutral-600 focus:border-amber-400 focus:outline-none"
        />
        <p className="text-[11px] text-neutral-500">
          Inskripsi personal dalam tipografi italic halus di bagian bawah label flacon.
        </p>
      </div>

      {/* Wax Seal Selector */}
      <div className="space-y-3">
        <label className="block font-mono text-[11px] uppercase tracking-wider text-neutral-300">
          Pilihan Segel Lilin Segel (*Artisanal Wax Seal*)
        </label>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {WAX_SEAL_OPTIONS.map((seal) => {
            const isSelected = waxSealColor === seal.id;
            return (
              <button
                key={seal.id}
                type="button"
                onClick={() => onSelectWaxSeal(seal.id)}
                className={`flex items-start gap-3 rounded-lg border p-3.5 text-left transition-all ${
                  isSelected
                    ? 'border-amber-400/80 bg-neutral-900/90 shadow-[0_0_12px_rgba(251,191,36,0.1)]'
                    : 'border-neutral-800 bg-neutral-950/60 hover:border-neutral-700'
                }`}
              >
                <span
                  className="mt-0.5 h-5 w-5 shrink-0 rounded-full border border-white/20 shadow-inner"
                  style={{ backgroundColor: seal.colorHex }}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <span className="font-serif text-sm font-medium text-white block">
                    {seal.name}
                  </span>
                  <span className="mt-1 block text-[11px] text-neutral-400 leading-snug">
                    {seal.tagline}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Navigation Buttons */}
      <div className="flex items-center justify-between pt-4 border-t border-neutral-800">
        <button
          type="button"
          onClick={onPrev}
          className="font-mono text-xs uppercase tracking-wider text-neutral-400 hover:text-white"
        >
          &larr; Kembali ke Harmonisasi
        </button>

        <button
          type="button"
          disabled={!isTitleValid}
          onClick={onNext}
          className={`inline-flex items-center gap-2 rounded-full px-6 py-3 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] transition-transform ${
            isTitleValid
              ? 'bg-amber-400 text-black hover:scale-[1.02] hover:bg-amber-300'
              : 'bg-neutral-800 text-neutral-500 cursor-not-allowed'
          }`}
        >
          Lanjut ke Penyerahan
          <span aria-hidden="true">&rarr;</span>
        </button>
      </div>
    </div>
  );
}
