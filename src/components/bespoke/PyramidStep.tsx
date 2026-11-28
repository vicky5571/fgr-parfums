'use client';

import React, { useState } from 'react';
import type { FragranceNote } from '../../types/index.ts';
import { filterNotesByTier } from '../../lib/note-defaults.ts';
import { PyramidNoteCard } from './PyramidNoteCard.tsx';
import { useLanguage } from '../../lib/i18n/language-context.ts';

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

export function PyramidStep({
  activeNotes,
  topNotes,
  heartNotes,
  baseNotes,
  onToggleNote,
  onNext,
  onPrev,
}: PyramidStepProps) {
  const { t } = useLanguage();
  const py = t.bespoke.pyramid;
  const [activeTab, setActiveTab] = useState<TierKey>('top');

  const selectedMap: Record<TierKey, string[]> = {
    top: topNotes,
    heart: heartNotes,
    base: baseNotes,
  };

  const isTopValid = selectedMap.top.length >= 1;
  const isHeartValid = selectedMap.heart.length >= 1;
  const isBaseValid = selectedMap.base.length >= 1;

  let nextButtonLabel = py.cta.nextHarmony;
  let nextButtonAction = onNext;
  let isNextDisabled = false;

  if (activeTab === 'top') {
    if (!isTopValid) {
      nextButtonLabel = py.cta.pickTop;
      isNextDisabled = true;
    } else if (!isHeartValid || !isBaseValid) {
      nextButtonLabel = py.cta.nextHeart;
      nextButtonAction = () => setActiveTab('heart');
    }
  } else if (activeTab === 'heart') {
    if (!isHeartValid) {
      nextButtonLabel = py.cta.pickHeart;
      isNextDisabled = true;
    } else if (!isBaseValid) {
      nextButtonLabel = py.cta.nextBase;
      nextButtonAction = () => setActiveTab('base');
    } else if (!isTopValid) {
      nextButtonLabel = py.cta.completeTop;
      nextButtonAction = () => setActiveTab('top');
    }
  } else if (activeTab === 'base') {
    if (!isBaseValid) {
      nextButtonLabel = py.cta.pickBase;
      isNextDisabled = true;
    } else if (!isTopValid) {
      nextButtonLabel = py.cta.completeTop;
      nextButtonAction = () => setActiveTab('top');
    } else if (!isHeartValid) {
      nextButtonLabel = py.cta.completeHeart;
      nextButtonAction = () => setActiveTab('heart');
    }
  }

  const handlePrev = () => {
    if (activeTab === 'base') setActiveTab('heart');
    else if (activeTab === 'heart') setActiveTab('top');
    else onPrev();
  };

  const prevButtonLabel =
    activeTab === 'base'
      ? py.cta.prevHeart
      : activeTab === 'heart'
      ? py.cta.prevTop
      : py.cta.prevVessel;

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-[var(--gold)]">
          {py.stageTag}
        </span>
        <h2 className="mt-1 font-serif text-2xl font-normal text-[var(--ink)] sm:text-3xl">
          {py.heading}
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-[var(--muted)] sm:text-sm">
          {py.intro}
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
              <span>{py.tiers[tier].title}</span>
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
            {py.tiers[activeTab].subtitle}
          </span>
          <span className="font-mono text-[10px] text-[var(--muted)]">
            {selectedMap[activeTab].length === 0
              ? py.mustSelectOne
              : py.selectedCount(selectedMap[activeTab].length)}
          </span>
        </div>
        <p className="mt-1 text-xs text-[var(--muted)] leading-relaxed">
          {py.tiers[activeTab].desc}
        </p>
      </div>

      {/* Notes Grid */}
      {(() => {
        const eligibleNotes = filterNotesByTier(activeNotes, activeTab);
        if (eligibleNotes.length === 0) {
          return (
            <div className="rounded-lg border border-[var(--line)] bg-[var(--bg)] p-6 text-center text-xs text-[var(--muted)]">
              {py.emptyTierNotice(py.tiers[activeTab].title)}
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
