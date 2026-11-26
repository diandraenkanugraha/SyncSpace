/**
 * Unit test BoardService.listTasks (M6, US-G1).
 * Menguji filter dan pencarian task dengan fake in-memory repository (tanpa database).
 * Memeriksa hak akses peran (Owner, Admin, Member), NOT_FOUND identik,
 * penanganan error INTERNAL (Tambahan Wajib 1), dan urutan kolom/task.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { BoardService } from '@/services/BoardService';
import { InMemoryWorkspaceRepository } from '../../fakes/InMemoryWorkspaceRepository';
import { InMemoryBoardRepository } from '../../fakes/InMemoryBoardRepository';
import { InMemoryBoardColumnRepository } from '../../fakes/InMemoryBoardColumnRepository';
import { InMemoryTaskRepository } from '../../fakes/InMemoryTaskRepository';
import { InMemoryLabelRepository } from '../../fakes/InMemoryLabelRepository';
import { MemberRole } from '@/domain/enums/MemberRole';
import { WorkspaceType } from '@/domain/enums/WorkspaceType';
import { Workspace } from '@/domain/entities/Workspace';
import { WorkspaceMember } from '@/domain/entities/WorkspaceMember';
import { Board } from '@/domain/entities/Board';
import { BoardColumn } from '@/domain/entities/BoardColumn';
import { TaskCard } from '@/domain/entities/TaskCard';
import { Priority } from '@/domain/enums/Priority';

let wsRepo: InMemoryWorkspaceRepository;
let boardRepo: InMemoryBoardRepository;
let colRepo: InMemoryBoardColumnRepository;
let taskRepo: InMemoryTaskRepository;
let labelRepo: InMemoryLabelRepository;
let service: BoardService;

const NOW_ISO = '2026-11-22T00:00:00Z';
const NOW_DATE = new Date(NOW_ISO);

beforeEach(() => {
  wsRepo = new InMemoryWorkspaceRepository();
  boardRepo = new InMemoryBoardRepository();
  colRepo = new InMemoryBoardColumnRepository();
  taskRepo = new InMemoryTaskRepository();
  labelRepo = new InMemoryLabelRepository();
  service = new BoardService(wsRepo, boardRepo, colRepo, taskRepo, labelRepo);
});

function seedWorkspace(): Workspace {
  const ws = new Workspace('ws-1', 'owner-1', 'Tim Engineering', null, WorkspaceType.Group, NOW_ISO, NOW_ISO);
  wsRepo.seed(ws);
  wsRepo.seedMember(ws.id, new WorkspaceMember('owner-1', 'Owner', 'owner@test.com', MemberRole.Owner, NOW_ISO));
  return ws;
}

function seedMember(wsId: string, userId: string, role: MemberRole): void {
  wsRepo.seedMember(wsId, new WorkspaceMember(userId, `User ${userId}`, `${userId}@test.com`, role, NOW_ISO));
}

function seedBoard(workspaceId: string, id = 'board-1'): Board {
  return boardRepo.seed(new Board(id, workspaceId, 'owner-1', 'Kanban Board', null, NOW_ISO, NOW_ISO));
}

function seedColumn(boardId: string, id: string, position: number, isDone = false): BoardColumn {
  return colRepo.seed(new BoardColumn(id, boardId, `Kolom ${id}`, position, isDone, NOW_ISO));
}

function seedTask(
  columnId: string,
  id: string,
  position: number,
  title: string,
  priority: Priority = Priority.Medium,
  assigneeId: string | null = null,
  dueDate: string | null = null,
): TaskCard {
  return taskRepo.seed(
    new TaskCard(id, columnId, assigneeId, 'owner-1', title, null, priority, dueDate, position, NOW_ISO, NOW_ISO),
  );
}

describe('BoardService.listTasks()', () => {
  it('semua peran anggota (Owner, Admin, Member) dapat memanggil listTasks', async () => {
    const ws = seedWorkspace();
    seedMember(ws.id, 'admin-1', MemberRole.Admin);
    seedMember(ws.id, 'member-1', MemberRole.Member);
    seedBoard(ws.id);
    const col = seedColumn('board-1', 'col-1', 1000);
    seedTask(col.id, 'task-1', 1000, 'Tugas Pertama');

    const resOwner = await service.listTasks('owner-1', 'board-1', {}, NOW_DATE);
    expect(resOwner.ok).toBe(true);
    if (resOwner.ok) expect(resOwner.data.length).toBe(1);

    const resAdmin = await service.listTasks('admin-1', 'board-1', {}, NOW_DATE);
    expect(resAdmin.ok).toBe(true);
    if (resAdmin.ok) expect(resAdmin.data.length).toBe(1);

    const resMember = await service.listTasks('member-1', 'board-1', {}, NOW_DATE);
    expect(resMember.ok).toBe(true);
    if (resMember.ok) expect(resMember.data.length).toBe(1);
  });

  it('non-anggota dan board tidak ada menghasilkan NOT_FOUND dengan pesan identik "Board tidak ditemukan."', async () => {
    const ws = seedWorkspace();
    seedBoard(ws.id, 'board-ada');

    const nonMemberResult = await service.listTasks('bukan-anggota', 'board-ada', {}, NOW_DATE);
    expect(nonMemberResult.ok).toBe(false);
    if (!nonMemberResult.ok) {
      expect(nonMemberResult.error.code).toBe('NOT_FOUND');
      expect(nonMemberResult.error.message).toBe('Board tidak ditemukan.');
    }

    const nonExistentResult = await service.listTasks('owner-1', 'board-palsu', {}, NOW_DATE);
    expect(nonExistentResult.ok).toBe(false);
    if (!nonExistentResult.ok) {
      expect(nonExistentResult.error.code).toBe('NOT_FOUND');
      expect(nonExistentResult.error.message).toBe('Board tidak ditemukan.');
    }
  });

  it('repository gagal diteruskan sebagai INTERNAL dan tidak diubah menjadi NOT_FOUND', async () => {
    const ws = seedWorkspace();
    seedBoard(ws.id);
    wsRepo.failFindMember = true;

    const result = await service.listTasks('owner-1', 'board-1', {}, NOW_DATE);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('INTERNAL');
      expect(result.error.message).toBe('Terjadi kesalahan pada sistem. Silakan coba lagi.');
    }
  });

  it('mengurutkan task menurut posisi kolom naik lalu posisi task naik', async () => {
    const ws = seedWorkspace();
    seedBoard(ws.id);
    const col2 = seedColumn('board-1', 'col-2', 2000);
    const col1 = seedColumn('board-1', 'col-1', 1000);

    seedTask(col2.id, 'task-b2', 2000, 'Task B2');
    seedTask(col2.id, 'task-b1', 1000, 'Task B1');
    seedTask(col1.id, 'task-a2', 3000, 'Task A2');
    seedTask(col1.id, 'task-a1', 1000, 'Task A1');

    const result = await service.listTasks('owner-1', 'board-1', {}, NOW_DATE);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.map((t) => t.id)).toEqual(['task-a1', 'task-a2', 'task-b1', 'task-b2']);
    }
  });

  it('menerapkan filterTasks secara benar dan memuat labelIds serta nama assignee', async () => {
    const ws = seedWorkspace();
    seedMember(ws.id, 'assignee-1', MemberRole.Member);
    seedBoard(ws.id);
    const col1 = seedColumn('board-1', 'col-1', 1000);
    const col2 = seedColumn('board-1', 'col-2', 2000, true);

    seedTask(col1.id, 'task-1', 1000, 'Fix Login Bug', Priority.Urgent, 'assignee-1', '2026-11-20T00:00:00Z');
    seedTask(col1.id, 'task-2', 2000, 'Update UI Theme', Priority.Low, null, null);
    seedTask(col2.id, 'task-3', 1000, 'Old Fix', Priority.Urgent, 'assignee-1', '2026-11-19T00:00:00Z');

    taskRepo.seedLabels('task-1', ['lbl-bug']);

    const filterResult = await service.listTasks(
      'owner-1',
      'board-1',
      { priority: Priority.Urgent, due: 'overdue' },
      NOW_DATE,
    );

    expect(filterResult.ok).toBe(true);
    if (filterResult.ok) {
      expect(filterResult.data.length).toBe(1);
      const item = filterResult.data[0];
      expect(item.id).toBe('task-1');
      expect(item.title).toBe('Fix Login Bug');
      expect(item.priority).toBe(Priority.Urgent);
      expect(item.labelIds).toEqual(['lbl-bug']);
      expect(item.assignee).toEqual({ id: 'assignee-1', displayName: 'User assignee-1' });
    }
  });
});
