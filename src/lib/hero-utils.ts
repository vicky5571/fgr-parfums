import type {
  AppLanguage,
  HeroActConfig,
  HeroActId,
  HeroLocaleCopy,
} from '../types/index.ts';
import { HOME_DICTIONARY } from './i18n/home.ts';

export const HERO_FIELD_LIMITS = {
  eyebrow: 40,
  title: 65,
  spec: 45,
  body: 800,
  ctaLabel: 32,
  pyramidLevel: 16,
  pyramidNotes: 48,
  href: 120,
  pyramidRowCount: 3,
} as const;

export function cloneLocaleCopy(copy: HeroLocaleCopy): HeroLocaleCopy {
  return {
    eyebrow: copy.eyebrow,
    title: copy.title,
    spec: copy.spec,
    body: copy.body,
    primaryCtaLabel: copy.primaryCtaLabel,
    secondaryCtaLabel: copy.secondaryCtaLabel,
    pyramidNotes: (copy.pyramidNotes || []).map((row) => ({
      level: row.level,
      notes: row.notes,
    })),
  };
}

export function cloneHeroAct(act: HeroActConfig): HeroActConfig {
  return {
    id: act.id,
    locales: {
      en: cloneLocaleCopy(act.locales.en),
      id: cloneLocaleCopy(act.locales.id),
    },
    primaryCtaHref: act.primaryCtaHref,
    secondaryCtaHref: act.secondaryCtaHref,
    updatedAt: act.updatedAt,
  };
}

function buildLocaleSeed(actId: HeroActId, lang: AppLanguage): HeroLocaleCopy {
  const h = HOME_DICTIONARY[lang].hero;
  if (actId === 1) {
    return { eyebrow: '', title: h.act1Title, spec: '', body: h.act1Body, primaryCtaLabel: h.exploreCollectionCta, secondaryCtaLabel: '', pyramidNotes: [] };
  }
  if (actId === 2) {
    return { eyebrow: h.act2Eyebrow, title: h.act2Title, spec: h.act2Spec, body: h.act2Body, primaryCtaLabel: h.exploreCollectionCta, secondaryCtaLabel: '', pyramidNotes: [] };
  }
  return {
    eyebrow: '',
    title: h.act3Title,
    spec: '',
    body: '',
    primaryCtaLabel: h.exploreCollectionCta,
    secondaryCtaLabel: h.followJourneyCta,
    pyramidNotes: h.pyramidNotes.map((row) => ({ ...row })),
  };
}

export function buildDefaultHeroActs(): HeroActConfig[] {
  return ([1, 2, 3] as const).map((id) => ({
    id,
    locales: { en: buildLocaleSeed(id, 'en'), id: buildLocaleSeed(id, 'id') },
    primaryCtaHref: '/catalog',
    secondaryCtaHref: id === 3 ? '/journal' : '',
  }));
}

export function sanitizeHeroHref(rawHref: string): { valid: boolean; value: string; error?: string } {
  const trimmed = typeof rawHref === 'string' ? rawHref.trim() : '';
  if (!trimmed) return { valid: false, value: '', error: 'CTA route path is required.' };
  if (trimmed.length > HERO_FIELD_LIMITS.href) {
    return { valid: false, value: '', error: `CTA route must be <= ${HERO_FIELD_LIMITS.href} chars.` };
  }
  if (!/^\/(?!\/)/.test(trimmed) || /[\s\u0000-\u001F]/.test(trimmed)) {
    return { valid: false, value: '', error: 'CTA route must start cleanly with "/" without spaces.' };
  }
  return { valid: true, value: trimmed };
}

export function resolveHeroActCopy(
  acts: ReadonlyArray<HeroActConfig> | undefined,
  actId: HeroActId,
  language: AppLanguage
): HeroLocaleCopy & { primaryCtaHref: string; secondaryCtaHref: string } {
  const matched = acts?.find((a) => a.id === actId) ?? buildDefaultHeroActs().find((a) => a.id === actId)!;
  return {
    ...matched.locales[language],
    primaryCtaHref: matched.primaryCtaHref,
    secondaryCtaHref: matched.secondaryCtaHref,
  };
}

export function parseHeroActParam(raw?: string | string[]): HeroActId {
  const first = Array.isArray(raw) ? raw[0] : raw;
  const parsed = Number(first);
  if (parsed === 1 || parsed === 2 || parsed === 3) {
    return parsed;
  }
  return 1;
}

export const HERO_CROSSFADE_LEAD_SECONDS = 0.9;
export const HERO_SELF_LOOP_LEAD_SECONDS = 0.12;
export const HERO_MIN_READY_STATE = 3; // HTMLMediaElement.HAVE_FUTURE_DATA

export type HeroClipAdvanceDecision = 'none' | 'crossfade' | 'self-loop';

export function canCrossfadeToVideo(standbyReadyState: number | undefined): boolean {
  return typeof standbyReadyState === 'number' && standbyReadyState >= HERO_MIN_READY_STATE;
}

export function resolveHeroClipAdvance(params: {
  isPlaying: boolean;
  isTransitioning: boolean;
  isActive: boolean;
  ended: boolean;
  currentTime: number;
  duration: number;
  standbyReadyState: number | undefined;
}): HeroClipAdvanceDecision {
  const { isPlaying, isTransitioning, isActive, ended, currentTime, duration, standbyReadyState } = params;
  if (!isPlaying || isTransitioning || !isActive) return 'none';
  if (!Number.isFinite(duration) || duration <= 2) return 'none';

  const remaining = Math.max(0, duration - currentTime);
  if (
    canCrossfadeToVideo(standbyReadyState) &&
    (ended || (currentTime > 1 && remaining <= HERO_CROSSFADE_LEAD_SECONDS))
  ) {
    return 'crossfade';
  }

  if (ended || (currentTime > 1 && remaining <= HERO_SELF_LOOP_LEAD_SECONDS)) {
    return 'self-loop';
  }

  return 'none';
}
