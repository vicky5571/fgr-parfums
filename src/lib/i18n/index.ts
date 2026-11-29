import { DEFAULT_LANGUAGE, type AppLanguage } from '../../types/index.ts';
import { COMMON_DICTIONARY, type CommonMessages } from './common.ts';
import { HOME_DICTIONARY, type HomeMessages } from './home.ts';
import { CATALOG_DICTIONARY, type CatalogMessages } from './catalog.ts';
import { PRODUCT_DICTIONARY, type ProductMessages } from './product.ts';
import { BESPOKE_DICTIONARY, type BespokeMessages } from './bespoke.ts';
import { JOURNAL_CART_DICTIONARY, type JournalCartMessages } from './journal-cart.ts';
import { ADMIN_DICTIONARY, type AdminMessages } from './admin.ts';
import { AUTH_DICTIONARY, type AuthMessages } from './auth.ts';

export interface I18nDictionary {
  common: CommonMessages;
  home: HomeMessages;
  catalog: CatalogMessages;
  product: ProductMessages;
  bespoke: BespokeMessages;
  journalCart: JournalCartMessages;
  admin: AdminMessages;
  auth: AuthMessages;
}

const DICTIONARIES: Record<AppLanguage, I18nDictionary> = {
  en: {
    common: COMMON_DICTIONARY.en,
    home: HOME_DICTIONARY.en,
    catalog: CATALOG_DICTIONARY.en,
    product: PRODUCT_DICTIONARY.en,
    bespoke: BESPOKE_DICTIONARY.en,
    journalCart: JOURNAL_CART_DICTIONARY.en,
    admin: ADMIN_DICTIONARY.en,
    auth: AUTH_DICTIONARY.en,
  },
  id: {
    common: COMMON_DICTIONARY.id,
    home: HOME_DICTIONARY.id,
    catalog: CATALOG_DICTIONARY.id,
    product: PRODUCT_DICTIONARY.id,
    bespoke: BESPOKE_DICTIONARY.id,
    journalCart: JOURNAL_CART_DICTIONARY.id,
    admin: ADMIN_DICTIONARY.id,
    auth: AUTH_DICTIONARY.id,
  },
};

export function normalizeLanguage(raw?: string | null): AppLanguage {
  return raw === 'id' ? 'id' : DEFAULT_LANGUAGE;
}

export function getDictionary(lang: AppLanguage = DEFAULT_LANGUAGE): I18nDictionary {
  return DICTIONARIES[normalizeLanguage(lang)];
}
