export interface WhatsAppConfig {
  phoneNumber: string; // International digits e.g. "6282313307542"
  storeName: string;
  preOrderLeadTime?: string;
  bespokeLeadTime?: string;
  singleOrderIntro?: string;
  cartOrderIntro?: string;
  retailOrderClosing?: string;
  bespokeOrderIntro?: string;
  bespokeOrderClosing?: string;
  bespokeConsultIntro?: string;
}

export interface StoreCheckoutSettings extends Required<WhatsAppConfig> {
  updatedAt?: string;
}

export type StoreCheckoutSettingsUpdateInput = Omit<StoreCheckoutSettings, 'updatedAt'>;

export interface StoreCheckoutSettingsLoadResult {
  config: StoreCheckoutSettings;
  fromFallback: boolean;
  migrationMissing: boolean;
}

export interface StoreCheckoutSettingsSaveResult {
  success: boolean;
  data?: StoreCheckoutSettings;
  error?: string;
}
