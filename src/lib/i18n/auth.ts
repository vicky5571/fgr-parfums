import type { AppLanguage, UserRole } from '../../types/index.ts';

export interface AuthMessages {
  nav: {
    signIn: string;
    account: string;
    signInAria: string;
    accountAria: string;
  };
  login: {
    badge: string;
    title: string;
    subtitle: string;
    emailLabel: string;
    emailPlaceholder: string;
    passwordLabel: string;
    showPasswordAria: string;
    hidePasswordAria: string;
    submitBtn: string;
    verifyingBtn: string;
    errorFallback: string;
  };
  changePassword: {
    triggerBtn: string;
    modalEyebrow: string;
    modalTitle: string;
    closeAria: string;
    sectionTitle: string;
    sectionSubtitle: string;
    currentLabel: string;
    newLabel: string;
    confirmLabel: string;
    submitBtn: string;
    savingBtn: string;
    successMsg: string;
    currentRequiredError: string;
    minLengthError: string;
    mismatchError: string;
    samePasswordError: string;
    incorrectCurrentError: string;
    failedFallback: string;
  };
  mustChangeBanner: {
    title: string;
    description: string;
    actionBtn: string;
    dismissAria: string;
  };
  account: {
    eyebrow: string;
    title: string;
    subtitle: string;
    nameLabel: string;
    unnamed: string;
    emailLabel: string;
    roleLabel: string;
    roles: Record<UserRole, string>;
    backofficeBtn: string;
    signOutBtn: string;
  };
}

export const AUTH_DICTIONARY: Record<AppLanguage, AuthMessages> = {
  en: {
    nav: {
      signIn: 'Sign In',
      account: 'Account',
      signInAria: 'Sign in to your account',
      accountAria: 'Open your account portal',
    },
    login: {
      badge: 'Atelier Access',
      title: 'Sign In to FRG Parfume',
      subtitle: 'Access your collector account or atelier backoffice.',
      emailLabel: 'Email Address',
      emailPlaceholder: 'you@frgparfume.com',
      passwordLabel: 'Password',
      showPasswordAria: 'Show password',
      hidePasswordAria: 'Hide password',
      submitBtn: 'Sign In',
      verifyingBtn: 'Verifying...',
      errorFallback: 'Invalid email or password.',
    },
    changePassword: {
      triggerBtn: 'Change Password',
      modalEyebrow: 'Account Security',
      modalTitle: 'Change Password',
      closeAria: 'Close dialog',
      sectionTitle: 'Update Password',
      sectionSubtitle: 'Verify your current password before setting a new one (minimum 8 characters).',
      currentLabel: 'Current Password',
      newLabel: 'New Password',
      confirmLabel: 'Confirm New Password',
      submitBtn: 'Save New Password',
      savingBtn: 'Updating...',
      successMsg: 'Password updated successfully.',
      currentRequiredError: 'Current password is required.',
      minLengthError: 'New password must be at least 8 characters.',
      mismatchError: 'New password and confirmation do not match.',
      samePasswordError: 'New password must be different from your current password.',
      incorrectCurrentError: 'Current password is incorrect.',
      failedFallback: 'Failed to update password.',
    },
    mustChangeBanner: {
      title: 'Temporary Password Active',
      description: 'You are signed in with an admin-issued temporary password. Please change it to secure your account.',
      actionBtn: 'Change Password Now',
      dismissAria: 'Dismiss notice',
    },
    account: {
      eyebrow: 'Private Member Portal',
      title: 'My Account',
      subtitle: 'Manage your credentials and session security.',
      nameLabel: 'Full Name',
      unnamed: 'FRG Collector',
      emailLabel: 'Email',
      roleLabel: 'Access Level',
      roles: { superadmin: 'Superadmin', admin: 'Admin', customer: 'Customer' },
      backofficeBtn: 'Open Backoffice ↗',
      signOutBtn: 'Sign Out',
    },
  },
  id: {
    nav: {
      signIn: 'Masuk',
      account: 'Akun',
      signInAria: 'Masuk ke akun Anda',
      accountAria: 'Buka portal akun Anda',
    },
    login: {
      badge: 'Akses Atelier',
      title: 'Masuk ke FRG Parfume',
      subtitle: 'Masuk ke akun kolektor Anda atau backoffice atelier.',
      emailLabel: 'Alamat Email',
      emailPlaceholder: 'anda@frgparfume.com',
      passwordLabel: 'Password',
      showPasswordAria: 'Tampilkan password',
      hidePasswordAria: 'Sembunyikan password',
      submitBtn: 'Masuk',
      verifyingBtn: 'Memverifikasi...',
      errorFallback: 'Email atau password salah.',
    },
    changePassword: {
      triggerBtn: 'Ubah Password',
      modalEyebrow: 'Keamanan Akun',
      modalTitle: 'Ubah Password',
      closeAria: 'Tutup dialog',
      sectionTitle: 'Perbarui Password',
      sectionSubtitle: 'Konfirmasi password saat ini sebelum menetapkan password baru (minimal 8 karakter).',
      currentLabel: 'Password Saat Ini',
      newLabel: 'Password Baru',
      confirmLabel: 'Konfirmasi Password Baru',
      submitBtn: 'Simpan Password Baru',
      savingBtn: 'Memperbarui...',
      successMsg: 'Password berhasil diperbarui.',
      currentRequiredError: 'Password saat ini wajib diisi.',
      minLengthError: 'Password baru minimal 8 karakter.',
      mismatchError: 'Password baru dan konfirmasi tidak cocok.',
      samePasswordError: 'Password baru harus berbeda dari password saat ini.',
      incorrectCurrentError: 'Password saat ini salah.',
      failedFallback: 'Gagal memperbarui password.',
    },
    mustChangeBanner: {
      title: 'Password Sementara Aktif',
      description: 'Anda masuk menggunakan password sementara dari admin. Segera ubah password demi keamanan akun Anda.',
      actionBtn: 'Ubah Password Sekarang',
      dismissAria: 'Tutup pemberitahuan',
    },
    account: {
      eyebrow: 'Portal Anggota Privat',
      title: 'Akun Saya',
      subtitle: 'Kelola kredensial dan keamanan sesi Anda.',
      nameLabel: 'Nama Lengkap',
      unnamed: 'Kolektor FRG',
      emailLabel: 'Email',
      roleLabel: 'Level Akses',
      roles: { superadmin: 'Superadmin', admin: 'Admin', customer: 'Pelanggan' },
      backofficeBtn: 'Buka Backoffice ↗',
      signOutBtn: 'Keluar',
    },
  },
};
