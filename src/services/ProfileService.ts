/**
 * ProfileService (M1, disetujui pemilik proyek).
 * Aturan bisnis baca/ubah profil sendiri. Bergantung pada interface
 * ProfileRepository dan selalu mengembalikan Result<T>.
 */

import type { ProfileRepository, ProfileData, ProfileUpdateData } from '@/repositories/interfaces/ProfileRepository';
import type { User } from '@/domain/entities/User';
import { userFromRecord } from '@/domain/entities/User';
import { ok, fail, type Result } from '@/lib/result';

export class ProfileService {
  private readonly profileRepository: ProfileRepository;

  constructor(profileRepository: ProfileRepository) {
    this.profileRepository = profileRepository;
  }

  /** Profil milik user sendiri; NOT_FOUND jika belum ada. */
  async getProfile(userId: string): Promise<Result<ProfileData>> {
    const profile = await this.profileRepository.findByUserId(userId);
    if (!profile) {
      return fail('NOT_FOUND', 'Profil pengguna tidak ditemukan.');
    }
    return ok(profile);
  }

  /** Profil milik user sendiri sebagai entitas User (untuk halaman server). */
  async getUser(userId: string): Promise<Result<User>> {
    const result = await this.getProfile(userId);
    if (!result.ok) return result;

    const user = userFromRecord({
      id: result.data.id,
      email: result.data.email,
      display_name: result.data.displayName,
      theme_preference: result.data.themePreference,
      avatar_url: result.data.avatarUrl,
      created_at: result.data.createdAt,
    });

    if (!user) {
      return fail('INTERNAL', 'Data profil tidak valid.');
    }
    return ok(user);
  }

  /** Ubah profil milik user sendiri (nama tampilan, avatar, tema). */
  async updateProfile(userId: string, data: ProfileUpdateData): Promise<Result<ProfileData>> {
    // Profil harus ada dulu; trigger database yang membuat profil.
    const existing = await this.profileRepository.findByUserId(userId);
    if (!existing) {
      return fail('NOT_FOUND', 'Profil pengguna tidak ditemukan.');
    }

    const updated = await this.profileRepository.update(userId, data);
    if (!updated) {
      console.error('[service/profile] gagal pada tahap: update');
      return fail('INTERNAL', 'Gagal menyimpan profil. Silakan coba lagi.');
    }
    return ok(updated);
  }
}
