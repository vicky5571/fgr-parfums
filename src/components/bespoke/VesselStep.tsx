'use client';

import React from 'react';
import type { BespokeConcentration, BespokeVesselSize } from '../../types/index.ts';
import { formatRupiah } from '../../lib/formatters.ts';
import { BASE_PRICES } from '../../lib/bespoke.ts';

interface VesselStepProps {
  vesselSize: BespokeVesselSize;
  concentration: BespokeConcentration;
  onSelectVessel: (size: BespokeVesselSize) => void;
  onSelectConcentration: (concentration: BespokeConcentration) => void;
  onNext: () => void;
}

export function VesselStep({
  vesselSize,
  concentration,
  onSelectVessel,
  onSelectConcentration,
  onNext,
}: VesselStepProps) {
  const price30 = BASE_PRICES[30][concentration];
  const price50 = BASE_PRICES[50][concentration];

  return (
    <div className="space-y-8 animate-fadeIn">
      <div>
        <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-amber-400">
          Tahap 01 / 05 — Format Flacon
        </span>
        <h2 className="mt-1 font-serif text-2xl font-normal text-white sm:text-3xl">
          Pilih Dimensi Bejana & Konsentrasi
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-neutral-400 sm:text-sm">
          Tentukan volume flacon kaca dan kepadatan minyak esensial yang sesuai dengan ritual pemakaian Anda.
        </p>
      </div>

      {/* Vessel Size Selector */}
      <div className="space-y-3">
        <label className="block font-mono text-[11px] uppercase tracking-wider text-neutral-300">
          Kapasitas Flacon
        </label>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => onSelectVessel(30)}
            className={`group rounded-lg border p-4 text-left transition-all ${
              vesselSize === 30
                ? 'border-amber-400/80 bg-neutral-900/90 shadow-[0_0_15px_rgba(251,191,36,0.1)]'
                : 'border-neutral-800 bg-neutral-950/60 hover:border-neutral-700'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-serif text-lg text-white">30ml Travel Flacon</span>
              <span className="font-mono text-xs text-amber-400">{formatRupiah(price30)}</span>
            </div>
            <p className="mt-2 text-xs text-neutral-400">
              Format ringkas ideal untuk mobilitas tinggi, rotasi aroma, dan eksplorasi profil personal.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onSelectVessel(50)}
            className={`group rounded-lg border p-4 text-left transition-all ${
              vesselSize === 50
                ? 'border-amber-400/80 bg-neutral-900/90 shadow-[0_0_15px_rgba(251,191,36,0.1)]'
                : 'border-neutral-800 bg-neutral-950/60 hover:border-neutral-700'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-serif text-lg text-white">50ml Standard Atelier</span>
              <span className="font-mono text-xs text-amber-400">{formatRupiah(price50)}</span>
            </div>
            <p className="mt-2 text-xs text-neutral-400">
              Format definitif dengan kehadiran siluet kokoh, proporsi ideal untuk koleksi meja rias utama.
            </p>
          </button>
        </div>
      </div>

      {/* Concentration Selector */}
      <div className="space-y-3">
        <label className="block font-mono text-[11px] uppercase tracking-wider text-neutral-300">
          Konsentrasi Konsentrat Aroma
        </label>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => onSelectConcentration('EAU_DE_PARFUM')}
            className={`rounded-lg border p-4 text-left transition-all ${
              concentration === 'EAU_DE_PARFUM'
                ? 'border-amber-400/80 bg-neutral-900/90 shadow-[0_0_15px_rgba(251,191,36,0.1)]'
                : 'border-neutral-800 bg-neutral-950/60 hover:border-neutral-700'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-serif text-base text-white">Eau de Parfum</span>
              <span className="font-mono text-[11px] text-neutral-400">20% Konsentrasi</span>
            </div>
            <p className="mt-2 text-xs text-neutral-400">
              Proyeksi udara seimbang dan daya tahan 6–8 jam. Sempurna untuk ritme keseharian elegan.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onSelectConcentration('EXTRAIT_DE_PARFUM')}
            className={`rounded-lg border p-4 text-left transition-all ${
              concentration === 'EXTRAIT_DE_PARFUM'
                ? 'border-amber-400/80 bg-neutral-900/90 shadow-[0_0_15px_rgba(251,191,36,0.1)]'
                : 'border-neutral-800 bg-neutral-950/60 hover:border-neutral-700'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-serif text-base text-white">Extrait de Parfum</span>
              <span className="font-mono text-[11px] text-amber-400 font-semibold">35% Konsentrasi</span>
            </div>
            <p className="mt-2 text-xs text-neutral-400">
              Konsentrasi tertinggi Haute Parfumerie. Bertahan 12+ jam dengan jejak intim yang memikat.
            </p>
          </button>
        </div>
      </div>

      <div className="flex justify-end pt-4">
        <button
          type="button"
          onClick={onNext}
          className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-6 py-3 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-black transition-transform hover:scale-[1.02] hover:bg-amber-300"
        >
          Lanjut ke Piramida Olfaktori
          <span aria-hidden="true">&rarr;</span>
        </button>
      </div>
    </div>
  );
}
