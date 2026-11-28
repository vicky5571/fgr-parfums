import type {
  BespokeVesselConfig,
  BespokeVesselId,
  BespokeVesselUpdateInput,
} from '../types/index.ts';
import {
  DEFAULT_BESPOKE_VESSELS,
  MAX_VESSEL_SIZE_ML,
  MIN_VESSEL_SIZE_ML,
  cloneDefaultVessels,
  formatVesselDisplayName,
  hasAvailableVessel,
  normalizeVesselInput,
  resolveInitialVessel,
  resolveInitialVesselSize,
} from './bespoke-vessel-utils.ts';

export {
  DEFAULT_BESPOKE_VESSELS,
  MAX_VESSEL_SIZE_ML,
  MIN_VESSEL_SIZE_ML,
  formatVesselDisplayName,
  hasAvailableVessel,
  normalizeVesselInput,
  resolveInitialVessel,
  resolveInitialVesselSize,
};

interface RawVesselRow {
  id?: number;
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
  const id: BespokeVesselId = row.id === 1 || (row.id == null && row.size_ml === 30) ? 1 : 2;
  const fallback = DEFAULT_BESPOKE_VESSELS.find((d) => d.id === id) ?? DEFAULT_BESPOKE_VESSELS[1];
  const sizeMl =
    Number.isInteger(row.size_ml) && row.size_ml >= MIN_VESSEL_SIZE_ML && row.size_ml <= MAX_VESSEL_SIZE_ML
      ? row.size_ml
      : fallback.sizeMl;
  return {
    id,
    sizeMl,
    label: row.label || `${sizeMl}ml`,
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
        .order('id', { ascending: true });
      if (!error && data && data.length > 0) {
        return (data as RawVesselRow[]).map(mapRowToVessel).sort((a, b) => a.id - b.id);
      }
    } catch {
      // Fall through to memory fallback
    }
  }
  return memoryVesselStore.map((v) => ({ ...v })).sort((a, b) => a.id - b.id);
}

function resolveNextVesselFields(
  rows: BespokeVesselConfig[],
  normalized: Extract<ReturnType<typeof normalizeVesselInput>, { valid: true }>
): { ok: true; sizeMl: number; label: string; subtitle: string; existing: BespokeVesselConfig } | { ok: false; error: string } {
  const defaults = DEFAULT_BESPOKE_VESSELS.find((d) => d.id === normalized.id)!;
  const existing = rows.find((v) => v.id === normalized.id) ?? defaults;
  const sizeMl = normalized.sizeMl ?? existing.sizeMl;

  if (rows.some((v) => v.id !== normalized.id && v.sizeMl === sizeMl)) {
    return { ok: false, error: `Ukuran botol ${sizeMl}ml sudah digunakan oleh bejana lain.` };
  }

  return {
    ok: true,
    sizeMl,
    label: normalized.label ?? (normalized.sizeMl !== undefined ? `${sizeMl}ml` : existing.label),
    subtitle: normalized.subtitle ?? existing.subtitle,
    existing,
  };
}

export async function updateBespokeVesselInDatabase(
  input: BespokeVesselUpdateInput
): Promise<{ success: boolean; data?: BespokeVesselConfig; error?: string }> {
  const normalized = normalizeVesselInput(input);
  if (!normalized.valid) return { success: false, error: normalized.error };

  const isSupabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  if (isSupabaseConfigured) {
    try {
      const { createServerSupabaseClient } = await import('./supabase/server.ts');
      const supabase = await createServerSupabaseClient();
      const { data: currentData } = await supabase
        .from('bespoke_vessels')
        .select('*')
        .order('id', { ascending: true });
      const liveRows = (currentData as RawVesselRow[] | null)?.map(mapRowToVessel) ?? memoryVesselStore;
      const resolved = resolveNextVesselFields(liveRows, normalized);
      if (!resolved.ok) return { success: false, error: resolved.error };

      const { data, error } = await supabase
        .from('bespoke_vessels')
        .upsert(
          {
            id: normalized.id,
            size_ml: resolved.sizeMl,
            label: resolved.label,
            subtitle: resolved.subtitle,
            is_available: normalized.isAvailable,
            price_edp: normalized.priceEdp,
            price_extrait: normalized.priceExtrait,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'id' }
        )
        .select('*')
        .single();
      if (error || !data) {
        if (error?.code === '23505') {
          return { success: false, error: `Ukuran botol ${resolved.sizeMl}ml sudah digunakan oleh bejana lain.` };
        }
        return { success: false, error: error?.message || 'Gagal memperbarui bejana.' };
      }
      const mapped = mapRowToVessel(data as RawVesselRow);
      memoryVesselStore = memoryVesselStore.map((v) => (v.id === mapped.id ? mapped : v));
      return { success: true, data: mapped };
    } catch (err: unknown) {
      return { success: false, error: err instanceof Error ? err.message : 'Database error' };
    }
  }

  const resolved = resolveNextVesselFields(memoryVesselStore, normalized);
  if (!resolved.ok) return { success: false, error: resolved.error };

  const updated: BespokeVesselConfig = {
    ...resolved.existing,
    sizeMl: resolved.sizeMl,
    label: resolved.label,
    subtitle: resolved.subtitle,
    isAvailable: normalized.isAvailable,
    priceEdp: normalized.priceEdp,
    priceExtrait: normalized.priceExtrait,
    updatedAt: new Date().toISOString(),
  };
  memoryVesselStore = memoryVesselStore.map((v) => (v.id === updated.id ? updated : v));
  return { success: true, data: updated };
}
