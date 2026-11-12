/**
 * AuthService (M1, disetujui pemilik proyek).
 * Aturan bisnis registrasi, login, logout. Bergantung pada interface
 * repository (bukan implementasi Supabase) dan selalu mengembalikan Result<T>.
 * Pesan untuk pengguna berbahasa Indonesia; pesan mentah Supabase tidak
 * diteruskan ke respons.
 */

import type { AuthRepository } from '@/repositories/interfaces/AuthRepository';
import type { ProfileRepository } from '@/repositories/interfaces/ProfileRepository';
import type { User } from '@/domain/entities/User';
import { userFromRecord } from '@/domain/entities/User';
import { ok, fail, type Result } from '@/lib/result';

export class AuthService {
  private readonly authRepository: AuthRepository;
  private readonly profileRepository: ProfileRepository;

  constructor(authRepository: AuthRepository, profileRepository: ProfileRepository) {
    this.authRepository = authRepository;
    this.profileRepository = profileRepository;
  }

  /**
   * Registrasi akun baru. Profil dan Workspace Pribadi dibuat trigger
   * database; di sini hanya membaca hasilnya.
   */
  async register(email: string, password: string, displayName: string): Promise<Result<User>> {
    const authResult = await this.authRepository.signUp(email, password, displayName);

    if (!authResult.ok) {
      if (authResult.code === 'user_already_exists') {
        return fail('CONFLICT', 'Email sudah terdaftar. Silakan login.');
      }
      if (authResult.code === 'weak_password') {
        return fail('VALIDATION_ERROR', 'Password minimal 8 karakter.');
      }
      return fail('INTERNAL', 'Registrasi gagal. Silakan coba lagi.');
    }

    // Trigger harus sudah membuat profil; jika tidak ada, ini kegagalan internal.
    const profile = await this.profileRepository.findByUserId(authResult.userId);
    if (!profile) {
      console.error('[service/auth] profil tidak ditemukan pada tahap: register');
      return fail('INTERNAL', 'Registrasi gagal. Silakan coba lagi.');
    }

    const user = userFromRecord({
      id: profile.id,
      email: profile.email,
      display_name: profile.displayName,
      theme_preference: profile.themePreference,
      avatar_url: profile.avatarUrl,
      created_at: profile.createdAt,
    });

    if (!user) {
      console.error('[service/auth] profil tidak valid pada tahap: register');
      return fail('INTERNAL', 'Registrasi gagal. Silakan coba lagi.');
    }

    return ok(user);
  }

  /** Login dengan email dan password. Pesan gagal selalu generik. */
  async login(email: string, password: string): Promise<Result<User>> {
    const authResult = await this.authRepository.signIn(email, password);

    if (!authResult.ok) {
      // invalid_credentials atau kode lain -> pesan sama, tidak membocorkan
      // mana yang salah (email atau password). PRD US-A2.
      return fail('UNAUTHENTICATED', 'Email atau password salah.');
    }

    const profile = await this.profileRepository.findByUserId(authResult.userId);
    if (!profile) {
      console.error('[service/auth] profil tidak ditemukan pada tahap: login');
      return fail('NOT_FOUND', 'Profil pengguna tidak ditemukan.');
    }

    const user = userFromRecord({
      id: profile.id,
      email: profile.email,
      display_name: profile.displayName,
      theme_preference: profile.themePreference,
      avatar_url: profile.avatarUrl,
      created_at: profile.createdAt,
    });

    if (!user) {
      console.error('[service/auth] profil tidak valid pada tahap: login');
      return fail('INTERNAL', 'Login gagal. Silakan coba lagi.');
    }

    return ok(user);
  }

  /** Keluar: menghapus cookie sesi lewat repository. */
  async logout(): Promise<Result<null>> {
    await this.authRepository.signOut();
    return ok(null);
  }
}
