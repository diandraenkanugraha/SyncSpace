/**
 * Unit test controllerHelpers: Cache-Control header di semua respons API.
 */

import { describe, it, expect } from 'vitest';
import { resultToResponse, zodToResult } from '@/controllers/controllerHelpers';
import { ok, fail } from '@/lib/result';
import { z } from 'zod';

describe('controllerHelpers', () => {
  describe('resultToResponse', () => {
    it('respons sukses memiliki header Cache-Control: no-store', () => {
      const response = resultToResponse(ok({ foo: 'bar' }));
      expect(response.headers.get('Cache-Control')).toBe('no-store');
    });

    it('respons error memiliki header Cache-Control: no-store', () => {
      const response = resultToResponse(fail('NOT_FOUND', 'Tidak ditemukan'));
      expect(response.headers.get('Cache-Control')).toBe('no-store');
    });

    it('kode error berbeda tetap memiliki header Cache-Control: no-store', () => {
      const codes = ['VALIDATION_ERROR', 'UNAUTHENTICATED', 'FORBIDDEN', 'CONFLICT', 'INTERNAL'] as const;
      for (const code of codes) {
        const response = resultToResponse(fail(code, 'pesan'));
        expect(response.headers.get('Cache-Control')).toBe('no-store');
      }
    });
  });

  describe('zodToResult', () => {
    it('hasil zodToResult juga punya header saat dipakai via resultToResponse', () => {
      const schema = z.object({ name: z.string().min(1) });
      const parsed = schema.safeParse({});
      if (!parsed.error) throw new Error('Test setup failed: expected validation error');
      const result = zodToResult(parsed.error);
      const response = resultToResponse(result);
      expect(response.headers.get('Cache-Control')).toBe('no-store');
    });
  });
});