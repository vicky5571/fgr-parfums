'use server';

import { revalidatePath, updateTag } from 'next/cache';
import type {
  EditorialTeasersSaveResult,
  EditorialTeasersTranslateInput,
  EditorialTeasersTranslateResult,
  EditorialTeasersUpdateInput,
} from '../types/index.ts';
import { saveEditorialTeasersInDatabase } from '../lib/teasers-data.ts';
import { translateTeasersCopyWithMyMemory } from '../lib/teasers-translate.ts';
import { fetchLiveArticles } from '../lib/journal.ts';
import { resolveBackofficeActor } from '../lib/users-data.ts';

export async function saveEditorialTeasersAction(
  input: EditorialTeasersUpdateInput
): Promise<EditorialTeasersSaveResult> {
  try {
    const actor = await resolveBackofficeActor();
    if (!actor) {
      return { success: false, error: 'Unauthorized backoffice session.' };
    }

    const pinnedId = typeof input.featuredArticleId === 'string' ? input.featuredArticleId.trim() : '';
    if (pinnedId) {
      const articles = await fetchLiveArticles({ includeDrafts: true });
      const match = articles.find((a) => a.id === pinnedId);
      if (!match || match.isPublished === false) {
        return {
          success: false,
          error: 'Only published articles can be pinned to Editorial Teasers.',
        };
      }
    }

    const res = await saveEditorialTeasersInDatabase(input);
    if (res.success) {
      updateTag('editorial-teasers');
      revalidatePath('/');
      revalidatePath('/admin/teasers');
      revalidatePath('/admin/journal');
    }
    return res;
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Database error.',
    };
  }
}

export async function translateTeasersCopyAction(
  input: EditorialTeasersTranslateInput
): Promise<EditorialTeasersTranslateResult> {
  try {
    const actor = await resolveBackofficeActor();
    if (!actor) {
      return { success: false, error: 'Unauthorized backoffice session.' };
    }
    return await translateTeasersCopyWithMyMemory(input);
  } catch {
    return {
      success: false,
      error: 'Translation request failed. Your text was kept safely — please edit manually.',
    };
  }
}
