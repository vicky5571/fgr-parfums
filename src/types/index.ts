/**
 * Single Source of Truth (SSOT) — Core Domain Types for FRG Parfume
 * All entity interfaces, data models, and schemas MUST be imported from here.
 */

export const AVAILABILITY_STATUSES = ['IN_STOCK', 'OUT_OF_STOCK', 'PRE_ORDER'] as const;
export type AvailabilityStatus = (typeof AVAILABILITY_STATUSES)[number];

export const GENDER_CATEGORIES = ['UNISEX', 'MEN', 'WOMEN'] as const;
export type GenderCategory = (typeof GENDER_CATEGORIES)[number];

export interface FragranceNotes {
  top: string[];
  middle: string[];
  base: string[];
}

export interface FragranceCharacteristics {
  longevity?: string; // e.g. "6-8 Hours"
  sillage?: string;   // e.g. "Moderate to Heavy"
  occasion?: string[]; // e.g. ["Daily", "Evening", "Formal"]
}

export interface ProductVariant {
  id: string;
  productId: string;
  name: string;       // e.g. "30ml", "50ml", "Discovery Set"
  sizeMl?: number;    // e.g. 30, 50
  price: number;      // in IDR (Rupiah)
  status: AvailabilityStatus;
  sku?: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  tagline?: string;
  description: string;
  category: GenderCategory;
  notes: FragranceNotes;
  characteristics?: FragranceCharacteristics;
  images: string[];
  variants: ProductVariant[];
  isFeatured: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WhatsAppOrderPayload {
  productName: string;
  variantName: string;
  qty: number;
  unitPrice: number;
  totalPrice: number;
  customerName?: string;
  shippingAddress?: string;
  notes?: string;
}

export interface WhatsAppConfig {
  phoneNumber: string; // International format e.g. "6281234567890"
  storeName: string;
}
