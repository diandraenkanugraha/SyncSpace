/**
 * Unit test fungsi murni tampilan analytics (M6 Fase C, US-G2).
 * Pesan galat, label aria progres, format angka Indonesia, dan label grafik.
 */

import { describe, it, expect } from 'vitest';
import {
  analyticsErrorMessage,
  chartAxisLabel,
  formatAnalyticsCount,
  progressAriaLabel,
} from '@/lib/utils/analyticsUi';

describe('analyticsErrorMessage', () => {
  it('401 -> sesi berakhir', () => {
    expect(analyticsErrorMessage(401)).toBe('Sesi Anda berakhir. Silakan login ulang.');
  });

  it('404 -> workspace tidak ditemukan', () => {
    expect(analyticsErrorMessage(404)).toBe('Workspace tidak ditemukan.');
  });

  it('status lain memakai pesan umum', () => {
    for (const status of [0, 400, 403, 500]) {
      expect(analyticsErrorMessage(status)).toBe('Terjadi kesalahan. Silakan coba lagi.');
    }
  });
});

describe('progressAriaLabel', () => {
  it('menyertakan label dan persentase', () => {
    expect(progressAriaLabel('Persentase selesai', 33)).toBe('Persentase selesai: 33%');
    expect(progressAriaLabel('Persentase selesai', 0)).toBe('Persentase selesai: 0%');
  });
});

describe('formatAnalyticsCount', () => {
  it('memakai pemisah ribuan Indonesia', () => {
    expect(formatAnalyticsCount(0)).toBe('0');
    expect(formatAnalyticsCount(42)).toBe('42');
    expect(formatAnalyticsCount(1234)).toBe('1.234');
    expect(formatAnalyticsCount(1000000)).toBe('1.000.000');
  });
});

describe('chartAxisLabel', () => {
  it('nama pendek dipertahankan dan di-trim', () => {
    expect(chartAxisLabel('To Do')).toBe('To Do');
    expect(chartAxisLabel('  Done  ')).toBe('Done');
  });

  it('nama panjang dipotong dengan elipsis sesuai batas', () => {
    expect(chartAxisLabel('In Progress Panjang')).toBe('In Progre…');
    expect(chartAxisLabel('In Progress Panjang', 6)).toBe('In Pr…');
    expect(chartAxisLabel('In Progress Panjang').length).toBeLessThanOrEqual(10);
  });
});
