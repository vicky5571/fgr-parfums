/**
 * Pure ordering utilities for admin image galleries.
 * Keeps `displayOrder` 1-based and preserves a valid primary image invariant.
 */

export function reindexImageItems<T extends { displayOrder: number }>(items: T[]): T[] {
  return items.map((item, idx) => ({
    ...item,
    displayOrder: idx + 1,
  }));
}

export function reorderImageItems<T extends { displayOrder: number }>(
  items: T[],
  fromIndex: number,
  toIndex: number
): T[] {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length
  ) {
    return items;
  }

  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return reindexImageItems(next);
}

export function removeImageItem<T extends { displayOrder: number; isPrimary: boolean }>(
  items: T[],
  index: number
): T[] {
  const remaining = items.filter((_, i) => i !== index).map((item) => ({ ...item }));
  if (remaining.length > 0 && !remaining.some((item) => item.isPrimary)) {
    remaining[0].isPrimary = true;
  }
  return reindexImageItems(remaining);
}

export function getPrimaryProductImageIndex<T extends { isPrimary?: boolean }>(
  images?: ReadonlyArray<T>
): number {
  if (!images || images.length === 0) return 0;
  const idx = images.findIndex((img) => img.isPrimary);
  return idx >= 0 ? idx : 0;
}

export function getPrimaryProductImage<T extends { isPrimary?: boolean }>(
  images?: ReadonlyArray<T>
): T | undefined {
  if (!images || images.length === 0) return undefined;
  return images[getPrimaryProductImageIndex(images)];
}
