/**
 * TaskFilterController (M6, US-G1).
 * Penghubung Route Handler -> BoardService.listTasks: baca sesi,
 * validasi UUID board, validasi zod query params, panggil Service.
 */

import { NextResponse } from 'next/server';
import { uuidParamSchema } from '@/lib/validations/workspace';
import { taskFilterQuerySchema } from '@/lib/validations/taskFilter';
import { BoardService } from '@/services/BoardService';
import type { TaskFilter } from '@/lib/utils/taskFilter';
import { SupabaseWorkspaceRepository } from '@/repositories/supabase/SupabaseWorkspaceRepository';
import { SupabaseBoardRepository } from '@/repositories/supabase/SupabaseBoardRepository';
import { SupabaseBoardColumnRepository } from '@/repositories/supabase/SupabaseBoardColumnRepository';
import { SupabaseTaskRepository } from '@/repositories/supabase/SupabaseTaskRepository';
import { SupabaseLabelRepository } from '@/repositories/supabase/SupabaseLabelRepository';
import { createClient } from '@/lib/supabase/server';
import { getSession } from '@/lib/supabase/session';
import { fail, ok, type Result } from '@/lib/result';
import { resultToResponse, zodToResult } from '@/controllers/controllerHelpers';

/** Buat BoardService dengan klien Supabase milik pengguna (RLS). */
async function buildBoardService(): Promise<Result<BoardService>> {
  try {
    const supabase = await createClient();
    return {
      ok: true,
      data: new BoardService(
        new SupabaseWorkspaceRepository(supabase),
        new SupabaseBoardRepository(supabase),
        new SupabaseBoardColumnRepository(supabase),
        new SupabaseTaskRepository(supabase),
        new SupabaseLabelRepository(supabase),
      ),
    };
  } catch {
    console.error('[controller/taskFilter] gagal membuat createClient');
    return fail('INTERNAL', 'Gagal membuat koneksi Supabase.');
  }
}

/** Validasi ID UUID dari params rute. */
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

/** GET /api/boards/[id]/tasks — cari dan filter task pada board. */
export async function listBoardTasks(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const boardIdResult = await validateUuidParam(context.params, 'id', 'board');
  if (!boardIdResult.ok) return resultToResponse(boardIdResult);

  const url = new URL(request.url);
  const parsedQuery = taskFilterQuerySchema.safeParse({
    q: url.searchParams.get('q'),
    column: url.searchParams.get('column'),
    label: url.searchParams.get('label'),
    priority: url.searchParams.get('priority'),
    due: url.searchParams.get('due'),
    assignee: url.searchParams.get('assignee'),
  });

  if (!parsedQuery.success) {
    return resultToResponse(zodToResult(parsedQuery.error));
  }

  const filter: TaskFilter = {};
  if (parsedQuery.data.q !== undefined) filter.q = parsedQuery.data.q;
  if (parsedQuery.data.column !== undefined) filter.column = parsedQuery.data.column;
  if (parsedQuery.data.label !== undefined) filter.label = parsedQuery.data.label;
  if (parsedQuery.data.priority !== undefined) filter.priority = parsedQuery.data.priority;
  if (parsedQuery.data.due !== undefined) filter.due = parsedQuery.data.due;
  if (parsedQuery.data.assignee !== undefined) filter.assignee = parsedQuery.data.assignee;

  const service = await buildBoardService();
  if (!service.ok) return resultToResponse(service);

  const result = await service.data.listTasks(
    session.userId,
    boardIdResult.data,
    filter,
    new Date(),
  );
  return resultToResponse(result);
}
