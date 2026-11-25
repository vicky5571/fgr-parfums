'use client';

import React, { useReducer, useState } from 'react';
import type { BespokeVesselConfig, FragranceNote } from '../../types/index.ts';
import { calculateBespokePrice } from '../../lib/bespoke.ts';
import { DEFAULT_BESPOKE_VESSELS } from '../../lib/bespoke-vessel-utils.ts';
import { DEFAULT_STORE_CONFIG } from '../../lib/mock-data.ts';
import {
  generateBespokeInquiryUrl,
  generateBespokeOrderUrl,
} from '../../lib/whatsapp.ts';
import {
  bespokeReducer,
  createInitialBespokeState,
} from '../../lib/bespoke-reducer.ts';
import { useRecipientDetails } from '../../lib/recipient-store.ts';
import { BespokeStepperHeader } from './BespokeStepperHeader.tsx';
import { LiveBottleMockup } from './LiveBottleMockup.tsx';
import { VesselStep } from './VesselStep.tsx';
import { PyramidStep } from './PyramidStep.tsx';
import { HarmonizationStep } from './HarmonizationStep.tsx';
import { InscriptionStep } from './InscriptionStep.tsx';
import { ReviewStep } from './ReviewStep.tsx';

interface BespokeCoordinatorProps {
  activeNotes: FragranceNote[];
  vessels?: BespokeVesselConfig[];
}

export function BespokeCoordinator({
  activeNotes,
  vessels = DEFAULT_BESPOKE_VESSELS,
}: BespokeCoordinatorProps) {
  const [state, dispatch] = useReducer(bespokeReducer, vessels, createInitialBespokeState);
  const [showMobilePreview, setShowMobilePreview] = useState(false);
  const { recipient, setField } = useRecipientDetails();

  const pricing = calculateBespokePrice(state.formula, activeNotes, vessels);
  const whatsAppOrderUrl = generateBespokeOrderUrl(
    state.formula,
    pricing,
    DEFAULT_STORE_CONFIG,
    recipient
  );
  const whatsAppInquiryUrl = generateBespokeInquiryUrl(DEFAULT_STORE_CONFIG);
  const whatsAppRestockUrl = generateBespokeInquiryUrl(DEFAULT_STORE_CONFIG, {
    occasion: 'Tanya Estimasi Restok Botol Bespoke (30ml / 50ml)',
  });

  return (
    <div className="w-full">
      <BespokeStepperHeader
        currentStep={state.step}
        maxReachedStep={state.maxReachedStep}
        onSelectStep={(step) => dispatch({ type: 'SET_STEP', step })}
      />

      <div className="page-container py-8 sm:py-12">
        {/* Mobile Preview Toggle */}
        <div className="mb-6 lg:hidden">
          <button
            type="button"
            onClick={() => setShowMobilePreview(!showMobilePreview)}
            className="flex w-full items-center justify-between rounded-lg border border-neutral-800 bg-neutral-900/80 px-4 py-3 font-mono text-xs uppercase tracking-wider text-amber-400"
          >
            <span>{showMobilePreview ? 'Tutup Pratinjau Flacon' : 'Lihat Pratinjau Flacon Botol'}</span>
            <span aria-hidden="true">{showMobilePreview ? '\u2191' : '\u2193'}</span>
          </button>
          {showMobilePreview && (
            <div className="mt-3 rounded-xl border border-neutral-800 bg-neutral-950 p-6 flex justify-center">
              <div className="w-full max-w-xs">
                <LiveBottleMockup formula={state.formula} notesCatalog={activeNotes} />
              </div>
            </div>
          )}
        </div>

        {/* Desktop Split-Screen Grid */}
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Left Column: Visual Flacon Mockup */}
          <div className="hidden lg:col-span-5 lg:block">
            <div className="sticky top-28 rounded-2xl border border-neutral-800/80 bg-neutral-950/60 p-8 shadow-2xl backdrop-blur-md">
              <div className="mb-4 text-center">
                <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-neutral-500">
                  Visualisasi Flacon Langsung
                </span>
              </div>
              <LiveBottleMockup formula={state.formula} notesCatalog={activeNotes} />
            </div>
          </div>

          {/* Right Column: Active Step Module */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-neutral-800/80 bg-neutral-950/80 p-6 sm:p-8 backdrop-blur-md shadow-xl">
              {state.step === 1 && (
                <VesselStep
                  vessels={vessels}
                  vesselSize={state.formula.vesselSize}
                  concentration={state.formula.concentration}
                  onSelectVessel={(size) => dispatch({ type: 'SET_VESSEL', size })}
                  onSelectConcentration={(concentration) =>
                    dispatch({ type: 'SET_CONCENTRATION', concentration })
                  }
                  onNext={() => dispatch({ type: 'NEXT_STEP' })}
                  whatsAppRestockUrl={whatsAppRestockUrl}
                />
              )}

              {state.step === 2 && (
                <PyramidStep
                  activeNotes={activeNotes}
                  topNotes={state.formula.topNotes}
                  heartNotes={state.formula.heartNotes}
                  baseNotes={state.formula.baseNotes}
                  onToggleNote={(tier, noteName) =>
                    dispatch({ type: 'TOGGLE_NOTE', tier, noteName })
                  }
                  onNext={() => dispatch({ type: 'NEXT_STEP' })}
                  onPrev={() => dispatch({ type: 'PREV_STEP' })}
                />
              )}

              {state.step === 3 && (
                <HarmonizationStep
                  accordProfile={state.formula.accordProfile}
                  ratios={state.formula.ratios}
                  onSelectProfile={(profile) =>
                    dispatch({ type: 'SET_ACCORD_PROFILE', profile })
                  }
                  onChangeRatio={(tier, value) =>
                    dispatch({ type: 'ADJUST_RATIO', tier, value })
                  }
                  onNext={() => dispatch({ type: 'NEXT_STEP' })}
                  onPrev={() => dispatch({ type: 'PREV_STEP' })}
                />
              )}

              {state.step === 4 && (
                <InscriptionStep
                  formulaTitle={state.formula.formulaTitle}
                  inscription={state.formula.inscription}
                  onChangeTitle={(title) => dispatch({ type: 'SET_TITLE', title })}
                  onChangeInscription={(text) =>
                    dispatch({ type: 'SET_INSCRIPTION', text })
                  }
                  onNext={() => dispatch({ type: 'NEXT_STEP' })}
                  onPrev={() => dispatch({ type: 'PREV_STEP' })}
                />
              )}

              {state.step === 5 && (
                <ReviewStep
                  formula={state.formula}
                  pricing={pricing}
                  onSelectPackaging={(packaging) =>
                    dispatch({ type: 'SET_PACKAGING', packaging })
                  }
                  onPrev={() => dispatch({ type: 'PREV_STEP' })}
                  whatsAppOrderUrl={whatsAppOrderUrl}
                  whatsAppInquiryUrl={whatsAppInquiryUrl}
                  recipient={recipient}
                  onChangeRecipient={setField}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
