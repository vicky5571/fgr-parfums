import type { AppLanguage } from './i18n.ts';

export const HERO_ACT_IDS = [1, 2, 3] as const;
export type HeroActId = (typeof HERO_ACT_IDS)[number];

export interface HeroPyramidRow {
  level: string;
  notes: string;
}

export interface HeroLocaleCopy {
  eyebrow: string;
  title: string;
  spec: string;
  body: string;
  primaryCtaLabel: string;
  secondaryCtaLabel: string;
  pyramidNotes: HeroPyramidRow[];
}

export interface HeroActConfig {
  id: HeroActId;
  locales: Record<AppLanguage, HeroLocaleCopy>;
  primaryCtaHref: string;
  secondaryCtaHref: string;
  updatedAt?: string;
}

export interface HeroActUpdateInput {
  id: HeroActId;
  locales: Record<AppLanguage, HeroLocaleCopy>;
  primaryCtaHref: string;
  secondaryCtaHref: string;
}

export interface HeroSaveResult {
  success: boolean;
  data?: HeroActConfig;
  error?: string;
}

export interface HeroTranslateInput {
  actId: HeroActId;
  from: AppLanguage;
  to: AppLanguage;
  copy: HeroLocaleCopy;
}

export interface HeroTranslateResult {
  success: boolean;
  translated?: HeroLocaleCopy;
  error?: string;
  rateLimited?: boolean;
}
