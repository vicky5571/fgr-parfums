'use client';

import React from 'react';
import type {
  BespokeConcentration,
  BespokeVesselConfig,
  BespokeVesselId,
  BespokeVesselSize,
} from '../../types/index.ts';
import { formatRupiah } from '../../lib/formatters.ts';
import { hasAvailableVessel } from '../../lib/bespoke-vessel-utils.ts';

interface VesselStepProps {
  vessels: BespokeVesselConfig[];
  vesselId?: BespokeVesselId;
  vesselSize: BespokeVesselSize;
  concentration: BespokeConcentration;
  onSelectVessel: (size: BespokeVesselSize, id?: BespokeVesselId) => void;
  onSelectConcentration: (concentration: BespokeConcentration) => void;
  onNext: () => void;
  whatsAppRestockUrl: string;
}

const VESSEL_DESCRIPTIONS: Record<BespokeVesselId, string> = {
  1: 'Format ringkas ideal untuk mobilitas tinggi, rotasi aroma, dan eksplorasi profil personal.',
  2: 'Format definitif dengan kehadiran siluet kokoh, proporsi ideal untuk koleksi meja rias utama.',
};

export function VesselStep({
  vessels,
  vesselId,
  vesselSize,
  concentration,
  onSelectVessel,
  onSelectConcentration,
  onNext,
  whatsAppRestockUrl,
}: VesselStepProps) {
  const sortedVessels = [...vessels].sort((a, b) => a.id - b.id);
  const anyVesselReady = hasAvailableVessel(vessels);
  const isMatched = (v: BespokeVesselConfig) =>
    vesselId !== undefined ? v.id === vesselId : v.sizeMl === vesselSize;
  const selectedVesselReady = vessels.some((v) => isMatched(v) && v.isAvailable);
  const canProceed = anyVesselReady && selectedVesselReady;
  const restockSizeLabels = sortedVessels.map((v) => v.label).join(' & ') || 'bejana';

  return (
    <div className="space-y-8 animate-fadeIn">
      <div>
        <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-[var(--gold)]">
          Tahap 01 / 04 — Format Flacon
        </span>
        <h2 className="mt-1 font-serif text-2xl font-normal text-[var(--ink)] sm:text-3xl">
          Pilih Dimensi Bejana &amp; Konsentrasi
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-[var(--muted)] sm:text-sm">
          Tentukan volume flacon kaca dan kepadatan minyak esensial yang sesuai dengan ritual pemakaian Anda.
        </p>
      </div>

      {/* Vessel Size Selector */}
      <div className="space-y-3">
        <label className="block font-mono text-[11px] uppercase tracking-wider text-[var(--ink)]/80">
          Kapasitas Flacon
        </label>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {sortedVessels.map((vessel) => {
            const isSelected = isMatched(vessel) && vessel.isAvailable;
            const price =
              concentration === 'EAU_DE_PARFUM'
                ? vessel.priceEdp
                : vessel.priceExtrait;

            return (
              <button
                key={vessel.id}
                type="button"
                disabled={!vessel.isAvailable}
                aria-disabled={!vessel.isAvailable}
                onClick={() => vessel.isAvailable && onSelectVessel(vessel.sizeMl, vessel.id)}
                className={`group rounded-lg border p-4 text-left transition-all ${
                  !vessel.isAvailable
                    ? 'border-[var(--line)] bg-[var(--surface)]/70 cursor-not-allowed'
                    : isSelected
                    ? 'border-[var(--gold)] bg-[var(--gold-soft)] cursor-pointer'
                    : 'border-[var(--line)] bg-[var(--bg)] hover:border-[var(--muted)]/60 cursor-pointer'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-serif text-lg ${vessel.isAvailable ? 'text-[var(--ink)]' : 'text-[var(--muted)]'}`}>
                    {vessel.label} {vessel.subtitle}
                  </span>
                  {vessel.isAvailable ? (
                    <span className={`font-mono text-xs ${isSelected ? 'text-[var(--gold-strong)] font-semibold' : 'text-[var(--gold)]'}`}>
                      {formatRupiah(price)}
                    </span>
                  ) : (
                    <span className="rounded-full border border-[var(--control-line)] bg-[var(--bg)] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                      Sedang Habis
                    </span>
                  )}
                </div>
                <p className="mt-2 text-xs text-[var(--muted)]">
                  {VESSEL_DESCRIPTIONS[vessel.id]}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* All-Out-of-Stock Guardrail Notice */}
      {!anyVesselReady && (
        <div className="rounded-xl border border-[var(--gold-border)] bg-[var(--gold-soft)] p-4 space-y-3">
          <p className="text-xs leading-relaxed text-[var(--ink)]">
            Seluruh stok flacon kaca kosong ({restockSizeLabels}) sedang dalam proses restok di atelier kami. Hubungi Concierge untuk mengetahui jadwal kesiapan botol berikutnya.
          </p>
          <a
            href={whatsAppRestockUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-[var(--gold-border)] bg-[var(--bg)] px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-[var(--gold)] hover:bg-[var(--gold-soft)] transition-colors"
          >
            Tanya Estimasi Restok via WhatsApp
            <span aria-hidden="true">&rarr;</span>
          </a>
        </div>
      )}

      {/* Concentration Selector */}
      <div className="space-y-3">
        <label className="block font-mono text-[11px] uppercase tracking-wider text-[var(--ink)]/80">
          Konsentrasi Konsentrat Aroma
        </label>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => onSelectConcentration('EAU_DE_PARFUM')}
            className={`rounded-lg border p-4 text-left transition-all cursor-pointer ${
              concentration === 'EAU_DE_PARFUM'
                ? 'border-[var(--gold)] bg-[var(--gold-soft)]'
                : 'border-[var(--line)] bg-[var(--bg)] hover:border-[var(--muted)]/60'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-serif text-base text-[var(--ink)]">Eau de Parfum</span>
              <span className="font-mono text-[11px] text-[var(--muted)]">20% Konsentrasi</span>
            </div>
            <p className="mt-2 text-xs text-[var(--muted)]">
              Proyeksi udara seimbang dan daya tahan 6–8 jam. Sempurna untuk ritme keseharian elegan.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onSelectConcentration('EXTRAIT_DE_PARFUM')}
            className={`rounded-lg border p-4 text-left transition-all cursor-pointer ${
              concentration === 'EXTRAIT_DE_PARFUM'
                ? 'border-[var(--gold)] bg-[var(--gold-soft)]'
                : 'border-[var(--line)] bg-[var(--bg)] hover:border-[var(--muted)]/60'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-serif text-base text-[var(--ink)]">Extrait de Parfum</span>
              <span className={`font-mono text-[11px] font-semibold ${concentration === 'EXTRAIT_DE_PARFUM' ? 'text-[var(--gold-strong)]' : 'text-[var(--gold)]'}`}>35% Konsentrasi</span>
            </div>
            <p className="mt-2 text-xs text-[var(--muted)]">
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
              ? 'bg-[var(--gold)] text-[var(--gold-ink)] hover:scale-[1.02] hover:bg-[var(--gold-strong)] cursor-pointer'
              : 'bg-[var(--line)] text-[var(--muted)] cursor-not-allowed'
          }`}
        >
          Lanjut ke Piramida Olfaktori
          <span aria-hidden="true">&rarr;</span>
        </button>
      </div>
    </div>
  );
}
