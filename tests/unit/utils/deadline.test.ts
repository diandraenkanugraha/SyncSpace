/**
 * Unit test util posisi dan deadline WIB (fungsi murni; now sebagai parameter).
 * Kasus tepi: pergantian hari WIB vs UTC.
 */

import { describe, it, expect } from 'vitest';
import { positionAtEnd } from '@/lib/utils/position';
import { toWibIso, splitWib, formatDeadline } from '@/lib/utils/deadline';

describe('positionAtEnd', () => {
  it('daftar kosong -> 1000', () => {
    expect(positionAtEnd([])).toBe(1000);
  });

  it('maksimum + 1000', () => {
    expect(positionAtEnd([1000, 2000, 3000])).toBe(4000);
    expect(positionAtEnd([1500.5])).toBe(2500.5);
  });
});

describe('toWibIso', () => {
  it('default jam 23.59 WIB', () => {
    expect(toWibIso('2026-11-20')).toBe('2026-11-20T23:59:00+07:00');
  });

  it('jam tertentu', () => {
    expect(toWibIso('2026-11-20', '08:30')).toBe('2026-11-20T08:30:00+07:00');
  });

  it('hasil splitWib kembali ke nilai semula (round-trip)', () => {
    const iso = toWibIso('2026-11-20', '23:59');
    expect(splitWib(iso)).toEqual({ date: '2026-11-20', time: '23:59' });
  });

  it('format tidak valid -> error', () => {
    expect(() => toWibIso('20-11-2026')).toThrow();
    expect(() => toWibIso('2026-11-20', '25:00')).toThrow();
  });
});

describe('splitWib', () => {
  it('Z dan +07:00 dipecah ke wall-clock WIB yang sama', () => {
    const fromZ = splitWib('2026-11-20T16:59:00Z');
    const fromWib = splitWib('2026-11-20T23:59:00+07:00');
    expect(fromZ).toEqual({ date: '2026-11-20', time: '23:59' });
    expect(fromWib).toEqual({ date: '2026-11-20', time: '23:59' });
  });

  it('kasus tepi: 17.00 UTC = tengah malam berikutnya WIB (pergantian hari)', () => {
    expect(splitWib('2026-11-20T17:00:00Z')).toEqual({ date: '2026-11-21', time: '00:00' });
  });
});

describe('formatDeadline', () => {
  // "Sekarang" = 13 Nov 2026, 11.00 WIB.
  const now = new Date('2026-11-13T04:00:00Z');

  it('Hari ini', () => {
    expect(formatDeadline(toWibIso('2026-11-13'), now)).toBe('Hari ini, 23.59');
  });

  it('Besok', () => {
    expect(formatDeadline(toWibIso('2026-11-14'), now)).toBe('Besok, 23.59');
  });

  it('tanggal lain (bulan Indonesia singkat)', () => {
    expect(formatDeadline(toWibIso('2026-11-20'), now)).toBe('20 Nov 2026, 23.59');
    expect(formatDeadline(toWibIso('2027-01-05'), now)).toBe('5 Jan 2027, 23.59');
  });

  it('tanggal lampau tetap tanggal + jam', () => {
    expect(formatDeadline(toWibIso('2026-11-10'), now)).toBe('10 Nov 2026, 23.59');
  });

  it('pergantian hari WIB vs UTC: deadline pukul 01.00 WIB setelah tengah malam', () => {
    // now = 12 Nov 2026 20.00 WIB; deadline = 13 Nov 01.00 WIB (17.00 UTC 12 Nov).
    const nowLate = new Date('2026-11-12T13:00:00Z');
    const deadline = toWibIso('2026-11-13', '01:00');
    expect(formatDeadline(deadline, nowLate)).toBe('Besok, 01.00');

    // UTC masih 12 Nov, tapi WIB sudah 13 Nov: harus "Hari ini".
    const nowAfterMidnight = new Date('2026-11-12T18:00:00Z'); // 13 Nov 01.00 WIB
    expect(formatDeadline(deadline, nowAfterMidnight)).toBe('Hari ini, 01.00');
  });
});
