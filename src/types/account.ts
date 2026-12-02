import type {
  BespokeAccordProfile,
  BespokeConcentration,
  BespokeFormula,
  BespokePackaging,
  BespokePriceBreakdown,
  BespokeRatios,
  BespokeVesselId,
} from './index.ts';

export interface CustomerShippingDefaults {
  fullName: string;
  phone: string;
  shippingAddress: string;
  shippingNotes: string;
}

export interface UpdateOwnProfileInput {
  fullName: string;
  phone?: string;
  shippingAddress?: string;
  shippingNotes?: string;
}

export interface UpdateOwnProfileResult {
  success: boolean;
  data?: CustomerShippingDefaults;
  error?: string;
}

export interface SavedBespokeFormulaRecord {
  id: string;
  userId: string;
  formulaName: string;
  vesselId: BespokeVesselId;
  vesselSize: number;
  concentration: BespokeConcentration;
  topNotes: string[];
  heartNotes: string[];
  baseNotes: string[];
  accordProfile: BespokeAccordProfile;
  ratios: BespokeRatios;
  boxPackaging: BespokePackaging;
  createdAt: string;
  updatedAt: string;
}

export interface SaveBespokeFormulaInput {
  formulaName: string;
  formula: BespokeFormula;
}

export interface SavedBespokeFormulaMutationResult {
  success: boolean;
  data?: SavedBespokeFormulaRecord;
  error?: string;
}

export interface CustomerFormulasLoadResult {
  formulas: SavedBespokeFormulaRecord[];
  fromFallback: boolean;
  migrationMissing: boolean;
}

export type SavedFormulaHealthStatus = 'ready' | 'vessel_unavailable' | 'notes_archived';

export interface SavedFormulaHealthResult {
  status: SavedFormulaHealthStatus;
  currentTotal: number;
  pricing: BespokePriceBreakdown;
  missingNotes: string[];
  vesselLabel: string;
  vesselDisplayName: string;
  resolvedVesselSize: number;
}

export interface SignUpInput {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  nextPath?: string | null;
}

export interface SignUpResult {
  success: boolean;
  requiresEmailConfirmation?: boolean;
  offlineConfirmToken?: string;
  error?: string;
}
