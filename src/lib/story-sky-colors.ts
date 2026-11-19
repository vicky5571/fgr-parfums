type RGB = [number, number, number];

interface SkyStop {
  at: number;
  hex: string;
}

/**
 * Fixed sky ramp taken from the Rhen Atelier reference:
 * dusty lilac-pink dawn → rose → magenta → violet → deep indigo dusk.
 * It is independent of the product and its notes — it mimics the sky, not the scent.
 */
const SKY_STOPS: SkyStop[] = [
  { at: 0, hex: '#C9A3C1' },
  { at: 0.25, hex: '#C884A2' },
  { at: 0.5, hex: '#A64EA4' },
  { at: 0.75, hex: '#743B94' },
  { at: 1, hex: '#3B2159' },
];

function toRgb(hex: string): RGB {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as RGB;
}

function toHex(rgb: RGB): string {
  return '#' + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase();
}

function luminance(hex: string): number {
  const channels = toRgb(hex).map((value) => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/**
 * Returns the sky color at a normalized position (0 → 1) in the section.
 * Identical for every product; only the number of sampled steps differs.
 */
export function getSkyPalette(progress: number): {
  background: string;
  foreground: string;
} {
  const p = Math.min(1, Math.max(0, progress));

  let lower = SKY_STOPS[0];
  let upper = SKY_STOPS[SKY_STOPS.length - 1];
  for (let i = 0; i < SKY_STOPS.length - 1; i += 1) {
    if (p >= SKY_STOPS[i].at && p <= SKY_STOPS[i + 1].at) {
      lower = SKY_STOPS[i];
      upper = SKY_STOPS[i + 1];
      break;
    }
  }

  const span = upper.at - lower.at;
  const t = span === 0 ? 0 : (p - lower.at) / span;
  const from = toRgb(lower.hex);
  const to = toRgb(upper.hex);
  const background = toHex(from.map((channel, i) => channel + (to[i] - channel) * t) as RGB);
  const foreground = contrastRatio(background, '#000000') >= contrastRatio(background, '#FFFFFF')
    ? '#000000'
    : '#FFFFFF';

  return { background, foreground };
}
