export interface RecipientDetails {
  customerName: string;
  shippingAddress: string;
  notes?: string;
}

export interface RecipientValidationErrors {
  customerName?: string;
  shippingAddress?: string;
}

export interface RecipientValidationResult {
  valid: boolean;
  errors: RecipientValidationErrors;
}
