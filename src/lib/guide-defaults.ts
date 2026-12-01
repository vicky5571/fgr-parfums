import type { OlfactoryGuideConfig } from '../types/index.ts';
import { HOME_DICTIONARY } from './i18n/home.ts';

export const DEFAULT_GUIDE_SEED_SLUGS = [
  'memilih-edp-vs-extrait',
  'arsitektur-piramida-wewangian',
  'seni-ritual-aplikasi-parfum',
] as const;

export const DEFAULT_GUIDE_SEED_IDS = [
  'art-konsentrasi-edp-extrait',
  'art-piramida-wewangian',
  'art-ritual-aplikasi',
] as const;

export function buildDefaultOlfactoryGuideConfig(): OlfactoryGuideConfig {
  const en = HOME_DICTIONARY.en.guide;
  const id = HOME_DICTIONARY.id.guide;
  return {
    locales: {
      en: {
        eyebrow: en.eyebrow,
        heading: en.heading,
        body: en.body,
        ctaLabel: en.cta,
      },
      id: {
        eyebrow: id.eyebrow,
        heading: id.heading,
        body: id.body,
        ctaLabel: id.cta,
      },
    },
    ctaHref: '/journal',
    slot1ArticleId: DEFAULT_GUIDE_SEED_IDS[0],
    slot2ArticleId: DEFAULT_GUIDE_SEED_IDS[1],
    slot3ArticleId: DEFAULT_GUIDE_SEED_IDS[2],
  };
}
