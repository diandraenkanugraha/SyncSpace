/**
 * Unit test formatRelativeTime (fungsi murni; now sebagai parameter).
 */

import { describe, it, expect } from 'vitest';
import { formatRelativeTime } from '@/lib/utils/time';

const now = new Date('2026-11-20T04:00:00Z'); // 20 Nov 2026, 11.00 WIB

describe('formatRelativeTime', () => {
  it('kurang dari satu menit -> baru saja', () => {
    expect(formatRelativeTime('2026-11-20T03:59:30Z', now)).toBe('baru saja');
  });

  it('menit', () => {
    expect(formatRelativeTime('2026-11-20T03:55:00Z', now)).toBe('5 menit lalu');
    expect(formatRelativeTime('2026-11-20T03:01:00Z', now)).toBe('59 menit lalu');
  });

  it('jam', () => {
    expect(formatRelativeTime('2026-11-20T02:00:00Z', now)).toBe('2 jam lalu');
  });

  it('kemarin (hari WIB)', () => {
    expect(formatRelativeTime('2026-11-19T04:00:00Z', now)).toBe('kemarin');
  });

  it('lebih lama -> tanggal Indonesia', () => {
    expect(formatRelativeTime('2026-11-05T04:00:00Z', now)).toBe('5 Nov 2026');
  });

  it('waktu masa depan diperlakukan baru saja', () => {
    expect(formatRelativeTime('2026-11-20T05:00:00Z', now)).toBe('baru saja');
  });

  it('tanggal tidak valid -> error', () => {
    expect(() => formatRelativeTime('bukan-tanggal', now)).toThrow();
  });
});
