export const NOTE_CATEGORY_CODES = ['ALL', 'TOP', 'HEART', 'BASE'] as const;
export type NoteCategoryCode = (typeof NOTE_CATEGORY_CODES)[number];

export interface NoteCategory {
  code: NoteCategoryCode;
  label: string;
  displayOrder: number;
}

export const DEFAULT_NOTE_CATEGORIES: NoteCategory[] = [
  { code: 'ALL', label: 'All', displayOrder: 0 },
  { code: 'TOP', label: 'Top', displayOrder: 1 },
  { code: 'HEART', label: 'Heart', displayOrder: 2 },
  { code: 'BASE', label: 'Base', displayOrder: 3 },
];
