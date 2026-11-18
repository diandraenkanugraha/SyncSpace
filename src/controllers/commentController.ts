/**
 * CommentController (M5, US-E1).
 * Penghubung Route Handler -> CommentService: baca sesi, validasi zod,
 * panggil Service, ubah Result menjadi respons HTTP.
 */

import { NextResponse } from 'next/server';
import { createCommentSchema, updateCommentSchema } from '@/lib/validations/comment';
import { uuidParamSchema } from '@/lib/validations/workspace';
import { CommentService } from '@/services/CommentService';
import { ActivityService } from '@/services/ActivityService';
import { NotificationService } from '@/services/NotificationService';
import { SupabaseCommentRepository } from '@/repositories/supabase/SupabaseCommentRepository';
import { SupabaseWorkspaceRepository } from '@/repositories/supabase/SupabaseWorkspaceRepository';
import { SupabaseBoardRepository } from '@/repositories/supabase/SupabaseBoardRepository';
import { SupabaseBoardColumnRepository } from '@/repositories/supabase/SupabaseBoardColumnRepository';
import { SupabaseTaskRepository } from '@/repositories/supabase/SupabaseTaskRepository';
import { SupabaseProfileRepository } from '@/repositories/supabase/SupabaseProfileRepository';
import { SupabaseActivityLogRepository } from '@/repositories/supabase/SupabaseActivityLogRepository';
import { SupabaseNotificationRepository } from '@/repositories/supabase/SupabaseNotificationRepository';
import { createClient } from '@/lib/supabase/server';
import { getSession } from '@/lib/supabase/session';
import { fail, ok, type Result } from '@/lib/result';
import { resultToResponse, zodToResult, readJson } from '@/controllers/controllerHelpers';

/** Buat CommentService dengan klien milik pengguna (RLS). */
async function buildCommentService(): Promise<Result<CommentService>> {
  try {
    const supabase = await createClient();
    const workspaceRepository = new SupabaseWorkspaceRepository(supabase);
    const profileRepository = new SupabaseProfileRepository(supabase);
    return {
      ok: true,
      data: new CommentService(
        new SupabaseCommentRepository(supabase),
        workspaceRepository,
        new SupabaseBoardRepository(supabase),
        new SupabaseBoardColumnRepository(supabase),
        new SupabaseTaskRepository(supabase),
        profileRepository,
        new ActivityService(new SupabaseActivityLogRepository(supabase), workspaceRepository, profileRepository),
        new NotificationService(new SupabaseNotificationRepository(supabase), profileRepository, workspaceRepository),
      ),
    };
  } catch {
    console.error('[controller/comment] gagal membuat createClient');
    return fail('INTERNAL', 'Gagal membuat koneksi Supabase.');
  }
}

/** Validasi ID UUID dari params. */
async function validateUuidParam(
  params: Promise<Record<string, string>>,
  key: string,
  label: string,
): Promise<Result<string>> {
  const resolved = await params;
  const parsed = uuidParamSchema.safeParse(resolved[key]);
  if (!parsed.success) return fail('VALIDATION_ERROR', `ID ${label} tidak valid.`);
  return ok(parsed.data);
}

/** GET /api/tasks/[id]/comments — butuh sesi. */
export async function listComments(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const taskIdResult = await validateUuidParam(context.params, 'id', 'task');
  if (!taskIdResult.ok) return resultToResponse(taskIdResult);

  const service = await buildCommentService();
  if (!service.ok) return resultToResponse(service);

  return resultToResponse(await service.data.list(session.userId, taskIdResult.data));
}

/** POST /api/tasks/[id]/comments — butuh sesi. */
export async function createComment(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const taskIdResult = await validateUuidParam(context.params, 'id', 'task');
  if (!taskIdResult.ok) return resultToResponse(taskIdResult);

  const body = await readJson(request);
  if (body === null) return resultToResponse(fail('VALIDATION_ERROR', 'Body harus berupa JSON.'));

  const parsed = createCommentSchema.safeParse(body);
  if (!parsed.success) return resultToResponse(zodToResult(parsed.error));

  const service = await buildCommentService();
  if (!service.ok) return resultToResponse(service);

  return resultToResponse(await service.data.create(session.userId, taskIdResult.data, parsed.data.content));
}

/** PATCH /api/comments/[id] — butuh sesi. */
export async function updateComment(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const commentIdResult = await validateUuidParam(context.params, 'id', 'komentar');
  if (!commentIdResult.ok) return resultToResponse(commentIdResult);

  const body = await readJson(request);
  if (body === null) return resultToResponse(fail('VALIDATION_ERROR', 'Body harus berupa JSON.'));

  const parsed = updateCommentSchema.safeParse(body);
  if (!parsed.success) return resultToResponse(zodToResult(parsed.error));

  const service = await buildCommentService();
  if (!service.ok) return resultToResponse(service);

  return resultToResponse(await service.data.update(session.userId, commentIdResult.data, parsed.data.content));
}

/** DELETE /api/comments/[id] — butuh sesi. */
export async function deleteComment(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const commentIdResult = await validateUuidParam(context.params, 'id', 'komentar');
  if (!commentIdResult.ok) return resultToResponse(commentIdResult);

  const service = await buildCommentService();
  if (!service.ok) return resultToResponse(service);

  return resultToResponse(await service.data.delete(session.userId, commentIdResult.data));
}
