'use server';

import { revalidatePath, updateTag } from 'next/cache';
import type {
  OlfactoryGuideSaveResult,
  OlfactoryGuideTranslateInput,
  OlfactoryGuideTranslateResult,
  OlfactoryGuideUpdateInput,
} from '../types/index.ts';
import { saveOlfactoryGuideInDatabase } from '../lib/guide-data.ts';
import { translateGuideCopyWithMyMemory } from '../lib/guide-translate.ts';
import { fetchLiveArticles } from '../lib/journal.ts';
import { resolveBackofficeActor } from '../lib/users-data.ts';

export async function saveOlfactoryGuideAction(
  input: OlfactoryGuideUpdateInput
): Promise<OlfactoryGuideSaveResult> {
  try {
    const actor = await resolveBackofficeActor();
    if (!actor) {
      return { success: false, error: 'Unauthorized backoffice session.' };
    }

    const slotIds = [input.slot1ArticleId, input.slot2ArticleId, input.slot3ArticleId]
      .map((id) => (typeof id === 'string' ? id.trim() : ''))
      .filter(Boolean);

    if (slotIds.length > 0) {
      const articles = await fetchLiveArticles({ includeDrafts: true });
      const articleMap = new Map(articles.map((a) => [a.id, a]));
      for (const id of slotIds) {
        const match = articleMap.get(id);
        if (!match || match.isPublished === false) {
          return {
            success: false,
            error: 'Only published articles can be assigned to the homepage guide.',
          };
        }
      }
    }

    const res = await saveOlfactoryGuideInDatabase(input);
    if (res.success) {
      updateTag('olfactory-guide');
      revalidatePath('/');
      revalidatePath('/admin/journal');
      revalidatePath('/admin/journal/guide');
    }
    return res;
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Database error.',
    };
  }
}

export async function translateGuideCopyAction(
  input: OlfactoryGuideTranslateInput
): Promise<OlfactoryGuideTranslateResult> {
  try {
    const actor = await resolveBackofficeActor();
    if (!actor) {
      return { success: false, error: 'Unauthorized backoffice session.' };
    }
    return await translateGuideCopyWithMyMemory(input);
  } catch {
    return {
      success: false,
      error: 'Translation request failed. Your text was kept safely — please edit manually.',
    };
  }
}
