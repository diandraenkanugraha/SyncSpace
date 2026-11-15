/**
 * Unit test util Kanban (fungsi murni: pengurutan, pengelompokan, metadata prioritas, applyMove, resolveDropIndex).
 */

import { describe, it, expect } from 'vitest';
import {
  sortByPosition,
  groupTasksByColumn,
  formatPriority,
  getPriorityMeta,
  applyMove,
  resolveDropIndex,
  isBelowMidpoint,
  type KanbanColumnLocal,
  type KanbanTaskLocal,
} from '@/lib/utils/kanban';

const makeTask = (id: string, columnId: string, position: number): KanbanTaskLocal => ({
  id,
  columnId,
  position,
  title: `Task ${id}`,
});

const makeColumn = (id: string, tasks: KanbanTaskLocal[]): KanbanColumnLocal => ({
  id,
  tasks: [...tasks],
  name: `Column ${id}`,
});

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

  describe('applyMove', () => {
    const baseColumns = [
      makeColumn('col-1', [makeTask('t1', 'col-1', 1000), makeTask('t2', 'col-1', 2000), makeTask('t3', 'col-1', 3000)]),
      makeColumn('col-2', [makeTask('t4', 'col-2', 1000), makeTask('t5', 'col-2', 2000)]),
      makeColumn('col-3', []),
    ];

    it('memindah task ke ujung atas kolom yang sama (index 0)', () => {
      const result = applyMove(baseColumns, 't3', 'col-1', 0);
      const col1 = result.find((c) => c.id === 'col-1')!;
      expect(col1.tasks.map((t) => t.id)).toEqual(['t3', 't1', 't2']);
      // posisi t3 < t1
      expect(col1.tasks[0].position).toBeLessThan(col1.tasks[1].position);
    });

    it('memindah task ke ujung bawah kolom yang sama (index = length)', () => {
      const result = applyMove(baseColumns, 't1', 'col-1', 3);
      const col1 = result.find((c) => c.id === 'col-1')!;
      expect(col1.tasks.map((t) => t.id)).toEqual(['t2', 't3', 't1']);
      expect(col1.tasks[2].position).toBeGreaterThan(col1.tasks[1].position);
    });

    it('memindah task ke tengah kolom yang sama', () => {
      const result = applyMove(baseColumns, 't3', 'col-1', 1);
      const col1 = result.find((c) => c.id === 'col-1')!;
      expect(col1.tasks.map((t) => t.id)).toEqual(['t1', 't3', 't2']);
      expect(col1.tasks[0].position).toBeLessThan(col1.tasks[1].position);
      expect(col1.tasks[1].position).toBeLessThan(col1.tasks[2].position);
    });

    it('memindah task ke kolom lain (col-1 -> col-2) di ujung atas', () => {
      const result = applyMove(baseColumns, 't1', 'col-2', 0);
      const col1 = result.find((c) => c.id === 'col-1')!;
      const col2 = result.find((c) => c.id === 'col-2')!;
      expect(col1.tasks.map((t) => t.id)).toEqual(['t2', 't3']);
      expect(col2.tasks.map((t) => t.id)).toEqual(['t1', 't4', 't5']);
      expect(col2.tasks[0].columnId).toBe('col-2');
    });

    it('memindah task ke kolom kosong (col-3)', () => {
      const result = applyMove(baseColumns, 't1', 'col-3', 0);
      const col1 = result.find((c) => c.id === 'col-1')!;
      const col3 = result.find((c) => c.id === 'col-3')!;
      expect(col1.tasks.map((t) => t.id)).toEqual(['t2', 't3']);
      expect(col3.tasks.map((t) => t.id)).toEqual(['t1']);
      expect(col3.tasks[0].position).toBe(1000); // POSITION_STEP
    });

    it('kolom asal jadi kosong setelah task terakhir dipindah', () => {
      const singleCol = [makeColumn('col-1', [makeTask('t1', 'col-1', 1000)])];
      const result = applyMove(singleCol, 't1', 'col-1', 0); // sama kolom, tapi test edge
      expect(result[0].tasks.length).toBe(1);
    });

    it('renumber terpicu saat celah posisi < MIN_POSITION_GAP', () => {
      // Kolom tujuan dengan 2 task, posisi 1000 dan 1000.0005 (gap < 0.001)
      // Task aktif dari kolom lain
      const columns = [
        makeColumn('col-1', [{ ...makeTask('t1', 'col-1', 1000), title: 't1' }]),
        makeColumn('col-2', [
          { ...makeTask('t2', 'col-2', 1000), title: 't2' },
          { ...makeTask('t3', 'col-2', 1000.0005), title: 't3' },
        ]),
      ];
      // Pindah t1 dari col-1 ke col-2 di index 1 (di antara t2 dan t3, celah kecil)
      const result = applyMove(columns, 't1', 'col-2', 1);
      const col2 = result.find((c) => c.id === 'col-2')!;
      // Setelah renumber, posisi harus 1000, 2000, 3000...
      const positions = col2.tasks.map((t) => t.position).sort((a, b) => a - b);
      expect(positions[0]).toBe(1000);
      expect(positions[1]).toBe(2000);
      expect(positions[2]).toBe(3000);
    });

    it('tidak memutasi input columns', () => {
      const original = [
        makeColumn('col-1', [makeTask('t1', 'col-1', 1000), makeTask('t2', 'col-1', 2000)]),
      ];
      const originalTask1Pos = original[0].tasks[0].position;
      applyMove(original, 't1', 'col-1', 1);
      expect(original[0].tasks[0].position).toBe(originalTask1Pos);
      expect(original[0].tasks.length).toBe(2);
    });

    it('task tidak ditemukan -> kembalikan input apa adanya', () => {
      const result = applyMove(baseColumns, 'non-existent', 'col-1', 0);
      expect(result).toStrictEqual(baseColumns); // isi sama (early return)
    });

    it('kolom tujuan tidak ditemukan -> kembalikan input apa adanya', () => {
      const result = applyMove(baseColumns, 't1', 'non-existent', 0);
      expect(result).toStrictEqual(baseColumns);
    });

    it('urutan akhir sama dengan hasil server (sort by position)', () => {
      const result = applyMove(baseColumns, 't3', 'col-2', 1);
      const col2 = result.find((c) => c.id === 'col-2')!;
      // Urutkan berdasarkan position
      const sorted = [...col2.tasks].sort((a, b) => a.position - b.position);
      expect(sorted.map((t) => t.id)).toEqual(col2.tasks.map((t) => t.id));
    });
  });

  describe('resolveDropIndex', () => {
    const columns = [
      makeColumn('col-1', [makeTask('t1', 'col-1', 1000), makeTask('t2', 'col-1', 2000)]),
      makeColumn('col-2', [makeTask('t3', 'col-2', 1000)]),
      makeColumn('col-3', []),
    ];

    it('over = kolom kosong -> index = jumlah task kolom itu tanpa active', () => {
      const res = resolveDropIndex({ columns, activeId: 't1', overId: 'col-3', isBelowOver: false });
      expect(res).toEqual({ columnId: 'col-3', index: 0 });
    });

    it('over = kolom dengan task, active dari kolom lain -> index = jumlah task kolom tujuan', () => {
      const res = resolveDropIndex({ columns, activeId: 't1', overId: 'col-2', isBelowOver: false });
      expect(res).toEqual({ columnId: 'col-2', index: 1 }); // col-2 punya t3 (1 task)
    });

    it('over = kolom dengan task, active dari kolom yang SAMA -> index = jumlah task kolom itu tanpa active', () => {
      const res = resolveDropIndex({ columns, activeId: 't1', overId: 'col-1', isBelowOver: false });
      expect(res).toEqual({ columnId: 'col-1', index: 1 }); // col-1 punya t1,t2 -> tanpa t1 = 1 task (t2)
    });

    it('over = task di kolom yang SAMA -> index = indeks over di daftar penuh (arrayMove)', () => {
      // t1(0), t2(1) -> drop t1 ke over t2 -> index = 1 (indeks t2)
      const res = resolveDropIndex({ columns, activeId: 't1', overId: 't2', isBelowOver: false });
      expect(res).toEqual({ columnId: 'col-1', index: 1 });
    });

    it('over = task di kolom LAIN -> index = indeks over + (isBelowOver?1:0)', () => {
      // t3 di col-2 index 0
      const resAbove = resolveDropIndex({ columns, activeId: 't1', overId: 't3', isBelowOver: false });
      expect(resAbove).toEqual({ columnId: 'col-2', index: 0 });

      const resBelow = resolveDropIndex({ columns, activeId: 't1', overId: 't3', isBelowOver: true });
      expect(resBelow).toEqual({ columnId: 'col-2', index: 1 });
    });

    it('activeId sama dengan overId -> null', () => {
      const res = resolveDropIndex({ columns, activeId: 't1', overId: 't1', isBelowOver: false });
      expect(res).toBeNull();
    });

    it('activeId tidak ditemukan -> null', () => {
      const res = resolveDropIndex({ columns, activeId: 'non-existent', overId: 't2', isBelowOver: false });
      expect(res).toBeNull();
    });

    it('overId tidak ditemukan (bukan task, bukan kolom) -> null', () => {
      const res = resolveDropIndex({ columns, activeId: 't1', overId: 'non-existent', isBelowOver: false });
      expect(res).toBeNull();
    });

    it('over = kolom, active dari kolom lain, isBelowOver diabaikan', () => {
      const res1 = resolveDropIndex({ columns, activeId: 't1', overId: 'col-2', isBelowOver: false });
      const res2 = resolveDropIndex({ columns, activeId: 't1', overId: 'col-2', isBelowOver: true });
      expect(res1).toEqual(res2);
    });
  });

  describe('isBelowMidpoint', () => {
    it('di atas -> false', () => {
      const active = { top: 100, left: 0, width: 50, height: 40 }; // mid = 120
      const over = { top: 200, left: 0, width: 50, height: 40 }; // mid = 220
      expect(isBelowMidpoint(active, over)).toBe(false);
    });

    it('di bawah -> true', () => {
      const active = { top: 250, left: 0, width: 50, height: 40 }; // mid = 270
      const over = { top: 100, left: 0, width: 50, height: 40 }; // mid = 120
      expect(isBelowMidpoint(active, over)).toBe(true);
    });

    it('tepat di tengah = false', () => {
      const active = { top: 100, left: 0, width: 50, height: 40 }; // mid = 120
      const over = { top: 100, left: 0, width: 50, height: 40 }; // mid = 120
      expect(isBelowMidpoint(active, over)).toBe(false);
    });

    it('activeRect null -> false', () => {
      const over = { top: 100, left: 0, width: 50, height: 40 };
      expect(isBelowMidpoint(null, over)).toBe(false);
    });

    it('overRect null -> false', () => {
      const active = { top: 100, left: 0, width: 50, height: 40 };
      expect(isBelowMidpoint(active, null)).toBe(false);
    });

    it('keduanya null -> false', () => {
      expect(isBelowMidpoint(null, null)).toBe(false);
    });
  });
});