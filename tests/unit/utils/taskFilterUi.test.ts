/**
 * Unit test fungsi murni UI filter task (M6 fase B, US-G1).
 * Menguji penghitung filter aktif, penentuan filter aktif, dan pembentukan opsi.
 */

import { describe, it, expect } from 'vitest';
import {
  EMPTY_TASK_FILTER,
  UNASSIGNED_ASSIGNEE,
  buildAssigneeFilterOptions,
  buildColumnFilterOptions,
  buildLabelFilterOptions,
  countActiveFilters,
  isTaskFilterActive,
} from '@/lib/utils/taskFilterUi';

describe('countActiveFilters', () => {
  it('mengembalikan 0 untuk filter kosong', () => {
    expect(countActiveFilters(EMPTY_TASK_FILTER)).toBe(0);
    expect(countActiveFilters({})).toBe(0);
  });

  it('mengabaikan q yang hanya berisi spasi', () => {
    expect(countActiveFilters({ q: '   ' })).toBe(0);
    expect(isTaskFilterActive({ q: '   ' })).toBe(false);
  });

  it('menghitung tiap kriteria tunggal', () => {
    expect(countActiveFilters({ q: 'api' })).toBe(1);
    expect(countActiveFilters({ column: 'col-1' })).toBe(1);
    expect(countActiveFilters({ label: 'lbl-1' })).toBe(1);
    expect(countActiveFilters({ priority: 'high' })).toBe(1);
    expect(countActiveFilters({ due: 'overdue' })).toBe(1);
    expect(countActiveFilters({ assignee: 'user-1' })).toBe(1);
  });

  it('menghitung kombinasi seluruh kriteria', () => {
    const filter = {
      q: 'desain',
      column: 'col-1',
      label: 'lbl-1',
      priority: 'urgent',
      due: 'soon' as const,
      assignee: UNASSIGNED_ASSIGNEE,
    };
    expect(countActiveFilters(filter)).toBe(6);
    expect(isTaskFilterActive(filter)).toBe(true);
  });

  it('menganggap string kosong tidak aktif', () => {
    expect(countActiveFilters({ column: '', label: '', priority: '', assignee: '' })).toBe(0);
  });
});

describe('buildColumnFilterOptions', () => {
  it('memetakan id dan nama kolom sesuai urutan', () => {
    const options = buildColumnFilterOptions([
      { id: 'col-todo', name: 'To Do' },
      { id: 'col-done', name: 'Done' },
    ]);
    expect(options).toEqual([
      { value: 'col-todo', label: 'To Do' },
      { value: 'col-done', label: 'Done' },
    ]);
  });
});

describe('buildLabelFilterOptions', () => {
  it('memetakan id dan nama label sesuai urutan', () => {
    const options = buildLabelFilterOptions([
      { id: 'lbl-fe', name: 'Frontend' },
      { id: 'lbl-be', name: 'Backend' },
    ]);
    expect(options).toEqual([
      { value: 'lbl-fe', label: 'Frontend' },
      { value: 'lbl-be', label: 'Backend' },
    ]);
  });
});

describe('buildAssigneeFilterOptions', () => {
  it('menaruh "Belum ditugaskan" di depan lalu anggota', () => {
    const options = buildAssigneeFilterOptions([
      { userId: 'user-1', displayName: 'Ani' },
      { userId: 'user-2', displayName: 'Budi' },
    ]);
    expect(options).toEqual([
      { value: UNASSIGNED_ASSIGNEE, label: 'Belum ditugaskan' },
      { value: 'user-1', label: 'Ani' },
      { value: 'user-2', label: 'Budi' },
    ]);
  });

  it('tetap menyediakan opsi unassigned tanpa anggota', () => {
    expect(buildAssigneeFilterOptions([])).toEqual([
      { value: UNASSIGNED_ASSIGNEE, label: 'Belum ditugaskan' },
    ]);
  });
});
