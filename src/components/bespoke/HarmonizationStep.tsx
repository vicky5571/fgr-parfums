'use client';

import React from 'react';
import type { BespokeAccordProfile, BespokeRatios } from '../../types/index.ts';

interface HarmonizationStepProps {
  accordProfile: BespokeAccordProfile;
  ratios: BespokeRatios;
  onSelectProfile: (profile: BespokeAccordProfile) => void;
  onChangeRatio: (tier: 'top' | 'heart' | 'base', value: number) => void;
  onNext: () => void;
  onPrev: () => void;
}

const ACCORD_PRESET_OPTIONS: Array<{
  id: BespokeAccordProfile;
  name: string;
  ratiosText: string;
  description: string;
}> = [
  {
    id: 'FRESH_FORWARD',
    name: 'Fresh-Forward',
    ratiosText: '40% / 35% / 25%',
    description: 'Aura cerah dan berenergi di menit-menit awal dengan kesegaran dominan.',
  },
  {
    id: 'BALANCED_HARMONY',
    name: 'Balanced Harmony',
    ratiosText: '25% / 45% / 30%',
    description: 'Keseimbangan klasik Haute Parfumerie, transisi lembut dan berkesinambungan.',
  },
  {
    id: 'DEEP_RESINOUS',
    name: 'Deep-Resinous',
    ratiosText: '15% / 35% / 50%',
    description: 'Karakter pekat, misterius, berpusat pada resin kayu dan kehangatan kulit.',
  },
];

export function HarmonizationStep({
  accordProfile,
  ratios,
  onSelectProfile,
  onChangeRatio,
  onNext,
  onPrev,
}: HarmonizationStepProps) {
  const sum = ratios.top + ratios.heart + ratios.base;

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-[var(--gold)]">
          Tahap 03 / 04 — Harmonisasi Akor
        </span>
        <h2 className="mt-1 font-serif text-2xl font-normal text-[var(--ink)] sm:text-3xl">
          Seimbangkan Rasio Akor
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-[var(--muted)] sm:text-sm">
          Pilih kurasi profil akor atau sesuaikan persentase tiap tingkatan secara bebas. Sistem menyeimbangkan total rasio tepat 100%.
        </p>
      </div>

      {/* Accord Presets */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {ACCORD_PRESET_OPTIONS.map((preset) => {
          const isSelected = accordProfile === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectProfile(preset.id)}
              className={`rounded-lg border p-3.5 text-left transition-all cursor-pointer ${
                isSelected
                  ? 'border-[var(--gold)] bg-[var(--gold-soft)]'
                  : 'border-[var(--line)] bg-[var(--bg)] hover:border-[var(--muted)]/60'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-serif text-sm font-medium text-[var(--ink)]">{preset.name}</span>
              </div>
              <span className={`mt-1 block font-mono text-[10px] ${isSelected ? 'font-semibold text-[var(--gold-strong)]' : 'text-[var(--gold)]'}`}>
                {preset.ratiosText}
              </span>
              <p className="mt-2 text-[11px] leading-relaxed text-[var(--muted)]">
                {preset.description}
              </p>
            </button>
          );
        })}
      </div>

      {/* Sliders Container */}
      <div className="rounded-lg border border-[var(--line)] bg-[var(--bg)] p-5 space-y-5">
        <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
          <span className="font-mono text-xs uppercase tracking-wider text-[var(--ink)]/80">
            Penyesuaian Akor Bebas
          </span>
          <span className="rounded bg-[var(--gold-soft)] px-2.5 py-1 font-mono text-[11px] font-semibold text-[var(--gold-strong)] border border-[var(--gold-border)]">
            Total Rasio: {sum}%
          </span>
        </div>

        {/* Top Slider */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="font-serif text-[var(--ink)]/90">Top Notes (Pembuka)</span>
            <span className="font-mono font-semibold text-[var(--gold)]">{ratios.top}%</span>
          </div>
          <input
            type="range"
            min={10}
            max={80}
            value={ratios.top}
            onChange={(e) => onChangeRatio('top', Number(e.target.value))}
            className="w-full accent-[var(--gold)] h-1.5 bg-[var(--control-line)] rounded-lg cursor-pointer"
          />
        </div>

        {/* Heart Slider */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="font-serif text-[var(--ink)]/90">Heart Notes (Inti)</span>
            <span className="font-mono font-semibold text-[var(--gold)]">{ratios.heart}%</span>
          </div>
          <input
            type="range"
            min={10}
            max={80}
            value={ratios.heart}
            onChange={(e) => onChangeRatio('heart', Number(e.target.value))}
            className="w-full accent-[var(--gold)] h-1.5 bg-[var(--control-line)] rounded-lg cursor-pointer"
          />
        </div>

        {/* Base Slider */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="font-serif text-[var(--ink)]/90">Base Notes (Dasar)</span>
            <span className="font-mono font-semibold text-[var(--gold)]">{ratios.base}%</span>
          </div>
          <input
            type="range"
            min={10}
            max={80}
            value={ratios.base}
            onChange={(e) => onChangeRatio('base', Number(e.target.value))}
            className="w-full accent-[var(--gold)] h-1.5 bg-[var(--control-line)] rounded-lg cursor-pointer"
          />
        </div>
      </div>

      {/* Navigation Buttons */}
      <div className="flex items-center justify-between pt-4 border-t border-[var(--line)]">
        <button
          type="button"
          onClick={onPrev}
          className="font-mono text-xs uppercase tracking-wider text-[var(--muted)] hover:text-[var(--ink)] transition-colors"
        >
          &larr; Kembali ke Piramida
        </button>

        <button
          type="button"
          onClick={onNext}
          className="inline-flex items-center gap-2 rounded-full bg-[var(--gold)] px-6 py-3 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--gold-ink)] transition-transform hover:scale-[1.02] hover:bg-[var(--gold-strong)] cursor-pointer"
        >
          Lanjut ke Penyerahan
          <span aria-hidden="true">&rarr;</span>
        </button>
      </div>
    </div>
  );
}
