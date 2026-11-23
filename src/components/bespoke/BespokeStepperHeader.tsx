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
  { id: 4, number: '04', title: 'Inskripsi' },
  { id: 5, number: '05', title: 'Penyerahan' },
];

export function BespokeStepperHeader({
  currentStep,
  onSelectStep,
  maxReachedStep = 1,
}: BespokeStepperHeaderProps) {
  return (
    <nav aria-label="Tahapan Racik Bespoke" className="w-full border-b border-neutral-800 bg-neutral-950/60 backdrop-blur-md">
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
                    ? 'text-amber-400 font-semibold'
                    : isCompleted
                    ? 'text-neutral-300 hover:text-amber-300'
                    : 'text-neutral-600'
                }`}
                aria-current={isActive ? 'step' : undefined}
              >
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full text-[9px] border transition-colors ${
                    isActive
                      ? 'border-amber-400 bg-amber-400/10 text-amber-300 shadow-[0_0_8px_rgba(251,191,36,0.2)]'
                      : isCompleted
                      ? 'border-neutral-700 bg-neutral-900 text-neutral-300'
                      : 'border-neutral-800 bg-neutral-950 text-neutral-600'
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
                    isCompleted ? 'bg-amber-400/40' : 'bg-neutral-800'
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
}
