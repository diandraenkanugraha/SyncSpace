/**
 * Unit test escape pola pencarian LIKE (M6, US-C2).
 * Teks pengguna harus dicari sebagai teks biasa, bukan wildcard.
 */

import { describe, it, expect } from 'vitest';
import { escapeLikePattern } from '@/repositories/supabase/SupabaseDocumentRepository';

describe('escapeLikePattern', () => {
  it('membiarkan teks biasa', () => {
    expect(escapeLikePattern('rapat mingguan')).toBe('rapat mingguan');
  });

  it('meng-escape %, _, dan backslash', () => {
    expect(escapeLikePattern('100%')).toBe('100\\%');
    expect(escapeLikePattern('a_b')).toBe('a\\_b');
    expect(escapeLikePattern('a\\b')).toBe('a\\\\b');
  });

  it('meng-escape semua kemunculan', () => {
    expect(escapeLikePattern('%_\\%_')).toBe('\\%\\_\\\\\\%\\_');
  });
});
