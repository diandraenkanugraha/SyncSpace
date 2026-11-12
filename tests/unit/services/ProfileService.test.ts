/**
 * Unit test ProfileService dengan repository palsu in-memory (tanpa database).
 * Jalur: profil ada, profil tidak ada -> NOT_FOUND, update sukses/gagal.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { ProfileService } from '@/services/ProfileService';
import { InMemoryProfileRepository } from '../../fakes/InMemoryProfileRepository';
import type { ProfileData } from '@/repositories/interfaces/ProfileRepository';
import { ThemePreference } from '@/domain/enums/ThemePreference';

let profileRepo: InMemoryProfileRepository;
let service: ProfileService;

function seedProfile(overrides: Partial<ProfileData> = {}): ProfileData {
  const profile: ProfileData = {
    id: 'budi',
    email: 'budi@example.com',
    displayName: 'Budi',
    themePreference: ThemePreference.System,
    avatarUrl: null,
    createdAt: '2026-11-12T00:00:00.000Z',
    ...overrides,
  };
  profileRepo.seed(profile);
  return profile;
}

describe('ProfileService', () => {
  beforeEach(() => {
    profileRepo = new InMemoryProfileRepository();
    service = new ProfileService(profileRepo);
  });

  describe('getProfile()', () => {
    it('sukses: mengembalikan profil', async () => {
      seedProfile();
      const result = await service.getProfile('budi');
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.data.displayName).toBe('Budi');
        expect(result.data.themePreference).toBe('system');
      }
    });

    it('profil tidak ada -> NOT_FOUND', async () => {
      const result = await service.getProfile('tidak-ada');
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe('NOT_FOUND');
        expect(result.error.message).toBe('Profil pengguna tidak ditemukan.');
      }
    });
  });

  describe('getUser()', () => {
    it('sukses: mengembalikan entitas User', async () => {
      seedProfile({ themePreference: ThemePreference.Dark });
      const result = await service.getUser('budi');
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.data.displayName).toBe('Budi');
        expect(result.data.themePreference).toBe('dark');
      }
    });

    it('profil tidak ada -> NOT_FOUND', async () => {
      const result = await service.getUser('tidak-ada');
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe('NOT_FOUND');
    });
  });

  describe('updateProfile()', () => {
    it('sukses: mengubah nama tampilan', async () => {
      seedProfile();
      const result = await service.updateProfile('budi', { displayName: 'Budi Baru' });
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.data.displayName).toBe('Budi Baru');
        expect(result.data.themePreference).toBe('system'); // tidak berubah
      }
    });

    it('sukses: mengubah preferensi tema', async () => {
      seedProfile();
      const result = await service.updateProfile('budi', { themePreference: ThemePreference.Dark });
      expect(result.ok).toBe(true);
      if (result.ok) expect(result.data.themePreference).toBe('dark');
    });

    it('sukses: mengubah avatarUrl dan menghapus dengan null', async () => {
      seedProfile();
      const set = await service.updateProfile('budi', {
        avatarUrl: 'https://contoh.com/a.png',
      });
      expect(set.ok).toBe(true);
      if (set.ok) expect(set.data.avatarUrl).toBe('https://contoh.com/a.png');

      const clear = await service.updateProfile('budi', { avatarUrl: null });
      expect(clear.ok).toBe(true);
      if (clear.ok) expect(clear.data.avatarUrl).toBeNull();
    });

    it('profil tidak ada -> NOT_FOUND (kode aplikasi tidak membuat profil)', async () => {
      const result = await service.updateProfile('tidak-ada', { displayName: 'Baru' });
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe('NOT_FOUND');
        expect(result.error.message).toBe('Profil pengguna tidak ditemukan.');
      }
    });

    it('gagal update di repository -> INTERNAL', async () => {
      seedProfile();
      profileRepo.failUpdate = true;
      const result = await service.updateProfile('budi', { displayName: 'Baru' });
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe('INTERNAL');
        expect(result.error.message).toBe('Gagal menyimpan profil. Silakan coba lagi.');
      }
    });
  });
});
