'use client';

import React, { useState } from 'react';
import type { FragranceNote } from '../../types/index.ts';
import { PRECIOUS_NOTE_NAMES } from '../../lib/bespoke.ts';

interface PyramidStepProps {
  activeNotes: FragranceNote[];
  topNotes: string[];
  heartNotes: string[];
  baseNotes: string[];
  onToggleNote: (tier: 'top' | 'heart' | 'base', noteName: string) => void;
  onNext: () => void;
  onPrev: () => void;
}

type TierKey = 'top' | 'heart' | 'base';

const TIER_CONFIG: Record<TierKey, { title: string; subtitle: string; desc: string }> = {
  top: {
    title: 'Top Notes',
    subtitle: 'Aroma Pembuka',
    desc: 'Kesan pertama saat disemprotkan (15-30 menit awal). Umumnya segar, tajam, dan bercahaya.',
  },
  heart: {
    title: 'Heart Notes',
    subtitle: 'Aroma Inti',
    desc: 'Jantung dan karakter utama wewangian (2-4 jam). Memberikan harmoni emosional mendalam.',
  },
  base: {
    title: 'Base Notes',
    subtitle: 'Aroma Dasar',
    desc: 'Fondasi wewangian yang melekat di kulit paling lama (6-12+ jam). Kaya kayu, damar, dan resin.',
  },
};

export function PyramidStep({
  activeNotes,
  topNotes,
  heartNotes,
  baseNotes,
  onToggleNote,
  onNext,
  onPrev,
}: PyramidStepProps) {
  const [activeTab, setActiveTab] = useState<TierKey>('top');

  const selectedMap: Record<TierKey, string[]> = {
    top: topNotes,
    heart: heartNotes,
    base: baseNotes,
  };

  const isTierComplete = (tier: TierKey) => selectedMap[tier].length >= 1;
  const isFormValid = isTierComplete('top') && isTierComplete('heart') && isTierComplete('base');

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-amber-400">
          Tahap 02 / 05 — Arsitektur Olfaktori
        </span>
        <h2 className="mt-1 font-serif text-2xl font-normal text-white sm:text-3xl">
          Kurasi Piramida Aroma
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-neutral-400 sm:text-sm">
          Pilih 1 hingga 2 bahan mentah untuk setiap tingkatan piramida (Total 3–6 aroma).
        </p>
      </div>

      {/* Tier Tabs */}
      <div className="flex border-b border-neutral-800">
        {(['top', 'heart', 'base'] as const).map((tier) => {
          const count = selectedMap[tier].length;
          const isActive = activeTab === tier;
          return (
            <button
              key={tier}
              type="button"
              onClick={() => setActiveTab(tier)}
              className={`flex-1 pb-3 text-center transition-colors border-b-2 font-mono text-xs uppercase tracking-wider ${
                isActive
                  ? 'border-amber-400 text-amber-300 font-semibold'
                  : 'border-transparent text-neutral-400 hover:text-neutral-200'
              }`}
            >
              <span>{TIER_CONFIG[tier].title}</span>
              <span className={`ml-2 text-[10px] px-1.5 py-0.5 rounded-full ${
                count > 0 ? 'bg-amber-400/20 text-amber-300' : 'bg-neutral-800 text-neutral-500'
              }`}>
                {count}/2
              </span>
            </button>
          );
        })}
      </div>

      {/* Tier Description & Guardrail Notice */}
      <div className="rounded-lg border border-neutral-800/80 bg-neutral-900/40 p-3.5">
        <div className="flex items-center justify-between">
          <span className="font-serif text-sm text-neutral-200">
            {TIER_CONFIG[activeTab].subtitle}
          </span>
          <span className="font-mono text-[10px] text-neutral-400">
            {selectedMap[activeTab].length === 0
              ? 'Wajib memilih minimal 1 aroma'
              : `${selectedMap[activeTab].length} dari 2 dipilih`}
          </span>
        </div>
        <p className="mt-1 text-xs text-neutral-400 leading-relaxed">
          {TIER_CONFIG[activeTab].desc}
        </p>
      </div>

      {/* Notes Grid */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 max-h-72 overflow-y-auto pr-1">
        {activeNotes.map((note) => {
          const isSelected = selectedMap[activeTab].includes(note.name);
          const isPrecious = PRECIOUS_NOTE_NAMES.some((pn) =>
            note.name.toLowerCase().includes(pn.toLowerCase())
          );
          const reachedLimit = selectedMap[activeTab].length >= 2 && !isSelected;

          return (
            <button
              key={note.id || note.name}
              type="button"
              disabled={reachedLimit}
              onClick={() => onToggleNote(activeTab, note.name)}
              className={`group flex items-center justify-between rounded-lg border p-3 text-left transition-all ${
                isSelected
                  ? 'border-amber-400/80 bg-amber-400/10 shadow-[0_0_12px_rgba(251,191,36,0.1)]'
                  : reachedLimit
                  ? 'border-neutral-900 bg-neutral-950/40 opacity-40 cursor-not-allowed'
                  : 'border-neutral-800 bg-neutral-950/60 hover:border-neutral-700'
              }`}
            >
              <div className="min-w-0 pr-2">
                <div className="flex items-center gap-2">
                  <span className="font-serif text-sm text-white truncate">{note.name}</span>
                  {isPrecious && (
                    <span className="rounded bg-amber-400/20 px-1 py-0.5 font-mono text-[9px] text-amber-300">
                      +50rb
                    </span>
                  )}
                </div>
                {note.olfactoryFamily && (
                  <span className="block font-mono text-[10px] text-neutral-500 uppercase tracking-wider">
                    {note.olfactoryFamily}
                  </span>
                )}
              </div>

              <div
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[8px] transition-colors ${
                  isSelected
                    ? 'border-amber-400 bg-amber-400 text-black'
                    : 'border-neutral-700 bg-neutral-900 text-transparent'
                }`}
              >
                {isSelected && (
                  <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Navigation Buttons */}
      <div className="flex items-center justify-between pt-4 border-t border-neutral-800">
        <button
          type="button"
          onClick={onPrev}
          className="font-mono text-xs uppercase tracking-wider text-neutral-400 hover:text-white"
        >
          &larr; Kembali ke Bejana
        </button>

        <button
          type="button"
          disabled={!isFormValid}
          onClick={onNext}
          className={`inline-flex items-center gap-2 rounded-full px-6 py-3 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] transition-transform ${
            isFormValid
              ? 'bg-amber-400 text-black hover:scale-[1.02] hover:bg-amber-300'
              : 'bg-neutral-800 text-neutral-500 cursor-not-allowed'
          }`}
        >
          Lanjut ke Harmonisasi
          <span aria-hidden="true">&rarr;</span>
        </button>
      </div>
    </div>
  );
}
