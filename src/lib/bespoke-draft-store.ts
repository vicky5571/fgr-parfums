import type {
  BespokeAccordProfile,
  BespokeConcentration,
  BespokePackaging,
  BespokeVesselConfig,
  FragranceNote,
} from '../types/index.ts';
import type { BespokeState } from './bespoke-reducer.ts';
import { ACCORD_PRESETS } from './bespoke.ts';
import { resolveInitialVessel } from './bespoke-vessel-utils.ts';
import { isNoteAllowedInTier } from './note-defaults.ts';

export const BESPOKE_DRAFT_STORAGE_KEY = 'fgr_bespoke_draft_v1';

const VALID_CONCENTRATIONS: BespokeConcentration[] = ['EAU_DE_PARFUM', 'EXTRAIT_DE_PARFUM'];
const VALID_PROFILES: BespokeAccordProfile[] = ['FRESH_FORWARD', 'BALANCED_HARMONY', 'DEEP_RESINOUS'];
const VALID_PACKAGING: BespokePackaging[] = ['RIGID_COFFRET', 'MAHOGANY_WOOD'];

function filterAllowedNotes(rawNotes: unknown, activeNotes: FragranceNote[], tier: 'top' | 'heart' | 'base'): string[] {
  if (!Array.isArray(rawNotes)) return [];
  const allowed = new Set(
    activeNotes.filter((n) => n.isBespokeActive !== false && isNoteAllowedInTier(n, tier)).map((n) => n.name)
  );
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of rawNotes) {
    if (typeof item === 'string' && allowed.has(item) && !seen.has(item)) {
      seen.add(item);
      result.push(item);
    }
  }
  return result;
}

export function sanitizeBespokeDraft(
  raw: unknown,
  activeNotes: FragranceNote[],
  vessels: BespokeVesselConfig[]
): BespokeState | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Partial<BespokeState>;
  if (!candidate.formula || typeof candidate.formula !== 'object') return null;
  const f = candidate.formula as Partial<BespokeState['formula']>;

  const readyVessels = vessels.filter((v) => v.isAvailable !== false);
  const matchedVessel =
    readyVessels.find((v) => v.id === f.vesselId) ??
    readyVessels.find((v) => v.sizeMl === f.vesselSize) ??
    resolveInitialVessel(vessels);

  const concentration = VALID_CONCENTRATIONS.includes(f.concentration as BespokeConcentration)
    ? (f.concentration as BespokeConcentration)
    : 'EXTRAIT_DE_PARFUM';
  const accordProfile = VALID_PROFILES.includes(f.accordProfile as BespokeAccordProfile)
    ? (f.accordProfile as BespokeAccordProfile)
    : 'BALANCED_HARMONY';
  const boxPackaging = VALID_PACKAGING.includes(f.boxPackaging as BespokePackaging)
    ? (f.boxPackaging as BespokePackaging)
    : 'RIGID_COFFRET';

  const topNotes = filterAllowedNotes(f.topNotes, activeNotes, 'top');
  const heartNotes = filterAllowedNotes(f.heartNotes, activeNotes, 'heart');
  const baseNotes = filterAllowedNotes(f.baseNotes, activeNotes, 'base');

  const r = f.ratios;
  const ratiosValid =
    r &&
    Number.isFinite(r.top) &&
    Number.isFinite(r.heart) &&
    Number.isFinite(r.base) &&
    Math.round(r.top + r.heart + r.base) === 100;
  const ratios = ratiosValid ? { top: r.top, heart: r.heart, base: r.base } : ACCORD_PRESETS[accordProfile];

  const hasCompletePyramid = topNotes.length > 0 && heartNotes.length > 0 && baseNotes.length > 0;
  const maxAllowedStep = hasCompletePyramid ? 4 : 2;
  const rawStep = typeof candidate.step === 'number' && Number.isFinite(candidate.step) ? Math.round(candidate.step) : 1;
  const step = Math.min(maxAllowedStep, Math.max(1, rawStep));
  const rawMax =
    typeof candidate.maxReachedStep === 'number' && Number.isFinite(candidate.maxReachedStep)
      ? Math.round(candidate.maxReachedStep)
      : step;
  const maxReachedStep = Math.min(maxAllowedStep, Math.max(step, rawMax));

  return {
    step,
    maxReachedStep,
    formula: {
      vesselId: matchedVessel.id,
      vesselSize: matchedVessel.sizeMl,
      concentration,
      topNotes,
      heartNotes,
      baseNotes,
      accordProfile,
      ratios,
      boxPackaging,
    },
  };
}

export function loadBespokeDraft(
  activeNotes: FragranceNote[],
  vessels: BespokeVesselConfig[]
): BespokeState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(BESPOKE_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    return sanitizeBespokeDraft(JSON.parse(raw), activeNotes, vessels);
  } catch {
    return null;
  }
}

export function saveBespokeDraft(state: BespokeState): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(BESPOKE_DRAFT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-browsing errors cleanly
  }
}
