import {
  NOTE_CATEGORY_CODES,
  type FragranceNote,
  type NoteCategoryCode,
} from '../types/index.ts';
import { MOCK_PRODUCTS } from './mock-data.ts';

export interface RawNoteRow {
  id: string;
  name: string;
  description?: string | null;
  olfactory_family?: string | null;
  note_category_code?: string | null;
  bespoke_surcharge?: number | null;
  liquid_color?: string | null;
  is_bespoke_active?: boolean | null;
  created_at?: string;
}

const DEFAULT_FAMILIES: Record<string, string> = {
  bergamot: 'Citrus', cardamom: 'Spicy', lavender: 'Floral / Fresh', rose: 'Floral',
  'damask rose': 'Floral', iris: 'Floral / Powdery', jasmine: 'Floral', sandalwood: 'Woody',
  cedar: 'Woody', cedarwood: 'Woody', oud: 'Woody / Oriental', amber: 'Amber / Resin',
  vetiver: 'Earthy / Green', patchouli: 'Earthy / Woody', vanilla: 'Gourmand', musk: 'Musky',
};

export type AnyPyramidTier = 'top' | 'heart' | 'middle' | 'base';

function normalizeRawCategory(raw?: string | null): NoteCategoryCode {
  if (!raw) return 'ALL';
  const upper = raw.trim().toUpperCase();
  return NOTE_CATEGORY_CODES.includes(upper as NoteCategoryCode)
    ? (upper as NoteCategoryCode)
    : 'ALL';
}

export function mapTierToCategoryCode(tier: AnyPyramidTier): NoteCategoryCode {
  if (tier === 'top') return 'TOP';
  if (tier === 'base') return 'BASE';
  return 'HEART';
}

export function isNoteAllowedInTier(
  note: Pick<FragranceNote, 'noteCategory'>,
  tier: AnyPyramidTier
): boolean {
  const code = note.noteCategory ?? 'ALL';
  return code === 'ALL' || code === mapTierToCategoryCode(tier);
}

export function filterNotesByTier<T extends Pick<FragranceNote, 'noteCategory'>>(
  notes: T[],
  tier: AnyPyramidTier
): T[] {
  return notes.filter((note) => isNoteAllowedInTier(note, tier));
}

export function formatNoteCategoryLabel(code?: NoteCategoryCode | null): string {
  if (code === 'TOP') return 'Top';
  if (code === 'HEART') return 'Heart';
  if (code === 'BASE') return 'Base';
  return 'All';
}

const PYRAMID_STAT_CONFIG: Record<
  Exclude<NoteCategoryCode, 'ALL'>,
  { short: string; key: 'topCount' | 'middleCount' | 'baseCount' }
> = {
  TOP: { short: 'T', key: 'topCount' },
  HEART: { short: 'H', key: 'middleCount' },
  BASE: { short: 'B', key: 'baseCount' },
};

/**
 * Formats pyramid usage stats conditioned on noteCategory: shows T, H, B for ALL and a single tier otherwise.
 */
export function formatPyramidUsageSummary(input: {
  noteCategory?: NoteCategoryCode | null;
  topCount: number;
  middleCount: number;
  baseCount: number;
}): string {
  const code = input.noteCategory ?? 'ALL';
  if (code === 'ALL') {
    return `(T:${input.topCount} · H:${input.middleCount} · B:${input.baseCount})`;
  }
  const { short, key } = PYRAMID_STAT_CONFIG[code];
  const primaryCount = input[key];
  const offTierCount = input.topCount + input.middleCount + input.baseCount - primaryCount;
  if (offTierCount > 0) {
    return `(${short}:${primaryCount} · +${offTierCount} lain)`;
  }
  return `(${short}:${primaryCount})`;
}

export function inferOlfactoryFamily(name: string): string {
  const lower = name.toLowerCase();
  for (const [key, family] of Object.entries(DEFAULT_FAMILIES)) {
    if (lower.includes(key)) return family;
  }
  return 'Aromatic';
}

export function buildInitialNotes(): FragranceNote[] {
  const noteSet = new Set<string>();
  for (const p of MOCK_PRODUCTS) {
    if (!p.notes) continue;
    p.notes.top.forEach((n) => noteSet.add(n));
    p.notes.middle.forEach((n) => noteSet.add(n));
    p.notes.base.forEach((n) => noteSet.add(n));
  }

  return Array.from(noteSet).sort().map((name, i) => ({
    id: `note-${i + 1}`,
    name,
    olfactoryFamily: inferOlfactoryFamily(name),
    noteCategory: 'ALL',
    description: `Catatan aroma ${name} berkualitas tinggi.`,
    bespokeSurcharge: 0,
    liquidColor: null,
    isBespokeActive: true,
  }));
}

export function mapSupabaseRowToNote(row: RawNoteRow): FragranceNote {
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? undefined,
    olfactoryFamily: row.olfactory_family ?? inferOlfactoryFamily(row.name),
    noteCategory: normalizeRawCategory(row.note_category_code),
    bespokeSurcharge: row.bespoke_surcharge ?? 0,
    liquidColor: row.liquid_color ?? null,
    isBespokeActive: row.is_bespoke_active ?? true,
    createdAt: row.created_at,
  };
}

export type NormalizedNoteBespokeResult =
  | {
      valid: true;
      noteCategory: NoteCategoryCode;
      bespokeSurcharge: number;
      liquidColor: string | null;
      isBespokeActive: boolean;
    }
  | { valid: false; error: string };

/**
 * Validates and normalizes admin note tier category, bespoke pricing, liquid hex tint, and visibility fields.
 */
export function normalizeBespokeNoteInput(
  input: Partial<FragranceNote>,
  existing?: FragranceNote
): NormalizedNoteBespokeResult {
  const rawCategory = 'noteCategory' in input ? input.noteCategory : (existing?.noteCategory ?? 'ALL');
  let noteCategory: NoteCategoryCode = 'ALL';
  if (rawCategory !== undefined && rawCategory !== null) {
    const upper = String(rawCategory).trim().toUpperCase();
    if (!NOTE_CATEGORY_CODES.includes(upper as NoteCategoryCode)) {
      return { valid: false, error: 'Kategori posisi aroma harus All, Top, Heart, atau Base.' };
    }
    noteCategory = upper as NoteCategoryCode;
  }

  const rawSurcharge = 'bespokeSurcharge' in input
    ? input.bespokeSurcharge
    : (existing?.bespokeSurcharge ?? 0);

  let bespokeSurcharge = 0;
  if (rawSurcharge !== undefined && rawSurcharge !== null) {
    const parsed = Number(rawSurcharge);
    if (!Number.isFinite(parsed) || parsed < 0) {
      return { valid: false, error: 'Biaya tambahan bespoke tidak boleh negatif.' };
    }
    bespokeSurcharge = Math.round(parsed);
  }

  const rawColor = 'liquidColor' in input
    ? input.liquidColor
    : (existing?.liquidColor ?? null);

  let liquidColor: string | null = null;
  if (rawColor !== undefined && rawColor !== null) {
    if (typeof rawColor !== 'string') {
      return { valid: false, error: 'Format warna cairan harus berupa kode hex #RRGGBB.' };
    }
    const trimmed = rawColor.trim();
    if (trimmed !== '') {
      if (!/^#[0-9A-Fa-f]{6}$/.test(trimmed)) {
        return { valid: false, error: 'Format warna cairan harus berupa kode hex #RRGGBB.' };
      }
      liquidColor = trimmed.toUpperCase();
    }
  }

  const isBespokeActive =
    'isBespokeActive' in input && input.isBespokeActive !== undefined
      ? Boolean(input.isBespokeActive)
      : (existing?.isBespokeActive ?? true);

  return { valid: true, noteCategory, bespokeSurcharge, liquidColor, isBespokeActive };
}
