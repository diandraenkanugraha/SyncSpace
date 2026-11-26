/**
 * Unit test fungsi murni filterTasks (M6, US-G1).
 * Menguji filter mandiri, kombinasi AND, penanganan deadline & kolom Done,
 * assignee unassigned, immutability, dan kestabilan urutan.
 */

import { describe, it, expect } from 'vitest';
import { filterTasks, type FilterableTask, type TaskFilter } from '@/lib/utils/taskFilter';

interface TestTask extends FilterableTask {
  customField?: string;
}

const NOW = new Date('2026-11-22T12:00:00+07:00');
const DONE_COLUMNS = new Set(['col-done']);

const SAMPLE_TASKS: readonly TestTask[] = [
  {
    id: 't-1',
    columnId: 'col-todo',
    assigneeId: 'user-1',
    title: 'Desain Halaman Utama',
    priority: 'high',
    dueDate: '2026-11-20T10:00:00+07:00', // lampau (overdue)
    labelIds: ['lbl-fe', 'lbl-ui'],
    customField: 'data-1',
  },
  {
    id: 't-2',
    columnId: 'col-prog',
    assigneeId: null,
    title: 'Implementasi API Auth',
    priority: 'urgent',
    dueDate: '2026-11-23T10:00:00+07:00', // ~22 jam lagi (soon)
    labelIds: ['lbl-be'],
    customField: 'data-2',
  },
  {
    id: 't-3',
    columnId: 'col-done',
    assigneeId: 'user-2',
    title: 'Setup Vitest Runner',
    priority: 'low',
    dueDate: '2026-11-19T10:00:00+07:00', // lampau tapi di kolom DONE
    labelIds: ['lbl-qa'],
    customField: 'data-3',
  },
  {
    id: 't-4',
    columnId: 'col-done',
    assigneeId: null,
    title: 'Riset Supabase RLS',
    priority: 'medium',
    dueDate: null, // tanpa deadline di kolom DONE
    labelIds: [],
    customField: 'data-4',
  },
  {
    id: 't-5',
    columnId: 'col-todo',
    assigneeId: 'user-1',
    title: 'Dokumentasi Arsitektur',
    priority: 'medium',
    dueDate: '2026-12-05T10:00:00+07:00', // jauh di masa depan (> 48 jam)
    labelIds: ['lbl-be'],
    customField: 'data-5',
  },
  {
    id: 't-6',
    columnId: 'col-todo',
    assigneeId: null,
    title: 'Refactor Controller Helper',
    priority: 'low',
    dueDate: null, // tanpa deadline
    labelIds: ['lbl-be'],
    customField: 'data-6',
  },
];

describe('filterTasks', () => {
  describe('pencarian teks (q)', () => {
    it('mencocokkan substring judul tanpa peka huruf besar/kecil', () => {
      const resultLower = filterTasks(SAMPLE_TASKS, { q: 'api' }, DONE_COLUMNS, NOW);
      expect(resultLower.map((t) => t.id)).toEqual(['t-2']);

      const resultUpper = filterTasks(SAMPLE_TASKS, { q: 'DESAIN' }, DONE_COLUMNS, NOW);
      expect(resultUpper.map((t) => t.id)).toEqual(['t-1']);
    });

    it('memangkas spasi (trim) pada q', () => {
      const result = filterTasks(SAMPLE_TASKS, { q: '   halaman utama   ' }, DONE_COLUMNS, NOW);
      expect(result.map((t) => t.id)).toEqual(['t-1']);
    });

    it('q kosong atau hanya spasi dianggap tanpa filter', () => {
      const emptyResult = filterTasks(SAMPLE_TASKS, { q: '' }, DONE_COLUMNS, NOW);
      expect(emptyResult.length).toBe(SAMPLE_TASKS.length);

      const spaceResult = filterTasks(SAMPLE_TASKS, { q: '    ' }, DONE_COLUMNS, NOW);
      expect(spaceResult.length).toBe(SAMPLE_TASKS.length);
    });

    it('q yang tidak cocok mengembalikan array kosong', () => {
      const result = filterTasks(SAMPLE_TASKS, { q: 'kata-kunci-asing' }, DONE_COLUMNS, NOW);
      expect(result).toEqual([]);
    });
  });

  describe('filter column', () => {
    it('mencocokkan columnId sama persis', () => {
      const result = filterTasks(SAMPLE_TASKS, { column: 'col-todo' }, DONE_COLUMNS, NOW);
      expect(result.map((t) => t.id)).toEqual(['t-1', 't-5', 't-6']);
    });
  });

  describe('filter label', () => {
    it('mencocokkan jika labelIds memuat id label', () => {
      const result = filterTasks(SAMPLE_TASKS, { label: 'lbl-be' }, DONE_COLUMNS, NOW);
      expect(result.map((t) => t.id)).toEqual(['t-2', 't-5', 't-6']);
    });
  });

  describe('filter priority', () => {
    it('mencocokkan prioritas sama persis', () => {
      const resultLow = filterTasks(SAMPLE_TASKS, { priority: 'low' }, DONE_COLUMNS, NOW);
      expect(resultLow.map((t) => t.id)).toEqual(['t-3', 't-6']);

      const resultUrgent = filterTasks(SAMPLE_TASKS, { priority: 'urgent' }, DONE_COLUMNS, NOW);
      expect(resultUrgent.map((t) => t.id)).toEqual(['t-2']);
    });
  });

  describe('filter due (deadline)', () => {
    it('due=overdue hanya mencocokkan task lewat deadline dan bukan kolom Done', () => {
      const result = filterTasks(SAMPLE_TASKS, { due: 'overdue' }, DONE_COLUMNS, NOW);
      expect(result.map((t) => t.id)).toEqual(['t-1']);
      // t-3 lewat deadline tapi di kolom DONE -> TIDAK boleh muncul
    });

    it('due=soon hanya mencocokkan task dalam 48 jam dan bukan kolom Done', () => {
      const result = filterTasks(SAMPLE_TASKS, { due: 'soon' }, DONE_COLUMNS, NOW);
      expect(result.map((t) => t.id)).toEqual(['t-2']);
    });

    it('due=none mencocokkan task dengan dueDate === null', () => {
      const result = filterTasks(SAMPLE_TASKS, { due: 'none' }, DONE_COLUMNS, NOW);
      expect(result.map((t) => t.id)).toEqual(['t-4', 't-6']);
      // t-5 deadline jauh -> punya dueDate, tidak boleh masuk
      // t-3 di kolom done tapi punya dueDate -> tidak boleh masuk
    });

    it('task di kolom Done tidak pernah overdue atau soon meskipun deadline lewat', () => {
      const doneOnly = SAMPLE_TASKS.filter((t) => t.columnId === 'col-done');
      const overdueInDone = filterTasks(doneOnly, { due: 'overdue' }, DONE_COLUMNS, NOW);
      expect(overdueInDone).toEqual([]);

      const soonInDone = filterTasks(doneOnly, { due: 'soon' }, DONE_COLUMNS, NOW);
      expect(soonInDone).toEqual([]);
    });
  });

  describe('filter assignee', () => {
    it('assignee UUID mencocokkan assigneeId sama persis', () => {
      const result = filterTasks(SAMPLE_TASKS, { assignee: 'user-1' }, DONE_COLUMNS, NOW);
      expect(result.map((t) => t.id)).toEqual(['t-1', 't-5']);
    });

    it('assignee=unassigned mencocokkan task dengan assigneeId null', () => {
      const result = filterTasks(SAMPLE_TASKS, { assignee: 'unassigned' }, DONE_COLUMNS, NOW);
      expect(result.map((t) => t.id)).toEqual(['t-2', 't-4', 't-6']);
    });
  });

  describe('kombinasi AND', () => {
    it('menggabungkan beberapa kriteria sekaligus', () => {
      const filter: TaskFilter = {
        column: 'col-todo',
        priority: 'medium',
        assignee: 'user-1',
      };
      const result = filterTasks(SAMPLE_TASKS, filter, DONE_COLUMNS, NOW);
      expect(result.map((t) => t.id)).toEqual(['t-5']);
    });

    it('gagal jika salah satu kriteria tidak cocok', () => {
      const filter: TaskFilter = {
        column: 'col-todo',
        priority: 'urgent',
      };
      const result = filterTasks(SAMPLE_TASKS, filter, DONE_COLUMNS, NOW);
      expect(result).toEqual([]);
    });
  });

  describe('immutability, generik, dan urutan', () => {
    it('tidak memutasi array masukan dan mempertahankan properti tambahan (generik)', () => {
      const snapshot = JSON.parse(JSON.stringify(SAMPLE_TASKS));
      const result = filterTasks(SAMPLE_TASKS, { priority: 'high' }, DONE_COLUMNS, NOW);

      expect(SAMPLE_TASKS).toEqual(snapshot);
      expect(result).not.toBe(SAMPLE_TASKS);
      expect(result[0].customField).toBe('data-1');
    });

    it('mempertahankan urutan elemen masukan tanpa pengurutan tambahan', () => {
      const result = filterTasks(SAMPLE_TASKS, { label: 'lbl-be' }, DONE_COLUMNS, NOW);
      expect(result.map((t) => t.id)).toEqual(['t-2', 't-5', 't-6']);
    });

    it('filter kosong mengembalikan salinan baru dengan semua elemen urut', () => {
      const result = filterTasks(SAMPLE_TASKS, {}, DONE_COLUMNS, NOW);
      expect(result.length).toBe(SAMPLE_TASKS.length);
      expect(result.map((t) => t.id)).toEqual(SAMPLE_TASKS.map((t) => t.id));
    });
  });
});
