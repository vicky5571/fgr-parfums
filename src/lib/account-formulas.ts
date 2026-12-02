import type {
  BespokeVesselConfig,
  FragranceNote,
  SavedBespokeFormulaRecord,
  SavedFormulaHealthResult,
} from '../types/index.ts';
import { calculateBespokePrice } from './bespoke.ts';
import { sanitizeBespokeDraft } from './bespoke-draft-store.ts';
import type { BespokeState } from './bespoke-reducer.ts';
import { formatVesselDisplayName } from './bespoke-vessel-utils.ts';
import { isNoteAllowedInTier } from './note-defaults.ts';

function collectMissingNotes(
  noteNames: string[],
  tier: 'top' | 'heart' | 'base',
  activeNotes: FragranceNote[],
  missingOut: string[],
  seen: Set<string>
): void {
  for (const name of noteNames) {
    const normalized = name.toLowerCase().trim();
    const matched = activeNotes.find(
      (n) =>
        n.name.toLowerCase().trim() === normalized &&
        n.isBespokeActive !== false &&
        isNoteAllowedInTier(n, tier)
    );
    if (!matched && !seen.has(normalized)) {
      seen.add(normalized);
      missingOut.push(name);
    }
  }
}

/**
 * Evaluates a saved bespoke formula against live fragrance notes and vessel availability.
 */
export function evaluateSavedFormulaHealth(
  record: SavedBespokeFormulaRecord,
  activeNotes: FragranceNote[],
  vessels: BespokeVesselConfig[]
): SavedFormulaHealthResult {
  const matchedVessel =
    vessels.find((v) => v.id === record.vesselId) ??
    vessels.find((v) => v.sizeMl === record.vesselSize);
  const vesselAvailable = Boolean(matchedVessel && matchedVessel.isAvailable !== false);
  const resolvedVesselSize = matchedVessel?.sizeMl ?? record.vesselSize;
  const vesselLabel = matchedVessel?.label ?? `${resolvedVesselSize}ml`;
  const vesselDisplayName = matchedVessel ? formatVesselDisplayName(matchedVessel) : vesselLabel;

  const missingNotes: string[] = [];
  const seen = new Set<string>();
  collectMissingNotes(record.topNotes, 'top', activeNotes, missingNotes, seen);
  collectMissingNotes(record.heartNotes, 'heart', activeNotes, missingNotes, seen);
  collectMissingNotes(record.baseNotes, 'base', activeNotes, missingNotes, seen);

  const pricing = calculateBespokePrice(
    {
      vesselId: record.vesselId,
      vesselSize: resolvedVesselSize,
      concentration: record.concentration,
      topNotes: record.topNotes,
      heartNotes: record.heartNotes,
      baseNotes: record.baseNotes,
      accordProfile: record.accordProfile,
      ratios: record.ratios,
      boxPackaging: record.boxPackaging,
    },
    activeNotes,
    vessels
  );

  const status = !vesselAvailable
    ? 'vessel_unavailable'
    : missingNotes.length > 0
      ? 'notes_archived'
      : 'ready';

  return {
    status,
    currentTotal: pricing.totalPrice,
    pricing,
    missingNotes,
    vesselLabel,
    vesselDisplayName,
    resolvedVesselSize,
  };
}

/**
 * Maps a saved formula record into a sanitized Bespoke Studio draft state (step 4 if valid, or step 2 if repaired).
 */
export function buildBespokeDraftStateFromSaved(
  record: SavedBespokeFormulaRecord,
  activeNotes: FragranceNote[],
  vessels: BespokeVesselConfig[]
): BespokeState | null {
  return sanitizeBespokeDraft(
    {
      step: 4,
      maxReachedStep: 4,
      formula: {
        vesselId: record.vesselId,
        vesselSize: record.vesselSize,
        concentration: record.concentration,
        topNotes: record.topNotes,
        heartNotes: record.heartNotes,
        baseNotes: record.baseNotes,
        accordProfile: record.accordProfile,
        ratios: record.ratios,
        boxPackaging: record.boxPackaging,
      },
    },
    activeNotes,
    vessels
  );
}
