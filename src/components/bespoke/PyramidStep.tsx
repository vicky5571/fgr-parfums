'use client';

import React, { useState } from 'react';
import type { FragranceNote } from '../../types/index.ts';
import { filterNotesByTier } from '../../lib/note-defaults.ts';
import { PyramidNoteCard } from './PyramidNoteCard.tsx';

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

  const isTopValid = selectedMap.top.length >= 1;
  const isHeartValid = selectedMap.heart.length >= 1;
  const isBaseValid = selectedMap.base.length >= 1;
  const isFormValid = isTopValid && isHeartValid && isBaseValid;

  // Dynamic contextual next navigation
  let nextButtonLabel = 'Lanjut ke Harmonisasi';
  let nextButtonAction = onNext;
  let isNextDisabled = false;

  if (activeTab === 'top') {
    if (!isTopValid) {
      nextButtonLabel = 'Pilih Min. 1 Top Note';
      isNextDisabled = true;
    } else if (!isHeartValid || !isBaseValid) {
      nextButtonLabel = 'Lanjut ke Heart Notes';
      nextButtonAction = () => setActiveTab('heart');
    } else {
      nextButtonLabel = 'Lanjut ke Harmonisasi';
      nextButtonAction = onNext;
    }
  } else if (activeTab === 'heart') {
    if (!isHeartValid) {
      nextButtonLabel = 'Pilih Min. 1 Heart Note';
      isNextDisabled = true;
    } else if (!isBaseValid) {
      nextButtonLabel = 'Lanjut ke Base Notes';
      nextButtonAction = () => setActiveTab('base');
    } else if (!isTopValid) {
      nextButtonLabel = 'Lengkapi Top Notes';
      nextButtonAction = () => setActiveTab('top');
    } else {
      nextButtonLabel = 'Lanjut ke Harmonisasi';
      nextButtonAction = onNext;
    }
  } else if (activeTab === 'base') {
    if (!isBaseValid) {
      nextButtonLabel = 'Pilih Min. 1 Base Note';
      isNextDisabled = true;
    } else if (!isTopValid) {
      nextButtonLabel = 'Lengkapi Top Notes';
      nextButtonAction = () => setActiveTab('top');
    } else if (!isHeartValid) {
      nextButtonLabel = 'Lengkapi Heart Notes';
      nextButtonAction = () => setActiveTab('heart');
    } else {
      nextButtonLabel = 'Lanjut ke Harmonisasi';
      nextButtonAction = onNext;
    }
  }

  // Dynamic contextual back navigation
  const handlePrev = () => {
    if (activeTab === 'base') {
      setActiveTab('heart');
    } else if (activeTab === 'heart') {
      setActiveTab('top');
    } else {
      onPrev();
    }
  };

  const prevButtonLabel =
    activeTab === 'base'
      ? 'Kembali ke Heart Notes'
      : activeTab === 'heart'
      ? 'Kembali ke Top Notes'
      : 'Kembali ke Bejana';

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-[var(--gold)]">
          Tahap 02 / 04 — Arsitektur Olfaktori
        </span>
        <h2 className="mt-1 font-serif text-2xl font-normal text-[var(--ink)] sm:text-3xl">
          Kurasi Piramida Aroma
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-[var(--muted)] sm:text-sm">
          Pilih minimal 1 bahan mentah untuk setiap tingkatan piramida sesuai karakter aroma Anda.
        </p>
      </div>

      {/* Tier Tabs */}
      <div className="flex border-b border-[var(--line)]">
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
                  ? 'border-[var(--gold)] text-[var(--gold)] font-semibold'
                  : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              <span>{TIER_CONFIG[tier].title}</span>
              <span className={`ml-2 inline-flex min-w-[1.25rem] items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] ${
                count > 0 ? 'bg-[var(--gold-soft)] text-[var(--gold-strong)] font-semibold' : 'bg-[var(--bg)] border border-[var(--line)] text-[var(--muted)]'
              }`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Tier Description & Guardrail Notice */}
      <div className="rounded-lg border border-[var(--line)] bg-[var(--bg)] p-3.5">
        <div className="flex items-center justify-between">
          <span className="font-serif text-sm text-[var(--ink)]/90">
            {TIER_CONFIG[activeTab].subtitle}
          </span>
          <span className="font-mono text-[10px] text-[var(--muted)]">
            {selectedMap[activeTab].length === 0
              ? 'Wajib memilih minimal 1 aroma'
              : `${selectedMap[activeTab].length} aroma dipilih`}
          </span>
        </div>
        <p className="mt-1 text-xs text-[var(--muted)] leading-relaxed">
          {TIER_CONFIG[activeTab].desc}
        </p>
      </div>

      {/* Notes Grid */}
      {(() => {
        const eligibleNotes = filterNotesByTier(activeNotes, activeTab);
        if (eligibleNotes.length === 0) {
          return (
            <div className="rounded-lg border border-[var(--line)] bg-[var(--bg)] p-6 text-center text-xs text-[var(--muted)]">
              Belum ada bahan aroma aktif untuk tingkatan {TIER_CONFIG[activeTab].title}.
            </div>
          );
        }
        return (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 max-h-72 overflow-y-auto pr-1">
            {eligibleNotes.map((note) => {
              const isSelected = selectedMap[activeTab].includes(note.name);

              return (
                <PyramidNoteCard
                  key={note.id || note.name}
                  note={note}
                  isSelected={isSelected}
                  onToggle={() => onToggleNote(activeTab, note.name)}
                />
              );
            })}
          </div>
        );
      })()}

      {/* Navigation Buttons */}
      <div className="flex items-center justify-between pt-4 border-t border-[var(--line)]">
        <button
          type="button"
          onClick={handlePrev}
          className="font-mono text-xs uppercase tracking-wider text-[var(--muted)] hover:text-[var(--ink)] transition-colors"
        >
          &larr; {prevButtonLabel}
        </button>

        <button
          type="button"
          disabled={isNextDisabled}
          onClick={nextButtonAction}
          className={`inline-flex items-center gap-2 rounded-full px-6 py-3 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] transition-transform ${
            !isNextDisabled
              ? 'bg-[var(--gold)] text-[var(--gold-ink)] hover:scale-[1.02] hover:bg-[var(--gold-strong)] cursor-pointer'
              : 'bg-[var(--line)] text-[var(--muted)] cursor-not-allowed'
          }`}
        >
          {nextButtonLabel}
          <span aria-hidden="true">&rarr;</span>
        </button>
      </div>
    </div>
  );
}
