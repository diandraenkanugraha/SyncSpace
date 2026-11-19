/**
 * Unit test formatActivity (fungsi murni, metadata dari Service M5).
 */

import { describe, it, expect } from 'vitest';
import { formatActivity } from '@/lib/utils/activity';

describe('formatActivity', () => {
  it('created/updated/deleted/commented memakai title', () => {
    expect(formatActivity({ action: 'created', metadata: { title: 'Rancang DB' } })).toBe(
      'Membuat task "Rancang DB"',
    );
    expect(formatActivity({ action: 'updated', metadata: { title: 'Rancang DB' } })).toBe(
      'Memperbarui task "Rancang DB"',
    );
    expect(formatActivity({ action: 'deleted', metadata: { title: 'Rancang DB' } })).toBe(
      'Menghapus task "Rancang DB"',
    );
    expect(formatActivity({ action: 'commented', metadata: { title: 'Rancang DB' } })).toBe(
      'Mengomentari task "Rancang DB"',
    );
  });

  it('moved memakai from dan to', () => {
    expect(formatActivity({ action: 'moved', metadata: { from: 'To Do', to: 'Done' } })).toBe(
      'Memindahkan task dari kolom "To Do" ke "Done"',
    );
  });

  it('metadata kosong tetap menghasilkan kalimat yang terbaca', () => {
    expect(formatActivity({ action: 'created', metadata: null })).toBe('Membuat task');
    expect(formatActivity({ action: 'moved', metadata: null })).toBe('Memindahkan task ke kolom lain');
    expect(formatActivity({ action: 'role_changed', metadata: null })).toBe('Mengubah peran anggota');
  });

  it('anggota memakai label peran', () => {
    expect(formatActivity({ action: 'member_added', metadata: { role: 'admin' } })).toBe(
      'Menambahkan anggota baru sebagai Admin',
    );
    expect(formatActivity({ action: 'member_removed', metadata: null })).toBe(
      'Menghapus anggota dari workspace',
    );
    expect(formatActivity({ action: 'role_changed', metadata: { from: 'member', to: 'admin' } })).toBe(
      'Mengubah peran anggota dari Member menjadi Admin',
    );
  });

  it('aksi tidak dikenal memakai kalimat umum', () => {
    expect(formatActivity({ action: 'unknown', metadata: null })).toBe('Melakukan aktivitas');
  });
});
