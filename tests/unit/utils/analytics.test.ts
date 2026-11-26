/**
 * Unit test fungsi murni analytics (M6 Fase C, US-G2, FR-19).
 * Tanpa database: total 0, pembulatan, Done tidak terlambat, penggabungan
 * nama kolom lintas board, deadline terdekat, dan masukan tidak termutasi.
 */

import { describe, it, expect } from 'vitest';
import {
  computeTaskStats,
  countTasksByColumnName,
  pickUpcomingDeadlines,
  type DeadlineCandidate,
} from '@/lib/utils/analytics';

/** 20 Nov 2026, 11.00 WIB. */
const NOW = new Date('2026-11-20T04:00:00Z');
const PAST = '2026-11-19T04:00:00Z';
const SOON = '2026-11-21T00:00:00Z';
const FAR = '2026-12-01T00:00:00Z';

function task(columnId: string, dueDate: string | null = null) {
  return { columnId, dueDate };
}

function candidate(overrides: Partial<DeadlineCandidate> & { taskId: string }): DeadlineCandidate {
  return {
    title: `Task ${overrides.taskId}`,
    dueDate: null,
    assigneeId: 'me',
    columnId: 'col-todo',
    boardId: 'board-1',
    boardName: 'Board 1',
    workspaceId: 'ws-1',
    workspaceName: 'Workspace 1',
    ...overrides,
  };
}

describe('computeTaskStats', () => {
  it('total 0 -> semua angka 0', () => {
    expect(computeTaskStats([], ['col-done'], NOW)).toEqual({
      total: 0,
      done: 0,
      overdue: 0,
      percentDone: 0,
    });
  });

  it('persentase selesai dibulatkan ke bilangan bulat', () => {
    const tasks = [task('col-todo'), task('col-todo'), task('col-done')];
    expect(computeTaskStats(tasks, ['col-done'], NOW).percentDone).toBe(33);

    const twoDone = [task('col-todo'), task('col-done'), task('col-done')];
    expect(computeTaskStats(twoDone, ['col-done'], NOW).percentDone).toBe(67);
  });

  it('task di kolom Done tidak pernah terlambat', () => {
    const stats = computeTaskStats(
      [task('col-done', PAST), task('col-todo', PAST), task('col-todo')],
      ['col-done'],
      NOW,
    );
    expect(stats).toEqual({ total: 3, done: 1, overdue: 1, percentDone: 33 });
  });

  it('task tanpa deadline tidak terlambat', () => {
    expect(computeTaskStats([task('col-todo')], [], NOW).overdue).toBe(0);
  });
});

describe('countTasksByColumnName', () => {
  it('menggabungkan "To Do" dan "to do " lintas board dengan nama kemunculan pertama', () => {
    const columns = [
      { id: 'a', name: 'To Do' },
      { id: 'b', name: 'to do ' },
      { id: 'c', name: 'Done' },
    ];
    const tasks = [
      { columnId: 'a' },
      { columnId: 'b' },
      { columnId: 'b' },
      { columnId: 'c' },
    ];

    expect(countTasksByColumnName(columns, tasks)).toEqual([
      { name: 'To Do', count: 3 },
      { name: 'Done', count: 1 },
    ]);
  });

  it('kolom tanpa task tetap muncul dengan count 0 dan urutan masukan dipertahankan', () => {
    const columns = [
      { id: 'a', name: 'To Do' },
      { id: 'b', name: 'In Progress' },
      { id: 'c', name: 'Done' },
    ];

    expect(countTasksByColumnName(columns, [])).toEqual([
      { name: 'To Do', count: 0 },
      { name: 'In Progress', count: 0 },
      { name: 'Done', count: 0 },
    ]);
  });

  it('task dengan kolom tidak dikenal diabaikan', () => {
    const columns = [{ id: 'a', name: 'To Do' }];
    const tasks = [{ columnId: 'a' }, { columnId: 'hilang' }];

    expect(countTasksByColumnName(columns, tasks)).toEqual([{ name: 'To Do', count: 1 }]);
  });

  it('nama tampilan memakai kemunculan pertama setelah trim', () => {
    const columns = [
      { id: 'a', name: 'to do ' },
      { id: 'b', name: 'To Do' },
    ];

    expect(countTasksByColumnName(columns, [{ columnId: 'b' }])).toEqual([
      { name: 'to do', count: 1 },
    ]);
  });
});

describe('pickUpcomingDeadlines', () => {
  it('hanya milik pengguna, belum selesai, dan punya deadline', () => {
    const items = [
      candidate({ taskId: 'milik-saya', dueDate: SOON }),
      candidate({ taskId: 'orang-lain', dueDate: PAST, assigneeId: 'orang-lain' }),
      candidate({ taskId: 'tanpa-deadline' }),
      candidate({ taskId: 'sudah-done', dueDate: PAST, columnId: 'col-done' }),
      candidate({ taskId: 'tanpa-assignee', dueDate: SOON, assigneeId: null }),
    ];

    const result = pickUpcomingDeadlines(items, 'me', ['col-done'], NOW);

    expect(result.map((item) => item.taskId)).toEqual(['milik-saya']);
    expect(result[0].status).toBe('soon');
  });

  it('urut deadline naik sehingga yang terlambat di atas', () => {
    const items = [
      candidate({ taskId: 'jauh', dueDate: FAR }),
      candidate({ taskId: 'terlambat', dueDate: PAST }),
      candidate({ taskId: 'segera', dueDate: SOON }),
    ];

    const result = pickUpcomingDeadlines(items, 'me', [], NOW);

    expect(result.map((item) => item.taskId)).toEqual(['terlambat', 'segera', 'jauh']);
    expect(result.map((item) => item.status)).toEqual(['overdue', 'soon', 'none']);
  });

  it('maksimal 5 item secara default', () => {
    const items = Array.from({ length: 7 }, (_, index) =>
      candidate({
        taskId: `task-${index}`,
        dueDate: new Date(Date.parse(SOON) + index * 60_000).toISOString(),
      }),
    );

    expect(pickUpcomingDeadlines(items, 'me', [], NOW)).toHaveLength(5);
  });

  it('menghormati limit kustom', () => {
    const items = [
      candidate({ taskId: 'satu', dueDate: SOON }),
      candidate({ taskId: 'dua', dueDate: FAR }),
    ];

    expect(pickUpcomingDeadlines(items, 'me', [], NOW, 1)).toHaveLength(1);
  });

  it('tidak memutasi masukan', () => {
    const items = [
      candidate({ taskId: 'jauh', dueDate: FAR }),
      candidate({ taskId: 'terlambat', dueDate: PAST }),
    ];

    pickUpcomingDeadlines(items, 'me', [], NOW);

    expect(items.map((item) => item.taskId)).toEqual(['jauh', 'terlambat']);
  });

  it('membawa nama board dan workspace', () => {
    const items = [
      candidate({
        taskId: 'satu',
        dueDate: SOON,
        boardId: 'board-9',
        boardName: 'Board Sembilan',
        workspaceId: 'ws-9',
        workspaceName: 'Workspace Sembilan',
      }),
    ];

    const [item] = pickUpcomingDeadlines(items, 'me', [], NOW);

    expect(item).toMatchObject({
      taskId: 'satu',
      boardId: 'board-9',
      boardName: 'Board Sembilan',
      workspaceId: 'ws-9',
      workspaceName: 'Workspace Sembilan',
    });
  });
});
