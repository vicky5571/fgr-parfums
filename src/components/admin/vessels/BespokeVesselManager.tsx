'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { BespokeVesselConfig, BespokeVesselSize } from '../../../types/index.ts';
import { formatRupiah } from '../../../lib/formatters.ts';
import { updateBespokeVesselAction } from '../../../actions/bespoke-vessels.ts';
import { VesselRenameModal } from './VesselRenameModal.tsx';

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
  const [renamingVessel, setRenamingVessel] = useState<BespokeVesselConfig | null>(null);

  const parseDraftPrice = (raw: string) => (raw.trim() === '' ? Number.NaN : Number(raw));

  const applyVesselUpdate = (updated: BespokeVesselConfig) => {
    setVessels((prev) => prev.map((v) => (v.sizeMl === updated.sizeMl ? updated : v)));
    setErrorBanner(null);
    setSavedSize(updated.sizeMl);
    router.refresh();
  };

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

    applyVesselUpdate(res.data);
  };

  const handleSavePrices = async (e: React.FormEvent, vessel: BespokeVesselConfig) => {
    e.preventDefault();
    const draft = draftPrices[vessel.sizeMl];
    setPendingSize(vessel.sizeMl);
    setErrorBanner(null);
    setSavedSize(null);

    const res = await updateBespokeVesselAction({
      sizeMl: vessel.sizeMl,
      isAvailable: vessel.isAvailable,
      priceEdp: parseDraftPrice(draft.edp),
      priceExtrait: parseDraftPrice(draft.extrait),
    });

    setPendingSize(null);
    if (!res.success || !res.data) {
      setErrorBanner(res.error || 'Gagal menyimpan harga bejana.');
      return;
    }

    const updated = res.data;
    setDraftPrices((prev) => ({
      ...prev,
      [updated.sizeMl]: { edp: String(updated.priceEdp), extrait: String(updated.priceExtrait) },
    }));
    applyVesselUpdate(updated);
  };

  const sortedVessels = [...vessels].sort((a, b) => a.sizeMl - b.sizeMl);

  return (
    <div className="space-y-4">
      {errorBanner && (
        <div className="flex items-center justify-between rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] p-4 text-xs text-[var(--danger-text)]">
          <span>{errorBanner}</span>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            className="ml-4 font-mono text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {sortedVessels.map((vessel) => {
          const isPending = pendingSize === vessel.sizeMl;
          const draft = draftPrices[vessel.sizeMl];
          const numEdp = parseDraftPrice(draft.edp);
          const numExtrait = parseDraftPrice(draft.extrait);
          const belowEdp = Number.isFinite(numEdp) && Number.isFinite(numExtrait) && numExtrait < numEdp;

          return (
            <form
              key={vessel.sizeMl}
              onSubmit={(e) => handleSavePrices(e, vessel)}
              className="flex flex-col justify-between rounded-2xl border border-[var(--line)] bg-[var(--surface)]/85 p-6 space-y-5"
            >
              <div className="flex items-start justify-between gap-4 border-b border-[var(--line)] pb-4">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                    Kapasitas Flacon
                  </span>
                  <div className="mt-0.5 flex items-center gap-1.5">
                    <h2 className="font-serif text-xl font-bold text-[var(--ink)]">
                      {vessel.label} {vessel.subtitle}
                    </h2>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => setRenamingVessel(vessel)}
                      aria-label={`Ubah nama bejana ${vessel.sizeMl}ml`}
                      title="Ubah nama bejana"
                      className="rounded-md p-1.5 text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--gold)] transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[var(--gold)]"
                    >
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125" />
                      </svg>
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleToggleAvailability(vessel)}
                  className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 font-mono text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                    vessel.isAvailable
                      ? 'border-[var(--ok-border)] bg-[var(--ok-bg)] text-[var(--ok-text)]'
                      : 'border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)]'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      vessel.isAvailable ? 'bg-[var(--ok-dot)]' : 'bg-[var(--danger-dot)]'
                    }`}
                  />
                  <span>{vessel.isAvailable ? 'Ready' : 'Sedang Habis'}</span>
                </button>
              </div>

              <div className="space-y-4">
                {(
                  [
                    { key: 'edp', label: 'Harga Dasar EDP 20% (Rp)', value: draft.edp, num: numEdp },
                    { key: 'extrait', label: 'Harga Dasar Extrait 35% (Rp)', value: draft.extrait, num: numExtrait },
                  ] as const
                ).map((field) => (
                  <div key={field.key}>
                    <div className="flex items-center justify-between mb-1">
                      <label className="font-mono text-xs text-[var(--muted)]">{field.label}</label>
                      {Number.isFinite(field.num) && field.num >= 0 && (
                        <span className="font-mono text-[11px] text-[var(--gold)]">
                          {formatRupiah(Math.round(field.num))}
                        </span>
                      )}
                    </div>
                    <input
                      type="number"
                      min={0}
                      step={5000}
                      value={field.value}
                      onChange={(e) =>
                        setDraftPrices((prev) => ({
                          ...prev,
                          [vessel.sizeMl]: { ...prev[vessel.sizeMl], [field.key]: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-[var(--control-line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)] focus:border-[var(--gold)] focus:outline-none"
                    />
                    {field.key === 'extrait' && belowEdp && (
                      <p className="mt-1.5 font-mono text-[10px] text-[var(--gold)]">
                        Catatan: Harga Extrait umumnya &ge; harga EDP.
                      </p>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between border-t border-[var(--line)] pt-4">
                <span className="font-mono text-[11px] text-[var(--ok-text)]">
                  {savedSize === vessel.sizeMl ? 'Tersimpan & disinkronkan ke /bespoke' : ''}
                </span>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-lg bg-[var(--gold)] px-5 py-2 font-mono text-xs font-medium text-[var(--gold-ink)] hover:bg-[var(--gold-strong)] disabled:opacity-50 cursor-pointer transition-colors"
                >
                  {isPending ? 'Menyimpan...' : 'Simpan Harga'}
                </button>
              </div>
            </form>
          );
        })}
      </div>

      <VesselRenameModal
        vessel={renamingVessel}
        onClose={() => setRenamingVessel(null)}
        onSuccess={applyVesselUpdate}
      />
    </div>
  );
}
