/**
 * Unit test AuthService dengan repository palsu in-memory (tanpa database).
 * Jalur: sukses, email duplikat -> CONFLICT, login gagal -> pesan generik,
 * profil tidak ada -> NOT_FOUND.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { AuthService } from '@/services/AuthService';
import { InMemoryAuthRepository } from '../../fakes/InMemoryAuthRepository';
import { InMemoryProfileRepository } from '../../fakes/InMemoryProfileRepository';
import { ThemePreference } from '@/domain/enums/ThemePreference';

let authRepo: InMemoryAuthRepository;
let profileRepo: InMemoryProfileRepository;
let service: AuthService;

/** Tambahkan profil seolah dibuat trigger database. */
function seedProfile(id: string, email: string, displayName = 'Budi') {
  profileRepo.seed({
    id,
    email,
    displayName,
    themePreference: ThemePreference.System,
    avatarUrl: null,
    createdAt: '2026-11-12T00:00:00.000Z',
  });
}

describe('AuthService', () => {
  beforeEach(() => {
    profileRepo = new InMemoryProfileRepository();
    authRepo = new InMemoryAuthRepository(profileRepo);
    service = new AuthService(authRepo, profileRepo);
  });

  describe('register()', () => {
    it('sukses: mengembalikan User dari profil hasil trigger', async () => {
      const result = await service.register('budi@example.com', 'rahasia12', 'Budi');
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.data.email).toBe('budi@example.com');
        expect(result.data.displayName).toBe('Budi');
      }
    });

    it('sukses: profil tersedia setelah signUp (trigger database)', async () => {
      await service.register('budi@example.com', 'rahasia12', 'Budi');
      // Fake repository: id = user-1 (bukan email).
      expect(profileRepo.profiles.has('user-1')).toBe(true);
    });

    it('email duplikat -> CONFLICT dengan pesan jelas', async () => {
      // signUp pertama sukses; fake trigger membuat profil.
      await service.register('budi@example.com', 'rahasia12', 'Budi');

      const result = await service.register('budi@example.com', 'rahasia12', 'Budi');
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe('CONFLICT');
        expect(result.error.message).toBe('Email sudah terdaftar. Silakan login.');
      }
    });

    it('email duplikat dari konfigurasi fake -> CONFLICT tanpa membuat profil baru', async () => {
      authRepo.duplicateEmailOnSignUp = true;
      const result = await service.register('ada@example.com', 'rahasia12', 'Budi');
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe('CONFLICT');
      expect(profileRepo.profiles.size).toBe(0);
    });

    it('password lemah -> VALIDATION_ERROR', async () => {
      authRepo.weakPasswordOnSignUp = true;
      const result = await service.register('budi@example.com', '12345678', 'Budi');
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe('VALIDATION_ERROR');
        expect(result.error.message).toBe('Password minimal 8 karakter.');
      }
    });

    it('kegagalan umum -> INTERNAL dengan pesan Indonesia', async () => {
      authRepo.failSignUp = true;
      const result = await service.register('budi@example.com', 'rahasia12', 'Budi');
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe('INTERNAL');
        expect(result.error.message).toBe('Registrasi gagal. Silakan coba lagi.');
      }
    });

    it('signUp sukses tapi profil tidak ada -> INTERNAL (trigger gagal)', async () => {
      authRepo.skipProfileSeedOnSignUp = true;
      const result = await service.register('budi@example.com', 'rahasia12', 'Budi');
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe('INTERNAL');
    });
  });

  describe('login()', () => {
    it('sukses: mengembalikan User dengan tema dari profil', async () => {
      authRepo.accounts.set('budi@example.com', 'rahasia12');
      seedProfile('budi@example.com', 'budi@example.com');
      profileRepo.profiles.get('budi@example.com')!.themePreference = ThemePreference.Dark;

      const result = await service.login('budi@example.com', 'rahasia12');
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.data.displayName).toBe('Budi');
        expect(result.data.themePreference).toBe('dark');
      }
    });

    it('kredensial salah -> UNAUTHENTICATED dengan pesan generik', async () => {
      authRepo.accounts.set('budi@example.com', 'rahasia12');

      // Password salah.
      const wrongPassword = await service.login('budi@example.com', 'salah-banget');
      // Email tidak terdaftar.
      const unknownEmail = await service.login('tidakada@example.com', 'rahasia12');

      for (const result of [wrongPassword, unknownEmail]) {
        expect(result.ok).toBe(false);
        if (!result.ok) {
          expect(result.error.code).toBe('UNAUTHENTICATED');
          // Tidak membocorkan mana yang salah.
          expect(result.error.message).toBe('Email atau password salah.');
        }
      }
    });

    it('login sukses tapi profil tidak ada -> NOT_FOUND', async () => {
      authRepo.accounts.set('budi@example.com', 'rahasia12');
      const result = await service.login('budi@example.com', 'rahasia12');
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe('NOT_FOUND');
        expect(result.error.message).toBe('Profil pengguna tidak ditemukan.');
      }
    });
  });

  describe('logout()', () => {
    it('sukses: menghapus sesi di repository', async () => {
      authRepo.signedInEmail = 'budi@example.com';
      const result = await service.logout();
      expect(result.ok).toBe(true);
      expect(authRepo.signedInEmail).toBeNull();
    });
  });
});
