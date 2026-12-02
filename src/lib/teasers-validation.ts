import type {
  EditorialTeaserBespokeLocaleCopy,
  EditorialTeaserJournalLocaleCopy,
  EditorialTeasersConfig,
  EditorialTeasersLocaleCopy,
  EditorialTeasersUpdateInput,
} from '../types/index.ts';
import { sanitizeHeroHref } from './hero-utils.ts';
import { isValidUuid } from './supabase/ids.ts';

export const TEASER_FIELD_LIMITS = {
  eyebrow: 40,
  title: 90,
  body: 280,
  ctaLabel: 40,
} as const;

export interface RawEditorialTeasersRow {
  id?: number | string | null;
  featured_article_id?: string | null;
  journal_eyebrow_en?: string | null;
  journal_eyebrow_id?: string | null;
  journal_fallback_title_en?: string | null;
  journal_fallback_title_id?: string | null;
  journal_fallback_excerpt_en?: string | null;
  journal_fallback_excerpt_id?: string | null;
  journal_cta_label_en?: string | null;
  journal_cta_label_id?: string | null;
  journal_cta_href?: string | null;
  bespoke_eyebrow_en?: string | null;
  bespoke_eyebrow_id?: string | null;
  bespoke_title_en?: string | null;
  bespoke_title_id?: string | null;
  bespoke_body_en?: string | null;
  bespoke_body_id?: string | null;
  bespoke_cta_label_en?: string | null;
  bespoke_cta_label_id?: string | null;
  bespoke_cta_href?: string | null;
  updated_at?: string | null;
}

const cleanStr = (val: unknown): string => (typeof val === 'string' ? val.trim() : '');
const cleanOptionalId = (val: unknown): string | null => {
  const trimmed = cleanStr(val);
  return trimmed.length > 0 ? trimmed : null;
};

export function cloneTeasersLocaleCopy(copy: EditorialTeasersLocaleCopy): EditorialTeasersLocaleCopy {
  return {
    journal: { ...copy.journal },
    bespoke: { ...copy.bespoke },
  };
}

export function cloneTeasersConfig(config: EditorialTeasersConfig): EditorialTeasersConfig {
  return {
    featuredArticleId: config.featuredArticleId,
    journalCtaHref: config.journalCtaHref,
    bespokeCtaHref: config.bespokeCtaHref,
    locales: {
      en: cloneTeasersLocaleCopy(config.locales.en),
      id: cloneTeasersLocaleCopy(config.locales.id),
    },
    updatedAt: config.updatedAt,
  };
}

function validateJournalCopy(
  langTag: string,
  raw: EditorialTeaserJournalLocaleCopy | undefined
): { valid: true; data: EditorialTeaserJournalLocaleCopy } | { valid: false; error: string } {
  const eyebrow = cleanStr(raw?.eyebrow);
  const fallbackTitle = cleanStr(raw?.fallbackTitle);
  const fallbackExcerpt = cleanStr(raw?.fallbackExcerpt);
  const ctaLabel = cleanStr(raw?.ctaLabel);
  if (eyebrow.length > TEASER_FIELD_LIMITS.eyebrow) return { valid: false, error: `Journal eyebrow (${langTag}) exceeds ${TEASER_FIELD_LIMITS.eyebrow} chars.` };
  if (fallbackTitle.length > TEASER_FIELD_LIMITS.title) return { valid: false, error: `Fallback title (${langTag}) exceeds ${TEASER_FIELD_LIMITS.title} chars.` };
  if (fallbackExcerpt.length > TEASER_FIELD_LIMITS.body) return { valid: false, error: `Fallback excerpt (${langTag}) exceeds ${TEASER_FIELD_LIMITS.body} chars.` };
  if (ctaLabel.length > TEASER_FIELD_LIMITS.ctaLabel) return { valid: false, error: `Journal CTA label (${langTag}) exceeds ${TEASER_FIELD_LIMITS.ctaLabel} chars.` };
  return { valid: true, data: { eyebrow, fallbackTitle, fallbackExcerpt, ctaLabel } };
}

function validateBespokeCopy(
  langTag: string,
  raw: EditorialTeaserBespokeLocaleCopy | undefined
): { valid: true; data: EditorialTeaserBespokeLocaleCopy } | { valid: false; error: string } {
  const eyebrow = cleanStr(raw?.eyebrow);
  const title = cleanStr(raw?.title);
  const body = cleanStr(raw?.body);
  const ctaLabel = cleanStr(raw?.ctaLabel);
  if (eyebrow.length > TEASER_FIELD_LIMITS.eyebrow) return { valid: false, error: `Bespoke eyebrow (${langTag}) exceeds ${TEASER_FIELD_LIMITS.eyebrow} chars.` };
  if (title.length > TEASER_FIELD_LIMITS.title) return { valid: false, error: `Bespoke title (${langTag}) exceeds ${TEASER_FIELD_LIMITS.title} chars.` };
  if (body.length > TEASER_FIELD_LIMITS.body) return { valid: false, error: `Bespoke description (${langTag}) exceeds ${TEASER_FIELD_LIMITS.body} chars.` };
  if (ctaLabel.length > TEASER_FIELD_LIMITS.ctaLabel) return { valid: false, error: `Bespoke CTA label (${langTag}) exceeds ${TEASER_FIELD_LIMITS.ctaLabel} chars.` };
  return { valid: true, data: { eyebrow, title, body, ctaLabel } };
}

function validateLocaleBlock(
  langTag: string,
  raw: EditorialTeasersLocaleCopy | undefined
): { valid: true; data: EditorialTeasersLocaleCopy } | { valid: false; error: string } {
  const jRes = validateJournalCopy(langTag, raw?.journal);
  if (!jRes.valid) return jRes;
  const bRes = validateBespokeCopy(langTag, raw?.bespoke);
  if (!bRes.valid) return bRes;
  return { valid: true, data: { journal: jRes.data, bespoke: bRes.data } };
}

export function normalizeEditorialTeasersInput(
  input: EditorialTeasersUpdateInput,
  options?: { requireUuid?: boolean }
): { valid: true; data: EditorialTeasersConfig } | { valid: false; error: string } {
  const enRes = validateLocaleBlock('EN', input?.locales?.en);
  if (!enRes.valid) return enRes;
  const idRes = validateLocaleBlock('ID', input?.locales?.id);
  if (!idRes.valid) return idRes;

  const journalHref = sanitizeHeroHref(cleanStr(input?.journalCtaHref));
  if (!journalHref.valid) {
    return { valid: false, error: `Journal CTA route: ${journalHref.error}` };
  }
  const bespokeHref = sanitizeHeroHref(cleanStr(input?.bespokeCtaHref));
  if (!bespokeHref.valid) {
    return { valid: false, error: `Bespoke CTA route: ${bespokeHref.error}` };
  }

  const featuredArticleId = cleanOptionalId(input?.featuredArticleId);
  if (featuredArticleId && options?.requireUuid && !isValidUuid(featuredArticleId)) {
    return { valid: false, error: 'Pinned article ID must be a valid UUID.' };
  }

  return {
    valid: true,
    data: {
      featuredArticleId,
      journalCtaHref: journalHref.value,
      bespokeCtaHref: bespokeHref.value,
      locales: { en: enRes.data, id: idRes.data },
    },
  };
}

export function mapDbRowToEditorialTeasers(row: RawEditorialTeasersRow): EditorialTeasersConfig {
  const jHref = sanitizeHeroHref(cleanStr(row.journal_cta_href) || '/journal');
  const bHref = sanitizeHeroHref(cleanStr(row.bespoke_cta_href) || '/bespoke');

  return {
    featuredArticleId: cleanOptionalId(row.featured_article_id),
    journalCtaHref: jHref.valid ? jHref.value : '/journal',
    bespokeCtaHref: bHref.valid ? bHref.value : '/bespoke',
    locales: {
      en: {
        journal: {
          eyebrow: cleanStr(row.journal_eyebrow_en),
          fallbackTitle: cleanStr(row.journal_fallback_title_en),
          fallbackExcerpt: cleanStr(row.journal_fallback_excerpt_en),
          ctaLabel: cleanStr(row.journal_cta_label_en),
        },
        bespoke: {
          eyebrow: cleanStr(row.bespoke_eyebrow_en),
          title: cleanStr(row.bespoke_title_en),
          body: cleanStr(row.bespoke_body_en),
          ctaLabel: cleanStr(row.bespoke_cta_label_en),
        },
      },
      id: {
        journal: {
          eyebrow: cleanStr(row.journal_eyebrow_id),
          fallbackTitle: cleanStr(row.journal_fallback_title_id),
          fallbackExcerpt: cleanStr(row.journal_fallback_excerpt_id),
          ctaLabel: cleanStr(row.journal_cta_label_id),
        },
        bespoke: {
          eyebrow: cleanStr(row.bespoke_eyebrow_id),
          title: cleanStr(row.bespoke_title_id),
          body: cleanStr(row.bespoke_body_id),
          ctaLabel: cleanStr(row.bespoke_cta_label_id),
        },
      },
    },
    updatedAt: row.updated_at || undefined,
  };
}
