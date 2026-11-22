/**
 * Unit test fungsi murni form dokumen (M6, US-C1).
 */

import { describe, it, expect } from 'vitest';
import { documentErrorMessage, getDocumentChanges } from '@/lib/utils/document';

describe('getDocumentChanges', () => {
  const original = { title: 'Rencana', content: 'Isi awal', category: 'Kerja' };

  it('tanpa perubahan -> objek kosong', () => {
    expect(
      getDocumentChanges(original, {
        title: 'Rencana',
        content: 'Isi awal',
        category: 'Kerja',
      }),
    ).toEqual({});
  });

  it('hanya field yang berubah yang dikembalikan', () => {
    expect(
      getDocumentChanges(original, {
        title: 'Rencana Baru',
        content: 'Isi awal',
        category: 'Kerja',
      }),
    ).toEqual({ title: 'Rencana Baru' });

    expect(
      getDocumentChanges(original, {
        title: 'Rencana',
        content: 'Isi baru',
        category: 'Kerja',
      }),
    ).toEqual({ content: 'Isi baru' });

    expect(
      getDocumentChanges(original, {
        title: 'Rencana',
        content: 'Isi awal',
        category: 'Pribadi',
      }),
    ).toEqual({ category: 'Pribadi' });
  });

  it('judul dan kategori di-trim sebelum dibandingkan', () => {
    expect(
      getDocumentChanges(
        { title: 'Rencana', content: '', category: null },
        { title: '  Rencana  ', content: '', category: '   ' },
      ),
    ).toEqual({});
  });

  it('kategori kosong mengirim null', () => {
    expect(
      getDocumentChanges(
        { title: 'Rencana', content: '', category: 'Kerja' },
        { title: 'Rencana', content: '', category: '   ' },
      ),
    ).toEqual({ category: null });
  });

  it('kategori baru dikirim setelah trim', () => {
    expect(
      getDocumentChanges(
        { title: 'Rencana', content: '', category: null },
        { title: 'Rencana', content: '', category: '  Kuliah  ' },
      ),
    ).toEqual({ category: 'Kuliah' });
  });

  it('perubahan jamak dikirim bersamaan', () => {
    expect(
      getDocumentChanges(original, {
        title: '  Baru  ',
        content: 'Isi baru',
        category: '',
      }),
    ).toEqual({ title: 'Baru', content: 'Isi baru', category: null });
  });
});

describe('documentErrorMessage', () => {
  it('400 memakai pesan validasi API', () => {
    expect(documentErrorMessage(400, 'Judul dokumen wajib diisi.')).toBe(
      'Judul dokumen wajib diisi.',
    );
  });

  it('400 tanpa pesan atau pesan kosong memakai fallback', () => {
    expect(documentErrorMessage(400)).toBe('Terjadi kesalahan. Silakan coba lagi.');
    expect(documentErrorMessage(400, '   ')).toBe('Terjadi kesalahan. Silakan coba lagi.');
  });

  it('401 meminta login ulang', () => {
    expect(documentErrorMessage(401)).toBe('Sesi Anda berakhir. Silakan login ulang.');
  });

  it('403 memakai pesan izin tetap', () => {
    expect(documentErrorMessage(403)).toBe('Anda tidak berhak melakukan aksi ini.');
  });

  it('404 memakai pesan dokumen tidak ditemukan', () => {
    expect(documentErrorMessage(404)).toBe('Dokumen tidak ditemukan.');
  });

  it('status lain dan status 0 memakai fallback', () => {
    expect(documentErrorMessage(0)).toBe('Terjadi kesalahan. Silakan coba lagi.');
    expect(documentErrorMessage(409)).toBe('Terjadi kesalahan. Silakan coba lagi.');
    expect(documentErrorMessage(500)).toBe('Terjadi kesalahan. Silakan coba lagi.');
    expect(documentErrorMessage(500, 'pesan mentah server')).toBe(
      'Terjadi kesalahan. Silakan coba lagi.',
    );
  });
});
