import type {
  OlfactoryGuideConfig,
  OlfactoryGuideLocaleCopy,
  OlfactoryGuideUpdateInput,
} from '../types/index.ts';
import { sanitizeHeroHref } from './hero-utils.ts';
import { isValidUuid } from './supabase/ids.ts';

export const GUIDE_FIELD_LIMITS = {
  eyebrow: 40,
  heading: 90,
  body: 280,
  ctaLabel: 40,
} as const;

export interface RawOlfactoryGuideRow {
  id?: number | string | null;
  eyebrow_en?: string | null;
  eyebrow_id?: string | null;
  heading_en?: string | null;
  heading_id?: string | null;
  body_en?: string | null;
  body_id?: string | null;
  cta_label_en?: string | null;
  cta_label_id?: string | null;
  cta_href?: string | null;
  slot_1_article_id?: string | null;
  slot_2_article_id?: string | null;
  slot_3_article_id?: string | null;
  updated_at?: string | null;
}

const cleanStr = (val: unknown): string => (typeof val === 'string' ? val.trim() : '');
const cleanOptionalId = (val: unknown): string | null => {
  const trimmed = cleanStr(val);
  return trimmed.length > 0 ? trimmed : null;
};

export function cloneGuideLocaleCopy(copy: OlfactoryGuideLocaleCopy): OlfactoryGuideLocaleCopy {
  return {
    eyebrow: copy.eyebrow,
    heading: copy.heading,
    body: copy.body,
    ctaLabel: copy.ctaLabel,
  };
}

export function cloneGuideConfig(config: OlfactoryGuideConfig): OlfactoryGuideConfig {
  return {
    locales: {
      en: cloneGuideLocaleCopy(config.locales.en),
      id: cloneGuideLocaleCopy(config.locales.id),
    },
    ctaHref: config.ctaHref,
    slot1ArticleId: config.slot1ArticleId,
    slot2ArticleId: config.slot2ArticleId,
    slot3ArticleId: config.slot3ArticleId,
    updatedAt: config.updatedAt,
  };
}

function validateLocaleCopy(
  langTag: string,
  raw: OlfactoryGuideLocaleCopy | undefined
): { valid: true; data: OlfactoryGuideLocaleCopy } | { valid: false; error: string } {
  const eyebrow = cleanStr(raw?.eyebrow);
  const heading = cleanStr(raw?.heading);
  const body = cleanStr(raw?.body);
  const ctaLabel = cleanStr(raw?.ctaLabel);

  if (eyebrow.length > GUIDE_FIELD_LIMITS.eyebrow) {
    return { valid: false, error: `Eyebrow (${langTag}) exceeds ${GUIDE_FIELD_LIMITS.eyebrow} chars.` };
  }
  if (heading.length > GUIDE_FIELD_LIMITS.heading) {
    return { valid: false, error: `Heading (${langTag}) exceeds ${GUIDE_FIELD_LIMITS.heading} chars.` };
  }
  if (body.length > GUIDE_FIELD_LIMITS.body) {
    return { valid: false, error: `Body (${langTag}) exceeds ${GUIDE_FIELD_LIMITS.body} chars.` };
  }
  if (ctaLabel.length > GUIDE_FIELD_LIMITS.ctaLabel) {
    return { valid: false, error: `CTA label (${langTag}) exceeds ${GUIDE_FIELD_LIMITS.ctaLabel} chars.` };
  }
  return { valid: true, data: { eyebrow, heading, body, ctaLabel } };
}

export function normalizeOlfactoryGuideInput(
  input: OlfactoryGuideUpdateInput,
  options?: { requireUuidSlots?: boolean }
): { valid: true; data: OlfactoryGuideConfig } | { valid: false; error: string } {
  const enRes = validateLocaleCopy('EN', input?.locales?.en);
  if (!enRes.valid) return enRes;
  const idRes = validateLocaleCopy('ID', input?.locales?.id);
  if (!idRes.valid) return idRes;

  const hrefCheck = sanitizeHeroHref(input?.ctaHref ?? '');
  if (!hrefCheck.valid) {
    return { valid: false, error: hrefCheck.error || 'Invalid CTA route.' };
  }

  const slot1ArticleId = cleanOptionalId(input?.slot1ArticleId);
  const slot2ArticleId = cleanOptionalId(input?.slot2ArticleId);
  const slot3ArticleId = cleanOptionalId(input?.slot3ArticleId);
  const nonNullSlots = [slot1ArticleId, slot2ArticleId, slot3ArticleId].filter(
    (id): id is string => id !== null
  );

  if (new Set(nonNullSlots).size !== nonNullSlots.length) {
    return { valid: false, error: 'Each curated guide slot must reference a distinct article.' };
  }

  if (options?.requireUuidSlots && nonNullSlots.some((id) => !isValidUuid(id))) {
    return { valid: false, error: 'Selected guide articles must use valid database UUIDs.' };
  }

  return {
    valid: true,
    data: {
      locales: { en: enRes.data, id: idRes.data },
      ctaHref: hrefCheck.value,
      slot1ArticleId,
      slot2ArticleId,
      slot3ArticleId,
    },
  };
}

export function mapDbRowToOlfactoryGuide(row: RawOlfactoryGuideRow): OlfactoryGuideConfig {
  const hrefCheck = sanitizeHeroHref(row.cta_href ?? '');
  return {
    locales: {
      en: {
        eyebrow: cleanStr(row.eyebrow_en),
        heading: cleanStr(row.heading_en),
        body: cleanStr(row.body_en),
        ctaLabel: cleanStr(row.cta_label_en),
      },
      id: {
        eyebrow: cleanStr(row.eyebrow_id),
        heading: cleanStr(row.heading_id),
        body: cleanStr(row.body_id),
        ctaLabel: cleanStr(row.cta_label_id),
      },
    },
    ctaHref: hrefCheck.valid ? hrefCheck.value : '/journal',
    slot1ArticleId: cleanOptionalId(row.slot_1_article_id),
    slot2ArticleId: cleanOptionalId(row.slot_2_article_id),
    slot3ArticleId: cleanOptionalId(row.slot_3_article_id),
    updatedAt: row.updated_at ?? undefined,
  };
}
