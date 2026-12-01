'use client';

import React from 'react';
import { useLanguage } from '../../lib/i18n/language-context.ts';

interface BespokeStepperHeaderProps {
  currentStep: number;
  onSelectStep?: (step: number) => void;
  maxReachedStep?: number;
}

export const BespokeStepperHeader = React.memo(function BespokeStepperHeader({
  currentStep,
  onSelectStep,
  maxReachedStep = 1,
}: BespokeStepperHeaderProps) {
  const { t } = useLanguage();
  const titles = t.bespoke.stepper.titles;
  const steps = [
    { id: 1, number: '01', title: titles.vessel },
    { id: 2, number: '02', title: titles.pyramid },
    { id: 3, number: '03', title: titles.harmony },
    { id: 4, number: '04', title: titles.review },
  ];

  return (
    <nav aria-label={t.bespoke.stepper.ariaLabel} className="w-full border-b border-[var(--line)] bg-[var(--bg)]/90 transition-colors">
      <div className="mx-auto flex max-w-4xl items-center justify-between px-3 py-2.5 sm:px-6 sm:py-3">
        {steps.map((step, idx) => {
          const isActive = step.id === currentStep;
          const isCompleted = step.id < currentStep;
          const isClickable = step.id <= maxReachedStep && onSelectStep;

          return (
            <React.Fragment key={step.id}>
              <button
                type="button"
                onClick={() => isClickable && onSelectStep(step.id)}
                disabled={!isClickable}
                className={`touch-target group flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider transition-colors ${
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
                <span className={isActive ? 'inline truncate max-w-[11ch] sm:max-w-none' : 'hidden sm:inline'}>
                  {step.title}
                </span>
              </button>

              {idx < steps.length - 1 && (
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
