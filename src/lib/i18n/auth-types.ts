import type { UserRole } from '../../types/index.ts';

export interface AuthSignUpMessages {
  title: string;
  subtitle: string;
  fullNameLabel: string;
  fullNamePlaceholder: string;
  emailLabel: string;
  emailPlaceholder: string;
  passwordLabel: string;
  confirmPasswordLabel: string;
  submitBtn: string;
  creatingBtn: string;
  confirmTitle: string;
  confirmSentNotice: (email: string) => string;
  resendBtn: string;
  resendingBtn: string;
  resendSentNotice: string;
  backToSignInBtn: string;
  offlineConfirmHint: string;
  offlineConfirmCta: string;
  nameMinError: string;
  invalidEmailError: string;
  passwordMinError: string;
  mismatchError: string;
  emojiError: string;
  unconfirmedError: string;
}

export interface AuthPortalMessages {
  profileSection: {
    title: string;
    subtitle: string;
    fullNameLabel: string;
    fullNamePlaceholder: string;
    phoneLabel: string;
    phonePlaceholder: string;
    phoneHint: string;
    addressLabel: string;
    addressPlaceholder: string;
    notesLabel: string;
    notesPlaceholder: string;
    prefillNote: string;
    saveBtn: string;
    savingBtn: string;
    savedSuccess: string;
  };
  formulasSection: {
    title: string;
    subtitle: string;
    countLabel: (count: number, max: number) => string;
    emptyTitle: string;
    emptyDesc: string;
    exploreBespokeBtn: string;
    migrationWarning: string;
    statusReady: string;
    statusVesselUnavailable: string;
    statusNotesArchived: string;
    missingNotesWarning: (notes: string[]) => string;
    vesselUnavailableWarning: string;
    editInStudioBtn: string;
    reorderWhatsappBtn: string;
    missingShippingNotice: string;
    renameBtn: string;
    saveRenameBtn: string;
    cancelBtn: string;
    deleteBtn: string;
    confirmDeleteBtn: string;
    concEdp: string;
    concExtrait: string;
    packagingRigid: string;
    packagingMahogany: string;
    topLabel: string;
    heartLabel: string;
    baseLabel: string;
  };
  bespokeSave: {
    guestBtn: string;
    guestHint: string;
    signedInBtn: string;
    modalTitle: string;
    nameLabel: string;
    namePlaceholder: string;
    saveBtn: string;
    savingBtn: string;
    cancelBtn: string;
    savedBadge: string;
    viewArchiveLink: string;
  };
  adminMenu: {
    buttonLabel: string;
    menuAria: string;
    myAccount: string;
    changePassword: string;
    viewStore: string;
    signOut: string;
    signingOut: string;
  };
}

export interface AuthMessages {
  nav: { signIn: string; account: string; signInAria: string; accountAria: string };
  login: {
    badge: string; title: string; subtitle: string;
    signInTab: string; signUpTab: string;
    emailLabel: string; emailPlaceholder: string;
    passwordLabel: string; showPasswordAria: string; hidePasswordAria: string;
    submitBtn: string; verifyingBtn: string; errorFallback: string;
    verifySuccessBanner: string; verifyErrorBanner: string;
  };
  signUp: AuthSignUpMessages;
  forgotPassword: {
    linkBtn: string; title: string; subtitle: string; submitBtn: string; sendingBtn: string;
    sentNotice: string; backBtn: string; invalidEmailError: string;
  };
  resetPassword: {
    badge: string; title: string; subtitle: string; newLabel: string; confirmLabel: string;
    submitBtn: string; savingBtn: string; successLoginBanner: string; errorLoginBanner: string;
    invalidSessionError: string;
  };
  changePassword: {
    triggerBtn: string; modalEyebrow: string; modalTitle: string; closeAria: string;
    sectionTitle: string; sectionSubtitle: string; currentLabel: string; newLabel: string;
    confirmLabel: string; submitBtn: string; savingBtn: string; successMsg: string;
    currentRequiredError: string; minLengthError: string; mismatchError: string;
    samePasswordError: string; incorrectCurrentError: string; failedFallback: string;
  };
  mustChangeBanner: { title: string; description: string; actionBtn: string; dismissAria: string };
  account: {
    eyebrow: string; title: string; subtitle: string; nameLabel: string; unnamed: string;
    emailLabel: string; roleLabel: string; roles: Record<UserRole, string>;
    backofficeBtn: string; signOutBtn: string;
  };
  portal: AuthPortalMessages;
}
