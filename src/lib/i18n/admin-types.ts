import type { AvailabilityStatus, Gender, NoteLayer } from '../../types/index.ts';
import type { AdminOpsMessages } from './admin-ops-types.ts';
import type { AdminUsersMessages } from './admin-users-types.ts';

export type { AdminOpsMessages } from './admin-ops-types.ts';
export type { AdminUsersMessages } from './admin-users-types.ts';

export type AdminPageSection =
  | 'dashboard'
  | 'notes'
  | 'vessels'
  | 'journal'
  | 'journalGuide'
  | 'editorialTeasers'
  | 'users'
  | 'settings'
  | 'hero'
  | 'highlights'
  | 'login'
  | 'newProduct'
  | 'editProduct'
  | 'newJournal'
  | 'editJournal';

export interface AdminPageHeadingSpec {
  badge?: string;
  breadcrumbParent?: string;
  breadcrumbCurrent?: string;
  title: string;
  subtitle: string;
  ctaLabel?: string;
}

export interface AdminCatalogMessages {
  searchPlaceholder: string;
  totalCount: (count: number) => string;
  headers: {
    fragrance: string;
    gender: string;
    variantStatus: string;
    storefrontVisible: string;
    actions: string;
  };
  activeBadge: string;
  archivedBadge: string;
  editBtn: string;
  deleteBtn: string;
  confirmDeleteBtn: string;
  cancelBtn: string;
  deleteConfirm: (name: string) => string;
  deleteFailed: string;
  stockShort: Record<AvailabilityStatus, string>;
  stockFull: Record<AvailabilityStatus, string>;
  stockUpdateFailed: string;
  highlightSlotBadge: (slot: number) => string;
}

export interface AdminAuthMessages {
  emailLabel: string;
  passwordLabel: string;
  loginBtn: string;
  verifyingBtn: string;
  loginErrorFallback: string;
}

export interface AdminProductFormMessages {
  genderOptions: Record<Gender, string>;
  layerShort: Record<NoteLayer, string>;
  layerTabTitle: Record<NoteLayer, string>;
  basic: {
    heading: string;
    nameLabel: string;
    namePlaceholder: string;
    slugLabel: string;
    slugPlaceholder: string;
    taglineLabel: string;
    taglinePlaceholder: string;
    descriptionLabel: string;
    descriptionPlaceholder: string;
    genderLabel: string;
    longevityLabel: string;
    longevityPlaceholder: string;
    sillageLabel: string;
    sillagePlaceholder: string;
    highlightManagedTitle: string;
    highlightManagedHint: string;
    highlightManagedLink: string;
    activeCheckbox: string;
  };
  pyramid: {
    heading: string;
    tierHint: string;
    searchSrLabel: (layer: string) => string;
    searchPlaceholder: (layer: string) => string;
    chooseBtn: string;
    selectedStripLabel: string;
    selectedEmpty: string;
    removeAria: (note: string, layer: string) => string;
    enterSrHint: string;
    storyPrefix: string;
    customDisplayLabel: string;
    customDisplayPlaceholder: (note: string) => string;
    storyTaglineLabel: string;
    storyTaglinePlaceholder: string;
    storyParagraphLabel: string;
    storyParagraphPlaceholder: string;
  };
  palette: {
    groupAria: string;
    familyFilterLabel: string;
    allFamilies: string;
    emptyMaster: string;
    fuzzySuggestion: string;
    allMatchedSelected: string;
    noMatches: string;
    blockedByTier: (name: string, category: string) => string;
    addInline: (query: string) => string;
    addInlineHint: string;
  };
  variants: {
    heading: string;
    subheading: string;
    addBtn: string;
    minOneAlert: string;
    colName: string;
    colSize: string;
    colPrice: string;
    colStatus: string;
    colSku: string;
    colAction: string;
    namePlaceholder: string;
    skuPlaceholder: string;
    removeBtn: string;
  };
  images: {
    heading: string;
    subheading: string;
    maxSizeError: string;
    invalidFormatError: string;
    uploadFailed: string;
    primaryBadge: string;
    setPrimaryBtn: string;
    uploadLabel: string;
    uploadingLabel: string;
    uploadHint: string;
    reorderHint: string;
    dragHandleAria: (index: number) => string;
    moveLeftAria: (index: number) => string;
    moveRightAria: (index: number) => string;
    reorderedStatus: (from: number, to: number) => string;
    dragCancelledStatus: string;
  };
  coordinator: {
    requiredError: string;
    minVariantError: string;
    saveErrorFallback: string;
    cancelBack: string;
    savingBtn: string;
    updateBtn: string;
    createBtn: string;
  };
}

export interface AdminMessages {
  header: {
    badge: string;
    viewPublicStore: string;
    signOut: string;
    footer: string;
    tabs: {
      catalog: string;
      notes: string;
      vessels: string;
      journal: string;
      homepage: string;
      users: string;
      settings: string;
    };
    homepageSubNav: {
      hero: string;
      highlights: string;
      guide: string;
      teasers: string;
    };
  };
  pages: Record<AdminPageSection, AdminPageHeadingSpec>;
  auth: AdminAuthMessages;
  catalog: AdminCatalogMessages;
  productForm: AdminProductFormMessages;
  ops: AdminOpsMessages;
  users: AdminUsersMessages;
}
