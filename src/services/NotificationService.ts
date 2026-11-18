/**
 * NotificationService (M5, US-E3).
 * Semua method notify* tidak pernah melempar: kegagalan satu penerima
 * dicatat ke console dan diabaikan. Insert per penerima (bukan batch),
 * karena satu baris yang ditolak RLS membatalkan seluruh batch.
 */

import type { NotificationRepository } from '@/repositories/interfaces/NotificationRepository';
import type { ProfileRepository } from '@/repositories/interfaces/ProfileRepository';
import type { WorkspaceRepository } from '@/repositories/interfaces/WorkspaceRepository';
import type { Notification } from '@/domain/entities/Notification';
import { NotificationType } from '@/domain/enums/NotificationType';
import { RepositoryError } from '@/repositories/RepositoryError';
import { ok, fail, type Result } from '@/lib/result';

export interface NotificationList {
  notifications: Notification[];
  unreadCount: number;
}

const MESSAGE_MAX = 300;

interface PendingNotification {
  recipientId: string;
  workspaceId: string;
  type: NotificationType;
  message: string;
  entityType: string;
  entityId: string;
}

/** Pesan Indonesia, dipotong aman ke batas kolom (maks 300). */
function cap(message: string): string {
  return message.length <= MESSAGE_MAX ? message : `${message.slice(0, MESSAGE_MAX - 3)}...`;
}

export class NotificationService {
  constructor(
    private readonly notificationRepository: NotificationRepository,
    private readonly profileRepository: ProfileRepository,
    private readonly workspaceRepository: WorkspaceRepository,
  ) {}

  /** Penerima unik, tanpa aktor, tanpa nilai kosong. */
  private recipients(candidates: Array<string | null>, actorId: string): string[] {
    return Array.from(
      new Set(candidates.filter((id): id is string => Boolean(id) && id !== actorId)),
    );
  }

  private async actorName(actorId: string): Promise<string> {
    try {
      const profile = await this.profileRepository.findByUserId(actorId);
      return profile?.displayName ?? 'Seseorang';
    } catch {
      return 'Seseorang';
    }
  }

  /** Insert per penerima; satu penerima gagal tidak mengganggu yang lain. */
  private async insertAll(items: PendingNotification[]): Promise<void> {
    if (items.length === 0) return;

    const results = await Promise.allSettled(
      items.map((item) => this.notificationRepository.add(item)),
    );

    for (const result of results) {
      if (result.status === 'rejected') {
        console.error(
          '[service/notification] gagal membuat notifikasi:',
          result.reason instanceof RepositoryError ? result.reason.code : 'unknown',
        );
      }
    }
  }

  private async workspaceName(workspaceId: string): Promise<string> {
    try {
      const workspace = await this.workspaceRepository.findById(workspaceId);
      return workspace?.name ?? 'workspace';
    } catch {
      return 'workspace';
    }
  }

  /** task_assigned -> assignee baru (aktornya sendiri tidak dikirimi). */
  async notifyTaskAssigned(
    actorId: string,
    workspaceId: string,
    taskId: string,
    taskTitle: string,
    assigneeId: string | null,
  ): Promise<void> {
    try {
      const recipients = this.recipients([assigneeId], actorId);
      if (recipients.length === 0) return;

      const actor = await this.actorName(actorId);
      const message = cap(`${actor} menugaskan Anda ke task "${taskTitle}".`);
      await this.insertAll(
        recipients.map((recipientId) => ({
          recipientId,
          workspaceId,
          type: NotificationType.TaskAssigned,
          message,
          entityType: 'task',
          entityId: taskId,
        })),
      );
    } catch (error) {
      console.error('[service/notification] notifyTaskAssigned gagal:', error instanceof Error ? error.message : error);
    }
  }

  /** task_commented -> pembuat task dan assignee, bukan penulis komentar. */
  async notifyTaskCommented(
    actorId: string,
    workspaceId: string,
    taskId: string,
    taskTitle: string,
    candidates: Array<string | null>,
  ): Promise<void> {
    try {
      const recipients = this.recipients(candidates, actorId);
      if (recipients.length === 0) return;

      const actor = await this.actorName(actorId);
      const message = cap(`${actor} mengomentari task "${taskTitle}".`);
      await this.insertAll(
        recipients.map((recipientId) => ({
          recipientId,
          workspaceId,
          type: NotificationType.TaskCommented,
          message,
          entityType: 'task',
          entityId: taskId,
        })),
      );
    } catch (error) {
      console.error('[service/notification] notifyTaskCommented gagal:', error instanceof Error ? error.message : error);
    }
  }

  /** task_moved -> assignee, hanya dipanggil saat kolom benar-benar berubah. */
  async notifyTaskMoved(
    actorId: string,
    workspaceId: string,
    taskId: string,
    taskTitle: string,
    assigneeId: string | null,
    targetColumnName: string,
  ): Promise<void> {
    try {
      const recipients = this.recipients([assigneeId], actorId);
      if (recipients.length === 0) return;

      const actor = await this.actorName(actorId);
      const message = cap(`${actor} memindahkan task "${taskTitle}" ke kolom "${targetColumnName}".`);
      await this.insertAll(
        recipients.map((recipientId) => ({
          recipientId,
          workspaceId,
          type: NotificationType.TaskMoved,
          message,
          entityType: 'task',
          entityId: taskId,
        })),
      );
    } catch (error) {
      console.error('[service/notification] notifyTaskMoved gagal:', error instanceof Error ? error.message : error);
    }
  }

  /** member_added -> anggota baru; dipanggil setelah baris anggota dibuat. */
  async notifyMemberAdded(actorId: string, workspaceId: string, newMemberId: string): Promise<void> {
    try {
      const recipients = this.recipients([newMemberId], actorId);
      if (recipients.length === 0) return;

      const [actor, workspace] = await Promise.all([
        this.actorName(actorId),
        this.workspaceName(workspaceId),
      ]);
      const message = cap(`${actor} menambahkan Anda ke workspace "${workspace}".`);
      await this.insertAll(
        recipients.map((recipientId) => ({
          recipientId,
          workspaceId,
          type: NotificationType.MemberAdded,
          message,
          entityType: 'workspace',
          entityId: workspaceId,
        })),
      );
    } catch (error) {
      console.error('[service/notification] notifyMemberAdded gagal:', error instanceof Error ? error.message : error);
    }
  }

  /** Daftar notifikasi milik sendiri + jumlah belum dibaca. */
  async list(userId: string, unreadOnly: boolean): Promise<Result<NotificationList>> {
    try {
      const [notifications, unreadCount] = await Promise.all([
        this.notificationRepository.listForRecipient(userId, unreadOnly),
        this.notificationRepository.countUnread(userId),
      ]);
      return ok({ notifications, unreadCount });
    } catch (error) {
      return this.handleCatch(error);
    }
  }

  /** Tandai satu notifikasi milik sendiri dibaca. */
  async markRead(userId: string, notificationId: string): Promise<Result<null>> {
    try {
      const updated = await this.notificationRepository.markRead(userId, notificationId);
      if (!updated) return fail('NOT_FOUND', 'Notifikasi tidak ditemukan.');
      return ok(null);
    } catch (error) {
      return this.handleCatch(error);
    }
  }

  /** Tandai semua notifikasi milik sendiri dibaca. */
  async markAllRead(userId: string): Promise<Result<{ updated: number }>> {
    try {
      const updated = await this.notificationRepository.markAllRead(userId);
      return ok({ updated });
    } catch (error) {
      return this.handleCatch(error);
    }
  }

  private handleCatch(error: unknown): Result<never> {
    console.error('[service/notification] terjadi error:', error instanceof Error ? error.message : error);
    return fail('INTERNAL', 'Terjadi kesalahan pada sistem. Silakan coba lagi.');
  }
}
