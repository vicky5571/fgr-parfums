import type { AppLanguage } from './i18n.ts';

export const OLFACTORY_GUIDE_SLOT_NUMBERS = [1, 2, 3] as const;
export type OlfactoryGuideSlotNumber = (typeof OLFACTORY_GUIDE_SLOT_NUMBERS)[number];

export interface OlfactoryGuideLocaleCopy {
  eyebrow: string;
  heading: string;
  body: string;
  ctaLabel: string;
}

export interface OlfactoryGuideSlotIds {
  slot1ArticleId: string | null;
  slot2ArticleId: string | null;
  slot3ArticleId: string | null;
}

export interface OlfactoryGuideConfig extends OlfactoryGuideSlotIds {
  locales: Record<AppLanguage, OlfactoryGuideLocaleCopy>;
  ctaHref: string;
  updatedAt?: string;
}

export interface OlfactoryGuideUpdateInput extends OlfactoryGuideSlotIds {
  locales: Record<AppLanguage, OlfactoryGuideLocaleCopy>;
  ctaHref: string;
}

export interface OlfactoryGuideSaveResult {
  success: boolean;
  data?: OlfactoryGuideConfig;
  error?: string;
}

export interface OlfactoryGuideTranslateInput {
  from: AppLanguage;
  to: AppLanguage;
  copy: OlfactoryGuideLocaleCopy;
}

export interface OlfactoryGuideTranslateResult {
  success: boolean;
  translated?: OlfactoryGuideLocaleCopy;
  rateLimited?: boolean;
  error?: string;
}

export interface OlfactoryGuideLoadResult {
  config: OlfactoryGuideConfig;
  fromFallback: boolean;
  migrationMissing: boolean;
}
