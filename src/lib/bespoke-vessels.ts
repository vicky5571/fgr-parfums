import type {
  BespokeVesselConfig,
  BespokeVesselSize,
  BespokeVesselUpdateInput,
} from '../types/index.ts';
import {
  DEFAULT_BESPOKE_VESSELS,
  cloneDefaultVessels,
  formatVesselDisplayName,
  hasAvailableVessel,
  normalizeVesselInput,
  resolveInitialVesselSize,
} from './bespoke-vessel-utils.ts';

export {
  DEFAULT_BESPOKE_VESSELS,
  formatVesselDisplayName,
  hasAvailableVessel,
  normalizeVesselInput,
  resolveInitialVesselSize,
};

interface RawVesselRow {
  size_ml: number;
  label: string;
  subtitle: string;
  is_available: boolean;
  price_edp: number;
  price_extrait: number;
  updated_at?: string;
}

export let memoryVesselStore: BespokeVesselConfig[] = cloneDefaultVessels();

export function resetMemoryVessels(): void {
  memoryVesselStore = cloneDefaultVessels();
}

function mapRowToVessel(row: RawVesselRow): BespokeVesselConfig {
  const sizeMl: BespokeVesselSize = row.size_ml === 30 ? 30 : 50;
  const fallback = DEFAULT_BESPOKE_VESSELS.find((d) => d.sizeMl === sizeMl) ?? DEFAULT_BESPOKE_VESSELS[1];
  return {
    sizeMl,
    label: row.label || fallback.label,
    subtitle: row.subtitle || fallback.subtitle,
    isAvailable: row.is_available !== false,
    priceEdp: Number.isFinite(row.price_edp) ? row.price_edp : fallback.priceEdp,
    priceExtrait: Number.isFinite(row.price_extrait) ? row.price_extrait : fallback.priceExtrait,
    updatedAt: row.updated_at,
  };
}

export async function getAllBespokeVessels(): Promise<BespokeVesselConfig[]> {
  const isSupabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  if (isSupabaseConfigured) {
    try {
      const { createServerSupabaseClient } = await import('./supabase/server.ts');
      const supabase = await createServerSupabaseClient();
      const { data, error } = await supabase
        .from('bespoke_vessels')
        .select('*')
        .order('size_ml', { ascending: true });
      if (!error && data && data.length > 0) {
        return (data as RawVesselRow[]).map(mapRowToVessel);
      }
    } catch {
      // Fall through to memory fallback
    }
  }
  return memoryVesselStore.map((v) => ({ ...v })).sort((a, b) => a.sizeMl - b.sizeMl);
}

export async function updateBespokeVesselInDatabase(
  input: BespokeVesselUpdateInput
): Promise<{ success: boolean; data?: BespokeVesselConfig; error?: string }> {
  const normalized = normalizeVesselInput(input);
  if (!normalized.valid) return { success: false, error: normalized.error };

  const defaults = DEFAULT_BESPOKE_VESSELS.find((d) => d.sizeMl === normalized.sizeMl)!;
  const existing = memoryVesselStore.find((v) => v.sizeMl === normalized.sizeMl) ?? defaults;
  const nextLabel = normalized.label ?? existing.label;
  const nextSubtitle = normalized.subtitle ?? existing.subtitle;

  const isSupabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  if (isSupabaseConfigured) {
    try {
      const { createServerSupabaseClient } = await import('./supabase/server.ts');
      const supabase = await createServerSupabaseClient();
      const payload = {
        size_ml: normalized.sizeMl,
        label: nextLabel,
        subtitle: nextSubtitle,
        is_available: normalized.isAvailable,
        price_edp: normalized.priceEdp,
        price_extrait: normalized.priceExtrait,
        updated_at: new Date().toISOString(),
      };
      const { data, error } = await supabase
        .from('bespoke_vessels')
        .upsert(payload, { onConflict: 'size_ml' })
        .select('*')
        .single();
      if (error || !data) {
        return { success: false, error: error?.message || 'Gagal memperbarui bejana.' };
      }
      const mapped = mapRowToVessel(data as RawVesselRow);
      memoryVesselStore = memoryVesselStore.map((v) => (v.sizeMl === mapped.sizeMl ? mapped : v));
      return { success: true, data: mapped };
    } catch (err: unknown) {
      return { success: false, error: err instanceof Error ? err.message : 'Database error' };
    }
  }

  const updated: BespokeVesselConfig = {
    ...existing,
    label: nextLabel,
    subtitle: nextSubtitle,
    isAvailable: normalized.isAvailable,
    priceEdp: normalized.priceEdp,
    priceExtrait: normalized.priceExtrait,
    updatedAt: new Date().toISOString(),
  };
  memoryVesselStore = memoryVesselStore.map((v) => (v.sizeMl === updated.sizeMl ? updated : v));
  return { success: true, data: updated };
}
