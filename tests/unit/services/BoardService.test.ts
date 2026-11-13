/**
 * Unit test BoardService dengan repository palsu in-memory (tanpa database).
 * Menutupi: list, create (policy, kolom default dibaca ulang), get (NOT_FOUND),
 * update/delete board, addColumn (posisi akhir), updateColumn,
 * deleteColumn (CONFLICT berisi task / minimal 1 kolom).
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
import { Label } from '@/domain/entities/Label';
import { Priority } from '@/domain/enums/Priority';

let wsRepo: InMemoryWorkspaceRepository;
let boardRepo: InMemoryBoardRepository;
let colRepo: InMemoryBoardColumnRepository;
let taskRepo: InMemoryTaskRepository;
let labelRepo: InMemoryLabelRepository;
let service: BoardService;

const NOW_ISO = '2026-11-13T00:00:00Z';

beforeEach(() => {
  wsRepo = new InMemoryWorkspaceRepository();
  boardRepo = new InMemoryBoardRepository();
  colRepo = new InMemoryBoardColumnRepository();
  taskRepo = new InMemoryTaskRepository();
  labelRepo = new InMemoryLabelRepository();
  service = new BoardService(wsRepo, boardRepo, colRepo, taskRepo, labelRepo);
});

function seedGroupWorkspace(): Workspace {
  const ws = new Workspace('ws-1', 'owner-1', 'Group', null, WorkspaceType.Group, NOW_ISO, NOW_ISO);
  wsRepo.seed(ws);
  wsRepo.seedMember(ws.id, new WorkspaceMember('owner-1', 'Owner', 'owner@test.com', MemberRole.Owner, NOW_ISO));
  return ws;
}

function seedMember(wsId: string, userId: string, role: MemberRole): void {
  wsRepo.seedMember(wsId, new WorkspaceMember(userId, `User ${userId}`, `${userId}@test.com`, role, NOW_ISO));
}

function seedBoard(workspaceId: string, id = 'board-1', createdBy = 'owner-1'): Board {
  return boardRepo.seed(new Board(id, workspaceId, createdBy, 'Board A', null, NOW_ISO, NOW_ISO));
}

function seedColumn(boardId: string, id: string, position: number, isDone = false): BoardColumn {
  return colRepo.seed(new BoardColumn(id, boardId, `Kolom ${id}`, position, isDone, NOW_ISO));
}

function seedTask(columnId: string, id: string, position: number, assigneeId: string | null = null): TaskCard {
  return taskRepo.seed(new TaskCard(id, columnId, assigneeId, 'owner-1', `Task ${id}`, null, Priority.Medium, null, position, NOW_ISO, NOW_ISO));
}

function seedLabel(workspaceId: string, id: string): Label {
  return labelRepo.seed(new Label(id, workspaceId, `Label ${id}`, '#FF0000', NOW_ISO));
}

describe('BoardService.list()', () => {
  it('non-anggota -> NOT_FOUND', async () => {
    const ws = seedGroupWorkspace();
    seedBoard(ws.id);
    const result = await service.list('orang-lain', ws.id);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('NOT_FOUND');
  });

  it('anggota: daftar board workspace itu saja', async () => {
    const ws1 = seedGroupWorkspace();
    const ws2 = new Workspace('ws-2', 'owner-1', 'Group2', null, WorkspaceType.Group, NOW_ISO, NOW_ISO);
    wsRepo.seed(ws2);
    seedBoard(ws1.id, 'board-1');
    seedBoard(ws2.id, 'board-2');

    const result = await service.list('owner-1', ws1.id);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.length).toBe(1);
      expect(result.data[0].id).toBe('board-1');
    }
  });

  it('repo gagal -> INTERNAL', async () => {
    const ws = seedGroupWorkspace();
    boardRepo.failFind = false;
    wsRepo.failFindMember = true;
    const result = await service.list('owner-1', ws.id);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('INTERNAL');
  });
});

describe('BoardService.create()', () => {
  it('Member: FORBIDDEN', async () => {
    const ws = seedGroupWorkspace();
    seedMember(ws.id, 'member-1', MemberRole.Member);
    const result = await service.create('member-1', ws.id, { name: 'Board Baru' });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('FORBIDDEN');
  });

  it('Owner: sukses, kolom default dibaca ulang terpisah', async () => {
    const ws = seedGroupWorkspace();
    const result = await service.create('owner-1', ws.id, { name: 'Board Baru', description: 'Desc' });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.board.name).toBe('Board Baru');
      expect(result.data.board.createdBy).toBe('owner-1');
      expect(result.data.myRole).toBe(MemberRole.Owner);
      expect(Array.isArray(result.data.columns)).toBe(true);
    }
  });

  it('non-anggota -> NOT_FOUND', async () => {
    const ws = seedGroupWorkspace();
    const result = await service.create('orang-lain', ws.id, { name: 'Board' });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('NOT_FOUND');
  });

  it('nama tidak valid lewat zod lapis entity -> VALIDATION_ERROR', async () => {
    const ws = seedGroupWorkspace();
    const result = await service.create('owner-1', ws.id, { name: '' });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('BoardService.get()', () => {
  it('board tidak ada -> NOT_FOUND', async () => {
    const result = await service.get('owner-1', 'board-tidak-ada');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('NOT_FOUND');
  });

  it('non-anggota -> NOT_FOUND', async () => {
    const ws = seedGroupWorkspace();
    seedBoard(ws.id);
    const result = await service.get('orang-lain', 'board-1');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('NOT_FOUND');
  });

  it('anggota: kolom terurut posisi, task terurut, labelIds + nama assignee, label workspace', async () => {
    const ws = seedGroupWorkspace();
    seedMember(ws.id, 'assignee-1', MemberRole.Member);
    seedBoard(ws.id);
    const col1 = seedColumn('board-1', 'col-1', 1000);
    const col2 = seedColumn('board-1', 'col-2', 2000, true);
    seedTask(col1.id, 'task-1', 2000, 'assignee-1');
    seedTask(col1.id, 'task-2', 1000);
    seedTask(col2.id, 'task-3', 1000);
    taskRepo.seedLabels('task-1', ['label-1']);
    seedLabel(ws.id, 'label-1');
    seedLabel(ws.id, 'label-2');

    const result = await service.get('owner-1', 'board-1');
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.workspaceId).toBe(ws.id);
      expect(result.data.myRole).toBe(MemberRole.Owner);
      expect(result.data.columns.map((c) => c.column.id)).toEqual(['col-1', 'col-2']);
      expect(result.data.columns[0].tasks.map((t) => t.task.id)).toEqual(['task-2', 'task-1']);
      expect(result.data.columns[0].tasks[1].labelIds).toEqual(['label-1']);
      expect(result.data.columns[0].tasks[1].assignee).toEqual({ id: 'assignee-1', displayName: 'User assignee-1' });
      expect(result.data.columns[0].tasks[0].assignee).toBeNull();
      expect(result.data.labels.map((l) => l.id)).toEqual(['label-1', 'label-2']);
    }
  });
});

describe('BoardService.update()', () => {
  it('Member: FORBIDDEN; Owner: sukses; field tak dikirim tidak berubah', async () => {
    const ws = seedGroupWorkspace();
    seedMember(ws.id, 'member-1', MemberRole.Member);
    seedBoard(ws.id);

    const asMember = await service.update('member-1', 'board-1', { name: 'Baru' });
    expect(asMember.ok).toBe(false);
    if (!asMember.ok) expect(asMember.error.code).toBe('FORBIDDEN');

    const asOwner = await service.update('owner-1', 'board-1', { name: 'Baru' });
    expect(asOwner.ok).toBe(true);
    if (asOwner.ok) expect(asOwner.data.name).toBe('Baru');
    expect(boardRepo.boards.get('board-1')?.description).toBeNull();
  });

  it('deskripsi kosong -> null', async () => {
    const ws = seedGroupWorkspace();
    seedBoard(ws.id, 'board-1');
    boardRepo.boards.set('board-1', new Board('board-1', ws.id, 'owner-1', 'Board A', 'Awal', NOW_ISO, NOW_ISO));

    const result = await service.update('owner-1', 'board-1', { description: '   ' });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.description).toBeNull();
  });
});

describe('BoardService.delete()', () => {
  it('Owner: sukses; Member: FORBIDDEN', async () => {
    const ws = seedGroupWorkspace();
    seedMember(ws.id, 'member-1', MemberRole.Member);
    seedBoard(ws.id);

    const asMember = await service.delete('member-1', 'board-1');
    expect(asMember.ok).toBe(false);
    if (!asMember.ok) expect(asMember.error.code).toBe('FORBIDDEN');

    const asOwner = await service.delete('owner-1', 'board-1');
    expect(asOwner.ok).toBe(true);
    expect(boardRepo.boards.has('board-1')).toBe(false);
  });

  it('0 baris terhapus (RLS) -> FORBIDDEN', async () => {
    const ws = seedGroupWorkspace();
    seedBoard(ws.id);
    boardRepo.delete = async () => false;
    const result = await service.delete('owner-1', 'board-1');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('FORBIDDEN');
  });
});

describe('BoardService.addColumn()', () => {
  it('posisi di akhir kolom yang ada', async () => {
    const ws = seedGroupWorkspace();
    seedBoard(ws.id);
    seedColumn('board-1', 'col-1', 1000);
    seedColumn('board-1', 'col-2', 3000);

    const result = await service.addColumn('owner-1', 'board-1', { name: 'Review' });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.position).toBe(4000);
  });

  it('isDone default false', async () => {
    const ws = seedGroupWorkspace();
    seedBoard(ws.id);
    const result = await service.addColumn('owner-1', 'board-1', { name: 'Review' });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.isDone).toBe(false);
  });
});

describe('BoardService.updateColumn()', () => {
  it('rename dan setIsDone', async () => {
    const ws = seedGroupWorkspace();
    seedBoard(ws.id);
    seedColumn('board-1', 'col-1', 1000);

    const result = await service.updateColumn('owner-1', 'col-1', { name: 'Done', isDone: true });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.name).toBe('Done');
      expect(result.data.isDone).toBe(true);
    }
  });
});

describe('BoardService.deleteColumn()', () => {
  it('kolom masih berisi task -> CONFLICT', async () => {
    const ws = seedGroupWorkspace();
    seedBoard(ws.id);
    seedColumn('board-1', 'col-1', 1000);
    seedColumn('board-1', 'col-2', 2000);
    seedTask('col-1', 'task-1', 1000);

    const result = await service.deleteColumn('owner-1', 'col-1');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('CONFLICT');
      expect(result.error.message).toBe('Kolom masih berisi task dan tidak dapat dihapus.');
    }
  });

  it('tinggal satu kolom -> CONFLICT', async () => {
    const ws = seedGroupWorkspace();
    seedBoard(ws.id);
    seedColumn('board-1', 'col-1', 1000);

    const result = await service.deleteColumn('owner-1', 'col-1');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('CONFLICT');
      expect(result.error.message).toBe('Board harus memiliki minimal 1 kolom.');
    }
  });

  it('sukses: kolom kosong dan bukan satu-satunya', async () => {
    const ws = seedGroupWorkspace();
    seedBoard(ws.id);
    seedColumn('board-1', 'col-1', 1000);
    seedColumn('board-1', 'col-2', 2000);

    const result = await service.deleteColumn('owner-1', 'col-1');
    expect(result.ok).toBe(true);
    expect(colRepo.columns.has('col-1')).toBe(false);
  });

  it('repo gagal -> INTERNAL', async () => {
    const ws = seedGroupWorkspace();
    seedBoard(ws.id);
    seedColumn('board-1', 'col-1', 1000);
    seedColumn('board-1', 'col-2', 2000);
    colRepo.failDelete = true;

    const result = await service.deleteColumn('owner-1', 'col-1');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('INTERNAL');
  });
});
