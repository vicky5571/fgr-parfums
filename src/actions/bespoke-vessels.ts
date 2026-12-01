'use server';

import { revalidatePath, updateTag } from 'next/cache';
import type { BespokeVesselConfig, BespokeVesselUpdateInput } from '../types/index.ts';
import { updateBespokeVesselInDatabase } from '../lib/bespoke-vessels.ts';

export async function updateBespokeVesselAction(
  input: BespokeVesselUpdateInput
): Promise<{ success: boolean; data?: BespokeVesselConfig; error?: string }> {
  try {
    const res = await updateBespokeVesselInDatabase(input);
    if (res.success) {
      updateTag('bespoke-vessels');
      revalidatePath('/admin/vessels');
      revalidatePath('/bespoke');
    }
    return res;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Database error';
    return { success: false, error: msg };
  }
}
