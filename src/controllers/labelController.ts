/**
 * LabelController (M3, US-D5).
 * Penghubung Route Handler -> TaskService (label workspace): baca sesi,
 * validasi zod, panggil Service, ubah Result menjadi respons HTTP.
 */

import { NextResponse } from 'next/server';
import { createLabelSchema, updateLabelSchema } from '@/lib/validations/label';
import { uuidParamSchema } from '@/lib/validations/workspace';
import { TaskService } from '@/services/TaskService';
import { ActivityService } from '@/services/ActivityService';
import { NotificationService } from '@/services/NotificationService';
import { SupabaseWorkspaceRepository } from '@/repositories/supabase/SupabaseWorkspaceRepository';
import { SupabaseBoardRepository } from '@/repositories/supabase/SupabaseBoardRepository';
import { SupabaseBoardColumnRepository } from '@/repositories/supabase/SupabaseBoardColumnRepository';
import { SupabaseTaskRepository } from '@/repositories/supabase/SupabaseTaskRepository';
import { SupabaseLabelRepository } from '@/repositories/supabase/SupabaseLabelRepository';
import { SupabaseProfileRepository } from '@/repositories/supabase/SupabaseProfileRepository';
import { SupabaseActivityLogRepository } from '@/repositories/supabase/SupabaseActivityLogRepository';
import { SupabaseNotificationRepository } from '@/repositories/supabase/SupabaseNotificationRepository';
import type { Label } from '@/domain/entities/Label';
import { createClient } from '@/lib/supabase/server';
import { getSession } from '@/lib/supabase/session';
import { fail, ok, type Result } from '@/lib/result';
import { resultToResponse, zodToResult, readJson } from '@/controllers/controllerHelpers';

/** Bentuk JSON respons label. */
export interface LabelResponseData {
  id: string;
  workspaceId: string;
  name: string;
  color: string | null;
  createdAt: string;
}

/** Map entitas Label menjadi payload JSON respons. */
export function labelToResponse(label: Label): LabelResponseData {
  return {
    id: label.id,
    workspaceId: label.workspaceId,
    name: label.name,
    color: label.color,
    createdAt: label.createdAt,
  };
}

/** Buat TaskService dengan klien milik pengguna (RLS). */
async function buildTaskService(): Promise<Result<TaskService>> {
  try {
    const supabase = await createClient();
    const workspaceRepository = new SupabaseWorkspaceRepository(supabase);
    const profileRepository = new SupabaseProfileRepository(supabase);
    return {
      ok: true,
      data: new TaskService(
        workspaceRepository,
        new SupabaseBoardRepository(supabase),
        new SupabaseBoardColumnRepository(supabase),
        new SupabaseTaskRepository(supabase),
        new SupabaseLabelRepository(supabase),
        new ActivityService(new SupabaseActivityLogRepository(supabase), workspaceRepository, profileRepository),
        new NotificationService(new SupabaseNotificationRepository(supabase), profileRepository, workspaceRepository),
      ),
    };
  } catch {
    console.error('[controller/label] gagal membuat createClient');
    return fail('INTERNAL', 'Gagal membuat koneksi Supabase.');
  }
}

/** Validasi ID UUID dari params. */
async function validateUuidParam(params: Promise<Record<string, string>>, key: string, label: string): Promise<Result<string>> {
  const resolved = await params;
  const parsed = uuidParamSchema.safeParse(resolved[key]);
  if (!parsed.success) return fail('VALIDATION_ERROR', `ID ${label} tidak valid.`);
  return ok(parsed.data);
}

/** GET /api/workspaces/[id]/labels — butuh sesi. */
export async function listLabels(_request: Request, context: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const wsIdResult = await validateUuidParam(context.params, 'id', 'workspace');
  if (!wsIdResult.ok) return resultToResponse(wsIdResult);

  const service = await buildTaskService();
  if (!service.ok) return resultToResponse(service);

  const result = await service.data.listLabels(session.userId, wsIdResult.data);
  if (!result.ok) return resultToResponse(result);

  return resultToResponse(ok(result.data.map(labelToResponse)));
}

/** POST /api/workspaces/[id]/labels — butuh sesi. */
export async function createLabel(request: Request, context: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const wsIdResult = await validateUuidParam(context.params, 'id', 'workspace');
  if (!wsIdResult.ok) return resultToResponse(wsIdResult);

  const body = await readJson(request);
  if (body === null) return resultToResponse(fail('VALIDATION_ERROR', 'Body harus berupa JSON.'));

  const parsed = createLabelSchema.safeParse(body);
  if (!parsed.success) return resultToResponse(zodToResult(parsed.error));

  const service = await buildTaskService();
  if (!service.ok) return resultToResponse(service);

  const result = await service.data.createLabel(session.userId, wsIdResult.data, {
    name: parsed.data.name,
    color: parsed.data.color,
  });
  if (!result.ok) return resultToResponse(result);

  return resultToResponse(ok(labelToResponse(result.data)));
}

/** PATCH /api/labels/[id] — butuh sesi. */
export async function updateLabel(request: Request, context: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const labelIdResult = await validateUuidParam(context.params, 'id', 'label');
  if (!labelIdResult.ok) return resultToResponse(labelIdResult);

  const body = await readJson(request);
  if (body === null) return resultToResponse(fail('VALIDATION_ERROR', 'Body harus berupa JSON.'));

  const parsed = updateLabelSchema.safeParse(body);
  if (!parsed.success) return resultToResponse(zodToResult(parsed.error));

  const service = await buildTaskService();
  if (!service.ok) return resultToResponse(service);

  const result = await service.data.updateLabel(session.userId, labelIdResult.data, {
    name: parsed.data.name,
    color: parsed.data.color,
  });
  if (!result.ok) return resultToResponse(result);

  return resultToResponse(ok(labelToResponse(result.data)));
}

/** DELETE /api/labels/[id] — butuh sesi. */
export async function deleteLabel(_request: Request, context: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const labelIdResult = await validateUuidParam(context.params, 'id', 'label');
  if (!labelIdResult.ok) return resultToResponse(labelIdResult);

  const service = await buildTaskService();
  if (!service.ok) return resultToResponse(service);

  const result = await service.data.deleteLabel(session.userId, labelIdResult.data);
  return resultToResponse(result);
}
