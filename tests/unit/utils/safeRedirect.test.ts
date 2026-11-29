/**
 * Unit test untuk safeRedirect.ts.
 * Mencegah open redirect pada parameter ?next= halaman login.
 */

import { describe, it, expect } from 'vitest';
import { safeNextPath } from '@/lib/utils/safeRedirect';

describe('safeNextPath', () => {
  describe('path valid', () => {
    // Urutan tuple: [input, hasil yang diharapkan].
    const cases: Array<[string, string]> = [
      ['/dashboard', '/dashboard'],
      ['/settings?x=1', '/settings?x=1'],
      ['/login', '/login'],
    ];

    it.each(cases)('menerima %s dan mengembalikan %s', (input, expected) => {
      expect(safeNextPath(input)).toBe(expected);
    });
  });

  describe('path tidak valid -> "/dashboard"', () => {
    it('menolak "//evil.com"', () => {
      expect(safeNextPath('//evil.com')).toBe('/dashboard');
    });

    it('menolak "/\\evil.com" (backslash)', () => {
      expect(safeNextPath('/\\evil.com')).toBe('/dashboard');
    });

    it('menolak "https://evil.com"', () => {
      expect(safeNextPath('https://evil.com')).toBe('/dashboard');
    });

    it('menolak null', () => {
      expect(safeNextPath(null)).toBe('/dashboard');
    });

    it('menolak undefined', () => {
      expect(safeNextPath(undefined)).toBe('/dashboard');
    });

    it('menolak string kosong', () => {
      expect(safeNextPath('')).toBe('/dashboard');
    });

    it('menolak "//host"', () => {
      expect(safeNextPath('//host')).toBe('/dashboard');
    });

    it('menolak "/\\host" (backslash)', () => {
      expect(safeNextPath('/\\host')).toBe('/dashboard');
    });

    it('menolak backslash di tengah path', () => {
      expect(safeNextPath('/dash\\board')).toBe('/dashboard');
    });

    it('menolak "javascript:"', () => {
      expect(safeNextPath('javascript:alert(1)')).toBe('/dashboard');
    });

    it('menolak jalur dengan spasi di awal', () => {
      expect(safeNextPath(' /dashboard')).toBe('/dashboard');
    });

    it.each([
      ['tab', '/dash\tboard'],
      ['newline', '/dash\nboard'],
      ['carriage return', '/dash\rboard'],
      ['NUL', '/dash\0board'],
      ['DEL', '/dash\u007Fboard'],
    ])('menolak karakter kontrol %s', (_label, input) => {
      expect(safeNextPath(input)).toBe('/dashboard');
    });
  });
});
