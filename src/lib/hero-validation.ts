import type {
  HeroActConfig,
  HeroActId,
  HeroActUpdateInput,
  HeroLocaleCopy,
  HeroPyramidRow,
} from '../types/index.ts';
import { HERO_FIELD_LIMITS, buildDefaultHeroActs, sanitizeHeroHref } from './hero-utils.ts';

export interface RawHeroActRow {
  id?: number | string | null;
  eyebrow_en?: string | null;
  eyebrow_id?: string | null;
  title_en?: string | null;
  title_id?: string | null;
  spec_en?: string | null;
  spec_id?: string | null;
  body_en?: string | null;
  body_id?: string | null;
  primary_cta_label_en?: string | null;
  primary_cta_label_id?: string | null;
  primary_cta_href?: string | null;
  secondary_cta_label_en?: string | null;
  secondary_cta_label_id?: string | null;
  secondary_cta_href?: string | null;
  pyramid_rows_en?: unknown;
  pyramid_rows_id?: unknown;
  updated_at?: string | null;
}

type TextFieldKey = 'eyebrow' | 'title' | 'spec' | 'body' | 'primaryCtaLabel' | 'secondaryCtaLabel';

const FIELD_SPECS: ReadonlyArray<{
  key: TextFieldKey;
  acts: ReadonlyArray<HeroActId>;
  maxLen: number;
  label: string;
}> = [
  { key: 'eyebrow', acts: [2], maxLen: HERO_FIELD_LIMITS.eyebrow, label: 'Eyebrow' },
  { key: 'title', acts: [1, 2, 3], maxLen: HERO_FIELD_LIMITS.title, label: 'Title' },
  { key: 'spec', acts: [2], maxLen: HERO_FIELD_LIMITS.spec, label: 'Bottle spec' },
  { key: 'body', acts: [1, 2], maxLen: HERO_FIELD_LIMITS.body, label: 'Body copy' },
  { key: 'primaryCtaLabel', acts: [1, 2, 3], maxLen: HERO_FIELD_LIMITS.ctaLabel, label: 'Primary CTA' },
  { key: 'secondaryCtaLabel', acts: [3], maxLen: HERO_FIELD_LIMITS.ctaLabel, label: 'Secondary CTA' },
];

function normalizeLocaleCopyForAct(
  actId: HeroActId,
  langTag: string,
  raw: HeroLocaleCopy
): { valid: true; data: HeroLocaleCopy } | { valid: false; error: string } {
  const clean: HeroLocaleCopy = { eyebrow: '', title: '', spec: '', body: '', primaryCtaLabel: '', secondaryCtaLabel: '', pyramidNotes: [] };
  for (const spec of FIELD_SPECS) {
    if (!spec.acts.includes(actId)) continue;
    const val = typeof raw?.[spec.key] === 'string' ? raw[spec.key].trim() : '';
    if (!val) return { valid: false, error: `${spec.label} (${langTag}) is required for Act 0${actId}.` };
    if (val.length > spec.maxLen) return { valid: false, error: `${spec.label} (${langTag}) exceeds ${spec.maxLen} chars.` };
    clean[spec.key] = val;
  }

  if (actId === 3) {
    const rows = Array.isArray(raw?.pyramidNotes) ? raw.pyramidNotes : [];
    if (rows.length !== HERO_FIELD_LIMITS.pyramidRowCount) {
      return { valid: false, error: `Act 03 (${langTag}) requires exactly ${HERO_FIELD_LIMITS.pyramidRowCount} pyramid rows.` };
    }
    for (let i = 0; i < rows.length; i += 1) {
      const level = typeof rows[i]?.level === 'string' ? rows[i].level.trim() : '';
      const notes = typeof rows[i]?.notes === 'string' ? rows[i].notes.trim() : '';
      if (!level || !notes) return { valid: false, error: `Pyramid row ${i + 1} (${langTag}) cannot be empty.` };
      if (level.length > HERO_FIELD_LIMITS.pyramidLevel || notes.length > HERO_FIELD_LIMITS.pyramidNotes) {
        return { valid: false, error: `Pyramid row ${i + 1} (${langTag}) exceeds character limit.` };
      }
      clean.pyramidNotes.push({ level, notes });
    }
  }
  return { valid: true, data: clean };
}

export function normalizeHeroActUpdateInput(
  input: HeroActUpdateInput
): { valid: true; data: HeroActConfig } | { valid: false; error: string } {
  if (input?.id !== 1 && input?.id !== 2 && input?.id !== 3) {
    return { valid: false, error: 'Hero Act ID must be 1, 2, or 3.' };
  }
  const enRes = normalizeLocaleCopyForAct(input.id, 'EN', input.locales?.en);
  if (!enRes.valid) return enRes;
  const idRes = normalizeLocaleCopyForAct(input.id, 'ID', input.locales?.id);
  if (!idRes.valid) return idRes;

  const primaryHref = sanitizeHeroHref(input.primaryCtaHref);
  if (!primaryHref.valid) return { valid: false, error: primaryHref.error || 'Invalid primary CTA route.' };

  let secondaryHrefValue = '';
  if (input.id === 3) {
    const secHref = sanitizeHeroHref(input.secondaryCtaHref);
    if (!secHref.valid) return { valid: false, error: secHref.error || 'Invalid secondary CTA route.' };
    secondaryHrefValue = secHref.value;
  }
  return {
    valid: true,
    data: { id: input.id, locales: { en: enRes.data, id: idRes.data }, primaryCtaHref: primaryHref.value, secondaryCtaHref: secondaryHrefValue },
  };
}

const pickStr = (val: string | null | undefined, fallback: string) =>
  typeof val === 'string' && val.trim().length > 0 ? val.trim() : fallback;

function parsePyramidRows(raw: unknown, fallback: HeroPyramidRow[]): HeroPyramidRow[] {
  if (!Array.isArray(raw) || raw.length !== HERO_FIELD_LIMITS.pyramidRowCount) {
    return fallback.map((r) => ({ ...r }));
  }
  return fallback.map((fb, i) => {
    const item = raw[i] as Record<string, unknown> | null;
    return {
      level: typeof item?.level === 'string' && item.level.trim() ? item.level.trim() : fb.level,
      notes: typeof item?.notes === 'string' && item.notes.trim() ? item.notes.trim() : fb.notes,
    };
  });
}

function mapDbLocaleCopy(actId: HeroActId, suffix: 'en' | 'id', row: RawHeroActRow, fb: HeroLocaleCopy): HeroLocaleCopy {
  const s = suffix;
  return {
    eyebrow: actId === 2 ? pickStr(row[`eyebrow_${s}`], fb.eyebrow) : '',
    title: pickStr(row[`title_${s}`], fb.title),
    spec: actId === 2 ? pickStr(row[`spec_${s}`], fb.spec) : '',
    body: actId === 3 ? '' : pickStr(row[`body_${s}`], fb.body),
    primaryCtaLabel: pickStr(row[`primary_cta_label_${s}`], fb.primaryCtaLabel),
    secondaryCtaLabel: actId === 3 ? pickStr(row[`secondary_cta_label_${s}`], fb.secondaryCtaLabel) : '',
    pyramidNotes: actId === 3 ? parsePyramidRows(row[`pyramid_rows_${s}`], fb.pyramidNotes) : [],
  };
}

export function mapDbRowToHeroAct(row: RawHeroActRow): HeroActConfig {
  const numId = Number(row.id);
  const actId: HeroActId = numId === 2 ? 2 : numId === 3 ? 3 : 1;
  const fallback = buildDefaultHeroActs().find((a) => a.id === actId)!;
  const primary = sanitizeHeroHref(row.primary_cta_href ?? '');
  const secondary = actId === 3 ? sanitizeHeroHref(row.secondary_cta_href ?? '') : { valid: false, value: '' };

  return {
    id: actId,
    locales: {
      en: mapDbLocaleCopy(actId, 'en', row, fallback.locales.en),
      id: mapDbLocaleCopy(actId, 'id', row, fallback.locales.id),
    },
    primaryCtaHref: primary.valid ? primary.value : fallback.primaryCtaHref,
    secondaryCtaHref: secondary.valid ? secondary.value : fallback.secondaryCtaHref,
    updatedAt: row.updated_at ?? undefined,
  };
}
