import type {
  AppLanguage,
  HighlightLocaleCopy,
  HighlightSlotConfig,
  HighlightSlotId,
  HighlightSlotUpdateInput,
} from '../types/index.ts';

export const HIGHLIGHT_FIELD_LIMITS = {
  chapterBadge: 48,
  tagline: 160,
  storyProse: 600,
} as const;

export const DEFAULT_CHAPTER_BADGES: Record<HighlightSlotId, Record<AppLanguage, string>> = {
  1: { en: 'CHAPTER ONE · MEMORY 01', id: 'BABAK SATU · CHAPTER ONE' },
  2: { en: 'CHAPTER TWO · MEMORY 02', id: 'BABAK DUA · CHAPTER TWO' },
  3: { en: 'CHAPTER THREE · MEMORY 03', id: 'BABAK TIGA · CHAPTER THREE' },
  4: { en: 'CHAPTER FOUR · MEMORY 04', id: 'BABAK EMPAT · CHAPTER FOUR' },
};

const PRESET_CANVAS_MAP: Record<string, string> = {
  '#EDAF65': '#100d08',
  '#C57A24': '#100d08',
  '#C9A8FF': '#0b0814',
  '#6E44B8': '#0b0814',
  '#E88295': '#16080a',
  '#9E2A2B': '#16080a',
  '#D49A5B': '#140a04',
  '#8C4320': '#140a04',
  '#336B4D': '#07120c',
  '#D48B28': '#120d05',
  '#1F3BD6': '#080b18',
};

export interface RawHighlightSlotRow {
  id?: number | string | null;
  product_id?: string | null;
  journal_id?: string | null;
  is_enabled?: boolean | null;
  chapter_badge_en?: string | null;
  chapter_badge_id?: string | null;
  tagline_en?: string | null;
  tagline_id?: string | null;
  story_prose_en?: string | null;
  story_prose_id?: string | null;
  updated_at?: string | null;
}

export function parseHighlightSlotParam(raw?: string | string[]): HighlightSlotId {
  const first = Array.isArray(raw) ? raw[0] : raw;
  const parsed = Number(first);
  if (parsed === 1 || parsed === 2 || parsed === 3 || parsed === 4) {
    return parsed;
  }
  return 1;
}

export function deriveDarkCanvasFromAccent(hex: string): string {
  const upper = typeof hex === 'string' ? hex.trim().toUpperCase() : '';
  if (PRESET_CANVAS_MAP[upper]) return PRESET_CANVAS_MAP[upper];

  const match = /^#([0-9A-F]{6})$/.exec(upper);
  if (!match) return '#0d0c10';

  const int = parseInt(match[1], 16);
  const scale = (channel: number) =>
    Math.min(24, Math.max(4, Math.round(channel * 0.08))).toString(16).padStart(2, '0');
  const r = scale((int >> 16) & 255);
  const g = scale((int >> 8) & 255);
  const b = scale(int & 255);
  return `#${r}${g}${b}`;
}

export function cloneHighlightLocaleCopy(copy: HighlightLocaleCopy): HighlightLocaleCopy {
  return {
    chapterBadge: copy.chapterBadge,
    tagline: copy.tagline,
    storyProse: copy.storyProse,
  };
}

export function cloneHighlightSlot(slot: HighlightSlotConfig): HighlightSlotConfig {
  return {
    id: slot.id,
    productId: slot.productId,
    journalId: slot.journalId,
    isEnabled: slot.isEnabled,
    locales: {
      en: cloneHighlightLocaleCopy(slot.locales.en),
      id: cloneHighlightLocaleCopy(slot.locales.id),
    },
    updatedAt: slot.updatedAt,
  };
}

const cleanStr = (val: unknown): string => (typeof val === 'string' ? val.trim() : '');
const cleanOptionalId = (val: unknown): string | null => {
  const trimmed = cleanStr(val);
  return trimmed.length > 0 ? trimmed : null;
};

export function mapDbRowToHighlightSlot(row: RawHighlightSlotRow): HighlightSlotConfig {
  const slotId = parseHighlightSlotParam(row.id != null ? String(row.id) : undefined);
  return {
    id: slotId,
    productId: cleanOptionalId(row.product_id),
    journalId: cleanOptionalId(row.journal_id),
    isEnabled: typeof row.is_enabled === 'boolean' ? row.is_enabled : true,
    locales: {
      en: {
        chapterBadge: cleanStr(row.chapter_badge_en),
        tagline: cleanStr(row.tagline_en),
        storyProse: cleanStr(row.story_prose_en),
      },
      id: {
        chapterBadge: cleanStr(row.chapter_badge_id),
        tagline: cleanStr(row.tagline_id),
        storyProse: cleanStr(row.story_prose_id),
      },
    },
    updatedAt: row.updated_at ?? undefined,
  };
}

function validateLocaleCopy(
  langTag: string,
  raw: HighlightLocaleCopy | undefined
): { valid: true; data: HighlightLocaleCopy } | { valid: false; error: string } {
  const chapterBadge = cleanStr(raw?.chapterBadge);
  const tagline = cleanStr(raw?.tagline);
  const storyProse = cleanStr(raw?.storyProse);

  if (chapterBadge.length > HIGHLIGHT_FIELD_LIMITS.chapterBadge) {
    return { valid: false, error: `Chapter badge (${langTag}) exceeds ${HIGHLIGHT_FIELD_LIMITS.chapterBadge} chars.` };
  }
  if (tagline.length > HIGHLIGHT_FIELD_LIMITS.tagline) {
    return { valid: false, error: `Tagline (${langTag}) exceeds ${HIGHLIGHT_FIELD_LIMITS.tagline} chars.` };
  }
  if (storyProse.length > HIGHLIGHT_FIELD_LIMITS.storyProse) {
    return { valid: false, error: `Story prose (${langTag}) exceeds ${HIGHLIGHT_FIELD_LIMITS.storyProse} chars.` };
  }
  return { valid: true, data: { chapterBadge, tagline, storyProse } };
}

export function normalizeHighlightSlotUpdateInput(
  input: HighlightSlotUpdateInput
): { valid: true; data: HighlightSlotConfig } | { valid: false; error: string } {
  if (input?.id !== 1 && input?.id !== 2 && input?.id !== 3 && input?.id !== 4) {
    return { valid: false, error: 'Highlight slot ID must be 1, 2, 3, or 4.' };
  }

  const productId = cleanOptionalId(input.productId);
  const journalId = cleanOptionalId(input.journalId);
  const isEnabled = Boolean(input.isEnabled);

  if (isEnabled && !productId) {
    return { valid: false, error: 'Select an active fragrance before enabling this showcase slot.' };
  }

  const enRes = validateLocaleCopy('EN', input.locales?.en);
  if (!enRes.valid) return enRes;
  const idRes = validateLocaleCopy('ID', input.locales?.id);
  if (!idRes.valid) return idRes;

  return {
    valid: true,
    data: {
      id: input.id,
      productId,
      journalId,
      isEnabled,
      locales: { en: enRes.data, id: idRes.data },
    },
  };
}

export function deriveProductDefaultCopy(
  product?: { tagline?: string | null; description?: string | null } | null
): Pick<HighlightLocaleCopy, 'tagline' | 'storyProse'> {
  if (!product) {
    return { tagline: '', storyProse: '' };
  }
  return {
    tagline: cleanStr(product.tagline).slice(0, HIGHLIGHT_FIELD_LIMITS.tagline),
    storyProse: cleanStr(product.description).slice(0, HIGHLIGHT_FIELD_LIMITS.storyProse),
  };
}

export function applyProductCopyToSlot(
  slot: HighlightSlotConfig,
  product?: { id: string; tagline?: string | null; description?: string | null } | null
): HighlightSlotConfig {
  const defaults = deriveProductDefaultCopy(product);
  const cloned = cloneHighlightSlot(slot);
  return {
    ...cloned,
    productId: product?.id ?? null,
    locales: {
      en: { ...cloned.locales.en, ...defaults },
      id: { ...cloned.locales.id, ...defaults },
    },
  };
}
