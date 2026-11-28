import type { BespokeFormula, FragranceNote } from '../types/index.ts';

export const INGREDIENT_COLOR_MAP: Record<string, string> = {
  'patcholi sumatra vanila': '#5C4033',
  'tuberose absolut': '#E879F9',
  'skin scent': '#E7E5E4',
  bergamont: '#F59E0B',
  bergamot: '#F59E0B',
  melon: '#84CC16',
  eucalyptus: '#14B8A6',
  green: '#16A34A',
  lemon: '#FACC15',
  mandarin: '#FB923C',
  'pink pepper': '#FB7185',
  'damask rose': '#BE185D',
  rose: '#E11D48',
  'pure damask rose': '#9F1239',
  jasmine: '#FEF08A',
  'jasmine sambac': '#FDE047',
  tuberose: '#E879F9',
  lavender: '#818CF8',
  iris: '#A78BFA',
  neroli: '#FDE68A',
  guaiacwood: '#7C2D12',
  sandalwood: '#92400E',
  'cendana kupang': '#B45309',
  cedar: '#78350F',
  cedarwood: '#713F12',
  cardamom: '#65A30D',
  'black pepper': '#3F3F46',
  nutmeg: '#A16207',
  'banda nutmeg': '#854D0E',
  vanilla: '#D97706',
  'bourbon vanilla': '#B45309',
  amber: '#D97706',
  benzoin: '#9A3412',
  patchouli: '#57534E',
  'nilam tua': '#44403C',
  oud: '#1C1917',
  'oud kalimantan': '#0C0A09',
  cashmeran: '#78716C',
  musk: '#D6D3D1',
  vetiver: '#4D7C0F',
  animalik: '#451A03',
};

export function getIngredientColor(noteName: string, notesCatalog?: FragranceNote[]): string {
  const lower = noteName.toLowerCase().trim();
  const found = notesCatalog?.find((n) => n.name.toLowerCase().trim() === lower);
  if (found?.liquidColor && /^#[0-9A-Fa-f]{6}$/.test(found.liquidColor)) {
    return found.liquidColor;
  }
  if (INGREDIENT_COLOR_MAP[lower]) return INGREDIENT_COLOR_MAP[lower];
  for (const [key, color] of Object.entries(INGREDIENT_COLOR_MAP)) {
    if (lower.includes(key)) return color;
  }
  const family = found?.olfactoryFamily?.toLowerCase() || '';
  if (family.includes('citrus')) return '#F59E0B';
  if (family.includes('fruity')) return '#84CC16';
  if (family.includes('floral')) return '#BE185D';
  if (family.includes('woody')) return '#78350F';
  if (family.includes('spicy')) return '#A16207';
  if (family.includes('gourmand')) return '#D97706';
  if (family.includes('amber') || family.includes('resin')) return '#9A3412';
  if (family.includes('earthy') || family.includes('green')) return '#4D7C0F';
  if (family.includes('animal')) return '#451A03';
  if (family.includes('musk')) return '#D6D3D1';
  if (family.includes('aromatic')) return '#6366F1';
  return '#EAB308';
}

export function deriveFluidChromaticTheme(
  formula: Pick<BespokeFormula, 'topNotes' | 'heartNotes' | 'baseNotes'>,
  notesCatalog?: FragranceNote[]
): {
  topColor: string;
  middleColor: string;
  baseColor: string;
  glowColor: string;
} {
  const allNotes = [...formula.topNotes, ...formula.heartNotes, ...formula.baseNotes].map((n) =>
    n.toLowerCase()
  );

  const catalogMap = new Map<string, string>();
  if (notesCatalog) {
    for (const note of notesCatalog) {
      catalogMap.set(note.name.toLowerCase(), note.olfactoryFamily?.toLowerCase() || '');
    }
  }

  const hasFamily = (familyKeyword: string) => {
    return allNotes.some((n) => {
      const family = catalogMap.get(n) || '';
      return family.includes(familyKeyword) || n.includes(familyKeyword);
    });
  };

  const hasCitrus = hasFamily('citrus') || allNotes.some((n) => n.includes('bergamot') || n.includes('bergamont') || n.includes('lemon'));
  const hasFloral = hasFamily('floral') || allNotes.some((n) => n.includes('rose') || n.includes('jasmine'));
  const hasOudSmoky = hasFamily('oud') || hasFamily('smoky') || allNotes.some((n) => n.includes('oud') || n.includes('incense'));

  let topColor = '#E6B870';
  let middleColor = '#9A5B27';
  let baseColor = '#42230D';
  let glowColor = '#D97706';

  if (hasCitrus) topColor = '#F2C94C';
  if (hasFloral) middleColor = '#C47272';
  if (hasOudSmoky) {
    baseColor = '#1F1511';
    glowColor = '#92400E';
  }

  return { topColor, middleColor, baseColor, glowColor };
}
