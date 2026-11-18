/**
 * Fake in-memory NotificationRepository untuk unit test Service (tanpa database).
 * `rejectRecipients` meniru nt_insert yang menolak penerima non-anggota.
 */

import type {
  NotificationRepository,
  NotificationCreateInput,
} from '@/repositories/interfaces/NotificationRepository';
import { Notification } from '@/domain/entities/Notification';
import { RepositoryError } from '@/repositories/RepositoryError';

export class InMemoryNotificationRepository implements NotificationRepository {
  /** Notifikasi tersimpan (entity). */
  readonly notifications: Notification[] = [];

  failAdd = false;
  failList = false;
  failCount = false;
  failMarkRead = false;
  failMarkAll = false;

  /** Penerima yang ditolak RLS (bukan anggota lagi). */
  readonly rejectRecipients = new Set<string>();

  async add(data: NotificationCreateInput): Promise<void> {
    if (this.failAdd) throw new RepositoryError('Gagal membuat notifikasi.');
    if (this.rejectRecipients.has(data.recipientId)) {
      throw new RepositoryError('Ditolak RLS.', '42501');
    }
    const now = new Date(1700000000000 + this.notifications.length * 1000).toISOString();
    this.notifications.push(
      new Notification(
        `notif-${this.notifications.length + 1}`,
        data.recipientId,
        data.workspaceId,
        data.type,
        data.message,
        data.entityType,
        data.entityId,
        false,
        now,
      ),
    );
  }

  async listForRecipient(recipientId: string, unreadOnly: boolean): Promise<Notification[]> {
    if (this.failList) throw new RepositoryError('Gagal mengambil notifikasi.');
    return this.notifications
      .filter((notification) => notification.recipientId === recipientId)
      .filter((notification) => !unreadOnly || !notification.isRead)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 50);
  }

  async countUnread(recipientId: string): Promise<number> {
    if (this.failCount) throw new RepositoryError('Gagal menghitung notifikasi.');
    return this.notifications.filter(
      (notification) => notification.recipientId === recipientId && !notification.isRead,
    ).length;
  }

  async markRead(recipientId: string, id: string): Promise<boolean> {
    if (this.failMarkRead) throw new RepositoryError('Gagal menandai notifikasi.');
    const found = this.notifications.find(
      (notification) => notification.id === id && notification.recipientId === recipientId,
    );
    if (!found) return false;
    found.markRead();
    return true;
  }

  async markAllRead(recipientId: string): Promise<number> {
    if (this.failMarkAll) throw new RepositoryError('Gagal menandai semua notifikasi.');
    let updated = 0;
    for (const notification of this.notifications) {
      if (notification.recipientId === recipientId && !notification.isRead) {
        notification.markRead();
        updated += 1;
      }
    }
    return updated;
  }

  /** Notifikasi milik satu penerima (untuk assertion). */
  forRecipient(recipientId: string): Notification[] {
    return this.notifications.filter((notification) => notification.recipientId === recipientId);
  }
}
