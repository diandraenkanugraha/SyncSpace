/**
 * Unit test validasi format ekspor laporan (M7, US-I1).
 * Hanya csv/txt yang diterima; selain itu 400 lewat Controller.
 */

import { describe, it, expect } from 'vitest';
import { reportFormatSchema } from '@/controllers/reportController';

describe('reportFormatSchema', () => {
  it('menerima csv dan txt', () => {
    expect(reportFormatSchema.safeParse('csv').success).toBe(true);
    expect(reportFormatSchema.safeParse('txt').success).toBe(true);
  });

  it('menolak format lain dan format kosong', () => {
    expect(reportFormatSchema.safeParse('pdf').success).toBe(false);
    expect(reportFormatSchema.safeParse('').success).toBe(false);
    expect(reportFormatSchema.safeParse(null).success).toBe(false);
  });
});
