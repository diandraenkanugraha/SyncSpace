/**
 * Unit test untuk result.ts.
 * PRD: Vitest, test ok(), fail(), pemetaan status HTTP.
 */

import { describe, it, expect } from 'vitest';
import { ok, fail, errorCodeToStatus, type Result, type ErrorCode } from '@/lib/result';

describe('result.ts', () => {
  describe('ok()', () => {
    it('membuat Result sukses dengan data', () => {
      const result = ok(42);
      expect(result.ok).toBe(true);
      if (result.ok) expect(result.data).toBe(42);
    });

    it('membuat Result sukses dengan objek kompleks', () => {
      const data = { foo: 'bar', num: 1 };
      const result = ok(data);
      expect(result.ok).toBe(true);
      if (result.ok) expect(result.data).toEqual(data);
    });
  });

  describe('fail()', () => {
    const codes: ErrorCode[] = [
      'VALIDATION_ERROR',
      'UNAUTHENTICATED',
      'FORBIDDEN',
      'NOT_FOUND',
      'CONFLICT',
      'INTERNAL',
    ];

    it.each(codes)('membuat Result gagal dengan code %s', (code) => {
      const result = fail(code, 'pesan error');
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe(code);
        expect(result.error.message).toBe('pesan error');
      }
    });
  });

  describe('errorCodeToStatus()', () => {
    const mapping: Array<[ErrorCode, number]> = [
      ['VALIDATION_ERROR', 400],
      ['UNAUTHENTICATED', 401],
      ['FORBIDDEN', 403],
      ['NOT_FOUND', 404],
      ['CONFLICT', 409],
      ['INTERNAL', 500],
    ];

    it.each(mapping)('memetakan %s ke status %d', (code, expected) => {
      expect(errorCodeToStatus(code)).toBe(expected);
    });

    it('mengembalikan 500 untuk code tidak dikenal (fallback INTERNAL)', () => {
      // @ts-expect-error testing fallback
      expect(errorCodeToStatus('UNKNOWN')).toBe(500);
    });
  });

  describe('Result type guard', () => {
    it('type guard berfungsi untuk Result<T>', () => {
      const r: Result<string> = ok('hello');
      if (r.ok) {
        expect(typeof r.data).toBe('string');
      } else {
        expect(r.error.code).toBeDefined();
      }
    });
  });
});