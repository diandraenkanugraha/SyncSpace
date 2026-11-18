/**
 * TaskController (M3).
 * Penghubung Route Handler -> Service: baca sesi, validasi zod, panggil Service,
 * ubah Result menjadi respons HTTP via taskToResponse.
 */

import { NextResponse } from 'next/server';
import { createTaskSchema, updateTaskSchema, setTaskLabelsSchema, moveTaskSchema } from '@/lib/validations/task';
import { uuidParamSchema } from '@/lib/validations/workspace';
import { TaskService, type TaskDetail } from '@/services/TaskService';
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
import { createClient } from '@/lib/supabase/server';
import { getSession } from '@/lib/supabase/session';
import { fail, ok, type Result } from '@/lib/result';
import { resultToResponse, zodToResult, readJson } from '@/controllers/controllerHelpers';
import { taskToResponse } from '@/controllers/boardController';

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
    console.error('[controller/task] gagal membuat createClient');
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

/** Detail task menjadi payload JSON respons. */
function taskDetailToResponse(detail: TaskDetail) {
  return { ...taskToResponse(detail.task, detail.labelIds, detail.assignee), boardId: detail.boardId };
}

/** POST /api/tasks — butuh sesi. */
export async function createTask(request: Request): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const body = await readJson(request);
  if (body === null) return resultToResponse(fail('VALIDATION_ERROR', 'Body harus berupa JSON.'));

  const parsed = createTaskSchema.safeParse(body);
  if (!parsed.success) return resultToResponse(zodToResult(parsed.error));

  const service = await buildTaskService();
  if (!service.ok) return resultToResponse(service);

  const result = await service.data.create(session.userId, {
    columnId: parsed.data.columnId,
    title: parsed.data.title,
    description: parsed.data.description,
    priority: parsed.data.priority,
    dueDate: parsed.data.dueDate,
    assigneeId: parsed.data.assigneeId,
  });
  if (!result.ok) return resultToResponse(result);

  return resultToResponse(ok(taskDetailToResponse(result.data)));
}

/** GET /api/tasks/[id] — butuh sesi. */
export async function getTask(_request: Request, context: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const taskIdResult = await validateUuidParam(context.params, 'id', 'task');
  if (!taskIdResult.ok) return resultToResponse(taskIdResult);

  const service = await buildTaskService();
  if (!service.ok) return resultToResponse(service);

  const result = await service.data.get(session.userId, taskIdResult.data);
  if (!result.ok) return resultToResponse(result);

  return resultToResponse(ok(taskDetailToResponse(result.data)));
}

/** PATCH /api/tasks/[id] — butuh sesi; field yang tidak dikirim tidak diubah. */
export async function updateTask(request: Request, context: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const taskIdResult = await validateUuidParam(context.params, 'id', 'task');
  if (!taskIdResult.ok) return resultToResponse(taskIdResult);

  const body = await readJson(request);
  if (body === null) return resultToResponse(fail('VALIDATION_ERROR', 'Body harus berupa JSON.'));

  const parsed = updateTaskSchema.safeParse(body);
  if (!parsed.success) return resultToResponse(zodToResult(parsed.error));

  const service = await buildTaskService();
  if (!service.ok) return resultToResponse(service);

  const result = await service.data.update(session.userId, taskIdResult.data, {
    title: parsed.data.title,
    description: parsed.data.description,
    priority: parsed.data.priority,
    dueDate: parsed.data.dueDate,
    assigneeId: parsed.data.assigneeId,
    columnId: parsed.data.columnId,
  });
  if (!result.ok) return resultToResponse(result);

  return resultToResponse(ok(taskDetailToResponse(result.data)));
}

/** DELETE /api/tasks/[id] — butuh sesi. */
export async function deleteTask(_request: Request, context: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const taskIdResult = await validateUuidParam(context.params, 'id', 'task');
  if (!taskIdResult.ok) return resultToResponse(taskIdResult);

  const service = await buildTaskService();
  if (!service.ok) return resultToResponse(service);

  const result = await service.data.delete(session.userId, taskIdResult.data);
  return resultToResponse(result);
}

/** PUT /api/tasks/[id]/labels — butuh sesi. */
export async function setTaskLabels(request: Request, context: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const taskIdResult = await validateUuidParam(context.params, 'id', 'task');
  if (!taskIdResult.ok) return resultToResponse(taskIdResult);

  const body = await readJson(request);
  if (body === null) return resultToResponse(fail('VALIDATION_ERROR', 'Body harus berupa JSON.'));

  const parsed = setTaskLabelsSchema.safeParse(body);
  if (!parsed.success) return resultToResponse(zodToResult(parsed.error));

  const service = await buildTaskService();
  if (!service.ok) return resultToResponse(service);

  const result = await service.data.setLabels(session.userId, taskIdResult.data, parsed.data.labelIds);
  if (!result.ok) return resultToResponse(result);

  return resultToResponse(ok(taskDetailToResponse(result.data)));
}

/** POST /api/tasks/[id]/move — butuh sesi. */
export async function moveTask(request: Request, context: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const taskIdResult = await validateUuidParam(context.params, 'id', 'task');
  if (!taskIdResult.ok) return resultToResponse(taskIdResult);

  const body = await readJson(request);
  if (body === null) return resultToResponse(fail('VALIDATION_ERROR', 'Body harus berupa JSON.'));

  const parsed = moveTaskSchema.safeParse(body);
  if (!parsed.success) return resultToResponse(zodToResult(parsed.error));

  const service = await buildTaskService();
  if (!service.ok) return resultToResponse(service);

  const result = await service.data.move(session.userId, taskIdResult.data, {
    columnId: parsed.data.columnId,
    index: parsed.data.index,
  });
  if (!result.ok) return resultToResponse(result);

  return resultToResponse(ok(taskDetailToResponse(result.data)));
}
