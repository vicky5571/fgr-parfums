'use server';

import { revalidatePath, updateTag } from 'next/cache';
import type {
  HighlightSaveResult,
  HighlightSlotUpdateInput,
  HighlightTranslateInput,
  HighlightTranslateResult,
} from '../types/index.ts';
import { saveHighlightSlotInDatabase } from '../lib/highlight-data.ts';
import { translateHighlightCopyWithMyMemory } from '../lib/highlight-translate.ts';
import { resolveBackofficeActor } from '../lib/users-data.ts';

export async function saveHighlightSlotAction(
  input: HighlightSlotUpdateInput
): Promise<HighlightSaveResult> {
  try {
    const actor = await resolveBackofficeActor();
    if (!actor) {
      return { success: false, error: 'Unauthorized backoffice session.' };
    }

    const res = await saveHighlightSlotInDatabase(input);
    if (res.success) {
      updateTag('highlights');
      revalidatePath('/');
      revalidatePath('/admin/highlights');
      revalidatePath('/admin');
    }
    return res;
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Database error.',
    };
  }
}

export async function translateHighlightCopyAction(
  input: HighlightTranslateInput
): Promise<HighlightTranslateResult> {
  try {
    const actor = await resolveBackofficeActor();
    if (!actor) {
      return { success: false, error: 'Unauthorized backoffice session.' };
    }
    return await translateHighlightCopyWithMyMemory(input);
  } catch {
    return {
      success: false,
      error: 'Translation request failed. Your text was kept safely — please edit manually.',
    };
  }
}
