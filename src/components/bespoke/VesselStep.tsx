'use client';

import React from 'react';
import type {
  BespokeConcentration,
  BespokeVesselConfig,
  BespokeVesselSize,
} from '../../types/index.ts';
import { formatRupiah } from '../../lib/formatters.ts';
import { hasAvailableVessel } from '../../lib/bespoke-vessel-utils.ts';

interface VesselStepProps {
  vessels: BespokeVesselConfig[];
  vesselSize: BespokeVesselSize;
  concentration: BespokeConcentration;
  onSelectVessel: (size: BespokeVesselSize) => void;
  onSelectConcentration: (concentration: BespokeConcentration) => void;
  onNext: () => void;
  whatsAppRestockUrl: string;
}

const VESSEL_DESCRIPTIONS: Record<BespokeVesselSize, string> = {
  30: 'Format ringkas ideal untuk mobilitas tinggi, rotasi aroma, dan eksplorasi profil personal.',
  50: 'Format definitif dengan kehadiran siluet kokoh, proporsi ideal untuk koleksi meja rias utama.',
};

export function VesselStep({
  vessels,
  vesselSize,
  concentration,
  onSelectVessel,
  onSelectConcentration,
  onNext,
  whatsAppRestockUrl,
}: VesselStepProps) {
  const sortedVessels = [...vessels].sort((a, b) => a.sizeMl - b.sizeMl);
  const anyVesselReady = hasAvailableVessel(vessels);
  const selectedVesselReady = vessels.some(
    (v) => v.sizeMl === vesselSize && v.isAvailable
  );
  const canProceed = anyVesselReady && selectedVesselReady;

  return (
    <div className="space-y-8 animate-fadeIn">
      <div>
        <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-amber-400">
          Tahap 01 / 04 — Format Flacon
        </span>
        <h2 className="mt-1 font-serif text-2xl font-normal text-white sm:text-3xl">
          Pilih Dimensi Bejana &amp; Konsentrasi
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
          {sortedVessels.map((vessel) => {
            const isSelected = vesselSize === vessel.sizeMl && vessel.isAvailable;
            const price =
              concentration === 'EAU_DE_PARFUM'
                ? vessel.priceEdp
                : vessel.priceExtrait;

            return (
              <button
                key={vessel.sizeMl}
                type="button"
                disabled={!vessel.isAvailable}
                aria-disabled={!vessel.isAvailable}
                onClick={() => vessel.isAvailable && onSelectVessel(vessel.sizeMl)}
                className={`group rounded-lg border p-4 text-left transition-all ${
                  !vessel.isAvailable
                    ? 'border-neutral-800/60 bg-neutral-950/30 opacity-55 cursor-not-allowed'
                    : isSelected
                    ? 'border-amber-400/80 bg-neutral-900/90 shadow-[0_0_15px_rgba(251,191,36,0.1)] cursor-pointer'
                    : 'border-neutral-800 bg-neutral-950/60 hover:border-neutral-700 cursor-pointer'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-serif text-lg text-white">
                    {vessel.label} {vessel.subtitle}
                  </span>
                  {vessel.isAvailable ? (
                    <span className="font-mono text-xs text-amber-400">
                      {formatRupiah(price)}
                    </span>
                  ) : (
                    <span className="rounded-full border border-neutral-700 bg-neutral-800 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                      Sedang Habis
                    </span>
                  )}
                </div>
                <p className="mt-2 text-xs text-neutral-400">
                  {VESSEL_DESCRIPTIONS[vessel.sizeMl]}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* All-Out-of-Stock Guardrail Notice */}
      {!anyVesselReady && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 space-y-3">
          <p className="text-xs leading-relaxed text-amber-200/90">
            Seluruh stok flacon kaca kosong (30ml &amp; 50ml) sedang dalam proses restok di atelier kami. Hubungi Concierge untuk mengetahui jadwal kesiapan botol berikutnya.
          </p>
          <a
            href={whatsAppRestockUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-amber-400/10 px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-amber-300 hover:bg-amber-400/20 transition-colors"
          >
            Tanya Estimasi Restok via WhatsApp
            <span aria-hidden="true">&rarr;</span>
          </a>
        </div>
      )}

      {/* Concentration Selector */}
      <div className="space-y-3">
        <label className="block font-mono text-[11px] uppercase tracking-wider text-neutral-300">
          Konsentrasi Konsentrat Aroma
        </label>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => onSelectConcentration('EAU_DE_PARFUM')}
            className={`rounded-lg border p-4 text-left transition-all cursor-pointer ${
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
            className={`rounded-lg border p-4 text-left transition-all cursor-pointer ${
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
          disabled={!canProceed}
          onClick={onNext}
          className={`inline-flex items-center gap-2 rounded-full px-6 py-3 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] transition-transform ${
            canProceed
              ? 'bg-amber-400 text-black hover:scale-[1.02] hover:bg-amber-300 cursor-pointer'
              : 'bg-neutral-800 text-neutral-500 cursor-not-allowed'
          }`}
        >
          Lanjut ke Piramida Olfaktori
          <span aria-hidden="true">&rarr;</span>
        </button>
      </div>
    </div>
  );
}
