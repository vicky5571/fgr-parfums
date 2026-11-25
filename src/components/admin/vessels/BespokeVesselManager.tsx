'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { BespokeVesselConfig, BespokeVesselSize } from '../../../types/index.ts';
import { formatRupiah } from '../../../lib/formatters.ts';
import { updateBespokeVesselAction } from '../../../actions/bespoke-vessels.ts';

interface BespokeVesselManagerProps {
  initialVessels: BespokeVesselConfig[];
}

type DraftPrices = Record<BespokeVesselSize, { edp: string; extrait: string }>;

function buildDraftPrices(list: BespokeVesselConfig[]): DraftPrices {
  const v30 = list.find((v) => v.sizeMl === 30);
  const v50 = list.find((v) => v.sizeMl === 50);
  return {
    30: { edp: String(v30?.priceEdp ?? 219000), extrait: String(v30?.priceExtrait ?? 249000) },
    50: { edp: String(v50?.priceEdp ?? 319000), extrait: String(v50?.priceExtrait ?? 369000) },
  };
}

export function BespokeVesselManager({ initialVessels }: BespokeVesselManagerProps) {
  const router = useRouter();
  const [vessels, setVessels] = useState<BespokeVesselConfig[]>(initialVessels);
  const [draftPrices, setDraftPrices] = useState<DraftPrices>(() => buildDraftPrices(initialVessels));
  const [pendingSize, setPendingSize] = useState<BespokeVesselSize | null>(null);
  const [savedSize, setSavedSize] = useState<BespokeVesselSize | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const handleToggleAvailability = async (vessel: BespokeVesselConfig) => {
    setPendingSize(vessel.sizeMl);
    setErrorBanner(null);
    setSavedSize(null);

    const res = await updateBespokeVesselAction({
      sizeMl: vessel.sizeMl,
      isAvailable: !vessel.isAvailable,
      priceEdp: vessel.priceEdp,
      priceExtrait: vessel.priceExtrait,
    });

    setPendingSize(null);
    if (!res.success || !res.data) {
      setErrorBanner(res.error || 'Gagal mengubah status kesiapan bejana.');
      return;
    }

    setVessels((prev) => prev.map((v) => (v.sizeMl === res.data!.sizeMl ? res.data! : v)));
    setSavedSize(vessel.sizeMl);
    router.refresh();
  };

  const handleSavePrices = async (e: React.FormEvent, vessel: BespokeVesselConfig) => {
    e.preventDefault();
    const draft = draftPrices[vessel.sizeMl];
    const parsedEdp = draft.edp.trim() === '' ? Number.NaN : Number(draft.edp);
    const parsedExtrait = draft.extrait.trim() === '' ? Number.NaN : Number(draft.extrait);

    setPendingSize(vessel.sizeMl);
    setErrorBanner(null);
    setSavedSize(null);

    const res = await updateBespokeVesselAction({
      sizeMl: vessel.sizeMl,
      isAvailable: vessel.isAvailable,
      priceEdp: parsedEdp,
      priceExtrait: parsedExtrait,
    });

    setPendingSize(null);
    if (!res.success || !res.data) {
      setErrorBanner(res.error || 'Gagal menyimpan harga bejana.');
      return;
    }

    const updated = res.data;
    setVessels((prev) => prev.map((v) => (v.sizeMl === updated.sizeMl ? updated : v)));
    setDraftPrices((prev) => ({
      ...prev,
      [updated.sizeMl]: { edp: String(updated.priceEdp), extrait: String(updated.priceExtrait) },
    }));
    setSavedSize(updated.sizeMl);
    router.refresh();
  };

  const sortedVessels = [...vessels].sort((a, b) => a.sizeMl - b.sizeMl);

  return (
    <div className="space-y-4">
      {errorBanner && (
        <div className="flex items-center justify-between rounded-xl border border-red-500/30 bg-red-950/40 p-4 text-xs text-red-200">
          <span>{errorBanner}</span>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            className="ml-4 font-mono text-neutral-400 hover:text-white cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {sortedVessels.map((vessel) => {
          const isPending = pendingSize === vessel.sizeMl;
          const draft = draftPrices[vessel.sizeMl];
          const numEdp = draft.edp.trim() === '' ? Number.NaN : Number(draft.edp);
          const numExtrait = draft.extrait.trim() === '' ? Number.NaN : Number(draft.extrait);
          const belowEdp = Number.isFinite(numEdp) && Number.isFinite(numExtrait) && numExtrait < numEdp;

          return (
            <form
              key={vessel.sizeMl}
              onSubmit={(e) => handleSavePrices(e, vessel)}
              className="flex flex-col justify-between rounded-2xl border border-neutral-800 bg-neutral-900/60 p-6 space-y-5"
            >
              <div className="flex items-start justify-between gap-4 border-b border-neutral-800 pb-4">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                    Kapasitas Flacon
                  </span>
                  <h2 className="font-serif text-xl font-bold text-neutral-100">
                    {vessel.label} {vessel.subtitle}
                  </h2>
                </div>

                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleToggleAvailability(vessel)}
                  className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 font-mono text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                    vessel.isAvailable
                      ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                      : 'border-red-500/30 bg-red-500/15 text-red-300 hover:bg-red-500/25'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      vessel.isAvailable ? 'bg-emerald-400' : 'bg-red-400'
                    }`}
                  />
                  <span>{vessel.isAvailable ? 'Ready' : 'Sedang Habis'}</span>
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-mono text-xs text-neutral-400">
                      Harga Dasar EDP 20% (Rp)
                    </label>
                    {Number.isFinite(numEdp) && numEdp >= 0 && (
                      <span className="font-mono text-[11px] text-amber-400">
                        {formatRupiah(Math.round(numEdp))}
                      </span>
                    )}
                  </div>
                  <input
                    type="number"
                    min={0}
                    step={5000}
                    value={draft.edp}
                    onChange={(e) =>
                      setDraftPrices((prev) => ({
                        ...prev,
                        [vessel.sizeMl]: { ...prev[vessel.sizeMl], edp: e.target.value },
                      }))
                    }
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 focus:border-amber-500/60 focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-mono text-xs text-neutral-400">
                      Harga Dasar Extrait 35% (Rp)
                    </label>
                    {Number.isFinite(numExtrait) && numExtrait >= 0 && (
                      <span className="font-mono text-[11px] text-amber-400">
                        {formatRupiah(Math.round(numExtrait))}
                      </span>
                    )}
                  </div>
                  <input
                    type="number"
                    min={0}
                    step={5000}
                    value={draft.extrait}
                    onChange={(e) =>
                      setDraftPrices((prev) => ({
                        ...prev,
                        [vessel.sizeMl]: { ...prev[vessel.sizeMl], extrait: e.target.value },
                      }))
                    }
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 focus:border-amber-500/60 focus:outline-none"
                  />
                  {belowEdp && (
                    <p className="mt-1.5 font-mono text-[10px] text-amber-400/90">
                      Catatan: Harga Extrait umumnya &ge; harga EDP.
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-neutral-800 pt-4">
                <span className="font-mono text-[11px] text-emerald-400">
                  {savedSize === vessel.sizeMl ? 'Tersimpan & disinkronkan ke /bespoke' : ''}
                </span>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-lg bg-amber-500 px-5 py-2 font-mono text-xs font-medium text-black hover:bg-amber-400 disabled:opacity-50 cursor-pointer"
                >
                  {isPending ? 'Menyimpan...' : 'Simpan Harga'}
                </button>
              </div>
            </form>
          );
        })}
      </div>
    </div>
  );
}
