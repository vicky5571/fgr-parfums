'use client';

import React, { useCallback, useMemo, useReducer, useState } from 'react';
import type {
  BespokeAccordProfile,
  BespokeConcentration,
  BespokePackaging,
  BespokeVesselConfig,
  BespokeVesselId,
  BespokeVesselSize,
  FragranceNote,
} from '../../types/index.ts';
import { calculateBespokePrice } from '../../lib/bespoke.ts';
import { DEFAULT_BESPOKE_VESSELS, formatVesselDisplayName } from '../../lib/bespoke-vessel-utils.ts';
import { useStoreConfig } from '../common/StoreConfigProvider.tsx';
import {
  generateBespokeInquiryUrl,
  generateBespokeOrderUrl,
} from '../../lib/whatsapp.ts';
import {
  bespokeReducer,
  createInitialBespokeState,
} from '../../lib/bespoke-reducer.ts';
import { useBespokeDraftSync } from './useBespokeDraftSync.ts';
import { useRecipientDetails } from '../../lib/recipient-store.ts';
import { useAccountRecipientPrefill } from '../common/useAccountRecipientPrefill.ts';
import { BespokeStepperHeader } from './BespokeStepperHeader.tsx';
import { LiveBottleMockup } from './LiveBottleMockup.tsx';
import { VesselStep } from './VesselStep.tsx';
import { PyramidStep } from './PyramidStep.tsx';
import { HarmonizationStep } from './HarmonizationStep.tsx';
import { ReviewStep } from './ReviewStep.tsx';
import { useLanguage } from '../../lib/i18n/language-context.ts';

interface BespokeCoordinatorProps {
  activeNotes: FragranceNote[];
  vessels?: BespokeVesselConfig[];
}

export function BespokeCoordinator({
  activeNotes,
  vessels = DEFAULT_BESPOKE_VESSELS,
}: BespokeCoordinatorProps) {
  useAccountRecipientPrefill();
  const { t } = useLanguage();
  const storeConfig = useStoreConfig();
  const c = t.bespoke.coordinator;
  const [state, dispatch] = useReducer(bespokeReducer, vessels, createInitialBespokeState);
  useBespokeDraftSync(state, dispatch, activeNotes, vessels);
  const [showMobilePreview, setShowMobilePreview] = useState(true);
  const { recipient, setField } = useRecipientDetails();

  const pricing = useMemo(
    () => calculateBespokePrice(state.formula, activeNotes, vessels),
    [state.formula, activeNotes, vessels]
  );

  const whatsAppInquiryUrl = useMemo(
    () => generateBespokeInquiryUrl(storeConfig),
    [storeConfig]
  );

  const whatsAppRestockUrl = useMemo(() => {
    const sizeList = [...vessels]
      .sort((a, b) => a.id - b.id)
      .map((v) => v.label)
      .join(' / ');
    return generateBespokeInquiryUrl(storeConfig, {
      occasion: c.restockOccasion(sizeList || '30ml / 50ml'),
    });
  }, [vessels, c, storeConfig]);

  const selectedVessel = useMemo(
    () =>
      vessels.find((v) =>
        state.formula.vesselId !== undefined
          ? v.id === state.formula.vesselId
          : v.sizeMl === state.formula.vesselSize
      ),
    [vessels, state.formula.vesselId, state.formula.vesselSize]
  );
  const selectedVesselLabel = selectedVessel?.label ?? `${state.formula.vesselSize}ml`;
  const selectedVesselDisplayName = selectedVessel
    ? formatVesselDisplayName(selectedVessel)
    : selectedVesselLabel;
  const isLargeBottle = selectedVessel ? selectedVessel.id === 2 : state.formula.vesselSize >= 50;

  const whatsAppOrderUrl = useMemo(
    () =>
      state.step === 4
        ? generateBespokeOrderUrl(
            state.formula,
            pricing,
            storeConfig,
            recipient,
            selectedVesselDisplayName
          )
        : '',
    [state.step, state.formula, pricing, storeConfig, recipient, selectedVesselDisplayName]
  );

  const handleSelectStep = useCallback((step: number) => dispatch({ type: 'SET_STEP', step }), []);
  const handleSelectVessel = useCallback(
    (size: BespokeVesselSize, vesselId?: BespokeVesselId) =>
      dispatch({ type: 'SET_VESSEL', size, vesselId }),
    []
  );
  const handleSelectConcentration = useCallback(
    (concentration: BespokeConcentration) => dispatch({ type: 'SET_CONCENTRATION', concentration }),
    []
  );
  const handleToggleNote = useCallback(
    (tier: 'top' | 'heart' | 'base', noteName: string) =>
      dispatch({ type: 'TOGGLE_NOTE', tier, noteName }),
    []
  );
  const handleSelectProfile = useCallback(
    (profile: BespokeAccordProfile) => dispatch({ type: 'SET_ACCORD_PROFILE', profile }),
    []
  );
  const handleChangeRatio = useCallback(
    (tier: 'top' | 'heart' | 'base', value: number) =>
      dispatch({ type: 'ADJUST_RATIO', tier, value }),
    []
  );
  const handleSelectPackaging = useCallback(
    (packaging: BespokePackaging) => dispatch({ type: 'SET_PACKAGING', packaging }),
    []
  );
  const handleNextStep = useCallback(() => dispatch({ type: 'NEXT_STEP' }), []);
  const handlePrevStep = useCallback(() => dispatch({ type: 'PREV_STEP' }), []);

  return (
    <div className="w-full">
      <BespokeStepperHeader
        currentStep={state.step}
        maxReachedStep={state.maxReachedStep}
        onSelectStep={handleSelectStep}
      />

      <div className="page-container py-8 sm:py-12">
        {/* Mobile Preview Toggle */}
        <div className="mb-6 lg:hidden">
          <button
            type="button"
            onClick={() => setShowMobilePreview(!showMobilePreview)}
            className="flex w-full items-center justify-between rounded-lg border border-[var(--line)] bg-[var(--surface)] px-4 py-3 font-mono text-xs uppercase tracking-wider text-[var(--gold)]"
          >
            <span>{showMobilePreview ? c.closePreview : c.openPreview}</span>
            <span aria-hidden="true">{showMobilePreview ? '\u2191' : '\u2193'}</span>
          </button>
          {showMobilePreview && (
            <div className="mt-3 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-6 flex justify-center">
              <div className="w-full max-w-xs">
                <LiveBottleMockup
                  formula={state.formula}
                  notesCatalog={activeNotes}
                  isLargeBottle={isLargeBottle}
                  vesselLabel={selectedVesselLabel}
                />
              </div>
            </div>
          )}
        </div>

        {/* Desktop Split-Screen Grid */}
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Left Column: Visual Flacon Mockup */}
          <div className="hidden lg:col-span-5 lg:block">
            <div className="sticky top-28 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/85 p-8 [box-shadow:var(--panel-shadow)] transition-colors">
              <div className="mb-4 text-center">
                <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-[var(--muted)]">
                  {c.previewLabel}
                </span>
              </div>
              <LiveBottleMockup
                formula={state.formula}
                notesCatalog={activeNotes}
                isLargeBottle={isLargeBottle}
                vesselLabel={selectedVesselLabel}
              />
            </div>
          </div>

          {/* Right Column: Active Step Module */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)]/95 p-6 sm:p-8 [box-shadow:var(--panel-shadow)] transition-colors">
              {state.step === 1 && (
                <VesselStep
                  vessels={vessels}
                  vesselId={state.formula.vesselId}
                  vesselSize={state.formula.vesselSize}
                  concentration={state.formula.concentration}
                  onSelectVessel={handleSelectVessel}
                  onSelectConcentration={handleSelectConcentration}
                  onNext={handleNextStep}
                  whatsAppRestockUrl={whatsAppRestockUrl}
                />
              )}

              {state.step === 2 && (
                <PyramidStep
                  activeNotes={activeNotes}
                  topNotes={state.formula.topNotes}
                  heartNotes={state.formula.heartNotes}
                  baseNotes={state.formula.baseNotes}
                  onToggleNote={handleToggleNote}
                  onNext={handleNextStep}
                  onPrev={handlePrevStep}
                />
              )}

              {state.step === 3 && (
                <HarmonizationStep
                  accordProfile={state.formula.accordProfile}
                  ratios={state.formula.ratios}
                  onSelectProfile={handleSelectProfile}
                  onChangeRatio={handleChangeRatio}
                  onNext={handleNextStep}
                  onPrev={handlePrevStep}
                />
              )}

              {state.step === 4 && (
                <ReviewStep
                  formula={state.formula}
                  pricing={pricing}
                  onSelectPackaging={handleSelectPackaging}
                  onPrev={handlePrevStep}
                  whatsAppOrderUrl={whatsAppOrderUrl}
                  whatsAppInquiryUrl={whatsAppInquiryUrl}
                  recipient={recipient}
                  onChangeRecipient={setField}
                  vesselLabel={selectedVesselLabel}
                  vesselDisplayName={selectedVesselDisplayName}
                  bespokeLeadTime={storeConfig.bespokeLeadTime}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
