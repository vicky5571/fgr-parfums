'use client';

import { useEffect, useRef, type Dispatch } from 'react';
import type { BespokeVesselConfig, FragranceNote } from '../../types/index.ts';
import type { BespokeAction, BespokeState } from '../../lib/bespoke-reducer.ts';
import { loadBespokeDraft, saveBespokeDraft } from '../../lib/bespoke-draft-store.ts';

/** Restores unfinished bespoke session state after mount to prevent SSR hydration mismatch. */
export function useBespokeDraftSync(
  state: BespokeState,
  dispatch: Dispatch<BespokeAction>,
  activeNotes: FragranceNote[],
  vessels: BespokeVesselConfig[]
): void {
  const didHydrateRef = useRef(false);

  useEffect(() => {
    const saved = loadBespokeDraft(activeNotes, vessels);
    didHydrateRef.current = true;
    if (saved) dispatch({ type: 'RESTORE_STATE', state: saved });
    // Restore draft once on mount against initial notes & vessels
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!didHydrateRef.current) return;
    saveBespokeDraft(state);
  }, [state]);
}
