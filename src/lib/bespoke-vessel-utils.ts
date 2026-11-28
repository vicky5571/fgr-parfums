import type {
  BespokeVesselConfig,
  BespokeVesselId,
  BespokeVesselSize,
  BespokeVesselUpdateInput,
} from '../types/index.ts';

export const MIN_VESSEL_SIZE_ML = 5;
export const MAX_VESSEL_SIZE_ML = 500;

export const DEFAULT_BESPOKE_VESSELS: BespokeVesselConfig[] = [
  {
    id: 1,
    sizeMl: 30,
    label: '30ml',
    subtitle: 'Travel Flacon',
    isAvailable: true,
    priceEdp: 219000,
    priceExtrait: 249000,
  },
  {
    id: 2,
    sizeMl: 50,
    label: '50ml',
    subtitle: 'Standard Atelier',
    isAvailable: true,
    priceEdp: 319000,
    priceExtrait: 369000,
  },
];

export function formatVesselDisplayName(
  vessel: Pick<BespokeVesselConfig, 'label' | 'subtitle'>
): string {
  return `${vessel.label.trim()} ${vessel.subtitle.trim()}`.trim();
}

export function cloneDefaultVessels(): BespokeVesselConfig[] {
  return DEFAULT_BESPOKE_VESSELS.map((v) => ({ ...v }));
}

export function normalizeVesselInput(input: BespokeVesselUpdateInput):
  | {
      valid: true;
      id: BespokeVesselId;
      sizeMl?: BespokeVesselSize;
      isAvailable: boolean;
      priceEdp: number;
      priceExtrait: number;
      label?: string;
      subtitle?: string;
    }
  | { valid: false; error: string } {
  if (input.id !== 1 && input.id !== 2) {
    return { valid: false, error: 'Slot bejana tidak valid (harus 1 atau 2).' };
  }
  const priceEdp = Number(input.priceEdp);
  const priceExtrait = Number(input.priceExtrait);
  if (!Number.isFinite(priceEdp) || priceEdp < 0 || !Number.isFinite(priceExtrait) || priceExtrait < 0) {
    return { valid: false, error: 'Harga bejana tidak boleh negatif atau tidak valid.' };
  }

  let sizeMl: BespokeVesselSize | undefined;
  if (input.sizeMl !== undefined) {
    const rawSize = Number(input.sizeMl);
    if (!Number.isInteger(rawSize) || rawSize < MIN_VESSEL_SIZE_ML || rawSize > MAX_VESSEL_SIZE_ML) {
      return {
        valid: false,
        error: `Ukuran botol harus bilangan bulat antara ${MIN_VESSEL_SIZE_ML} ml hingga ${MAX_VESSEL_SIZE_ML} ml.`,
      };
    }
    sizeMl = rawSize;
  }

  let label: string | undefined;
  if (input.label !== undefined) {
    label = input.label.trim();
    if (label.length === 0 || label.length > 30) {
      return { valid: false, error: 'Label ukuran bejana wajib diisi (maks. 30 karakter).' };
    }
  } else if (sizeMl !== undefined) {
    label = `${sizeMl}ml`;
  }

  let subtitle: string | undefined;
  if (input.subtitle !== undefined) {
    subtitle = input.subtitle.trim();
    if (subtitle.length === 0 || subtitle.length > 60) {
      return { valid: false, error: 'Nama / subjudul bejana wajib diisi (maks. 60 karakter).' };
    }
  }

  return {
    valid: true,
    id: input.id,
    ...(sizeMl !== undefined ? { sizeMl } : {}),
    isAvailable: Boolean(input.isAvailable),
    priceEdp: Math.round(priceEdp),
    priceExtrait: Math.round(priceExtrait),
    ...(label !== undefined ? { label } : {}),
    ...(subtitle !== undefined ? { subtitle } : {}),
  };
}

export function resolveInitialVessel(vessels: BespokeVesselConfig[]): BespokeVesselConfig {
  const slot2Ready = vessels.find((v) => v.id === 2 && v.isAvailable);
  if (slot2Ready) return slot2Ready;
  const slot1Ready = vessels.find((v) => v.id === 1 && v.isAvailable);
  if (slot1Ready) return slot1Ready;
  return vessels.find((v) => v.id === 2) ?? vessels[0] ?? DEFAULT_BESPOKE_VESSELS[1];
}

export function resolveInitialVesselSize(vessels: BespokeVesselConfig[]): BespokeVesselSize {
  return resolveInitialVessel(vessels).sizeMl;
}

export function hasAvailableVessel(vessels: BespokeVesselConfig[]): boolean {
  return vessels.some((v) => v.isAvailable);
}
