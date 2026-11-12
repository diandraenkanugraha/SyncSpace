/**
 * Interface ProfileRepository (M1, disetujui pemilik proyek).
 * Profil dibuat trigger database; kode aplikasi hanya membaca dan mengubah.
 */

import type { ThemePreferenceValue } from '@/domain/enums/ThemePreference';

/** Data profil yang bisa diubah lewat update(). */
export interface ProfileUpdateData {
  displayName?: string;
  avatarUrl?: string | null;
  themePreference?: ThemePreferenceValue;
}

/** Baris profil sederhana yang dipakai Service. */
export interface ProfileData {
  id: string;
  email: string;
  displayName: string;
  themePreference: ThemePreferenceValue;
  avatarUrl: string | null;
  createdAt: string;
}

export interface ProfileRepository {
  /** Cari profil berdasarkan user id; null jika tidak ada. */
  findByUserId(userId: string): Promise<ProfileData | null>;

  /** Ubah profil milik user sendiri. */
  update(userId: string, data: ProfileUpdateData): Promise<ProfileData | null>;
}
