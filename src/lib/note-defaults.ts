import type { FragranceNote } from '../types/index.ts';
import { MOCK_PRODUCTS } from './mock-data.ts';

export interface RawNoteRow {
  id: string;
  name: string;
  description?: string | null;
  olfactory_family?: string | null;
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
    bespokeSurcharge: row.bespoke_surcharge ?? 0,
    liquidColor: row.liquid_color ?? null,
    isBespokeActive: row.is_bespoke_active ?? true,
    createdAt: row.created_at,
  };
}

export type NormalizedNoteBespokeResult =
  | { valid: true; bespokeSurcharge: number; liquidColor: string | null; isBespokeActive: boolean }
  | { valid: false; error: string };

/**
 * Validates and normalizes admin bespoke pricing, liquid hex tint, and visibility fields.
 */
export function normalizeBespokeNoteInput(
  input: Partial<FragranceNote>,
  existing?: FragranceNote
): NormalizedNoteBespokeResult {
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

  return { valid: true, bespokeSurcharge, liquidColor, isBespokeActive };
}
