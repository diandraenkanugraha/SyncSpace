/**
 * Unit test util Kanban (fungsi murni: pengurutan, pengelompokan, metadata prioritas).
 */

import { describe, it, expect } from 'vitest';
import {
  sortByPosition,
  groupTasksByColumn,
  formatPriority,
  getPriorityMeta,
} from '@/lib/utils/kanban';

describe('kanban utils', () => {
  describe('sortByPosition', () => {
    it('mengurutkan posisi ascending tanpa memutasi array asli', () => {
      const original = [
        { id: '1', position: 3000 },
        { id: '2', position: 1000 },
        { id: '3', position: 2000 },
      ];
      const sorted = sortByPosition(original);

      expect(sorted.map((item) => item.id)).toEqual(['2', '3', '1']);
      expect(original[0].id).toBe('1'); // tidak memutasi
    });

    it('menangani array kosong', () => {
      expect(sortByPosition([])).toEqual([]);
    });

    it('menangani posisi pecahan (numeric)', () => {
      const items = [
        { id: 'a', position: 1500.5 },
        { id: 'b', position: 1500.25 },
        { id: 'c', position: 2000 },
      ];
      expect(sortByPosition(items).map((i) => i.id)).toEqual(['b', 'a', 'c']);
    });
  });

  describe('groupTasksByColumn', () => {
    it('mengelompokkan task ke kolom yang sesuai dan inisialisasi kolom kosong', () => {
      const columns = ['col-1', 'col-2', 'col-3'];
      const tasks = [
        { id: 't1', columnId: 'col-1' },
        { id: 't2', columnId: 'col-1' },
        { id: 't3', columnId: 'col-2' },
      ];

      const grouped = groupTasksByColumn(tasks, columns);

      expect(grouped['col-1'].map((t) => t.id)).toEqual(['t1', 't2']);
      expect(grouped['col-2'].map((t) => t.id)).toEqual(['t3']);
      expect(grouped['col-3']).toEqual([]);
    });

    it('menangani task dengan columnId di luar daftar kolom awal', () => {
      const columns = ['col-1'];
      const tasks = [{ id: 't1', columnId: 'col-other' }];

      const grouped = groupTasksByColumn(tasks, columns);
      expect(grouped['col-other'].map((t) => t.id)).toEqual(['t1']);
    });
  });

  describe('formatPriority', () => {
    it('mengubah prioritas lowercase menjadi Title Case', () => {
      expect(formatPriority('low')).toBe('Low');
      expect(formatPriority('medium')).toBe('Medium');
      expect(formatPriority('high')).toBe('High');
      expect(formatPriority('urgent')).toBe('Urgent');
    });

    it('mengembalikan string asli jika tidak dikenal', () => {
      expect(formatPriority('custom')).toBe('custom');
    });
  });

  describe('getPriorityMeta', () => {
    it('mengembalikan variant dan kelas yang sesuai', () => {
      expect(getPriorityMeta('urgent').variant).toBe('destructive');
      expect(getPriorityMeta('high').variant).toBe('default');
      expect(getPriorityMeta('medium').variant).toBe('secondary');
      expect(getPriorityMeta('low').variant).toBe('outline');
    });
  });
});
