/**
 * SupabaseNotificationRepository (M5, US-E3).
 * Extends SupabaseBaseRepository, implements NotificationRepository.
 * Memakai klien milik pengguna (RLS berlaku).
 * add tanpa .select(): nt_select hanya untuk penerima, bukan penulis.
 */

import { SupabaseBaseRepository } from '@/repositories/supabase/SupabaseBaseRepository';
import type {
  NotificationRepository,
  NotificationCreateInput,
} from '@/repositories/interfaces/NotificationRepository';
import {
  Notification,
  notificationFromRecord,
  type NotificationRecord,
} from '@/domain/entities/Notification';
import { RepositoryError } from '@/repositories/RepositoryError';
import type { SupabaseClient } from '@supabase/supabase-js';

const COLUMNS = 'id, recipient_id, workspace_id, type, message, entity_type, entity_id, is_read, created_at';
const LIST_LIMIT = 50;

export class SupabaseNotificationRepository
  extends SupabaseBaseRepository<Notification>
  implements NotificationRepository
{
  constructor(supabase: SupabaseClient) {
    super(supabase);
  }

  async add(data: NotificationCreateInput): Promise<void> {
    const { error } = await this.supabase.from('notifications').insert({
      recipient_id: data.recipientId,
      workspace_id: data.workspaceId,
      type: data.type,
      message: data.message,
      entity_type: data.entityType,
      entity_id: data.entityId,
    });

    if (error) {
      console.error('[repo/notification] gagal add:', error.code);
      throw new RepositoryError('Gagal membuat notifikasi.', error.code);
    }
  }

  async listForRecipient(recipientId: string, unreadOnly: boolean): Promise<Notification[]> {
    let query = this.supabase
      .from('notifications')
      .select(COLUMNS)
      .eq('recipient_id', recipientId);

    if (unreadOnly) query = query.eq('is_read', false);

    const { data, error } = await query
      .order('created_at', { ascending: false })
      .limit(LIST_LIMIT);

    if (error) {
      console.error('[repo/notification] gagal listForRecipient:', error.code);
      throw new RepositoryError('Gagal mengambil daftar notifikasi.', error.code);
    }

    const results: Notification[] = [];
    for (const row of (data ?? []) as NotificationRecord[]) {
      const entity = notificationFromRecord(row);
      if (entity) results.push(entity);
    }
    return results;
  }

  async countUnread(recipientId: string): Promise<number> {
    const { count, error } = await this.supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('recipient_id', recipientId)
      .eq('is_read', false);

    if (error) {
      console.error('[repo/notification] gagal countUnread:', error.code);
      throw new RepositoryError('Gagal menghitung notifikasi.', error.code);
    }
    return count ?? 0;
  }

  async markRead(recipientId: string, id: string): Promise<boolean> {
    const { data, error } = await this.supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('recipient_id', recipientId)
      .eq('id', id)
      .select('id');

    if (error) {
      console.error('[repo/notification] gagal markRead:', error.code);
      throw new RepositoryError('Gagal menandai notifikasi.', error.code);
    }
    return Boolean(data && data.length > 0);
  }

  async markAllRead(recipientId: string): Promise<number> {
    const { data, error } = await this.supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('recipient_id', recipientId)
      .eq('is_read', false)
      .select('id');

    if (error) {
      console.error('[repo/notification] gagal markAllRead:', error.code);
      throw new RepositoryError('Gagal menandai semua notifikasi.', error.code);
    }
    return data?.length ?? 0;
  }
}
