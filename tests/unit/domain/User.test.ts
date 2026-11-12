/**
 * Unit test entitas User (tanpa database).
 * Encapsulation: state private; perubahan lewat method yang memvalidasi.
 */

import { describe, it, expect } from 'vitest';
import { User, userFromRecord } from '@/domain/entities/User';
import { ThemePreference } from '@/domain/enums/ThemePreference';

const VALID_RECORD = {
  id: '00000000-0000-0000-0000-000000000001',
  email: 'budi@example.com',
  display_name: 'Budi',
  theme_preference: 'system',
  avatar_url: null as string | null,
  created_at: '2026-11-12T00:00:00.000Z',
};

describe('User', () => {
  describe('konstruksi', () => {
    it('menerima data valid', () => {
      const user = new User(VALID_RECORD.id, 'budi@example.com', 'Budi');
      expect(user.id).toBe(VALID_RECORD.id);
      expect(user.email).toBe('budi@example.com');
      expect(user.displayName).toBe('Budi');
      expect(user.themePreference).toBe(ThemePreference.System);
    });

    it('menolak nama tampilan kosong setelah trim', () => {
      expect(() => new User(VALID_RECORD.id, 'budi@example.com', '   ')).toThrow(
        'Nama tampilan harus 1-60 karakter.',
      );
    });

    it('menolak nama tampilan lebih dari 60 karakter', () => {
      const name = 'a'.repeat(61);
      expect(() => new User(VALID_RECORD.id, 'budi@example.com', name)).toThrow(
        'Nama tampilan harus 1-60 karakter.',
      );
    });

    it('menerima nama tampilan tepat 60 karakter', () => {
      const name = 'a'.repeat(60);
      const user = new User(VALID_RECORD.id, 'budi@example.com', name);
      expect(user.displayName).toBe(name);
    });

    it('menolak email tidak valid', () => {
      expect(() => new User(VALID_RECORD.id, 'bukan-email', 'Budi')).toThrow(
        'Email tidak valid.',
      );
    });

    it('menolak id kosong', () => {
      expect(() => new User('   ', 'budi@example.com', 'Budi')).toThrow(
        'ID pengguna tidak boleh kosong.',
      );
    });

    it('menolak avatar_url bukan http/https', () => {
      expect(() => new User(VALID_RECORD.id, 'budi@example.com', 'Budi', null, 'ftp://x')).toThrow(
        'URL avatar tidak valid.',
      );
    });

    it('menerima avatar_url http', () => {
      const user = new User(
        VALID_RECORD.id,
        'budi@example.com',
        'Budi',
        null,
        'http://contoh.com/a.png',
      );
      expect(user.avatarUrl).toBe('http://contoh.com/a.png');
    });
  });

  describe('changeDisplayName()', () => {
    it('mengubah nama tampilan yang valid', () => {
      const user = new User(VALID_RECORD.id, 'budi@example.com', 'Budi');
      user.changeDisplayName('Siti  ');
      expect(user.displayName).toBe('Siti');
    });

    it('menolak nama baru lebih dari 60 karakter', () => {
      const user = new User(VALID_RECORD.id, 'budi@example.com', 'Budi');
      expect(() => user.changeDisplayName('a'.repeat(61))).toThrow(
        'Nama tampilan harus 1-60 karakter.',
      );
      expect(user.displayName).toBe('Budi');
    });
  });

  describe('changeTheme()', () => {
    it('mengubah tema ke light dan dark', () => {
      const user = new User(VALID_RECORD.id, 'budi@example.com', 'Budi');
      user.changeTheme(ThemePreference.Light);
      expect(user.themePreference).toBe(ThemePreference.Light);
      user.changeTheme(ThemePreference.Dark);
      expect(user.themePreference).toBe(ThemePreference.Dark);
    });

    it('menolak nilai tema tidak valid', () => {
      const user = new User(VALID_RECORD.id, 'budi@example.com', 'Budi');
      expect(() =>
        user.changeTheme('blue' as ThemePreference),
      ).toThrow('Preferensi tema tidak valid.');
      expect(user.themePreference).toBe(ThemePreference.System);
    });
  });

  describe('changeAvatar()', () => {
    it('menerima null untuk menghapus avatar', () => {
      const user = new User(
        VALID_RECORD.id,
        'budi@example.com',
        'Budi',
        null,
        'http://contoh.com/a.png',
      );
      user.changeAvatar(null);
      expect(user.avatarUrl).toBeNull();
    });

    it('menolak url bukan http/https', () => {
      const user = new User(VALID_RECORD.id, 'budi@example.com', 'Budi');
      expect(() => user.changeAvatar('javascript:alert(1)')).toThrow('URL avatar tidak valid.');
    });
  });

  describe('userFromRecord()', () => {
    it('membangun User dari baris profil', () => {
      const user = userFromRecord(VALID_RECORD);
      expect(user).not.toBeNull();
      expect(user?.displayName).toBe('Budi');
    });

    it('mengembalikan null untuk baris tidak valid', () => {
      const broken = { ...VALID_RECORD, display_name: '' };
      expect(userFromRecord(broken)).toBeNull();
    });

    it('tema tidak dikenal jatuh ke system', () => {
      const record = { ...VALID_RECORD, theme_preference: 'bluish' };
      const user = userFromRecord(record);
      expect(user?.themePreference).toBe(ThemePreference.System);
    });
  });
});
