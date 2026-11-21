/**
 * Unit test fungsi murni parseContentDispositionFilename (M7, US-I1).
 */

import { describe, it, expect } from 'vitest';
import { parseContentDispositionFilename } from '@/lib/utils/downloadFilename';

describe('parseContentDispositionFilename', () => {
  it('header normal berkutip', () => {
    expect(
      parseContentDispositionFilename(
        'attachment; filename="laporan-board-2026-11-21.csv"',
      ),
    ).toBe('laporan-board-2026-11-21.csv');
  });

  it('tanpa tanda kutip berakhir di titik koma', () => {
    expect(
      parseContentDispositionFilename('attachment; filename=laporan.txt; size=10'),
    ).toBe('laporan.txt');
    expect(parseContentDispositionFilename('attachment; filename=laporan.txt')).toBe(
      'laporan.txt',
    );
  });

  it('header null atau kosong -> null', () => {
    expect(parseContentDispositionFilename(null)).toBeNull();
    expect(parseContentDispositionFilename(undefined)).toBeNull();
    expect(parseContentDispositionFilename('')).toBeNull();
  });

  it('tanpa parameter filename -> null', () => {
    expect(parseContentDispositionFilename('attachment')).toBeNull();
    expect(parseContentDispositionFilename('attachment; filename=')).toBeNull();
  });

  it('filename* saja -> null', () => {
    expect(
      parseContentDispositionFilename("attachment; filename*=UTF-8''x.csv"),
    ).toBeNull();
  });

  it('nilai mengandung "/" atau "\\" -> null', () => {
    expect(parseContentDispositionFilename('attachment; filename="a/b.csv"')).toBeNull();
    expect(parseContentDispositionFilename('attachment; filename=a\\b.csv')).toBeNull();
  });

  it('filename dengan karakter aneh tetap utuh', () => {
    expect(
      parseContentDispositionFilename(
        'attachment; filename="laporan (1) - a&b_café.csv"',
      ),
    ).toBe('laporan (1) - a&b_café.csv');
  });
});
