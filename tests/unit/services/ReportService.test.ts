/**
 * Unit test ReportService dengan repository palsu in-memory (tanpa database).
 * Menutupi semua peran, non-anggota, board tidak ada, persentase, terlambat
 * (kolom is_done dikecualikan), filename aman, pilihan format, dan INTERNAL.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { ReportService } from '@/services/ReportService';
import { InMemoryWorkspaceRepository } from '../../fakes/InMemoryWorkspaceRepository';
import { InMemoryBoardRepository } from '../../fakes/InMemoryBoardRepository';
import { InMemoryBoardColumnRepository } from '../../fakes/InMemoryBoardColumnRepository';
import { InMemoryTaskRepository } from '../../fakes/InMemoryTaskRepository';
import { InMemoryLabelRepository } from '../../fakes/InMemoryLabelRepository';
import { Workspace } from '@/domain/entities/Workspace';
import { WorkspaceMember } from '@/domain/entities/WorkspaceMember';
import { Board } from '@/domain/entities/Board';
import { BoardColumn } from '@/domain/entities/BoardColumn';
import { TaskCard } from '@/domain/entities/TaskCard';
import { Label } from '@/domain/entities/Label';
import { WorkspaceType } from '@/domain/enums/WorkspaceType';
import { MemberRole } from '@/domain/enums/MemberRole';
import { Priority } from '@/domain/enums/Priority';

let wsRepo: InMemoryWorkspaceRepository;
let boardRepo: InMemoryBoardRepository;
let colRepo: InMemoryBoardColumnRepository;
let taskRepo: InMemoryTaskRepository;
let labelRepo: InMemoryLabelRepository;
let service: ReportService;

const SEED_ISO = '2026-11-13T00:00:00Z';
/** 20 Nov 2026, 11.00 WIB. */
const NOW = new Date('2026-11-20T04:00:00Z');

beforeEach(() => {
  wsRepo = new InMemoryWorkspaceRepository();
  boardRepo = new InMemoryBoardRepository();
  colRepo = new InMemoryBoardColumnRepository();
  taskRepo = new InMemoryTaskRepository();
  labelRepo = new InMemoryLabelRepository();
  service = new ReportService(wsRepo, boardRepo, colRepo, taskRepo, labelRepo);
});

function seedWorkspace(): Workspace {
  const ws = new Workspace('ws-1', 'owner-1', 'Group', null, WorkspaceType.Group, SEED_ISO, SEED_ISO);
  wsRepo.seed(ws);
  addMember(ws.id, 'owner-1', MemberRole.Owner);
  return ws;
}

function addMember(wsId: string, userId: string, role: MemberRole, name = `User ${userId}`): void {
  wsRepo.seedMember(wsId, new WorkspaceMember(userId, name, `${userId}@test.com`, role, SEED_ISO));
}

function seedBoard(workspaceId: string, id = 'board-1', name = 'Board A'): Board {
  return boardRepo.seed(new Board(id, workspaceId, 'owner-1', name, null, SEED_ISO, SEED_ISO));
}

function seedColumn(boardId: string, id: string, name: string, position: number, isDone = false): BoardColumn {
  return colRepo.seed(new BoardColumn(id, boardId, name, position, isDone, SEED_ISO));
}

function seedTask(
  columnId: string,
  id: string,
  position: number,
  options: { dueDate?: string | null; assigneeId?: string | null; title?: string } = {},
): TaskCard {
  return taskRepo.seed(new TaskCard(
    id,
    columnId,
    options.assigneeId ?? null,
    'owner-1',
    options.title ?? `Task ${id}`,
    null,
    Priority.Medium,
    options.dueDate ?? null,
    position,
    SEED_ISO,
    SEED_ISO,
  ));
}

describe('ReportService.export()', () => {
  it('semua peran anggota (Owner, Admin, Member) berhasil ekspor', async () => {
    const ws = seedWorkspace();
    addMember(ws.id, 'admin-1', MemberRole.Admin);
    addMember(ws.id, 'member-1', MemberRole.Member);
    seedBoard(ws.id);
    seedColumn('board-1', 'col-1', 'To Do', 1000);

    for (const userId of ['owner-1', 'admin-1', 'member-1']) {
      const result = await service.export(userId, 'board-1', 'csv', NOW);
      expect(result.ok).toBe(true);
    }
  });

  it('non-anggota -> NOT_FOUND', async () => {
    const ws = seedWorkspace();
    seedBoard(ws.id);

    const result = await service.export('orang-lain', 'board-1', 'csv', NOW);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('NOT_FOUND');
  });

  it('board tidak ada -> NOT_FOUND', async () => {
    seedWorkspace();

    const result = await service.export('owner-1', 'board-tidak-ada', 'csv', NOW);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('NOT_FOUND');
  });

  it('persentase = selesai/total x 100, dibulatkan ke bilangan bulat', async () => {
    const ws = seedWorkspace();
    seedBoard(ws.id);
    seedColumn('board-1', 'col-todo', 'To Do', 1000);
    seedColumn('board-1', 'col-done', 'Done', 2000, true);
    seedTask('col-todo', 'task-1', 1000);
    seedTask('col-todo', 'task-2', 2000);
    seedTask('col-done', 'task-3', 1000);

    const result = await service.export('owner-1', 'board-1', 'csv', NOW);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.content).toContain('Total Task,3');
      expect(result.data.content).toContain('Selesai,1');
      expect(result.data.content).toContain('Persentase Selesai,33%');
    }
  });

  it('task di kolom is_done tidak dihitung terlambat', async () => {
    const ws = seedWorkspace();
    seedBoard(ws.id);
    seedColumn('board-1', 'col-todo', 'To Do', 1000);
    seedColumn('board-1', 'col-done', 'Done', 2000, true);
    seedTask('col-todo', 'task-1', 1000, { dueDate: '2026-11-10T00:00:00Z' });
    seedTask('col-done', 'task-2', 1000, { dueDate: '2026-11-10T00:00:00Z' });

    const result = await service.export('owner-1', 'board-1', 'csv', NOW);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.content).toContain('Terlambat,1');
      expect(result.data.content).toContain('Selesai,1');
    }
  });

  it('filename memakai slug aman dan tanggal WIB', async () => {
    const ws = seedWorkspace();
    seedBoard(ws.id, 'board-1', 'Laporan "Rahasia" & 100%!!');
    seedColumn('board-1', 'col-1', 'To Do', 1000);

    const result = await service.export('owner-1', 'board-1', 'csv', NOW);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.filename).toBe('laporan-laporan-rahasia-100-2026-11-20.csv');
    }
  });

  it('nama board tanpa huruf/angka -> slug "board"', async () => {
    const ws = seedWorkspace();
    seedBoard(ws.id, 'board-1', '!!!');
    seedColumn('board-1', 'col-1', 'To Do', 1000);

    const result = await service.export('owner-1', 'board-1', 'txt', NOW);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.filename).toBe('laporan-board-2026-11-20.txt');
    }
  });

  it('format txt memakai TextReportExporter', async () => {
    const ws = seedWorkspace();
    seedBoard(ws.id);
    seedColumn('board-1', 'col-1', 'To Do', 1000);

    const result = await service.export('owner-1', 'board-1', 'txt', NOW);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.contentType).toBe('text/plain; charset=utf-8');
      expect(result.data.content.startsWith('LAPORAN BOARD: Board A')).toBe(true);
    }
  });

  it('mengisi deadline WIB, assignee, dan label pada baris', async () => {
    const ws = seedWorkspace();
    addMember(ws.id, 'budi-1', MemberRole.Member, 'Budi');
    seedBoard(ws.id);
    seedColumn('board-1', 'col-1', 'To Do', 1000);
    seedTask('col-1', 'task-1', 1000, {
      dueDate: '2026-11-20T16:59:00Z',
      assigneeId: 'budi-1',
    });
    const ui = labelRepo.seed(new Label('label-1', ws.id, 'UI', '#FF0000', SEED_ISO));
    const ux = labelRepo.seed(new Label('label-2', ws.id, 'UX', '#00FF00', SEED_ISO));
    taskRepo.seedLabels('task-1', [ui.id, ux.id]);

    const result = await service.export('owner-1', 'board-1', 'csv', NOW);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.content).toContain('2026-11-20 23:59 WIB');
      expect(result.data.content).toContain('Budi');
      expect(result.data.content).toContain('"UI, UX"');
    }
  });

  it('tanpa deadline -> sel kosong (teks menampilkan "-")', async () => {
    const ws = seedWorkspace();
    seedBoard(ws.id);
    seedColumn('board-1', 'col-1', 'To Do', 1000);
    seedTask('col-1', 'task-1', 1000);

    const result = await service.export('owner-1', 'board-1', 'txt', NOW);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.content).toContain('Deadline: -');
    }
  });

  it('kegagalan repository -> INTERNAL tanpa pesan mentah', async () => {
    const ws = seedWorkspace();
    seedBoard(ws.id);
    wsRepo.failFindMember = true;

    const result = await service.export('owner-1', 'board-1', 'csv', NOW);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('INTERNAL');
      expect(result.error.message).not.toContain('Gagal mencari anggota');
    }
  });
});
