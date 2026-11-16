/**
 * Helper & validator for admin authentication and setup status.
 */

let _devSetupComplete = false;

export function isDevSetupDone(): boolean {
  return _devSetupComplete;
}

export function setDevSetupDone(done: boolean): void {
  _devSetupComplete = done;
}

export function validateEmail(email: string): boolean {
  if (!email || typeof email !== 'string') return false;
  // Standard email regex
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
}

export function validatePassword(password: string): { valid: boolean; error?: string } {
  if (!password || typeof password !== 'string') {
    return { valid: false, error: 'Password wajib diisi.' };
  }
  if (password.length < 8) {
    return { valid: false, error: 'Password minimal harus 8 karakter.' };
  }
  return { valid: true };
}
