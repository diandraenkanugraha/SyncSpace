/**
 * Unit test NotificationService (M5, US-E3): dedup, aktor dikecualikan,
 * penerima non-anggota diabaikan, satu kegagalan tidak mengganggu yang lain,
 * daftar + hitung belum dibaca, tandai dibaca.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { NotificationService } from '@/services/NotificationService';
import { InMemoryNotificationRepository } from '../../fakes/InMemoryNotificationRepository';
import { InMemoryProfileRepository } from '../../fakes/InMemoryProfileRepository';
import { InMemoryWorkspaceRepository } from '../../fakes/InMemoryWorkspaceRepository';
import { Workspace } from '@/domain/entities/Workspace';
import { WorkspaceType } from '@/domain/enums/WorkspaceType';
import { NotificationType } from '@/domain/enums/NotificationType';
import { ThemePreference } from '@/domain/enums/ThemePreference';

const NOW = '2026-11-15T00:00:00Z';
const WS_ID = 'ws-1';

let notificationRepo: InMemoryNotificationRepository;
let profileRepo: InMemoryProfileRepository;
let wsRepo: InMemoryWorkspaceRepository;
let service: NotificationService;

beforeEach(() => {
  notificationRepo = new InMemoryNotificationRepository();
  profileRepo = new InMemoryProfileRepository();
  wsRepo = new InMemoryWorkspaceRepository();
  wsRepo.seed(new Workspace(WS_ID, 'owner-1', 'Workspace Uji', null, WorkspaceType.Group, NOW, NOW));
  profileRepo.seed({ id: 'owner-1', email: 'owner@test.com', displayName: 'Budi', themePreference: ThemePreference.System, avatarUrl: null, createdAt: NOW });
  service = new NotificationService(notificationRepo, profileRepo, wsRepo);
});

describe('notifyTaskCommented()', () => {
  it('dedup penerima dan mengecualikan aktor', async () => {
    await service.notifyTaskCommented('member-1', WS_ID, 'task-1', 'Judul', [
      'owner-1', 'assignee-1', 'owner-1', 'member-1', null,
    ]);

    expect(notificationRepo.notifications).toHaveLength(2);
    expect(notificationRepo.forRecipient('owner-1')).toHaveLength(1);
    expect(notificationRepo.forRecipient('assignee-1')).toHaveLength(1);
    expect(notificationRepo.forRecipient('member-1')).toHaveLength(0);
  });

  it('penerima ditolak RLS diabaikan; penerima lain tetap dapat', async () => {
    notificationRepo.rejectRecipients.add('bukan-anggota');

    await expect(
      service.notifyTaskCommented('member-1', WS_ID, 'task-1', 'Judul', ['owner-1', 'bukan-anggota']),
    ).resolves.toBeUndefined();

    expect(notificationRepo.forRecipient('owner-1')).toHaveLength(1);
    expect(notificationRepo.forRecipient('bukan-anggota')).toHaveLength(0);
  });

  it('repository gagal total tidak melempar ke pemanggil', async () => {
    notificationRepo.failAdd = true;
    await expect(
      service.notifyTaskCommented('member-1', WS_ID, 'task-1', 'Judul', ['owner-1', 'assignee-1']),
    ).resolves.toBeUndefined();
    expect(notificationRepo.notifications).toHaveLength(0);
  });
});

describe('notify* lain', () => {
  it('task_assigned: hanya assignee, bukan aktor', async () => {
    await service.notifyTaskAssigned('owner-1', WS_ID, 'task-1', 'Judul', 'member-1');
    expect(notificationRepo.forRecipient('member-1')[0].type).toBe(NotificationType.TaskAssigned);
    expect(notificationRepo.forRecipient('owner-1')).toHaveLength(0);
  });

  it('task_moved: pesan memuat nama kolom tujuan', async () => {
    await service.notifyTaskMoved('owner-1', WS_ID, 'task-1', 'Judul', 'member-1', 'Done');
    expect(notificationRepo.forRecipient('member-1')[0].message).toContain('Done');
  });

  it('member_added: pesan memuat nama workspace dan nama aktor', async () => {
    await service.notifyMemberAdded('owner-1', WS_ID, 'member-1');
    const notification = notificationRepo.forRecipient('member-1')[0];
    expect(notification.type).toBe(NotificationType.MemberAdded);
    expect(notification.message).toContain('Workspace Uji');
    expect(notification.message).toContain('Budi');
    expect(notification.entityType).toBe('workspace');
    expect(notification.entityId).toBe(WS_ID);
  });

  it('judul task panjang: pesan tetap <= 300 karakter', async () => {
    await service.notifyTaskAssigned('owner-1', WS_ID, 'task-1', 'x'.repeat(120), 'member-1');
    expect(notificationRepo.forRecipient('member-1')[0].message.length).toBeLessThanOrEqual(300);
  });
});

describe('list/markRead/markAllRead', () => {
  it('list mengembalikan notifikasi sendiri + jumlah belum dibaca', async () => {
    notificationRepo.rejectRecipients.clear();
    await notificationRepo.add({ recipientId: 'member-1', workspaceId: WS_ID, type: NotificationType.TaskAssigned, message: 'A', entityType: 'task', entityId: 't-1' });
    await notificationRepo.add({ recipientId: 'member-1', workspaceId: WS_ID, type: NotificationType.TaskMoved, message: 'B', entityType: 'task', entityId: 't-1' });
    await notificationRepo.add({ recipientId: 'owner-1', workspaceId: WS_ID, type: NotificationType.TaskCommented, message: 'C', entityType: 'task', entityId: 't-1' });

    const result = await service.list('member-1', false);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.notifications).toHaveLength(2);
      expect(result.data.unreadCount).toBe(2);
    }
  });

  it('markRead: bukan milik sendiri / tidak ada -> NOT_FOUND', async () => {
    await notificationRepo.add({ recipientId: 'owner-1', workspaceId: WS_ID, type: NotificationType.TaskAssigned, message: 'A', entityType: 'task', entityId: 't-1' });

    const result = await service.markRead('member-1', 'notif-1');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('NOT_FOUND');
  });

  it('markAllRead: hanya notifikasi sendiri yang berubah', async () => {
    await notificationRepo.add({ recipientId: 'member-1', workspaceId: WS_ID, type: NotificationType.TaskAssigned, message: 'A', entityType: 'task', entityId: 't-1' });
    await notificationRepo.add({ recipientId: 'member-1', workspaceId: WS_ID, type: NotificationType.TaskMoved, message: 'B', entityType: 'task', entityId: 't-1' });
    await notificationRepo.add({ recipientId: 'owner-1', workspaceId: WS_ID, type: NotificationType.TaskCommented, message: 'C', entityType: 'task', entityId: 't-1' });

    const result = await service.markAllRead('member-1');
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.updated).toBe(2);
    await expect(notificationRepo.countUnread('member-1')).resolves.toBe(0);
    await expect(notificationRepo.countUnread('owner-1')).resolves.toBe(1);
  });

  it('repository gagal -> INTERNAL', async () => {
    notificationRepo.failList = true;
    const result = await service.list('member-1', false);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('INTERNAL');
  });
});
