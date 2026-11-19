import type { NoteLayer } from '../types/index.ts';

type RGB = [number, number, number];

function toRgb(hex: string): RGB {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as RGB;
}

function toHex(rgb: RGB): string {
  return '#' + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}

function mix(color: string, target: RGB, amount: number): string {
  const rgb = toRgb(color);
  return toHex(rgb.map((channel, i) => channel + (target[i] - channel) * amount) as RGB);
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
 * Derives a light-to-deep palette from a product's signature color.
 * Foreground is chosen by maximum contrast to guarantee >= 4.5:1.
 */
export function getStoryStepPalette(baseColor: string, layer: NoteLayer): {
  background: string;
  foreground: string;
} {
  const background =
    layer === 'top' ? mix(baseColor, [255, 255, 255], 0.6)
    : layer === 'middle' ? mix(baseColor, [255, 255, 255], 0.3)
    : mix(baseColor, [0, 0, 0], 0.45);

  const foreground = contrastRatio(background, '#000000') >= contrastRatio(background, '#FFFFFF')
    ? '#000000'
    : '#FFFFFF';

  return { background, foreground };
}
