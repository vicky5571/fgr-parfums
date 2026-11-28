import type { BespokeVesselId, BespokeVesselSize } from './index.ts';

export interface BespokeVesselConfig {
  id: BespokeVesselId;
  sizeMl: BespokeVesselSize;
  label: string;
  subtitle: string;
  isAvailable: boolean;
  priceEdp: number;
  priceExtrait: number;
  updatedAt?: string;
}

export interface BespokeVesselUpdateInput {
  id: BespokeVesselId;
  sizeMl?: number;
  isAvailable: boolean;
  priceEdp: number;
  priceExtrait: number;
  label?: string;
  subtitle?: string;
}
