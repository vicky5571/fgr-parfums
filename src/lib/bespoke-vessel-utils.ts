import type {
  BespokeVesselConfig,
  BespokeVesselSize,
  BespokeVesselUpdateInput,
} from '../types/index.ts';

export const DEFAULT_BESPOKE_VESSELS: BespokeVesselConfig[] = [
  {
    sizeMl: 30,
    label: '30ml',
    subtitle: 'Travel Flacon',
    isAvailable: true,
    priceEdp: 219000,
    priceExtrait: 249000,
  },
  {
    sizeMl: 50,
    label: '50ml',
    subtitle: 'Standard Atelier',
    isAvailable: true,
    priceEdp: 319000,
    priceExtrait: 369000,
  },
];

export function cloneDefaultVessels(): BespokeVesselConfig[] {
  return DEFAULT_BESPOKE_VESSELS.map((v) => ({ ...v }));
}

export function normalizeVesselInput(input: BespokeVesselUpdateInput):
  | { valid: true; sizeMl: BespokeVesselSize; isAvailable: boolean; priceEdp: number; priceExtrait: number }
  | { valid: false; error: string } {
  if (input.sizeMl !== 30 && input.sizeMl !== 50) {
    return { valid: false, error: 'Ukuran bejana harus 30ml atau 50ml.' };
  }
  const priceEdp = Number(input.priceEdp);
  const priceExtrait = Number(input.priceExtrait);
  if (!Number.isFinite(priceEdp) || priceEdp < 0 || !Number.isFinite(priceExtrait) || priceExtrait < 0) {
    return { valid: false, error: 'Harga bejana tidak boleh negatif atau tidak valid.' };
  }
  return {
    valid: true,
    sizeMl: input.sizeMl,
    isAvailable: Boolean(input.isAvailable),
    priceEdp: Math.round(priceEdp),
    priceExtrait: Math.round(priceExtrait),
  };
}

export function resolveInitialVesselSize(vessels: BespokeVesselConfig[]): BespokeVesselSize {
  const v50 = vessels.find((v) => v.sizeMl === 50 && v.isAvailable);
  if (v50) return 50;
  const v30 = vessels.find((v) => v.sizeMl === 30 && v.isAvailable);
  if (v30) return 30;
  return 50;
}

export function hasAvailableVessel(vessels: BespokeVesselConfig[]): boolean {
  return vessels.some((v) => v.isAvailable);
}
