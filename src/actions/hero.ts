'use server';

import { revalidatePath, updateTag } from 'next/cache';
import type {
  HeroActUpdateInput,
  HeroSaveResult,
  HeroTranslateInput,
  HeroTranslateResult,
} from '../types/index.ts';
import { saveHeroActInDatabase } from '../lib/hero-data.ts';
import { translateHeroCopyWithMyMemory } from '../lib/hero-translate.ts';
import { resolveBackofficeActor } from '../lib/users-data.ts';

export async function saveHeroActAction(input: HeroActUpdateInput): Promise<HeroSaveResult> {
  try {
    const actor = await resolveBackofficeActor();
    if (!actor) {
      return { success: false, error: 'Unauthorized backoffice session.' };
    }

    const res = await saveHeroActInDatabase(input);
    if (res.success) {
      updateTag('hero-acts');
      revalidatePath('/');
      revalidatePath('/admin/hero');
    }
    return res;
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Database error.',
    };
  }
}

export async function translateHeroCopyAction(input: HeroTranslateInput): Promise<HeroTranslateResult> {
  try {
    const actor = await resolveBackofficeActor();
    if (!actor) {
      return { success: false, error: 'Unauthorized backoffice session.' };
    }
    return await translateHeroCopyWithMyMemory(input);
  } catch {
    return {
      success: false,
      error: 'Translation request failed. Your text was kept safely — please edit manually.',
    };
  }
}
