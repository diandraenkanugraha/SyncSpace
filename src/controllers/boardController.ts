/**
 * BoardController (M3).
 * Penghubung Route Handler -> Service: baca sesi, validasi zod, panggil Service,
 * ubah Result menjadi respons HTTP via boardToResponse / columnToResponse.
 */

import { NextResponse } from 'next/server';
import {
  createBoardSchema,
  updateBoardSchema,
  createColumnSchema,
  updateColumnSchema,
} from '@/lib/validations/board';
import { uuidParamSchema } from '@/lib/validations/workspace';
import { BoardService, type BoardDetail, type CreatedBoard } from '@/services/BoardService';
import { SupabaseWorkspaceRepository } from '@/repositories/supabase/SupabaseWorkspaceRepository';
import { SupabaseBoardRepository } from '@/repositories/supabase/SupabaseBoardRepository';
import { SupabaseBoardColumnRepository } from '@/repositories/supabase/SupabaseBoardColumnRepository';
import { SupabaseTaskRepository } from '@/repositories/supabase/SupabaseTaskRepository';
import { SupabaseLabelRepository } from '@/repositories/supabase/SupabaseLabelRepository';
import type { Board } from '@/domain/entities/Board';
import type { BoardColumn } from '@/domain/entities/BoardColumn';
import type { TaskCard } from '@/domain/entities/TaskCard';
import { createClient } from '@/lib/supabase/server';
import { getSession } from '@/lib/supabase/session';
import { fail, ok, type Result } from '@/lib/result';
import { resultToResponse, zodToResult, readJson } from '@/controllers/controllerHelpers';

/** Bentuk JSON respons task di board. */
export interface TaskResponseData {
  id: string;
  columnId: string;
  assigneeId: string | null;
  createdBy: string;
  title: string;
  description: string | null;
  priority: string;
  dueDate: string | null;
  position: number;
  createdAt: string;
  updatedAt: string;
  labelIds: string[];
  assignee: { id: string; displayName: string } | null;
}

export interface ColumnResponseData {
  id: string;
  boardId: string;
  name: string;
  position: number;
  isDone: boolean;
  createdAt: string;
  tasks?: TaskResponseData[];
}

export interface BoardResponseData {
  id: string;
  workspaceId: string;
  createdBy: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Map entitas Board menjadi payload JSON respons. */
export function boardToResponse(board: Board): BoardResponseData {
  return {
    id: board.id,
    workspaceId: board.workspaceId,
    createdBy: board.createdBy,
    name: board.name,
    description: board.description,
    createdAt: board.createdAt,
    updatedAt: board.updatedAt,
  };
}

/** Map entitas BoardColumn menjadi payload JSON respons. */
export function columnToResponse(column: BoardColumn, tasks?: TaskResponseData[]): ColumnResponseData {
  return {
    id: column.id,
    boardId: column.boardId,
    name: column.name,
    position: column.position,
    isDone: column.isDone,
    createdAt: column.createdAt,
    ...(tasks ? { tasks } : {}),
  };
}

/** Map entitas TaskCard + label + assignee menjadi payload JSON respons. */
export function taskToResponse(task: TaskCard, labelIds: string[], assignee: { id: string; displayName: string } | null): TaskResponseData {
  return {
    id: task.id,
    columnId: task.columnId,
    assigneeId: task.assigneeId,
    createdBy: task.createdBy,
    title: task.title,
    description: task.description,
    priority: task.priority,
    dueDate: task.dueDate,
    position: task.position,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
    labelIds,
    assignee,
  };
}

/** Buat BoardService dengan klien milik pengguna (RLS). */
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
    console.error('[controller/board] gagal membuat createClient');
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

/** Detail board menjadi payload JSON GET /api/boards/[id]. */
function boardDetailToResponse(detail: BoardDetail) {
  return {
    board: boardToResponse(detail.board),
    workspaceId: detail.workspaceId,
    myRole: detail.myRole,
    columns: detail.columns.map((c) => columnToResponse(
      c.column,
      c.tasks.map((t) => taskToResponse(t.task, t.labelIds, t.assignee)),
    )),
    labels: detail.labels.map((l) => ({
      id: l.id,
      workspaceId: l.workspaceId,
      name: l.name,
      color: l.color,
      createdAt: l.createdAt,
    })),
  };
}

/** Board baru + kolom default menjadi payload JSON POST. */
function createdBoardToResponse(created: CreatedBoard) {
  return {
    ...boardToResponse(created.board),
    myRole: created.myRole,
    columns: created.columns.map((c) => columnToResponse(c)),
  };
}

/** GET /api/workspaces/[id]/boards — butuh sesi. */
export async function listBoards(_request: Request, context: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const wsIdResult = await validateUuidParam(context.params, 'id', 'workspace');
  if (!wsIdResult.ok) return resultToResponse(wsIdResult);

  const service = await buildBoardService();
  if (!service.ok) return resultToResponse(service);

  const result = await service.data.list(session.userId, wsIdResult.data);
  if (!result.ok) return resultToResponse(result);

  return resultToResponse(ok(result.data.map(boardToResponse)));
}

/** POST /api/workspaces/[id]/boards — butuh sesi. */
export async function createBoard(request: Request, context: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const wsIdResult = await validateUuidParam(context.params, 'id', 'workspace');
  if (!wsIdResult.ok) return resultToResponse(wsIdResult);

  const body = await readJson(request);
  if (body === null) return resultToResponse(fail('VALIDATION_ERROR', 'Body harus berupa JSON.'));

  const parsed = createBoardSchema.safeParse(body);
  if (!parsed.success) return resultToResponse(zodToResult(parsed.error));

  const service = await buildBoardService();
  if (!service.ok) return resultToResponse(service);

  const result = await service.data.create(session.userId, wsIdResult.data, {
    name: parsed.data.name,
    description: parsed.data.description,
  });
  if (!result.ok) return resultToResponse(result);

  return resultToResponse(ok(createdBoardToResponse(result.data)));
}

/** GET /api/boards/[id] — butuh sesi. */
export async function getBoard(_request: Request, context: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const boardIdResult = await validateUuidParam(context.params, 'id', 'board');
  if (!boardIdResult.ok) return resultToResponse(boardIdResult);

  const service = await buildBoardService();
  if (!service.ok) return resultToResponse(service);

  const result = await service.data.get(session.userId, boardIdResult.data);
  if (!result.ok) return resultToResponse(result);

  return resultToResponse(ok(boardDetailToResponse(result.data)));
}

/** PATCH /api/boards/[id] — butuh sesi. */
export async function updateBoard(request: Request, context: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const boardIdResult = await validateUuidParam(context.params, 'id', 'board');
  if (!boardIdResult.ok) return resultToResponse(boardIdResult);

  const body = await readJson(request);
  if (body === null) return resultToResponse(fail('VALIDATION_ERROR', 'Body harus berupa JSON.'));

  const parsed = updateBoardSchema.safeParse(body);
  if (!parsed.success) return resultToResponse(zodToResult(parsed.error));

  const service = await buildBoardService();
  if (!service.ok) return resultToResponse(service);

  const result = await service.data.update(session.userId, boardIdResult.data, {
    name: parsed.data.name,
    description: parsed.data.description,
  });
  if (!result.ok) return resultToResponse(result);

  return resultToResponse(ok(boardToResponse(result.data)));
}

/** DELETE /api/boards/[id] — butuh sesi. */
export async function deleteBoard(_request: Request, context: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const boardIdResult = await validateUuidParam(context.params, 'id', 'board');
  if (!boardIdResult.ok) return resultToResponse(boardIdResult);

  const service = await buildBoardService();
  if (!service.ok) return resultToResponse(service);

  const result = await service.data.delete(session.userId, boardIdResult.data);
  return resultToResponse(result);
}

/** POST /api/boards/[id]/columns — butuh sesi. */
export async function addColumn(request: Request, context: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const boardIdResult = await validateUuidParam(context.params, 'id', 'board');
  if (!boardIdResult.ok) return resultToResponse(boardIdResult);

  const body = await readJson(request);
  if (body === null) return resultToResponse(fail('VALIDATION_ERROR', 'Body harus berupa JSON.'));

  const parsed = createColumnSchema.safeParse(body);
  if (!parsed.success) return resultToResponse(zodToResult(parsed.error));

  const service = await buildBoardService();
  if (!service.ok) return resultToResponse(service);

  const result = await service.data.addColumn(session.userId, boardIdResult.data, {
    name: parsed.data.name,
    isDone: parsed.data.isDone,
  });
  if (!result.ok) return resultToResponse(result);

  return resultToResponse(ok(columnToResponse(result.data)));
}

/** PATCH /api/columns/[id] — butuh sesi. */
export async function updateColumn(request: Request, context: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const columnIdResult = await validateUuidParam(context.params, 'id', 'kolom');
  if (!columnIdResult.ok) return resultToResponse(columnIdResult);

  const body = await readJson(request);
  if (body === null) return resultToResponse(fail('VALIDATION_ERROR', 'Body harus berupa JSON.'));

  const parsed = updateColumnSchema.safeParse(body);
  if (!parsed.success) return resultToResponse(zodToResult(parsed.error));

  const service = await buildBoardService();
  if (!service.ok) return resultToResponse(service);

  const result = await service.data.updateColumn(session.userId, columnIdResult.data, {
    name: parsed.data.name,
    isDone: parsed.data.isDone,
  });
  if (!result.ok) return resultToResponse(result);

  return resultToResponse(ok(columnToResponse(result.data)));
}

/** DELETE /api/columns/[id] — butuh sesi. */
export async function deleteColumn(_request: Request, context: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const columnIdResult = await validateUuidParam(context.params, 'id', 'kolom');
  if (!columnIdResult.ok) return resultToResponse(columnIdResult);

  const service = await buildBoardService();
  if (!service.ok) return resultToResponse(service);

  const result = await service.data.deleteColumn(session.userId, columnIdResult.data);
  return resultToResponse(result);
}
