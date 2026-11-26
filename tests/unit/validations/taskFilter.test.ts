/**
 * Unit test skema validasi taskFilterQuerySchema (M6, US-G1).
 * Menguji nilai valid, penanganan nilai kosong/spasi, penolakan input tidak valid,
 * dan pengabaian parameter tidak dikenal.
 */

import { describe, it, expect } from 'vitest';
import { taskFilterQuerySchema } from '@/lib/validations/taskFilter';

const VALID_UUID_1 = '11111111-1111-4111-8111-111111111111';
const VALID_UUID_2 = '22222222-2222-4222-8222-222222222222';
const VALID_UUID_3 = '33333333-3333-4333-8333-333333333333';

describe('taskFilterQuerySchema', () => {
  it('menerima input lengkap yang valid', () => {
    const input = {
      q: '  tugas penting  ',
      column: VALID_UUID_1,
      label: VALID_UUID_2,
      priority: 'high',
      due: 'soon',
      assignee: VALID_UUID_3,
    };
    const parsed = taskFilterQuerySchema.safeParse(input);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data).toEqual({
        q: 'tugas penting',
        column: VALID_UUID_1,
        label: VALID_UUID_2,
        priority: 'high',
        due: 'soon',
        assignee: VALID_UUID_3,
      });
    }
  });

  it('menerima assignee dengan nilai "unassigned"', () => {
    const parsed = taskFilterQuerySchema.safeParse({ assignee: 'unassigned' });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.assignee).toBe('unassigned');
    }
  });

  it('menerima semua nilai prioritas yang diizinkan', () => {
    for (const p of ['low', 'medium', 'high', 'urgent']) {
      const parsed = taskFilterQuerySchema.safeParse({ priority: p });
      expect(parsed.success).toBe(true);
      if (parsed.success) expect(parsed.data.priority).toBe(p);
    }
  });

  it('menerima semua nilai due yang diizinkan', () => {
    for (const d of ['overdue', 'soon', 'none']) {
      const parsed = taskFilterQuerySchema.safeParse({ due: d });
      expect(parsed.success).toBe(true);
      if (parsed.success) expect(parsed.data.due).toBe(d);
    }
  });

  it('mengubah string kosong ("") atau hanya spasi menjadi undefined (tanpa filter)', () => {
    const input = {
      q: '   ',
      column: '',
      label: '',
      priority: '',
      due: '',
      assignee: '',
    };
    const parsed = taskFilterQuerySchema.safeParse(input);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data).toEqual({
        q: undefined,
        column: undefined,
        label: undefined,
        priority: undefined,
        due: undefined,
        assignee: undefined,
      });
    }
  });

  it('mengabaikan parameter tidak dikenal', () => {
    const input = {
      q: 'test',
      extraParam: 'ignored-value',
      foo: 123,
    };
    const parsed = taskFilterQuerySchema.safeParse(input);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data).toEqual({ q: 'test' });
    }
  });

  it('menolak q yang melebihi 100 karakter', () => {
    const parsed = taskFilterQuerySchema.safeParse({ q: 'a'.repeat(101) });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(parsed.error.issues[0].message).toBe('Pencarian maksimal 100 karakter.');
    }
  });

  it('menolak column yang bukan UUID', () => {
    const parsed = taskFilterQuerySchema.safeParse({ column: 'bukan-uuid' });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(parsed.error.issues[0].message).toBe('ID tidak valid.');
    }
  });

  it('menolak label yang bukan UUID', () => {
    const parsed = taskFilterQuerySchema.safeParse({ label: 'bukan-uuid' });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(parsed.error.issues[0].message).toBe('ID tidak valid.');
    }
  });

  it('menolak prioritas tidak valid', () => {
    const parsed = taskFilterQuerySchema.safeParse({ priority: 'extreme' });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(parsed.error.issues[0].message).toBe(
        'Prioritas harus salah satu dari: low, medium, high, urgent.',
      );
    }
  });

  it('menolak status due tidak valid', () => {
    const parsed = taskFilterQuerySchema.safeParse({ due: 'tomorrow' });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(parsed.error.issues[0].message).toBe(
        'Status deadline harus salah satu dari: overdue, soon, none.',
      );
    }
  });

  it('menolak assignee yang bukan UUID dan bukan "unassigned"', () => {
    const parsed = taskFilterQuerySchema.safeParse({ assignee: 'random-user' });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(parsed.error.issues[0].message).toBe('ID tidak valid.');
    }
  });
});
