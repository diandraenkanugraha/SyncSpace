/**
 * Unit test CommentService (M5, US-E1) dengan repository palsu in-memory.
 * Menutupi izin penulis vs bukan penulis, Admin hapus komentar orang lain,
 * activity `commented`, dan notifikasi task_commented (dedup + aktor dikecualikan).
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { CommentService } from '@/services/CommentService';
import { ActivityService } from '@/services/ActivityService';
import { NotificationService } from '@/services/NotificationService';
import { InMemoryCommentRepository } from '../../fakes/InMemoryCommentRepository';
import { InMemoryWorkspaceRepository } from '../../fakes/InMemoryWorkspaceRepository';
import { InMemoryBoardRepository } from '../../fakes/InMemoryBoardRepository';
import { InMemoryBoardColumnRepository } from '../../fakes/InMemoryBoardColumnRepository';
import { InMemoryTaskRepository } from '../../fakes/InMemoryTaskRepository';
import { InMemoryProfileRepository } from '../../fakes/InMemoryProfileRepository';
import { InMemoryActivityLogRepository } from '../../fakes/InMemoryActivityLogRepository';
import { InMemoryNotificationRepository } from '../../fakes/InMemoryNotificationRepository';
import { Workspace } from '@/domain/entities/Workspace';
import { WorkspaceMember } from '@/domain/entities/WorkspaceMember';
import { Board } from '@/domain/entities/Board';
import { BoardColumn } from '@/domain/entities/BoardColumn';
import { TaskCard } from '@/domain/entities/TaskCard';
import { Comment } from '@/domain/entities/Comment';
import { MemberRole } from '@/domain/enums/MemberRole';
import { WorkspaceType } from '@/domain/enums/WorkspaceType';
import { Priority } from '@/domain/enums/Priority';
import { ActivityAction } from '@/domain/enums/ActivityAction';
import { NotificationType } from '@/domain/enums/NotificationType';
import { ThemePreference } from '@/domain/enums/ThemePreference';

const NOW = '2026-11-15T00:00:00Z';

let commentRepo: InMemoryCommentRepository;
let wsRepo: InMemoryWorkspaceRepository;
let boardRepo: InMemoryBoardRepository;
let colRepo: InMemoryBoardColumnRepository;
let taskRepo: InMemoryTaskRepository;
let profileRepo: InMemoryProfileRepository;
let activityRepo: InMemoryActivityLogRepository;
let notificationRepo: InMemoryNotificationRepository;
let service: CommentService;

beforeEach(() => {
  commentRepo = new InMemoryCommentRepository();
  wsRepo = new InMemoryWorkspaceRepository();
  boardRepo = new InMemoryBoardRepository();
  colRepo = new InMemoryBoardColumnRepository();
  taskRepo = new InMemoryTaskRepository();
  profileRepo = new InMemoryProfileRepository();
  activityRepo = new InMemoryActivityLogRepository();
  notificationRepo = new InMemoryNotificationRepository();

  service = new CommentService(
    commentRepo,
    wsRepo,
    boardRepo,
    colRepo,
    taskRepo,
    profileRepo,
    new ActivityService(activityRepo, wsRepo, profileRepo),
    new NotificationService(notificationRepo, profileRepo, wsRepo),
  );
});

function seedScenario(): { workspaceId: string; taskId: string } {
  const ws = new Workspace('ws-1', 'owner-1', 'Group', null, WorkspaceType.Group, NOW, NOW);
  wsRepo.seed(ws);
  wsRepo.seedMember(ws.id, new WorkspaceMember('owner-1', 'Owner', 'owner@test.com', MemberRole.Owner, NOW));
  wsRepo.seedMember(ws.id, new WorkspaceMember('member-1', 'Member', 'member@test.com', MemberRole.Member, NOW));
  wsRepo.seedMember(ws.id, new WorkspaceMember('admin-1', 'Admin', 'admin@test.com', MemberRole.Admin, NOW));

  const board = boardRepo.seed(new Board('board-1', ws.id, 'owner-1', 'Board', null, NOW, NOW));
  colRepo.seed(new BoardColumn('col-1', board.id, 'To Do', 1000, false, NOW));
  taskRepo.seed(new TaskCard(
    'task-1', 'col-1', 'member-1', 'owner-1', 'Judul Task', null, Priority.Medium, null, 1000, NOW, NOW,
  ));

  profileRepo.seed({ id: 'owner-1', email: 'owner@test.com', displayName: 'Owner', themePreference: ThemePreference.System, avatarUrl: null, createdAt: NOW });
  profileRepo.seed({ id: 'member-1', email: 'member@test.com', displayName: 'Member', themePreference: ThemePreference.System, avatarUrl: null, createdAt: NOW });
  profileRepo.seed({ id: 'admin-1', email: 'admin@test.com', displayName: 'Admin', themePreference: ThemePreference.System, avatarUrl: null, createdAt: NOW });

  return { workspaceId: ws.id, taskId: 'task-1' };
}

describe('CommentService.list()', () => {
  it('urut lama -> baru dan nama penulis dari kueri datar', async () => {
    const scenario = seedScenario();
    commentRepo.seed(new Comment('c-1', scenario.taskId, 'owner-1', 'Pertama', '2026-11-15T01:00:00Z', '2026-11-15T01:00:00Z'));
    commentRepo.seed(new Comment('c-2', scenario.taskId, 'member-1', 'Kedua', '2026-11-15T02:00:00Z', '2026-11-15T02:00:00Z'));

    const result = await service.list('member-1', scenario.taskId);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.map((comment) => comment.content)).toEqual(['Pertama', 'Kedua']);
      expect(result.data.map((comment) => comment.authorName)).toEqual(['Owner', 'Member']);
    }
  });

  it('non-anggota -> NOT_FOUND', async () => {
    const scenario = seedScenario();
    const result = await service.list('orang-lain', scenario.taskId);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('NOT_FOUND');
  });
});

describe('CommentService.create()', () => {
  it('sukses: activity commented + notifikasi ke pembuat task (aktor dikecualikan)', async () => {
    const scenario = seedScenario();

    const result = await service.create('member-1', scenario.taskId, '  Halo  ');
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.content).toBe('Halo');
      expect(result.data.authorName).toBe('Member');
    }

    expect(activityRepo.added[0]).toMatchObject({
      action: ActivityAction.Commented,
      entityType: 'task',
      entityId: scenario.taskId,
      metadata: { commentId: 'comment-1', title: 'Judul Task' },
    });
    // member-1 adalah assignee sekaligus aktor: hanya owner-1 yang dinotifikasi.
    expect(notificationRepo.notifications).toHaveLength(1);
    const notification = notificationRepo.forRecipient('owner-1')[0];
    expect(notification.type).toBe(NotificationType.TaskCommented);
  });

  it('isi kosong -> VALIDATION_ERROR', async () => {
    const scenario = seedScenario();
    const result = await service.create('member-1', scenario.taskId, '   ');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('CommentService.update()', () => {
  it('penulis boleh mengubah komentarnya', async () => {
    const scenario = seedScenario();
    commentRepo.seed(new Comment('c-1', scenario.taskId, 'member-1', 'Awal', NOW, NOW));

    const result = await service.update('member-1', 'c-1', 'Baru');
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.content).toBe('Baru');
    expect(commentRepo.comments.get('c-1')?.content).toBe('Baru');
  });

  it('bukan penulis -> FORBIDDEN (termasuk Admin)', async () => {
    const scenario = seedScenario();
    commentRepo.seed(new Comment('c-1', scenario.taskId, 'member-1', 'Awal', NOW, NOW));

    const result = await service.update('owner-1', 'c-1', 'Ubah orang lain');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('FORBIDDEN');
  });

  it('komentar tidak ada -> NOT_FOUND', async () => {
    seedScenario();
    const result = await service.update('owner-1', 'c-tidak-ada', 'X');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('NOT_FOUND');
  });
});

describe('CommentService.delete()', () => {
  it('Member hapus komentar orang lain -> FORBIDDEN', async () => {
    const scenario = seedScenario();
    commentRepo.seed(new Comment('c-1', scenario.taskId, 'owner-1', 'Awal', NOW, NOW));

    const result = await service.delete('member-1', 'c-1');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('FORBIDDEN');
    expect(commentRepo.comments.has('c-1')).toBe(true);
  });

  it('Admin hapus komentar orang lain -> sukses', async () => {
    const scenario = seedScenario();
    commentRepo.seed(new Comment('c-1', scenario.taskId, 'member-1', 'Awal', NOW, NOW));

    const result = await service.delete('admin-1', 'c-1');
    expect(result.ok).toBe(true);
    expect(commentRepo.comments.has('c-1')).toBe(false);
  });

  it('non-anggota -> NOT_FOUND', async () => {
    const scenario = seedScenario();
    commentRepo.seed(new Comment('c-1', scenario.taskId, 'member-1', 'Awal', NOW, NOW));

    const result = await service.delete('orang-lain', 'c-1');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('NOT_FOUND');
  });
});
