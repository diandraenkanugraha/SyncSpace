/**
 * Unit test entitas kolaborasi M5: Comment, Notification, ActivityLog,
 * dan enum NotificationType/ActivityAction.
 */

import { describe, it, expect } from 'vitest';
import { Comment, commentFromRecord } from '@/domain/entities/Comment';
import { Notification, notificationFromRecord } from '@/domain/entities/Notification';
import { ActivityLog, activityLogFromRecord } from '@/domain/entities/ActivityLog';
import { NotificationType, parseNotificationType } from '@/domain/enums/NotificationType';
import { ActivityAction, parseActivityAction } from '@/domain/enums/ActivityAction';
import { DomainValidationError } from '@/domain/DomainValidationError';

const NOW = '2026-11-15T00:00:00Z';

describe('enum kolaborasi', () => {
  it('parseNotificationType valid dan tidak valid', () => {
    expect(parseNotificationType('task_assigned')).toBe(NotificationType.TaskAssigned);
    expect(parseNotificationType('member_added')).toBe(NotificationType.MemberAdded);
    expect(parseNotificationType('lain')).toBeNull();
    expect(parseNotificationType(1)).toBeNull();
  });

  it('parseActivityAction valid dan tidak valid', () => {
    expect(parseActivityAction('role_changed')).toBe(ActivityAction.RoleChanged);
    expect(parseActivityAction('member_removed')).toBe(ActivityAction.MemberRemoved);
    expect(parseActivityAction('hapus')).toBeNull();
  });
});

describe('Comment', () => {
  it('memangkas spasi isi', () => {
    const comment = new Comment('c-1', 't-1', 'u-1', '  halo  ', NOW, NOW);
    expect(comment.content).toBe('halo');
  });

  it('isi kosong atau > 1000 karakter ditolak', () => {
    expect(() => new Comment('c-1', 't-1', 'u-1', '   ', NOW, NOW)).toThrow(DomainValidationError);
    expect(() => new Comment('c-1', 't-1', 'u-1', 'x'.repeat(1001), NOW, NOW)).toThrow(DomainValidationError);
  });

  it('changeContent memvalidasi dan memperbarui', () => {
    const comment = new Comment('c-1', 't-1', 'u-1', 'awal', NOW, NOW);
    comment.changeContent('  baru  ');
    expect(comment.content).toBe('baru');
    expect(() => comment.changeContent('')).toThrow(DomainValidationError);
  });

  it('commentFromRecord mengembalikan null untuk data tidak valid', () => {
    expect(commentFromRecord({
      id: 'c-1', task_id: 't-1', author_id: 'u-1', content: '', created_at: NOW, updated_at: NOW,
    })).toBeNull();
  });
});

describe('Notification', () => {
  it('markRead idempoten', () => {
    const notification = new Notification(
      'n-1', 'u-1', 'ws-1', NotificationType.TaskAssigned, 'Halo', 'task', 't-1', false, NOW,
    );
    expect(notification.isRead).toBe(false);
    notification.markRead();
    notification.markRead();
    expect(notification.isRead).toBe(true);
  });

  it('pesan > 300 karakter ditolak', () => {
    expect(() => new Notification(
      'n-1', 'u-1', 'ws-1', NotificationType.MemberAdded, 'x'.repeat(301), 'workspace', 'ws-1', false, NOW,
    )).toThrow(DomainValidationError);
  });

  it('tipe tidak valid ditolak; baris tanpa workspace dilewati', () => {
    expect(() => new Notification(
      'n-1', 'u-1', 'ws-1', 'lain', 'Halo', null, null, false, NOW,
    )).toThrow(DomainValidationError);

    expect(notificationFromRecord({
      id: 'n-1',
      recipient_id: 'u-1',
      workspace_id: null,
      type: 'task_assigned',
      message: 'Halo',
      entity_type: 'task',
      entity_id: 't-1',
      is_read: false,
      created_at: NOW,
    })).toBeNull();
  });
});

describe('ActivityLog', () => {
  it('metadata jsonb dinormalkan menjadi objek string', () => {
    const log = activityLogFromRecord({
      id: 'a-1',
      workspace_id: 'ws-1',
      actor_id: 'u-1',
      action: 'moved',
      entity_type: 'task',
      entity_id: 't-1',
      metadata: { from: 'To Do', to: 'Done', count: 2 },
      created_at: NOW,
    });
    expect(log?.metadata).toEqual({ from: 'To Do', to: 'Done', count: '2' });
  });

  it('aksi tidak valid ditolak', () => {
    expect(() => new ActivityLog(
      'a-1', 'ws-1', 'u-1', 'hapus', 'task', 't-1', null, NOW,
    )).toThrow(DomainValidationError);
  });

  it('tidak punya method pengubah (append-only)', () => {
    const log = new ActivityLog('a-1', 'ws-1', 'u-1', 'created', 'task', 't-1', null, NOW);
    const prototype = Object.getPrototypeOf(log) as object;
    const methods = Object.getOwnPropertyNames(prototype).filter((name) => {
      const descriptor = Object.getOwnPropertyDescriptor(prototype, name);
      return descriptor !== undefined && typeof descriptor.value === 'function' && name !== 'constructor';
    });
    expect(methods).toEqual([]);
    expect(log.action).toBe(ActivityAction.Created);
  });
});
