'use client';

import React from 'react';

interface BespokeStepperHeaderProps {
  currentStep: number;
  onSelectStep?: (step: number) => void;
  maxReachedStep?: number;
}

const STEPS = [
  { id: 1, number: '01', title: 'Bejana' },
  { id: 2, number: '02', title: 'Piramida' },
  { id: 3, number: '03', title: 'Harmoni' },
  { id: 4, number: '04', title: 'Penyerahan' },
];

export const BespokeStepperHeader = React.memo(function BespokeStepperHeader({
  currentStep,
  onSelectStep,
  maxReachedStep = 1,
}: BespokeStepperHeaderProps) {
  return (
    <nav aria-label="Tahapan Racik Bespoke" className="w-full border-b border-[var(--line)] bg-[var(--bg)]/90 transition-colors">
      <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3 sm:px-6">
        {STEPS.map((step, idx) => {
          const isActive = step.id === currentStep;
          const isCompleted = step.id < currentStep;
          const isClickable = step.id <= maxReachedStep && onSelectStep;

          return (
            <React.Fragment key={step.id}>
              <button
                type="button"
                onClick={() => isClickable && onSelectStep(step.id)}
                disabled={!isClickable}
                className={`group flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider transition-colors ${
                  isClickable ? 'cursor-pointer' : 'cursor-default'
                } ${
                  isActive
                    ? 'text-[var(--gold)] font-semibold'
                    : isCompleted
                    ? 'text-[var(--ink)]/85 hover:text-[var(--gold)]'
                    : 'text-[var(--muted)]'
                }`}
                aria-current={isActive ? 'step' : undefined}
              >
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full text-[9px] border transition-colors ${
                    isActive
                      ? 'border-[var(--gold)] bg-[var(--gold-soft)] text-[var(--gold-strong)]'
                      : isCompleted
                      ? 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink)]'
                      : 'border-[var(--line)] bg-[var(--bg)] text-[var(--muted)]'
                  }`}
                >
                  {isCompleted ? (
                    <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  ) : (
                    step.number
                  )}
                </span>
                <span className="hidden sm:inline">{step.title}</span>
              </button>

              {idx < STEPS.length - 1 && (
                <div
                  className={`h-px flex-1 mx-2 sm:mx-3 transition-colors ${
                    isCompleted ? 'bg-[var(--gold-border)]' : 'bg-[var(--line)]'
                  }`}
                  aria-hidden="true"
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </nav>
  );
});
