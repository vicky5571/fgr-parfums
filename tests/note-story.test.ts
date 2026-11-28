import test from 'node:test';
import assert from 'node:assert/strict';
import type { Product } from '../src/types/index.ts';
import { getDisplayedNoteName, getNoteStory } from '../src/lib/note-story.ts';
import { getSkyPalette } from '../src/lib/story-sky-colors.ts';

function productWithStories(noteStories: Product['noteStories']): Product {
  return {
    id: 'p1',
    slug: 'p1',
    name: 'Product One',
    description: '',
    gender: 'UNISEX',
    category: 'UNISEX',
    isFeatured: false,
    isActive: true,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    notes: { top: ['Amber'], middle: ['Iris'], base: ['Oud'] },
    noteStories,
  };
}

test('getNoteStory: returns curated story when present', () => {
  const story = {
    note: 'Amber',
    layer: 'top' as const,
    tagline: 'Amber yang bersinar',
    paragraph: 'Resin hangat yang memperlama jejak.',
  };
  const result = getNoteStory(productWithStories([story]), 'Amber', 'top');
  assert.deepEqual(result, story);
});

test('getNoteStory: matches note name case-insensitively', () => {
  const story = {
    note: 'Amber',
    layer: 'top' as const,
    tagline: 'Judul kustom',
    paragraph: 'Paragraf kustom.',
  };
  const result = getNoteStory(productWithStories([story]), 'amber', 'top');
  assert.equal(result.tagline, 'Judul kustom');
});

test('getNoteStory: falls back cleanly in en (default) and id when story is missing', () => {
  const resultEn = getNoteStory(productWithStories([]), 'Amber', 'base');
  assert.equal(resultEn.note, 'Amber');
  assert.equal(resultEn.layer, 'base');
  assert.equal(resultEn.tagline, 'Base · Amber');
  assert.match(resultEn.paragraph, /lingering trail/i);

  const resultId = getNoteStory(productWithStories([]), 'Amber', 'base', 'id');
  assert.equal(resultId.tagline, 'Base · Amber');
  assert.match(resultId.paragraph, /kulit/);
});

test('getNoteStory: falls back when story is partial (only tagline)', () => {
  const result = getNoteStory(
    productWithStories([{ note: 'Iris', layer: 'middle', tagline: 'Hanya judul', paragraph: '' }]),
    'Iris',
    'middle'
  );
  assert.notEqual(result.tagline, 'Hanya judul');
  assert.equal(result.tagline, 'Heart · Iris');
});

test('getDisplayedNoteName & getNoteStory: resolve per-layer displayName aliases even without prose', () => {
  const product = productWithStories([
    { note: 'Amber', layer: 'top', displayName: '  Bright Amber  ', tagline: '', paragraph: '' },
    { note: 'Amber', layer: 'base', displayName: 'Dark Resinous Amber', tagline: 'Trail', paragraph: 'Deep woods.' },
    { note: 'Iris', layer: 'middle', displayName: '   ', tagline: '', paragraph: '' },
  ]);

  assert.equal(getDisplayedNoteName(product, 'amber', 'top'), 'Bright Amber');
  assert.equal(getDisplayedNoteName(product, 'Amber', 'base'), 'Dark Resinous Amber');
  assert.equal(getDisplayedNoteName(product, 'Iris', 'middle'), 'Iris');
  assert.equal(getDisplayedNoteName(product, 'Oud', 'base'), 'Oud');

  const topStory = getNoteStory(product, 'Amber', 'top');
  assert.equal(topStory.note, 'Amber');
  assert.equal(topStory.displayName, 'Bright Amber');
  assert.equal(topStory.tagline, 'Top · Bright Amber');

  const baseStory = getNoteStory(product, 'Amber', 'base');
  assert.equal(baseStory.displayName, 'Dark Resinous Amber');
  assert.equal(baseStory.tagline, 'Trail');
});

function luminance(hex: string): number {
  const value = hex.replace('#', '');
  const channels = [0, 2, 4].map((i) => {
    const c = parseInt(value.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrast(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

test('getSkyPalette: start and end colors are fixed for every product', () => {
  const start = getSkyPalette(0);
  const end = getSkyPalette(1);
  assert.equal(start.background, '#C9A3C1');
  assert.equal(end.background, '#3B2159');
  assert.deepEqual(getSkyPalette(0), start);
  assert.deepEqual(getSkyPalette(1), end);
});

test('getSkyPalette: darkens monotonically with text contrast >= 4.5:1', () => {
  let previous = Infinity;
  for (let i = 0; i <= 20; i += 1) {
    const progress = i / 20;
    const step = getSkyPalette(progress);
    const current = luminance(step.background);
    assert.ok(current <= previous, `sky got lighter at ${progress}`);
    assert.ok(
      contrast(step.background, step.foreground) >= 4.5,
      `contrast failed at ${progress}: ${step.background} vs ${step.foreground}`
    );
    previous = current;
  }
});
