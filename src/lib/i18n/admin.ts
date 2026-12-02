import type { AppLanguage } from '../../types/index.ts';
import type { AdminMessages } from './admin-types.ts';
import { ADMIN_CORE_DICTIONARY } from './admin-catalog.ts';
import { ADMIN_PRODUCT_FORM_DICTIONARY } from './admin-forms.ts';
import { ADMIN_OPS_DICTIONARY } from './admin-ops.ts';
import { ADMIN_JOURNAL_DICTIONARY } from './admin-journal.ts';
import { ADMIN_USERS_DICTIONARY } from './admin-users.ts';
import { ADMIN_HERO_DICTIONARY } from './admin-hero.ts';
import { ADMIN_HIGHLIGHTS_DICTIONARY } from './admin-highlights.ts';
import { ADMIN_GUIDE_DICTIONARY } from './admin-guide.ts';
import { ADMIN_TEASERS_DICTIONARY } from './admin-teasers.ts';
import { ADMIN_SETTINGS_DICTIONARY } from './admin-settings.ts';

export type { AdminMessages, AdminPageSection } from './admin-types.ts';

export const ADMIN_DICTIONARY: Record<AppLanguage, AdminMessages> = {
  en: {
    ...ADMIN_CORE_DICTIONARY.en,
    productForm: ADMIN_PRODUCT_FORM_DICTIONARY.en,
    ops: {
      ...ADMIN_OPS_DICTIONARY.en,
      journal: ADMIN_JOURNAL_DICTIONARY.en,
      hero: ADMIN_HERO_DICTIONARY.en,
      highlights: ADMIN_HIGHLIGHTS_DICTIONARY.en,
      guide: ADMIN_GUIDE_DICTIONARY.en,
      teasers: ADMIN_TEASERS_DICTIONARY.en,
      settings: ADMIN_SETTINGS_DICTIONARY.en,
    },
    users: ADMIN_USERS_DICTIONARY.en,
  },
  id: {
    ...ADMIN_CORE_DICTIONARY.id,
    productForm: ADMIN_PRODUCT_FORM_DICTIONARY.id,
    ops: {
      ...ADMIN_OPS_DICTIONARY.id,
      journal: ADMIN_JOURNAL_DICTIONARY.id,
      hero: ADMIN_HERO_DICTIONARY.id,
      highlights: ADMIN_HIGHLIGHTS_DICTIONARY.id,
      guide: ADMIN_GUIDE_DICTIONARY.id,
      teasers: ADMIN_TEASERS_DICTIONARY.id,
      settings: ADMIN_SETTINGS_DICTIONARY.id,
    },
    users: ADMIN_USERS_DICTIONARY.id,
  },
};
