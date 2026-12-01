import type {
  BespokeAccordProfile,
  BespokeConcentration,
  BespokeFormula,
  BespokePackaging,
  BespokeVesselConfig,
  BespokeVesselId,
  BespokeVesselSize,
} from '../types/index.ts';
import { ACCORD_PRESETS, rebalanceAccordRatios } from './bespoke.ts';
import { resolveInitialVessel } from './bespoke-vessel-utils.ts';

export interface BespokeState {
  step: number;
  maxReachedStep: number;
  formula: BespokeFormula;
}

export type BespokeAction =
  | { type: 'SET_STEP'; step: number }
  | { type: 'NEXT_STEP' }
  | { type: 'PREV_STEP' }
  | { type: 'SET_VESSEL'; size: BespokeVesselSize; vesselId?: BespokeVesselId }
  | { type: 'SET_CONCENTRATION'; concentration: BespokeConcentration }
  | { type: 'TOGGLE_NOTE'; tier: 'top' | 'heart' | 'base'; noteName: string }
  | { type: 'SET_ACCORD_PROFILE'; profile: BespokeAccordProfile }
  | { type: 'ADJUST_RATIO'; tier: 'top' | 'heart' | 'base'; value: number }
  | { type: 'SET_PACKAGING'; packaging: BespokePackaging }
  | { type: 'RESTORE_STATE'; state: BespokeState };

export const INITIAL_FORMULA: BespokeFormula = {
  vesselId: 2,
  vesselSize: 50,
  concentration: 'EXTRAIT_DE_PARFUM',
  topNotes: [],
  heartNotes: [],
  baseNotes: [],
  accordProfile: 'BALANCED_HARMONY',
  ratios: { top: 25, heart: 45, base: 30 },
  boxPackaging: 'RIGID_COFFRET',
};

export function createInitialBespokeState(vessels?: BespokeVesselConfig[]): BespokeState {
  const initial = vessels ? resolveInitialVessel(vessels) : undefined;
  return {
    step: 1,
    maxReachedStep: 1,
    formula: {
      ...INITIAL_FORMULA,
      vesselId: initial?.id ?? INITIAL_FORMULA.vesselId,
      vesselSize: initial?.sizeMl ?? INITIAL_FORMULA.vesselSize,
    },
  };
}

export function bespokeReducer(state: BespokeState, action: BespokeAction): BespokeState {
  switch (action.type) {
    case 'SET_STEP':
      return { ...state, step: action.step };
    case 'NEXT_STEP': {
      const next = Math.min(4, state.step + 1);
      return { ...state, step: next, maxReachedStep: Math.max(state.maxReachedStep, next) };
    }
    case 'PREV_STEP':
      return { ...state, step: Math.max(1, state.step - 1) };
    case 'SET_VESSEL':
      return {
        ...state,
        formula: {
          ...state.formula,
          vesselSize: action.size,
          ...(action.vesselId !== undefined ? { vesselId: action.vesselId } : {}),
        },
      };
    case 'SET_CONCENTRATION':
      return { ...state, formula: { ...state.formula, concentration: action.concentration } };
    case 'TOGGLE_NOTE': {
      const key = action.tier === 'top' ? 'topNotes' : action.tier === 'heart' ? 'heartNotes' : 'baseNotes';
      const existing = state.formula[key];
      const nextList = existing.includes(action.noteName)
        ? existing.filter((n) => n !== action.noteName)
        : [...existing, action.noteName];
      return { ...state, formula: { ...state.formula, [key]: nextList } };
    }
    case 'SET_ACCORD_PROFILE':
      return {
        ...state,
        formula: {
          ...state.formula,
          accordProfile: action.profile,
          ratios: ACCORD_PRESETS[action.profile],
        },
      };
    case 'ADJUST_RATIO':
      return {
        ...state,
        formula: {
          ...state.formula,
          ratios: rebalanceAccordRatios(action.tier, action.value, state.formula.ratios),
        },
      };
    case 'SET_PACKAGING':
      return { ...state, formula: { ...state.formula, boxPackaging: action.packaging } };
    case 'RESTORE_STATE':
      return action.state;
    default:
      return state;
  }
}
