import type {
  StoreCheckoutSettings,
  StoreCheckoutSettingsLoadResult,
  StoreCheckoutSettingsSaveResult,
  StoreCheckoutSettingsUpdateInput,
} from '../types/index.ts';
import { buildDefaultStoreCheckoutSettings } from './store-settings-defaults.ts';
import {
  cloneStoreCheckoutSettings,
  mapDbRowToStoreCheckoutSettings,
  normalizeStoreCheckoutSettingsInput,
  type RawStoreCheckoutSettingsRow,
} from './store-settings-validation.ts';
import { isSupabaseConfigured } from './supabase/env.ts';
import { createPublicSupabaseClient } from './supabase/public.ts';

export let memoryStoreCheckoutSettings: StoreCheckoutSettings = buildDefaultStoreCheckoutSettings();
export let memoryStoreCheckoutSettingsSaved = false;

export function resetMemoryStoreCheckoutSettings(): void {
  memoryStoreCheckoutSettings = buildDefaultStoreCheckoutSettings();
  memoryStoreCheckoutSettingsSaved = false;
}

export function isMissingStoreSettingsTableError(
  error: { code?: string; message?: string } | null | undefined
): boolean {
  if (!error) return false;
  if (error.code === '42P01' || error.code === 'PGRST205') return true;
  const msg = error.message || '';
  return /store_checkout_settings/i.test(msg) && /schema cache|does not exist/i.test(msg);
}

export async function loadStoreCheckoutSettingsWithMeta(): Promise<StoreCheckoutSettingsLoadResult> {
  if (!isSupabaseConfigured()) {
    return {
      config: cloneStoreCheckoutSettings(memoryStoreCheckoutSettings),
      fromFallback: !memoryStoreCheckoutSettingsSaved,
      migrationMissing: false,
    };
  }

  try {
    const supabase = createPublicSupabaseClient();
    const { data, error } = await supabase
      .from('store_checkout_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle();

    if (!error && data) {
      return {
        config: mapDbRowToStoreCheckoutSettings(data as RawStoreCheckoutSettingsRow),
        fromFallback: false,
        migrationMissing: false,
      };
    }

    if (error) {
      console.warn('store_checkout_settings query fallback:', error.message);
      return {
        config: buildDefaultStoreCheckoutSettings(),
        fromFallback: true,
        migrationMissing: isMissingStoreSettingsTableError(error),
      };
    }
  } catch (err) {
    console.warn('store_checkout_settings connection fallback:', err);
  }

  return {
    config: buildDefaultStoreCheckoutSettings(),
    fromFallback: true,
    migrationMissing: false,
  };
}

export async function getStoreCheckoutSettingsWithStatus(): Promise<StoreCheckoutSettingsLoadResult> {
  return loadStoreCheckoutSettingsWithMeta();
}

export async function saveStoreCheckoutSettingsInDatabase(
  input: StoreCheckoutSettingsUpdateInput
): Promise<StoreCheckoutSettingsSaveResult> {
  const normalized = normalizeStoreCheckoutSettingsInput(input);
  if (!normalized.valid) {
    return { success: false, error: normalized.error };
  }
  const next = normalized.data;

  if (isSupabaseConfigured()) {
    try {
      const { createServerSupabaseClient } = await import('./supabase/server.ts');
      const supabase = await createServerSupabaseClient();
      const { data, error } = await supabase
        .from('store_checkout_settings')
        .upsert(
          {
            id: 1,
            whatsapp_phone: next.phoneNumber,
            store_name: next.storeName,
            pre_order_lead_time: next.preOrderLeadTime,
            bespoke_lead_time: next.bespokeLeadTime,
            single_order_intro: next.singleOrderIntro,
            cart_order_intro: next.cartOrderIntro,
            retail_order_closing: next.retailOrderClosing,
            bespoke_order_intro: next.bespokeOrderIntro,
            bespoke_order_closing: next.bespokeOrderClosing,
            bespoke_consult_intro: next.bespokeConsultIntro,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'id' }
        )
        .select('*')
        .single();

      if (error || !data) {
        const msg = isMissingStoreSettingsTableError(error)
          ? 'Table public.store_checkout_settings is missing in Supabase. Run supabase/migrations/20261202000003_create_store_checkout_settings.sql in your Supabase SQL Editor first.'
          : error?.message || 'Failed to save store checkout settings.';
        return { success: false, error: msg };
      }

      const mapped = mapDbRowToStoreCheckoutSettings(data as RawStoreCheckoutSettingsRow);
      memoryStoreCheckoutSettings = cloneStoreCheckoutSettings(mapped);
      memoryStoreCheckoutSettingsSaved = true;
      return { success: true, data: mapped };
    } catch (err: unknown) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Database connection failed.',
      };
    }
  }

  const stamped: StoreCheckoutSettings = {
    ...cloneStoreCheckoutSettings(next),
    updatedAt: new Date().toISOString(),
  };
  memoryStoreCheckoutSettings = cloneStoreCheckoutSettings(stamped);
  memoryStoreCheckoutSettingsSaved = true;
  return { success: true, data: stamped };
}
