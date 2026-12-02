/**
 * Single Source of Truth (SSOT) — Core Domain Types for FGR Parfums
 * All entity interfaces, data models, and schemas MUST be imported from here.
 * Aligned with ADR-0001 (Fully Normalized Relational Schema).
 */

import type { NoteCategoryCode } from './note-categories.ts';

export const AVAILABILITY_STATUSES = ['IN_STOCK', 'OUT_OF_STOCK', 'PRE_ORDER'] as const;
export type AvailabilityStatus = (typeof AVAILABILITY_STATUSES)[number];

export const GENDERS = ['UNISEX', 'MEN', 'WOMEN'] as const;
export type Gender = (typeof GENDERS)[number];

// Backward-compatibility aliases during transition (ADR-0024)
export const GENDER_CATEGORIES = GENDERS;
export type GenderCategory = Gender;

export const NOTE_TYPES = ['TOP', 'MIDDLE', 'BASE'] as const;
export type NoteType = (typeof NOTE_TYPES)[number];

export interface FragranceNote {
  id: string;
  name: string;
  description?: string;
  olfactoryFamily?: string;
  noteCategory?: NoteCategoryCode;
  bespokeSurcharge?: number;
  liquidColor?: string | null;
  isBespokeActive?: boolean;
  createdAt?: string;
  productCount?: number;
}

export interface ProductNoteItem {
  productId: string;
  noteId: string;
  noteType: NoteType;
  note?: FragranceNote;
}

export interface FragrancePyramid {
  top: string[];
  middle: string[];
  base: string[];
}

export type NoteLayer = 'top' | 'middle' | 'base';

export interface NoteStory {
  note: string;
  layer: NoteLayer;
  /** Optional product-specific label shown in UI (e.g. "Dark Tuberose"); omitted/empty falls back to `note`. */
  displayName?: string;
  tagline: string;
  paragraph: string;
}

export interface ProductImage {
  id: string;
  productId: string;
  imageUrl: string;
  altText?: string;
  displayOrder: number;
  isPrimary: boolean;
  createdAt?: string;
}

export interface ProductVariant {
  id: string;
  productId: string;
  name: string;        // e.g. "30ml", "50ml", "Discovery Set"
  sizeMl?: number;     // e.g. 30, 50 (null for sets)
  price: number;       // in IDR (Rupiah)
  status: AvailabilityStatus;
  sku?: string;
  displayOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  gender: Gender;
  tagline?: string;
  description: string;
  category?: Gender; // Transition alias (ADR-0024)
  longevity?: string;
  sillage?: string;
  isFeatured: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  // Normalized relations
  variants?: ProductVariant[];
  images?: ProductImage[];
  notes?: FragrancePyramid;
  noteStories?: NoteStory[];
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
  isPreOrder?: boolean;
}

export type JournalCategory = 'PROVENANCE' | 'OLFACTIVE_GUIDE' | 'RITUAL' | 'CRAFT';

export interface JournalArticle {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  excerpt: string;
  content: string[];
  coverImage: string;
  category: JournalCategory;
  author: string;
  readingTime: string;
  publishedAt: string;
  isPublished?: boolean;
  relatedProductSlugs?: string[];
}

export interface JournalArticleRow {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  excerpt: string;
  content: string;
  cover_image: string;
  category: JournalCategory;
  author: string;
  reading_time: string;
  published_at: string;
  is_published: boolean;
  related_product_slugs: string[] | null;
  created_at: string;
  updated_at: string;
}

export interface BespokeInquiryPayload {
  customerName?: string;
  preferredAccords?: string[];
  occasion?: string;
  notes?: string;
}

export interface CartItem {
  productId: string;
  productSlug: string;
  productName: string;
  variantId: string;
  variantName: string;
  sizeMl?: number;
  unitPrice: number;
  quantity: number;
  imageUrl?: string;
  isPreOrder?: boolean;
}

export interface MultiItemWhatsAppOrderPayload {
  items: CartItem[];
  customerName?: string;
  shippingAddress?: string;
  notes?: string;
}

// Bespoke Perfumery Domain Models
export type BespokeVesselId = 1 | 2;
export type BespokeVesselSize = number;
export type BespokeConcentration = 'EAU_DE_PARFUM' | 'EXTRAIT_DE_PARFUM';
export type BespokeAccordProfile = 'FRESH_FORWARD' | 'BALANCED_HARMONY' | 'DEEP_RESINOUS';
export type BespokePackaging = 'RIGID_COFFRET' | 'MAHOGANY_WOOD';

export interface BespokeRatios {
  top: number;
  heart: number;
  base: number;
}

export interface BespokeFormula {
  vesselId?: BespokeVesselId;
  vesselSize: BespokeVesselSize;
  concentration: BespokeConcentration;
  topNotes: string[];
  heartNotes: string[];
  baseNotes: string[];
  accordProfile: BespokeAccordProfile;
  ratios: BespokeRatios;
  boxPackaging: BespokePackaging;
}

export interface BespokePriceBreakdown {
  basePrice: number;
  concentrationSurcharge: number;
  preciousNotesSurcharges: Array<{ noteName: string; surcharge: number }>;
  packagingSurcharge: number;
  totalPrice: number;
}

export type { RecipientDetails, RecipientValidationErrors, RecipientValidationResult } from './checkout.ts';
export type { BespokeVesselConfig, BespokeVesselUpdateInput } from './bespoke-vessels.ts';
export { NOTE_CATEGORY_CODES, DEFAULT_NOTE_CATEGORIES } from './note-categories.ts';
export type { NoteCategoryCode, NoteCategory } from './note-categories.ts';
export { SUPPORTED_LANGUAGES, DEFAULT_LANGUAGE, LANGUAGE_STORAGE_KEY } from './i18n.ts';
export type { AppLanguage } from './i18n.ts';
export { USER_ROLES } from './users.ts';
export type { UserRole, UserProfile, CreateUserInput, UpdateUserInput, UserMutationResult, AuthenticatedActor, ChangePasswordInput, ChangePasswordResult, LoginActionResult, PasswordResetRequestResult, CompletePasswordResetInput, CompletePasswordResetResult } from './users.ts';
export { HERO_ACT_IDS } from './hero.ts';
export type { HeroActId, HeroPyramidRow, HeroLocaleCopy, HeroActConfig, HeroActUpdateInput, HeroSaveResult, HeroTranslateInput, HeroTranslateResult } from './hero.ts';
export { HIGHLIGHT_SLOT_IDS } from './highlight.ts';
export type { HighlightSlotId, HighlightLocaleCopy, HighlightSlotConfig, HighlightSlotUpdateInput, HighlightSaveResult, HighlightTranslateInput, HighlightTranslateResult, ProductHighlightStory } from './highlight.ts';
export { OLFACTORY_GUIDE_SLOT_NUMBERS } from './guide.ts';
export type { OlfactoryGuideSlotNumber, OlfactoryGuideLocaleCopy, OlfactoryGuideSlotIds, OlfactoryGuideConfig, OlfactoryGuideUpdateInput, OlfactoryGuideSaveResult, OlfactoryGuideTranslateInput, OlfactoryGuideTranslateResult, OlfactoryGuideLoadResult } from './guide.ts';
export type { EditorialTeaserSectionSide, EditorialTeaserJournalLocaleCopy, EditorialTeaserBespokeLocaleCopy, EditorialTeasersLocaleCopy, EditorialTeasersConfig, EditorialTeasersUpdateInput, EditorialTeasersSaveResult, EditorialTeasersTranslateInput, EditorialTeasersTranslateResult, EditorialTeasersLoadResult } from './teasers.ts';
export type { WhatsAppConfig, StoreCheckoutSettings, StoreCheckoutSettingsUpdateInput, StoreCheckoutSettingsLoadResult, StoreCheckoutSettingsSaveResult } from './store-settings.ts';
export type { CustomerShippingDefaults, UpdateOwnProfileInput, UpdateOwnProfileResult, SavedBespokeFormulaRecord, SaveBespokeFormulaInput, SavedBespokeFormulaMutationResult, CustomerFormulasLoadResult, SavedFormulaHealthStatus, SavedFormulaHealthResult, SignUpInput, SignUpResult } from './account.ts';
