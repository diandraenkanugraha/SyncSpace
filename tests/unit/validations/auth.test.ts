/**
 * Unit test skema zod (v4) untuk auth dan profil, tanpa database.
 * Aturan PRD Bagian 6: password min 8, nama tampilan 1-60, tema light/dark/system.
 */

import { describe, it, expect } from 'vitest';
import {
  registerSchema,
  loginSchema,
  updateProfileSchema,
} from '@/lib/validations/auth';

describe('registerSchema', () => {
  it('menerima data valid', () => {
    const parsed = registerSchema.safeParse({
      displayName: '  Budi  ',
      email: 'BUDI@Example.com',
      password: 'rahasia12',
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.displayName).toBe('Budi'); // trim
      expect(parsed.data.email).toBe('budi@example.com'); // lowercase
    }
  });

  it.each([7, 3, 1])('menolak password %d karakter', (length) => {
    const parsed = registerSchema.safeParse({
      displayName: 'Budi',
      email: 'budi@example.com',
      password: 'a'.repeat(length),
    });
    expect(parsed.success).toBe(false);
  });

  it('menerima password tepat 8 karakter', () => {
    const parsed = registerSchema.safeParse({
      displayName: 'Budi',
      email: 'budi@example.com',
      password: 'a'.repeat(8),
    });
    expect(parsed.success).toBe(true);
  });

  it('menolak email tidak valid', () => {
    const parsed = registerSchema.safeParse({
      displayName: 'Budi',
      email: 'bukan-email',
      password: 'rahasia12',
    });
    expect(parsed.success).toBe(false);
  });

  it.each([
    ['displayName kosong', ''],
    ['displayName hanya spasi', '   '],
  ])('menolak %s', (_label, displayName) => {
    const parsed = registerSchema.safeParse({
      displayName,
      email: 'budi@example.com',
      password: 'rahasia12',
    });
    expect(parsed.success).toBe(false);
  });

  it('menolak displayName 61 karakter', () => {
    const parsed = registerSchema.safeParse({
      displayName: 'a'.repeat(61),
      email: 'budi@example.com',
      password: 'rahasia12',
    });
    expect(parsed.success).toBe(false);
  });

  it('menerima displayName tepat 60 karakter', () => {
    const parsed = registerSchema.safeParse({
      displayName: 'a'.repeat(60),
      email: 'budi@example.com',
      password: 'rahasia12',
    });
    expect(parsed.success).toBe(true);
  });

  it('pesan error berbahasa Indonesia', () => {
    const parsed = registerSchema.safeParse({
      displayName: 'Budi',
      email: 'salah',
      password: 'a'.repeat(7),
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const messages = parsed.error.issues.map((issue) => issue.message);
      expect(messages).toContain('Format email tidak valid.');
      expect(messages).toContain('Password minimal 8 karakter.');
    }
  });
});

describe('loginSchema', () => {
  it('menerima data valid', () => {
    const parsed = loginSchema.safeParse({
      email: 'budi@example.com',
      password: 'rahasia12',
    });
    expect(parsed.success).toBe(true);
  });

  it('menolak password 7 karakter', () => {
    const parsed = loginSchema.safeParse({
      email: 'budi@example.com',
      password: 'a'.repeat(7),
    });
    expect(parsed.success).toBe(false);
  });

  it('menolak email tidak valid', () => {
    const parsed = loginSchema.safeParse({ email: 'salah', password: 'rahasia12' });
    expect(parsed.success).toBe(false);
  });
});

describe('updateProfileSchema', () => {
  it('menerima nama tampilan valid', () => {
    const parsed = updateProfileSchema.safeParse({ displayName: 'Budi Baru' });
    expect(parsed.success).toBe(true);
  });

  it('menolak nama tampilan 61 karakter', () => {
    const parsed = updateProfileSchema.safeParse({ displayName: 'a'.repeat(61) });
    expect(parsed.success).toBe(false);
  });

  it('menerima tema yang valid (light, dark, system)', () => {
    expect(updateProfileSchema.safeParse({ themePreference: 'light' }).success).toBe(true);
    expect(updateProfileSchema.safeParse({ themePreference: 'dark' }).success).toBe(true);
    expect(updateProfileSchema.safeParse({ themePreference: 'system' }).success).toBe(true);
  });

  it('menolak tema tidak dikenal', () => {
    const parsed = updateProfileSchema.safeParse({ themePreference: 'blue' });
    expect(parsed.success).toBe(false);
  });

  it('menerima avatarUrl http/https dan null', () => {
    expect(updateProfileSchema.safeParse({ avatarUrl: 'http://contoh.com/a.png' }).success).toBe(true);
    expect(updateProfileSchema.safeParse({ avatarUrl: 'https://contoh.com/a.png' }).success).toBe(true);
    expect(updateProfileSchema.safeParse({ avatarUrl: null }).success).toBe(true);
  });

  it.each([
    ['bukan url', 'bukan-url'],
    ['protokol selain http/https', 'ftp://contoh.com/a.png'],
    ['lebih dari 2048 karakter', `https://contoh.com/${'a'.repeat(2100)}`],
  ])('menolak avatarUrl %s', (_label, avatarUrl) => {
    const parsed = updateProfileSchema.safeParse({ avatarUrl });
    expect(parsed.success).toBe(false);
  });

  it('menolak body tanpa field mana pun', () => {
    const parsed = updateProfileSchema.safeParse({});
    expect(parsed.success).toBe(false);
  });
});
