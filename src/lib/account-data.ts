import type {
  CustomerShippingDefaults,
  UpdateOwnProfileInput,
  UpdateOwnProfileResult,
} from '../types/index.ts';
import {
  isMissingAccountSchemaError,
  memoryCustomerFormulasStore,
  resetMemoryCustomerFormulas,
  fetchCustomerFormulas,
  saveCustomerFormulaInDb,
  renameCustomerFormulaInDb,
  deleteCustomerFormulaInDb,
} from './account-formulas-data.ts';
import { validateProfileUpdateInput } from './account-validation.ts';
import { createAdminClient } from './supabase/admin.ts';
import { isLiveUserBackend, memoryUsersStore } from './users-data.ts';

export {
  isMissingAccountSchemaError,
  memoryCustomerFormulasStore,
  resetMemoryCustomerFormulas,
  fetchCustomerFormulas,
  saveCustomerFormulaInDb,
  renameCustomerFormulaInDb,
  deleteCustomerFormulaInDb,
};

/** Strict column whitelist preventing privilege escalation on public.profiles. */
export function buildProfileUpdatePayload(data: CustomerShippingDefaults) {
  return {
    full_name: data.fullName,
    phone: data.phone || null,
    default_shipping_address: data.shippingAddress || null,
    default_shipping_notes: data.shippingNotes || null,
    updated_at: new Date().toISOString(),
  };
}

export async function updateOwnProfileInDb(
  userId: string,
  input: UpdateOwnProfileInput
): Promise<UpdateOwnProfileResult> {
  const validated = validateProfileUpdateInput(input);
  if (!validated.valid) return { success: false, error: validated.error };

  if (isLiveUserBackend()) {
    try {
      const supabaseAdmin = createAdminClient();
      const { error } = await supabaseAdmin
        .from('profiles')
        .update(buildProfileUpdatePayload(validated.data))
        .eq('id', userId);

      if (error) {
        const msg = isMissingAccountSchemaError(error)
          ? 'Profile shipping columns are missing in Supabase. Run supabase/migrations/20261203000001_customer_profile_and_bespoke_formulas.sql first.'
          : error.message;
        return { success: false, error: msg };
      }
      return { success: true, data: validated.data };
    } catch (err: unknown) {
      return { success: false, error: err instanceof Error ? err.message : 'Failed to update profile.' };
    }
  }

  const idx = memoryUsersStore.findIndex((u) => u.id === userId);
  if (idx === -1) return { success: false, error: 'Account not found.' };
  memoryUsersStore[idx] = {
    ...memoryUsersStore[idx],
    fullName: validated.data.fullName,
    phone: validated.data.phone || null,
    defaultShippingAddress: validated.data.shippingAddress || null,
    defaultShippingNotes: validated.data.shippingNotes || null,
    updatedAt: new Date().toISOString(),
  };
  return { success: true, data: validated.data };
}
