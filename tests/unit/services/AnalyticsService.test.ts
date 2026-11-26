/**
 * Unit test AnalyticsService dengan repository palsu in-memory (tanpa database).
 * Menutupi semua peran, non-anggota vs workspace tidak ada (pesan identik),
 * workspace kosong, 10 activity terbaru, activity gagal tetap sukses,
 * dashboard lintas workspace, dan kegagalan repository -> INTERNAL.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { AnalyticsService } from '@/services/AnalyticsService';
import { ActivityService } from '@/services/ActivityService';
import { InMemoryWorkspaceRepository } from '../../fakes/InMemoryWorkspaceRepository';
import { InMemoryBoardRepository } from '../../fakes/InMemoryBoardRepository';
import { InMemoryBoardColumnRepository } from '../../fakes/InMemoryBoardColumnRepository';
import { InMemoryTaskRepository } from '../../fakes/InMemoryTaskRepository';
import { InMemoryActivityLogRepository } from '../../fakes/InMemoryActivityLogRepository';
import { InMemoryProfileRepository } from '../../fakes/InMemoryProfileRepository';
import { Workspace } from '@/domain/entities/Workspace';
import { WorkspaceMember } from '@/domain/entities/WorkspaceMember';
import { Board } from '@/domain/entities/Board';
import { BoardColumn } from '@/domain/entities/BoardColumn';
import { TaskCard } from '@/domain/entities/TaskCard';
import { WorkspaceType } from '@/domain/enums/WorkspaceType';
import { MemberRole } from '@/domain/enums/MemberRole';
import { Priority } from '@/domain/enums/Priority';
import { ActivityAction } from '@/domain/enums/ActivityAction';
import { ThemePreference } from '@/domain/enums/ThemePreference';

const SEED_ISO = '2026-11-13T00:00:00Z';
/** 20 Nov 2026, 11.00 WIB. */
const NOW = new Date('2026-11-20T04:00:00Z');
const PAST = '2026-11-19T04:00:00Z';
const SOON = '2026-11-21T00:00:00Z';
const FAR = '2026-12-01T00:00:00Z';

let wsRepo: InMemoryWorkspaceRepository;
let boardRepo: InMemoryBoardRepository;
let colRepo: InMemoryBoardColumnRepository;
let taskRepo: InMemoryTaskRepository;
let activityRepo: InMemoryActivityLogRepository;
let profileRepo: InMemoryProfileRepository;
let service: AnalyticsService;

beforeEach(() => {
  wsRepo = new InMemoryWorkspaceRepository();
  boardRepo = new InMemoryBoardRepository();
  colRepo = new InMemoryBoardColumnRepository();
  taskRepo = new InMemoryTaskRepository();
  activityRepo = new InMemoryActivityLogRepository();
  profileRepo = new InMemoryProfileRepository();
  service = new AnalyticsService(
    wsRepo,
    boardRepo,
    colRepo,
    taskRepo,
    new ActivityService(activityRepo, wsRepo, profileRepo),
  );
});

function seedWorkspace(id = 'ws-1', ownerId = 'owner-1', name = 'Workspace 1'): Workspace {
  const ws = wsRepo.seed(
    new Workspace(id, ownerId, name, null, WorkspaceType.Group, SEED_ISO, SEED_ISO),
  );
  addMember(id, ownerId, MemberRole.Owner);
  return ws;
}

function addMember(wsId: string, userId: string, role: MemberRole, name = `User ${userId}`): void {
  wsRepo.seedMember(wsId, new WorkspaceMember(userId, name, `${userId}@test.com`, role, SEED_ISO));
}

function seedBoard(workspaceId: string, id = 'board-1', name = 'Board 1'): Board {
  return boardRepo.seed(new Board(id, workspaceId, 'owner-1', name, null, SEED_ISO, SEED_ISO));
}

function seedColumn(
  boardId: string,
  id: string,
  name: string,
  position: number,
  isDone = false,
): BoardColumn {
  return colRepo.seed(new BoardColumn(id, boardId, name, position, isDone, SEED_ISO));
}

function seedTask(
  columnId: string,
  id: string,
  options: { dueDate?: string | null; assigneeId?: string | null; position?: number } = {},
): TaskCard {
  return taskRepo.seed(
    new TaskCard(
      id,
      columnId,
      options.assigneeId ?? null,
      'owner-1',
      `Task ${id}`,
      null,
      Priority.Medium,
      options.dueDate ?? null,
      options.position ?? 1000,
      SEED_ISO,
      SEED_ISO,
    ),
  );
}

function seedBoardWithColumns(): void {
  seedWorkspace();
  seedBoard('ws-1');
  seedColumn('board-1', 'col-todo', 'To Do', 1000);
  seedColumn('board-1', 'col-done', 'Done', 2000, true);
}

describe('AnalyticsService.workspaceAnalytics()', () => {
  it('semua peran anggota (Owner, Admin, Member) boleh melihat analytics', async () => {
    seedWorkspace();
    addMember('ws-1', 'admin-1', MemberRole.Admin);
    addMember('ws-1', 'member-1', MemberRole.Member);

    for (const userId of ['owner-1', 'admin-1', 'member-1']) {
      const result = await service.workspaceAnalytics(userId, 'ws-1', NOW);
      expect(result.ok).toBe(true);
    }
  });

  it('non-anggota dan workspace tidak ada -> NOT_FOUND dengan pesan identik', async () => {
    seedWorkspace();

    const outsider = await service.workspaceAnalytics('orang-lain', 'ws-1', NOW);
    const missing = await service.workspaceAnalytics('owner-1', 'ws-tidak-ada', NOW);

    expect(outsider.ok).toBe(false);
    expect(missing.ok).toBe(false);
    if (!outsider.ok && !missing.ok) {
      expect(outsider.error.code).toBe('NOT_FOUND');
      expect(missing.error.code).toBe('NOT_FOUND');
      expect(outsider.error.message).toBe('Workspace tidak ditemukan.');
      expect(missing.error.message).toBe(outsider.error.message);
    }
  });

  it('menghitung ringkasan dan jumlah task per kolom', async () => {
    seedBoardWithColumns();
    seedTask('col-todo', 'task-1', { dueDate: PAST });
    seedTask('col-todo', 'task-2');
    seedTask('col-done', 'task-3', { dueDate: PAST });

    const result = await service.workspaceAnalytics('owner-1', 'ws-1', NOW);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.workspaceId).toBe('ws-1');
      expect(result.data.summary).toEqual({
        total: 3,
        done: 1,
        overdue: 1,
        percentDone: 33,
      });
      expect(result.data.tasksByColumn).toEqual([
        { name: 'To Do', count: 2 },
        { name: 'Done', count: 1 },
      ]);
      expect(result.data.recentActivity).toEqual([]);
    }
  });

  it('workspace tanpa board -> angka 0, tasksByColumn kosong', async () => {
    seedWorkspace();

    const result = await service.workspaceAnalytics('owner-1', 'ws-1', NOW);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.summary).toEqual({
        total: 0,
        done: 0,
        overdue: 0,
        percentDone: 0,
      });
      expect(result.data.tasksByColumn).toEqual([]);
      expect(result.data.recentActivity).toEqual([]);
    }
  });

  it('recentActivity berisi 10 activity terbaru dengan nama pelaku', async () => {
    seedWorkspace();
    profileRepo.seed({
      id: 'owner-1',
      email: 'owner-1@test.com',
      displayName: 'Budi',
      themePreference: ThemePreference.System,
      avatarUrl: null,
      createdAt: SEED_ISO,
    });
    for (let index = 1; index <= 12; index += 1) {
      await activityRepo.add({
        workspaceId: 'ws-1',
        actorId: 'owner-1',
        action: ActivityAction.Created,
        entityType: 'task',
        entityId: `entity-${index}`,
        metadata: null,
      });
    }

    const result = await service.workspaceAnalytics('owner-1', 'ws-1', NOW);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.recentActivity).toHaveLength(10);
      expect(result.data.recentActivity[0].entityId).toBe('entity-12');
      expect(result.data.recentActivity[0].actorName).toBe('Budi');
    }
  });

  it('kegagalan activity tidak menggagalkan analytics (recentActivity [])', async () => {
    seedBoardWithColumns();
    seedTask('col-todo', 'task-1');
    activityRepo.failList = true;

    const result = await service.workspaceAnalytics('owner-1', 'ws-1', NOW);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.summary.total).toBe(1);
      expect(result.data.recentActivity).toEqual([]);
    }
  });

  it('kegagalan repository -> INTERNAL tanpa pesan mentah', async () => {
    seedWorkspace();
    wsRepo.failFind = true;

    const result = await service.workspaceAnalytics('owner-1', 'ws-1', NOW);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('INTERNAL');
      expect(result.error.message).not.toContain('Gagal mencari workspace');
    }
  });
});

describe('AnalyticsService.dashboard()', () => {
  it('ringkasan lintas workspace termasuk Workspace Pribadi + 5 deadline milik saya', async () => {
    seedBoardWithColumns();
    const personal = wsRepo.seedPersonalWorkspace('owner-1');
    seedBoard(personal.id, 'board-personal', 'Personal Board');
    seedColumn('board-personal', 'col-personal', 'To Do', 1000);

    seedTask('col-todo', 'task-a', { dueDate: PAST, assigneeId: 'owner-1', position: 1000 });
    seedTask('col-todo', 'task-b', { dueDate: FAR, assigneeId: 'owner-1', position: 2000 });
    seedTask('col-done', 'task-c', { dueDate: PAST, assigneeId: 'owner-1' });
    seedTask('col-todo', 'task-d', { dueDate: '2026-11-18T04:00:00Z', assigneeId: 'orang-lain' });
    seedTask('col-personal', 'task-e', { dueDate: SOON, assigneeId: 'owner-1' });

    const result = await service.dashboard('owner-1', NOW);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.summary).toEqual({
        total: 5,
        done: 1,
        overdue: 2,
        percentDone: 20,
        workspaceCount: 2,
      });
      expect(result.data.upcomingDeadlines.map((item) => item.taskId)).toEqual([
        'task-a',
        'task-e',
        'task-b',
      ]);
      expect(result.data.upcomingDeadlines.map((item) => item.status)).toEqual([
        'overdue',
        'soon',
        'none',
      ]);
      expect(result.data.upcomingDeadlines[1]).toMatchObject({
        boardName: 'Personal Board',
        workspaceName: 'Workspace Pribadi',
      });
    }
  });

  it('pengguna tanpa workspace -> semua 0 dan tanpa deadline', async () => {
    const result = await service.dashboard('tanpa-workspace', NOW);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.summary).toEqual({
        total: 0,
        done: 0,
        overdue: 0,
        percentDone: 0,
        workspaceCount: 0,
      });
      expect(result.data.upcomingDeadlines).toEqual([]);
    }
  });

  it('kegagalan repository -> INTERNAL tanpa pesan mentah', async () => {
    wsRepo.failList = true;

    const result = await service.dashboard('owner-1', NOW);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('INTERNAL');
      expect(result.error.message).not.toContain('Gagal mengambil daftar workspace');
    }
  });
});
