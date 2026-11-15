/**
 * Unit test entitas domain M3: Priority, Board, BoardColumn, TaskCard, Label.
 * Encapsulation: validasi lewat method, factory dari record.
 */

import { describe, it, expect } from 'vitest';
import { Priority, parsePriority } from '@/domain/enums/Priority';
import { Board, boardFromRecord, type BoardRecord } from '@/domain/entities/Board';
import { BoardColumn, boardColumnFromRecord, type BoardColumnRecord } from '@/domain/entities/BoardColumn';
import { taskFromRecord, type TaskRecord } from '@/domain/entities/TaskCard';
import { labelFromRecord, type LabelRecord } from '@/domain/entities/Label';
import { DomainValidationError } from '@/domain/DomainValidationError';

const NOW = new Date('2026-11-13T04:00:00.000Z'); // 13 Nov 2026, 11.00 WIB

function boardRecord(overrides: Partial<BoardRecord> = {}): BoardRecord {
  return {
    id: 'board-1',
    workspace_id: 'ws-1',
    created_by: 'user-1',
    name: 'Board A',
    description: null,
    created_at: '2026-11-13T00:00:00Z',
    updated_at: '2026-11-13T00:00:00Z',
    ...overrides,
  };
}

function columnRecord(overrides: Partial<BoardColumnRecord> = {}): BoardColumnRecord {
  return {
    id: 'col-1',
    board_id: 'board-1',
    name: 'To Do',
    position: 1000,
    is_done: false,
    created_at: '2026-11-13T00:00:00Z',
    ...overrides,
  };
}

function taskRecord(overrides: Partial<TaskRecord> = {}): TaskRecord {
  return {
    id: 'task-1',
    column_id: 'col-1',
    assignee_id: null,
    created_by: 'user-1',
    title: 'Task A',
    description: null,
    priority: 'medium',
    due_date: null,
    position: 1000,
    created_at: '2026-11-13T00:00:00Z',
    updated_at: '2026-11-13T00:00:00Z',
    ...overrides,
  };
}

function labelRecord(overrides: Partial<LabelRecord> = {}): LabelRecord {
  return {
    id: 'label-1',
    workspace_id: 'ws-1',
    name: 'Bug',
    color: '#FF0000',
    created_at: '2026-11-13T00:00:00Z',
    ...overrides,
  };
}

describe('Priority', () => {
  it('enum value sesuai schema.sql', () => {
    expect(Priority.Low).toBe('low');
    expect(Priority.Medium).toBe('medium');
    expect(Priority.High).toBe('high');
    expect(Priority.Urgent).toBe('urgent');
  });

  it('parsePriority valid dan invalid', () => {
    expect(parsePriority('urgent')).toBe(Priority.Urgent);
    expect(parsePriority('nope')).toBeNull();
    expect(parsePriority(42)).toBeNull();
  });
});

describe('Board', () => {
  it('factory dari record', () => {
    const board = boardFromRecord(boardRecord());
    expect(board).not.toBeNull();
    expect(board?.workspaceId).toBe('ws-1');
    expect(board?.createdBy).toBe('user-1');
  });

  it('rename valid dan invalid', () => {
    const board = new Board('b', 'ws', 'u', 'Nama', null, '2026', '2026');
    board.rename('Baru');
    expect(board.name).toBe('Baru');
    expect(() => board.rename('   ')).toThrow(DomainValidationError);
    expect(() => board.rename('x'.repeat(61))).toThrow(DomainValidationError);
  });

  it('changeDescription: null menghapus, > 500 ditolak', () => {
    const board = new Board('b', 'ws', 'u', 'Nama', 'Awal', '2026', '2026');
    board.changeDescription(null);
    expect(board.description).toBeNull();
    expect(() => board.changeDescription('x'.repeat(501))).toThrow(DomainValidationError);
  });

  it('factory mengembalikan null untuk record tidak valid', () => {
    expect(boardFromRecord(boardRecord({ name: '' }))).toBeNull();
  });
});

describe('BoardColumn', () => {
  it('factory dari record dan rename', () => {
    const column = boardColumnFromRecord(columnRecord());
    expect(column?.isDone).toBe(false);
    column?.rename('In Progress');
    expect(column?.name).toBe('In Progress');
  });

  it('nama kolom 1-40, posisi harus finite', () => {
    expect(() => new BoardColumn('c', 'b', '   ', 1000, false, '2026')).toThrow(DomainValidationError);
    expect(() => new BoardColumn('c', 'b', 'x'.repeat(41), 1000, false, '2026')).toThrow(DomainValidationError);
    expect(() => new BoardColumn('c', 'b', 'Ok', Number.NaN, false, '2026')).toThrow(DomainValidationError);
  });

  it('setIsDone', () => {
    const column = boardColumnFromRecord(columnRecord());
    column?.setIsDone(true);
    expect(column?.isDone).toBe(true);
  });
});

describe('TaskCard', () => {
  it('factory dari record; priority tidak valid jatuh ke medium', () => {
    const task = taskFromRecord(taskRecord({ priority: 'weird' }));
    expect(task?.priority).toBe(Priority.Medium);
  });

  it('changeTitle 1-120', () => {
    const task = taskFromRecord(taskRecord());
    task?.changeTitle('Judul baru');
    expect(task?.title).toBe('Judul baru');
    expect(() => task?.changeTitle('')).toThrow(DomainValidationError);
    expect(() => task?.changeTitle('x'.repeat(121))).toThrow(DomainValidationError);
  });

  it('changeDescription: kosong/null menghapus, > 2000 ditolak', () => {
    const task = taskFromRecord(taskRecord({ description: 'Awal' }));
    task?.changeDescription('   ');
    expect(task?.description).toBeNull();
    expect(() => task?.changeDescription('x'.repeat(2001))).toThrow(DomainValidationError);
  });

  it('changePriority dan nilai invalid ditolak', () => {
    const task = taskFromRecord(taskRecord());
    task?.changePriority(Priority.Urgent);
    expect(task?.priority).toBe(Priority.Urgent);
    expect(() => task?.changePriority('weird' as Priority)).toThrow(DomainValidationError);
    // string acak ditolak lewat parse di constructor.
    expect(taskFromRecord(taskRecord({ priority: 'xyz' }))?.priority).toBe(Priority.Medium);
  });

  it('changeDeadline: null menghapus, ISO tidak valid ditolak', () => {
    const task = taskFromRecord(taskRecord());
    task?.changeDeadline('2026-11-20T23:59:00+07:00');
    expect(task?.dueDate).toBe('2026-11-20T23:59:00+07:00');
    expect(() => task?.changeDeadline('bukan-tanggal')).toThrow(DomainValidationError);
    task?.changeDeadline(null);
    expect(task?.dueDate).toBeNull();
  });

  it('assignTo: null melepas penugasan', () => {
    const task = taskFromRecord(taskRecord({ assignee_id: 'user-2' }));
    task?.assignTo(null);
    expect(task?.assigneeId).toBeNull();
    task?.assignTo('user-3');
    expect(task?.assigneeId).toBe('user-3');
  });

  it('moveToColumn: kolom tujuan dan posisi berubah', () => {
    const task = taskFromRecord(taskRecord());
    task?.moveToColumn('col-2', 2000);
    expect(task?.columnId).toBe('col-2');
    expect(task?.position).toBe(2000);
    expect(() => task?.moveToColumn('   ', 3000)).toThrow(DomainValidationError);
  });

  it('setColumnAndPosition: validasi kolom dan posisi > 0 finite', () => {
    const task = taskFromRecord(taskRecord());
    task?.setColumnAndPosition('col-3', 5000);
    expect(task?.columnId).toBe('col-3');
    expect(task?.position).toBe(5000);
    expect(() => task?.setColumnAndPosition('   ', 1000)).toThrow(DomainValidationError);
    expect(() => task?.setColumnAndPosition('col-4', 0)).toThrow(DomainValidationError);
    expect(() => task?.setColumnAndPosition('col-4', -1)).toThrow(DomainValidationError);
    expect(() => task?.setColumnAndPosition('col-4', NaN)).toThrow(DomainValidationError);
    expect(() => task?.setColumnAndPosition('col-4', Infinity)).toThrow(DomainValidationError);
  });

  it('isOverdue: lewat deadline + belum is_done; kolom is_done tidak pernah terlambat', () => {
    const overdue = taskFromRecord(taskRecord({ due_date: '2026-11-12T23:59:00+07:00' }));
    expect(overdue?.isOverdue(NOW, false)).toBe(true);
    expect(overdue?.isOverdue(NOW, true)).toBe(false);

    const future = taskFromRecord(taskRecord({ due_date: '2026-11-20T23:59:00+07:00' }));
    expect(future?.isOverdue(NOW, false)).toBe(false);

    const noDeadline = taskFromRecord(taskRecord());
    expect(noDeadline?.isOverdue(NOW, false)).toBe(false);
  });

  it('factory mengembalikan null untuk judul kosong', () => {
    expect(taskFromRecord(taskRecord({ title: '' }))).toBeNull();
  });
});

describe('Label', () => {
  it('factory dari record dan rename 1-30', () => {
    const label = labelFromRecord(labelRecord());
    label?.rename('Urgent');
    expect(label?.name).toBe('Urgent');
    expect(() => label?.rename('x'.repeat(31))).toThrow(DomainValidationError);
    expect(() => label?.rename('   ')).toThrow(DomainValidationError);
  });

  it('changeColor: #RRGGBB saja; null menghapus', () => {
    const label = labelFromRecord(labelRecord());
    label?.changeColor('#00FF7F');
    expect(label?.color).toBe('#00FF7F');
    expect(() => label?.changeColor('red')).toThrow(DomainValidationError);
    expect(() => label?.changeColor('#GGGGGG')).toThrow(DomainValidationError);
    label?.changeColor(null);
    expect(label?.color).toBeNull();
  });

  it('factory mengembalikan null untuk warna tidak valid', () => {
    expect(labelFromRecord(labelRecord({ color: 'merah' }))).toBeNull();
  });
});
