export const USER_ROLES = ['superadmin', 'admin', 'customer'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export interface UserProfile {
  id: string;
  email: string;
  fullName: string | null;
  phone?: string | null;
  defaultShippingAddress?: string | null;
  defaultShippingNotes?: string | null;
  role: UserRole;
  isActive: boolean;
  mustChangePassword: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateUserInput {
  email: string;
  fullName?: string;
  role: UserRole;
  autoGeneratePassword: boolean;
  manualPassword?: string;
}

export interface UpdateUserInput {
  userId: string;
  fullName?: string;
  role?: UserRole;
  isActive?: boolean;
}

export interface UserMutationResult {
  success: boolean;
  data?: UserProfile;
  generatedPassword?: string;
  error?: string;
}

export interface AuthenticatedActor {
  id: string;
  email: string;
  fullName: string | null;
  phone?: string | null;
  defaultShippingAddress?: string | null;
  defaultShippingNotes?: string | null;
  role: UserRole;
  isActive: boolean;
  mustChangePassword: boolean;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface ChangePasswordResult {
  success: boolean;
  error?: string;
}

export interface LoginActionResult {
  success: boolean;
  redirectTo?: string;
  error?: string;
}

export interface PasswordResetRequestResult {
  success: boolean;
  error?: string;
}

export interface CompletePasswordResetInput {
  newPassword: string;
  confirmPassword: string;
  offlineToken?: string;
}

export interface CompletePasswordResetResult {
  success: boolean;
  email?: string;
  error?: string;
}
