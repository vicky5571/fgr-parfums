import type { AppLanguage } from './i18n.ts';

export const HIGHLIGHT_SLOT_IDS = [1, 2, 3, 4] as const;
export type HighlightSlotId = (typeof HIGHLIGHT_SLOT_IDS)[number];

export interface HighlightLocaleCopy {
  chapterBadge: string;
  tagline: string;
  storyProse: string;
}

export interface HighlightSlotConfig {
  id: HighlightSlotId;
  productId: string | null;
  journalId: string | null;
  isEnabled: boolean;
  locales: Record<AppLanguage, HighlightLocaleCopy>;
  updatedAt?: string;
}

export interface HighlightSlotUpdateInput {
  id: HighlightSlotId;
  productId: string | null;
  journalId: string | null;
  isEnabled: boolean;
  locales: Record<AppLanguage, HighlightLocaleCopy>;
}

export interface HighlightSaveResult {
  success: boolean;
  data?: HighlightSlotConfig;
  error?: string;
}

export interface HighlightTranslateInput {
  slotId: HighlightSlotId;
  from: AppLanguage;
  to: AppLanguage;
  copy: HighlightLocaleCopy;
}

export interface HighlightTranslateResult {
  success: boolean;
  translated?: HighlightLocaleCopy;
  error?: string;
  rateLimited?: boolean;
}

export interface ProductHighlightStory {
  id: string;
  slotId?: HighlightSlotId;
  slug: string;
  chapterNumber: string;
  chapterBadge: string;
  name: string;
  tagline: string;
  storyProse: string;
  accords: string;
  priceFormatted: string;
  volumeLabel: string;
  heroImage: string;
  thumbnailImage: string;
  ambientBg: string;
  ambientAccent: string;
  journalSlug?: string;
  locales?: Record<AppLanguage, HighlightLocaleCopy>;
}
