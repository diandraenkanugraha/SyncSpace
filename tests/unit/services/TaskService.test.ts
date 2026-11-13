/**
 * Unit test TaskService dengan repository palsu in-memory (tanpa database).
 * Menutupi: create task (posisi akhir, assignee harus anggota), get, update
 * (field tak dikirim tak berubah, pindah kolom), delete (policy isOwnContent),
 * setLabels (insert dulu baru hapus; label harus satu workspace),
 * CRUD label workspace (nama unik -> CONFLICT).
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { TaskService } from '@/services/TaskService';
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
let service: TaskService;

const NOW_ISO = '2026-11-13T00:00:00Z';

beforeEach(() => {
  wsRepo = new InMemoryWorkspaceRepository();
  boardRepo = new InMemoryBoardRepository();
  colRepo = new InMemoryBoardColumnRepository();
  taskRepo = new InMemoryTaskRepository();
  labelRepo = new InMemoryLabelRepository();
  service = new TaskService(wsRepo, boardRepo, colRepo, taskRepo, labelRepo);
});

function seedScenario(): { workspaceId: string; columnId: string; column2Id: string } {
  const ws = new Workspace('ws-1', 'owner-1', 'Group', null, WorkspaceType.Group, NOW_ISO, NOW_ISO);
  wsRepo.seed(ws);
  wsRepo.seedMember(ws.id, new WorkspaceMember('owner-1', 'Owner', 'owner@test.com', MemberRole.Owner, NOW_ISO));
  wsRepo.seedMember(ws.id, new WorkspaceMember('member-1', 'Member', 'member@test.com', MemberRole.Member, NOW_ISO));

  const board = boardRepo.seed(new Board('board-1', ws.id, 'owner-1', 'Board A', null, NOW_ISO, NOW_ISO));
  colRepo.seed(new BoardColumn('col-1', board.id, 'To Do', 1000, false, NOW_ISO));
  colRepo.seed(new BoardColumn('col-2', board.id, 'Done', 2000, true, NOW_ISO));
  return { workspaceId: ws.id, columnId: 'col-1', column2Id: 'col-2' };
}

function makeTask(id: string, columnId: string, overrides: Partial<{ assigneeId: string | null; createdBy: string; position: number }> = {}): TaskCard {
  return new TaskCard(
    id,
    columnId,
    overrides.assigneeId ?? null,
    overrides.createdBy ?? 'owner-1',
    `Task ${id}`,
    null,
    Priority.Medium,
    null,
    overrides.position ?? 1000,
    NOW_ISO,
    NOW_ISO,
  );
}

describe('TaskService.create()', () => {
  it('sukses: posisi di akhir kolom, priority default medium', async () => {
    const scenario = seedScenario();
    taskRepo.seed(makeTask('task-lama', scenario.columnId, { position: 5000 }));

    const result = await service.create('member-1', {
      columnId: scenario.columnId,
      title: 'Task Baru',
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.task.position).toBe(6000);
      expect(result.data.task.priority).toBe(Priority.Medium);
      expect(result.data.task.createdBy).toBe('member-1');
      expect(result.data.labelIds).toEqual([]);
    }
  });

  it('non-anggota -> NOT_FOUND', async () => {
    const scenario = seedScenario();
    const result = await service.create('orang-lain', { columnId: scenario.columnId, title: 'X' });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('NOT_FOUND');
  });

  it('assignee bukan anggota -> VALIDATION_ERROR', async () => {
    const scenario = seedScenario();
    const result = await service.create('owner-1', {
      columnId: scenario.columnId,
      title: 'X',
      assigneeId: 'bukan-anggota',
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('VALIDATION_ERROR');
      expect(result.error.message).toBe('Assignee harus anggota workspace.');
    }
  });

  it('assignee anggota: sukses dan nama assignee terisi', async () => {
    const scenario = seedScenario();
    const result = await service.create('owner-1', {
      columnId: scenario.columnId,
      title: 'X',
      assigneeId: 'member-1',
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.task.assigneeId).toBe('member-1');
      expect(result.data.assignee?.displayName).toBe('Member');
    }
  });
});

describe('TaskService.get()', () => {
  it('task tidak ada -> NOT_FOUND', async () => {
    seedScenario();
    const result = await service.get('owner-1', 'task-tidak-ada');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('NOT_FOUND');
  });

  it('anggota: detail task dengan label', async () => {
    const scenario = seedScenario();
    taskRepo.seed(makeTask('task-1', scenario.columnId, { assigneeId: 'member-1' }));
    taskRepo.seedLabels('task-1', ['label-1']);
    labelRepo.seed(new Label('label-1', scenario.workspaceId, 'Bug', '#FF0000', NOW_ISO));

    const result = await service.get('owner-1', 'task-1');
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.labelIds).toEqual(['label-1']);
      expect(result.data.assignee).toEqual({ id: 'member-1', displayName: 'Member' });
    }
  });
});

describe('TaskService.update()', () => {
  it('field yang tidak dikirim tidak berubah', async () => {
    const scenario = seedScenario();
    const task = taskRepo.seed(makeTask('task-1', scenario.columnId, { assigneeId: 'member-1' }));
    task.changeDescription('Awal');

    const result = await service.update('owner-1', 'task-1', { title: 'Judul Baru' });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.task.title).toBe('Judul Baru');
      expect(result.data.task.description).toBe('Awal');
      expect(result.data.task.assigneeId).toBe('member-1');
      expect(result.data.task.columnId).toBe(scenario.columnId);
    }
  });

  it('pindah kolom: posisi akhir kolom tujuan', async () => {
    const scenario = seedScenario();
    taskRepo.seed(makeTask('task-1', scenario.columnId));
    taskRepo.seed(makeTask('task-lama', scenario.column2Id, { position: 9000 }));

    const result = await service.update('owner-1', 'task-1', { columnId: scenario.column2Id });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.task.columnId).toBe(scenario.column2Id);
      expect(result.data.task.position).toBe(10000);
    }
  });

  it('description kosong -> null; deadline null -> dihapus', async () => {
    const scenario = seedScenario();
    const task = taskRepo.seed(makeTask('task-1', scenario.columnId));
    task.changeDescription('Awal');
    task.changeDeadline('2026-11-20T16:59:00.000+07:00');

    const result = await service.update('owner-1', 'task-1', { description: '  ', dueDate: null });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.task.description).toBeNull();
      expect(result.data.task.dueDate).toBeNull();
    }
  });

  it('ubah assignee ke non-anggota -> VALIDATION_ERROR', async () => {
    const scenario = seedScenario();
    taskRepo.seed(makeTask('task-1', scenario.columnId));
    const result = await service.update('owner-1', 'task-1', { assigneeId: 'bukan-anggota' });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('VALIDATION_ERROR');
  });

  it('repo update gagal -> INTERNAL', async () => {
    const scenario = seedScenario();
    taskRepo.seed(makeTask('task-1', scenario.columnId));
    taskRepo.failUpdate = true;
    const result = await service.update('owner-1', 'task-1', { title: 'Baru' });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('INTERNAL');
  });
});

describe('TaskService.delete()', () => {
  it('Member hapus task milik sendiri: sukses', async () => {
    const scenario = seedScenario();
    taskRepo.seed(makeTask('task-1', scenario.columnId, { createdBy: 'member-1' }));
    const result = await service.delete('member-1', 'task-1');
    expect(result.ok).toBe(true);
    expect(taskRepo.tasks.has('task-1')).toBe(false);
  });

  it('Member hapus task orang lain: FORBIDDEN', async () => {
    const scenario = seedScenario();
    taskRepo.seed(makeTask('task-1', scenario.columnId, { createdBy: 'owner-1' }));
    const result = await service.delete('member-1', 'task-1');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('FORBIDDEN');
      expect(result.error.message).toBe('Anda hanya dapat menghapus task milik sendiri.');
    }
  });

  it('Owner hapus task anggota lain: sukses', async () => {
    const scenario = seedScenario();
    taskRepo.seed(makeTask('task-1', scenario.columnId, { createdBy: 'member-1' }));
    const result = await service.delete('owner-1', 'task-1');
    expect(result.ok).toBe(true);
  });
});

describe('TaskService.setLabels()', () => {
  it('insert yang baru dulu, lalu hapus yang dilepas (urutan callLog)', async () => {
    const scenario = seedScenario();
    taskRepo.seed(makeTask('task-1', scenario.columnId));
    taskRepo.seedLabels('task-1', ['label-lama']);
    labelRepo.seed(new Label('label-lama', scenario.workspaceId, 'Lama', null, NOW_ISO));
    labelRepo.seed(new Label('label-baru', scenario.workspaceId, 'Baru', null, NOW_ISO));

    const result = await service.setLabels('owner-1', 'task-1', ['label-baru']);
    expect(result.ok).toBe(true);
    expect(taskRepo.taskLabels.get('task-1')).toEqual(new Set(['label-baru']));
    expect(taskRepo.callLog).toEqual(['addTaskLabels', 'removeTaskLabels']);
  });

  it('label dari workspace lain -> NOT_FOUND', async () => {
    const scenario = seedScenario();
    taskRepo.seed(makeTask('task-1', scenario.columnId));
    labelRepo.seed(new Label('label-cuawk', 'ws-lain', 'Lain', null, NOW_ISO));

    const result = await service.setLabels('owner-1', 'task-1', ['label-cuawk']);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('NOT_FOUND');
      expect(result.error.message).toBe('Label tidak ditemukan di workspace ini.');
    }
  });

  it('set kosong: melepas semua label', async () => {
    const scenario = seedScenario();
    taskRepo.seed(makeTask('task-1', scenario.columnId));
    taskRepo.seedLabels('task-1', ['label-1']);

    const result = await service.setLabels('owner-1', 'task-1', []);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.labelIds).toEqual([]);
    expect((taskRepo.taskLabels.get('task-1') ?? new Set()).size).toBe(0);
  });
});

describe('TaskService label workspace (US-D5)', () => {
  it('createLabel: sukses untuk Member (semua peran boleh kelola label)', async () => {
    const scenario = seedScenario();
    const result = await service.createLabel('member-1', scenario.workspaceId, { name: 'Bug', color: '#FF0000' });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.name).toBe('Bug');
      expect(result.data.color).toBe('#FF0000');
    }
  });

  it('nama label duplikat -> CONFLICT (23505)', async () => {
    const scenario = seedScenario();
    labelRepo.seed(new Label('label-1', scenario.workspaceId, 'Bug', null, NOW_ISO));
    const result = await service.createLabel('owner-1', scenario.workspaceId, { name: 'Bug' });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('CONFLICT');
  });

  it('listLabels: hanya label workspace itu', async () => {
    const scenario = seedScenario();
    labelRepo.seed(new Label('label-1', scenario.workspaceId, 'Bug', null, NOW_ISO));
    labelRepo.seed(new Label('label-2', 'ws-lain', 'Lain', null, NOW_ISO));

    const result = await service.listLabels('member-1', scenario.workspaceId);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.map((l) => l.id)).toEqual(['label-1']);
  });

  it('updateLabel: rename dan ganti warna', async () => {
    const scenario = seedScenario();
    labelRepo.seed(new Label('label-1', scenario.workspaceId, 'Bug', null, NOW_ISO));

    const result = await service.updateLabel('owner-1', 'label-1', { name: 'Risiko', color: '#00FF00' });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.name).toBe('Risiko');
      expect(result.data.color).toBe('#00FF00');
    }
  });

  it('deleteLabel: sukses', async () => {
    const scenario = seedScenario();
    labelRepo.seed(new Label('label-1', scenario.workspaceId, 'Bug', null, NOW_ISO));

    const result = await service.deleteLabel('owner-1', 'label-1');
    expect(result.ok).toBe(true);
    expect(labelRepo.labels.has('label-1')).toBe(false);
  });

  it('label tidak ada -> NOT_FOUND', async () => {
    seedScenario();
    const result = await service.updateLabel('owner-1', 'label-tidak-ada', { name: 'X' });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('NOT_FOUND');
  });
});
