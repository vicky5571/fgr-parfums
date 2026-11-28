import type { BespokeVesselSize } from './index.ts';

export interface BespokeVesselConfig {
  sizeMl: BespokeVesselSize;
  label: string;
  subtitle: string;
  isAvailable: boolean;
  priceEdp: number;
  priceExtrait: number;
  updatedAt?: string;
}

export interface BespokeVesselUpdateInput {
  sizeMl: BespokeVesselSize;
  isAvailable: boolean;
  priceEdp: number;
  priceExtrait: number;
  label?: string;
  subtitle?: string;
}
