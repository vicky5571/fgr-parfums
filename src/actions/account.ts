'use server';

import { revalidatePath } from 'next/cache';
import type {
  CustomerShippingDefaults,
  SaveBespokeFormulaInput,
  SavedBespokeFormulaMutationResult,
  UpdateOwnProfileInput,
  UpdateOwnProfileResult,
} from '../types/index.ts';
import {
  deleteCustomerFormulaInDb,
  renameCustomerFormulaInDb,
  saveCustomerFormulaInDb,
  updateOwnProfileInDb,
} from '../lib/account-data.ts';
import { resolveAuthenticatedActor } from '../lib/users-data.ts';

/** Updates only whitelisted self-profile and default shipping fields for the active session user. */
export async function updateOwnProfileAction(
  input: UpdateOwnProfileInput
): Promise<UpdateOwnProfileResult> {
  const actor = await resolveAuthenticatedActor();
  if (!actor || !actor.isActive) {
    return { success: false, error: 'Authentication required.' };
  }

  const res = await updateOwnProfileInDb(actor.id, input);
  if (res.success) {
    revalidatePath('/account');
    revalidatePath('/admin/users');
  }
  return res;
}

/** Returns signed-in buyer shipping defaults for client-only checkout prefill (null for guests). */
export async function getSignedInRecipientDefaultsAction(): Promise<CustomerShippingDefaults | null> {
  const actor = await resolveAuthenticatedActor();
  if (!actor || !actor.isActive) return null;

  return {
    fullName: actor.fullName || '',
    phone: actor.phone || '',
    shippingAddress: actor.defaultShippingAddress || '',
    shippingNotes: actor.defaultShippingNotes || '',
  };
}

/** Saves a named bespoke formula (<= 20 per collector) under the authenticated user's archive. */
export async function saveCustomerFormulaAction(
  input: SaveBespokeFormulaInput
): Promise<SavedBespokeFormulaMutationResult> {
  const actor = await resolveAuthenticatedActor();
  if (!actor || !actor.isActive) {
    return { success: false, error: 'Please sign in to save bespoke formulas.' };
  }

  const res = await saveCustomerFormulaInDb(actor.id, input);
  if (res.success) {
    revalidatePath('/account');
  }
  return res;
}

/** Renames an owned saved bespoke formula. */
export async function renameCustomerFormulaAction(
  formulaId: string,
  formulaName: string
): Promise<SavedBespokeFormulaMutationResult> {
  const actor = await resolveAuthenticatedActor();
  if (!actor || !actor.isActive) {
    return { success: false, error: 'Authentication required.' };
  }

  const res = await renameCustomerFormulaInDb(actor.id, formulaId, formulaName);
  if (res.success) {
    revalidatePath('/account');
  }
  return res;
}

/** Deletes an owned saved bespoke formula from the collector archive. */
export async function deleteCustomerFormulaAction(
  formulaId: string
): Promise<{ success: boolean; error?: string }> {
  const actor = await resolveAuthenticatedActor();
  if (!actor || !actor.isActive) {
    return { success: false, error: 'Authentication required.' };
  }

  const res = await deleteCustomerFormulaInDb(actor.id, formulaId);
  if (res.success) {
    revalidatePath('/account');
  }
  return res;
}
