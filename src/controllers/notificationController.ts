/**
 * NotificationController (M5, US-E3).
 * Daftar notifikasi, tandai satu dibaca, tandai semua dibaca.
 */

import { NextResponse } from 'next/server';
import { uuidParamSchema } from '@/lib/validations/workspace';
import { NotificationService } from '@/services/NotificationService';
import { SupabaseNotificationRepository } from '@/repositories/supabase/SupabaseNotificationRepository';
import { SupabaseProfileRepository } from '@/repositories/supabase/SupabaseProfileRepository';
import { SupabaseWorkspaceRepository } from '@/repositories/supabase/SupabaseWorkspaceRepository';
import { createClient } from '@/lib/supabase/server';
import { getSession } from '@/lib/supabase/session';
import { fail, ok, type Result } from '@/lib/result';
import { resultToResponse } from '@/controllers/controllerHelpers';

/** Bentuk JSON respons notifikasi. */
export interface NotificationResponseData {
  id: string;
  workspaceId: string;
  type: string;
  message: string;
  entityType: string | null;
  entityId: string | null;
  isRead: boolean;
  createdAt: string;
}

/** Buat NotificationService dengan klien milik pengguna (RLS). */
async function buildNotificationService(): Promise<Result<NotificationService>> {
  try {
    const supabase = await createClient();
    const profileRepository = new SupabaseProfileRepository(supabase);
    return {
      ok: true,
      data: new NotificationService(
        new SupabaseNotificationRepository(supabase),
        profileRepository,
        new SupabaseWorkspaceRepository(supabase),
      ),
    };
  } catch {
    console.error('[controller/notification] gagal membuat createClient');
    return fail('INTERNAL', 'Gagal membuat koneksi Supabase.');
  }
}

/** GET /api/notifications?unread=true — butuh sesi. */
export async function listNotifications(request: Request): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const unreadOnly = new URL(request.url).searchParams.get('unread') === 'true';

  const service = await buildNotificationService();
  if (!service.ok) return resultToResponse(service);

  const result = await service.data.list(session.userId, unreadOnly);
  if (!result.ok) return resultToResponse(result);

  const notifications: NotificationResponseData[] = result.data.notifications.map((notification) => ({
    id: notification.id,
    workspaceId: notification.workspaceId,
    type: notification.type,
    message: notification.message,
    entityType: notification.entityType,
    entityId: notification.entityId,
    isRead: notification.isRead,
    createdAt: notification.createdAt,
  }));

  return resultToResponse(ok({ notifications, unreadCount: result.data.unreadCount }));
}

/** PATCH /api/notifications/[id]/read — butuh sesi. */
export async function markNotificationRead(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const { id } = await context.params;
  const parsedId = uuidParamSchema.safeParse(id);
  if (!parsedId.success) return resultToResponse(fail('VALIDATION_ERROR', 'ID notifikasi tidak valid.'));

  const service = await buildNotificationService();
  if (!service.ok) return resultToResponse(service);

  return resultToResponse(await service.data.markRead(session.userId, parsedId.data));
}

/** POST /api/notifications/read-all — butuh sesi. */
export async function markAllNotificationsRead(): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const service = await buildNotificationService();
  if (!service.ok) return resultToResponse(service);

  return resultToResponse(await service.data.markAllRead(session.userId));
}
