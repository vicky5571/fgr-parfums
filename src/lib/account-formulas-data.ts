import type {
  BespokeAccordProfile,
  BespokeConcentration,
  BespokePackaging,
  BespokeRatios,
  BespokeVesselId,
  CustomerFormulasLoadResult,
  SaveBespokeFormulaInput,
  SavedBespokeFormulaMutationResult,
  SavedBespokeFormulaRecord,
} from '../types/index.ts';
import {
  MAX_SAVED_BESPOKE_FORMULAS,
  validateFormulaName,
  validateSaveBespokeFormulaInput,
} from './account-validation.ts';
import { isSupabaseConfigured } from './supabase/env.ts';

const FORMULA_SELECT_COLUMNS =
  'id, user_id, formula_name, vessel_id, concentration, top_notes, heart_notes, base_notes, accord_profile, ratios, box_packaging, created_at, updated_at, bespoke_vessels(size_ml)';

export const memoryCustomerFormulasStore: SavedBespokeFormulaRecord[] = [];

export function resetMemoryCustomerFormulas(): void {
  memoryCustomerFormulasStore.splice(0, memoryCustomerFormulasStore.length);
}

export function isMissingAccountSchemaError(
  error: { code?: string; message?: string } | null | undefined
): boolean {
  if (!error) return false;
  if (error.code === '42P01' || error.code === 'PGRST205' || error.code === '42703') return true;
  const msg = error.message || '';
  return /customer_bespoke_formulas|default_shipping_|schema cache|does not exist/i.test(msg);
}

function mapSavedFormulaRow(row: Record<string, unknown>): SavedBespokeFormulaRecord {
  const vesselId: BespokeVesselId = Number(row.vessel_id) === 1 ? 1 : 2;
  const joined = Array.isArray(row.bespoke_vessels) ? row.bespoke_vessels[0] : row.bespoke_vessels;
  const joinedSize = (joined as { size_ml?: unknown } | null | undefined)?.size_ml;
  const vesselSize =
    Number.isFinite(Number(joinedSize)) && Number(joinedSize) > 0
      ? Number(joinedSize)
      : vesselId === 1 ? 30 : 50;

  return {
    id: String(row.id),
    userId: String(row.user_id),
    formulaName: String(row.formula_name || ''),
    vesselId,
    vesselSize,
    concentration: (row.concentration as BespokeConcentration) || 'EXTRAIT_DE_PARFUM',
    topNotes: Array.isArray(row.top_notes) ? row.top_notes.map(String) : [],
    heartNotes: Array.isArray(row.heart_notes) ? row.heart_notes.map(String) : [],
    baseNotes: Array.isArray(row.base_notes) ? row.base_notes.map(String) : [],
    accordProfile: (row.accord_profile as BespokeAccordProfile) || 'BALANCED_HARMONY',
    ratios: (row.ratios as BespokeRatios) || { top: 25, heart: 45, base: 30 },
    boxPackaging: (row.box_packaging as BespokePackaging) || 'RIGID_COFFRET',
    createdAt: String(row.created_at || new Date().toISOString()),
    updatedAt: String(row.updated_at || row.created_at || new Date().toISOString()),
  };
}

export async function fetchCustomerFormulas(userId: string): Promise<CustomerFormulasLoadResult> {
  if (isSupabaseConfigured()) {
    try {
      const { createServerSupabaseClient } = await import('./supabase/server.ts');
      const supabase = await createServerSupabaseClient();
      const { data, error } = await supabase
        .from('customer_bespoke_formulas')
        .select(FORMULA_SELECT_COLUMNS)
        .eq('user_id', userId)
        .order('updated_at', { ascending: false });

      if (error) {
        return { formulas: [], fromFallback: true, migrationMissing: isMissingAccountSchemaError(error) };
      }
      return {
        formulas: (data || []).map((r) => mapSavedFormulaRow(r as Record<string, unknown>)),
        fromFallback: false,
        migrationMissing: false,
      };
    } catch {
      return { formulas: [], fromFallback: true, migrationMissing: false };
    }
  }

  return {
    formulas: memoryCustomerFormulasStore
      .filter((f) => f.userId === userId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((f) => ({ ...f })),
    fromFallback: false,
    migrationMissing: false,
  };
}

export async function saveCustomerFormulaInDb(
  userId: string,
  input: SaveBespokeFormulaInput
): Promise<SavedBespokeFormulaMutationResult> {
  const validated = validateSaveBespokeFormulaInput(input);
  if (!validated.valid) return { success: false, error: validated.error };

  if (isSupabaseConfigured()) {
    try {
      const { createServerSupabaseClient } = await import('./supabase/server.ts');
      const supabase = await createServerSupabaseClient();
      const { count, error: countErr } = await supabase
        .from('customer_bespoke_formulas')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId);

      if (countErr) {
        return {
          success: false,
          error: isMissingAccountSchemaError(countErr)
            ? 'Saved formulas table is missing. Run supabase/migrations/20261203000001_customer_profile_and_bespoke_formulas.sql first.'
            : countErr.message,
        };
      }
      if ((count ?? 0) >= MAX_SAVED_BESPOKE_FORMULAS) {
        return { success: false, error: `Maximum of ${MAX_SAVED_BESPOKE_FORMULAS} saved formulas reached.` };
      }

      const f = validated.formula;
      const { data, error } = await supabase
        .from('customer_bespoke_formulas')
        .insert({
          user_id: userId,
          formula_name: validated.formulaName,
          vessel_id: f.vesselId,
          concentration: f.concentration,
          top_notes: f.topNotes,
          heart_notes: f.heartNotes,
          base_notes: f.baseNotes,
          accord_profile: f.accordProfile,
          ratios: f.ratios,
          box_packaging: f.boxPackaging,
        })
        .select(FORMULA_SELECT_COLUMNS)
        .single();

      if (error || !data) return { success: false, error: error?.message || 'Failed to save formula.' };
      return { success: true, data: mapSavedFormulaRow(data as Record<string, unknown>) };
    } catch (err: unknown) {
      return { success: false, error: err instanceof Error ? err.message : 'Failed to save formula.' };
    }
  }

  const userCount = memoryCustomerFormulasStore.filter((f) => f.userId === userId).length;
  if (userCount >= MAX_SAVED_BESPOKE_FORMULAS) {
    return { success: false, error: `Maximum of ${MAX_SAVED_BESPOKE_FORMULAS} saved formulas reached.` };
  }
  const now = new Date().toISOString();
  const record: SavedBespokeFormulaRecord = {
    id: crypto.randomUUID(),
    userId,
    formulaName: validated.formulaName,
    ...validated.formula,
    createdAt: now,
    updatedAt: now,
  };
  memoryCustomerFormulasStore.unshift(record);
  return { success: true, data: { ...record } };
}

export async function renameCustomerFormulaInDb(
  userId: string,
  formulaId: string,
  formulaName: string
): Promise<SavedBespokeFormulaMutationResult> {
  const check = validateFormulaName(formulaName);
  if (!check.valid) return { success: false, error: check.error };

  if (isSupabaseConfigured()) {
    try {
      const { createServerSupabaseClient } = await import('./supabase/server.ts');
      const supabase = await createServerSupabaseClient();
      const { data, error } = await supabase
        .from('customer_bespoke_formulas')
        .update({ formula_name: check.value, updated_at: new Date().toISOString() })
        .eq('id', formulaId)
        .eq('user_id', userId)
        .select(FORMULA_SELECT_COLUMNS)
        .maybeSingle();

      if (error || !data) return { success: false, error: error?.message || 'Formula not found.' };
      return { success: true, data: mapSavedFormulaRow(data as Record<string, unknown>) };
    } catch (err: unknown) {
      return { success: false, error: err instanceof Error ? err.message : 'Failed to rename formula.' };
    }
  }

  const idx = memoryCustomerFormulasStore.findIndex((f) => f.id === formulaId && f.userId === userId);
  if (idx === -1) return { success: false, error: 'Formula not found.' };
  memoryCustomerFormulasStore[idx] = {
    ...memoryCustomerFormulasStore[idx],
    formulaName: check.value,
    updatedAt: new Date().toISOString(),
  };
  return { success: true, data: { ...memoryCustomerFormulasStore[idx] } };
}

export async function deleteCustomerFormulaInDb(
  userId: string,
  formulaId: string
): Promise<{ success: boolean; error?: string }> {
  if (isSupabaseConfigured()) {
    try {
      const { createServerSupabaseClient } = await import('./supabase/server.ts');
      const supabase = await createServerSupabaseClient();
      const { error } = await supabase
        .from('customer_bespoke_formulas')
        .delete()
        .eq('id', formulaId)
        .eq('user_id', userId);
      if (error) return { success: false, error: error.message };
      return { success: true };
    } catch (err: unknown) {
      return { success: false, error: err instanceof Error ? err.message : 'Failed to delete formula.' };
    }
  }

  const idx = memoryCustomerFormulasStore.findIndex((f) => f.id === formulaId && f.userId === userId);
  if (idx === -1) return { success: false, error: 'Formula not found.' };
  memoryCustomerFormulasStore.splice(idx, 1);
  return { success: true };
}
