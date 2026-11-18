/**
 * Interface NotificationRepository (M5, US-E3).
 * Notifikasi hanya dibaca oleh penerimanya (RLS nt_select/nt_update).
 * add TIDAK memakai .select(): nt_select hanya untuk penerima, sedangkan
 * pelaku menulis untuk orang lain. Galat dilempar sebagai RepositoryError.
 */

import type { Notification } from '@/domain/entities/Notification';
import type { NotificationType } from '@/domain/enums/NotificationType';

export interface NotificationCreateInput {
  recipientId: string;
  workspaceId: string;
  type: NotificationType;
  message: string;
  entityType: string | null;
  entityId: string | null;
}

export interface NotificationRepository {
  /** Tambah satu notifikasi; void (tanpa .select()). */
  add(data: NotificationCreateInput): Promise<void>;

  /** Notifikasi milik penerima, terbaru dulu, maksimal 50. */
  listForRecipient(recipientId: string, unreadOnly: boolean): Promise<Notification[]>;

  /** Jumlah notifikasi belum dibaca (count exact, head). */
  countUnread(recipientId: string): Promise<number>;

  /** Tandai satu notifikasi milik penerima; false jika tidak ada/ bukan miliknya. */
  markRead(recipientId: string, id: string): Promise<boolean>;

  /** Tandai semua notifikasi penerima; jumlah baris yang berubah. */
  markAllRead(recipientId: string): Promise<number>;
}
