'use server';

import { revalidatePath, updateTag } from 'next/cache';
import type {
  StoreCheckoutSettingsSaveResult,
  StoreCheckoutSettingsUpdateInput,
} from '../types/index.ts';
import { saveStoreCheckoutSettingsInDatabase } from '../lib/store-settings-data.ts';
import { resolveBackofficeActor } from '../lib/users-data.ts';

export async function saveStoreCheckoutSettingsAction(
  input: StoreCheckoutSettingsUpdateInput
): Promise<StoreCheckoutSettingsSaveResult> {
  try {
    const actor = await resolveBackofficeActor();
    if (!actor) {
      return { success: false, error: 'Unauthorized backoffice session.' };
    }

    const res = await saveStoreCheckoutSettingsInDatabase(input);
    if (res.success) {
      updateTag('store-settings');
      revalidatePath('/', 'layout');
      revalidatePath('/admin/settings');
    }
    return res;
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Database error.',
    };
  }
}
