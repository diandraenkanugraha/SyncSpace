/**
 * WorkspaceController (M2).
 * Penghubung Route Handler -> Service: baca sesi, validasi zod, panggil Service,
 * ubah Result menjadi respons HTTP via workspaceToResponse / memberToResponse.
 */

import { NextResponse } from 'next/server';
import {
  createWorkspaceSchema,
  updateWorkspaceSchema,
  addMemberSchema,
  changeMemberRoleSchema,
  uuidParamSchema,
} from '@/lib/validations/workspace';
import { WorkspaceService } from '@/services/WorkspaceService';
import { ActivityService } from '@/services/ActivityService';
import { NotificationService } from '@/services/NotificationService';
import { SupabaseWorkspaceRepository } from '@/repositories/supabase/SupabaseWorkspaceRepository';
import { SupabaseUserDirectory } from '@/repositories/supabase/SupabaseUserDirectory';
import { SupabaseTaskRepository } from '@/repositories/supabase/SupabaseTaskRepository';
import { SupabaseProfileRepository } from '@/repositories/supabase/SupabaseProfileRepository';
import { SupabaseActivityLogRepository } from '@/repositories/supabase/SupabaseActivityLogRepository';
import { SupabaseNotificationRepository } from '@/repositories/supabase/SupabaseNotificationRepository';
import type { Workspace } from '@/domain/entities/Workspace';
import type { WorkspaceMember } from '@/domain/entities/WorkspaceMember';
import type { MemberRole } from '@/domain/enums/MemberRole';
import { createClient } from '@/lib/supabase/server';
import { getSession } from '@/lib/supabase/session';
import { fail, ok, type Result } from '@/lib/result';
import { resultToResponse, zodToResult, readJson } from '@/controllers/controllerHelpers';

/** Bentuk JSON respons detail workspace. */
export interface WorkspaceResponseData {
  id: string;
  ownerId: string;
  name: string;
  description: string | null;
  type: string;
  myRole: string;
  createdAt: string;
  updatedAt: string;
}

/** Bentuk JSON respons data anggota. */
export interface MemberResponseData {
  userId: string;
  displayName: string;
  email: string;
  role: string;
  joinedAt: string;
}

/** Map entitas Workspace menjadi format payload JSON respons. */
export function workspaceToResponse(workspace: Workspace, myRole: MemberRole): WorkspaceResponseData {
  return {
    id: workspace.id,
    ownerId: workspace.ownerId,
    name: workspace.name,
    description: workspace.description,
    type: workspace.type,
    myRole,
    createdAt: workspace.createdAt,
    updatedAt: workspace.updatedAt,
  };
}

/** Map entitas WorkspaceMember menjadi format payload JSON respons. */
export function memberToResponse(member: WorkspaceMember): MemberResponseData {
  return {
    userId: member.userId,
    displayName: member.displayName,
    email: member.email,
    role: member.role,
    joinedAt: member.joinedAt,
  };
}

/** Buat WorkspaceService dengan klien milik pengguna (RLS). */
async function buildWorkspaceService(): Promise<Result<WorkspaceService>> {
  try {
    const supabase = await createClient();
    const workspaceRepository = new SupabaseWorkspaceRepository(supabase);
    const profileRepository = new SupabaseProfileRepository(supabase);
    return {
      ok: true,
      data: new WorkspaceService(
        workspaceRepository,
        new SupabaseUserDirectory(),
        new SupabaseTaskRepository(supabase),
        new ActivityService(new SupabaseActivityLogRepository(supabase), workspaceRepository, profileRepository),
        new NotificationService(new SupabaseNotificationRepository(supabase), profileRepository, workspaceRepository),
      ),
    };
  } catch {
    console.error('[controller/workspace] gagal membuat createClient');
    return fail('INTERNAL', 'Gagal membuat koneksi Supabase.');
  }
}

/** Validasi ID workspace dari params. */
async function validateWorkspaceId(params: Promise<{ id: string }>): Promise<Result<string>> {
  const { id } = await params;
  const parsed = uuidParamSchema.safeParse(id);
  if (!parsed.success) return fail('VALIDATION_ERROR', 'ID workspace tidak valid.');
  return ok(parsed.data);
}

/** Validasi ID anggota dari params. */
async function validateMemberId(params: Promise<{ userId: string }>): Promise<Result<string>> {
  const { userId } = await params;
  const parsed = uuidParamSchema.safeParse(userId);
  if (!parsed.success) return fail('VALIDATION_ERROR', 'ID anggota tidak valid.');
  return ok(parsed.data);
}

/** GET /api/workspaces — butuh sesi. */
export async function listWorkspaces(): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const service = await buildWorkspaceService();
  if (!service.ok) return resultToResponse(service);

  const result = await service.data.list(session.userId);
  if (!result.ok) return resultToResponse(result);

  const responseData = result.data.map((item) => workspaceToResponse(item.workspace, item.myRole));
  return resultToResponse(ok(responseData));
}

/** POST /api/workspaces — butuh sesi. */
export async function createWorkspace(request: Request): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const body = await readJson(request);
  if (body === null) return resultToResponse(fail('VALIDATION_ERROR', 'Body harus berupa JSON.'));

  const parsed = createWorkspaceSchema.safeParse(body);
  if (!parsed.success) return resultToResponse(zodToResult(parsed.error));

  const service = await buildWorkspaceService();
  if (!service.ok) return resultToResponse(service);

  const result = await service.data.create(session.userId, {
    name: parsed.data.name,
    description: parsed.data.description,
  });
  if (!result.ok) return resultToResponse(result);

  return resultToResponse(ok(workspaceToResponse(result.data.workspace, result.data.myRole)));
}

/** GET /api/workspaces/[id] — butuh sesi. */
export async function getWorkspace(_request: Request, context: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const wsIdResult = await validateWorkspaceId(context.params);
  if (!wsIdResult.ok) return resultToResponse(wsIdResult);

  const service = await buildWorkspaceService();
  if (!service.ok) return resultToResponse(service);

  const result = await service.data.get(session.userId, wsIdResult.data);
  if (!result.ok) return resultToResponse(result);

  return resultToResponse(ok(workspaceToResponse(result.data.workspace, result.data.myRole)));
}

/** PATCH /api/workspaces/[id] — butuh sesi. */
export async function updateWorkspace(request: Request, context: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const wsIdResult = await validateWorkspaceId(context.params);
  if (!wsIdResult.ok) return resultToResponse(wsIdResult);

  const body = await readJson(request);
  if (body === null) return resultToResponse(fail('VALIDATION_ERROR', 'Body harus berupa JSON.'));

  const parsed = updateWorkspaceSchema.safeParse(body);
  if (!parsed.success) return resultToResponse(zodToResult(parsed.error));

  const service = await buildWorkspaceService();
  if (!service.ok) return resultToResponse(service);

  const result = await service.data.update(session.userId, wsIdResult.data, {
    name: parsed.data.name,
    description: parsed.data.description,
  });
  if (!result.ok) return resultToResponse(result);

  return resultToResponse(ok(workspaceToResponse(result.data.workspace, result.data.myRole)));
}

/** DELETE /api/workspaces/[id] — butuh sesi. */
export async function deleteWorkspace(_request: Request, context: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const wsIdResult = await validateWorkspaceId(context.params);
  if (!wsIdResult.ok) return resultToResponse(wsIdResult);

  const service = await buildWorkspaceService();
  if (!service.ok) return resultToResponse(service);

  const result = await service.data.delete(session.userId, wsIdResult.data);
  return resultToResponse(result);
}

/** GET /api/workspaces/[id]/members — butuh sesi. */
export async function listMembers(_request: Request, context: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const wsIdResult = await validateWorkspaceId(context.params);
  if (!wsIdResult.ok) return resultToResponse(wsIdResult);

  const service = await buildWorkspaceService();
  if (!service.ok) return resultToResponse(service);

  const result = await service.data.listMembers(session.userId, wsIdResult.data);
  if (!result.ok) return resultToResponse(result);

  return resultToResponse(ok(result.data.map(memberToResponse)));
}

/** POST /api/workspaces/[id]/members — butuh sesi. */
export async function addMember(request: Request, context: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const wsIdResult = await validateWorkspaceId(context.params);
  if (!wsIdResult.ok) return resultToResponse(wsIdResult);

  const body = await readJson(request);
  if (body === null) return resultToResponse(fail('VALIDATION_ERROR', 'Body harus berupa JSON.'));

  const parsed = addMemberSchema.safeParse(body);
  if (!parsed.success) return resultToResponse(zodToResult(parsed.error));

  const service = await buildWorkspaceService();
  if (!service.ok) return resultToResponse(service);

  const result = await service.data.addMember(session.userId, wsIdResult.data, parsed.data.email, parsed.data.role);
  if (!result.ok) return resultToResponse(result);

  return resultToResponse(ok(memberToResponse(result.data)));
}

/** PATCH /api/workspaces/[id]/members/[userId] — butuh sesi. */
export async function changeMemberRole(
  request: Request,
  context: { params: Promise<{ id: string; userId: string }> },
): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const wsIdResult = await validateWorkspaceId(context.params);
  if (!wsIdResult.ok) return resultToResponse(wsIdResult);

  const memberIdResult = await validateMemberId(context.params);
  if (!memberIdResult.ok) return resultToResponse(memberIdResult);

  const body = await readJson(request);
  if (body === null) return resultToResponse(fail('VALIDATION_ERROR', 'Body harus berupa JSON.'));

  const parsed = changeMemberRoleSchema.safeParse(body);
  if (!parsed.success) return resultToResponse(zodToResult(parsed.error));

  const service = await buildWorkspaceService();
  if (!service.ok) return resultToResponse(service);

  const result = await service.data.changeRole(session.userId, wsIdResult.data, memberIdResult.data, parsed.data.role);
  if (!result.ok) return resultToResponse(result);

  return resultToResponse(ok(memberToResponse(result.data)));
}

/** DELETE /api/workspaces/[id]/members/[userId] — butuh sesi. */
export async function removeMember(
  _request: Request,
  context: { params: Promise<{ id: string; userId: string }> },
): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const wsIdResult = await validateWorkspaceId(context.params);
  if (!wsIdResult.ok) return resultToResponse(wsIdResult);

  const memberIdResult = await validateMemberId(context.params);
  if (!memberIdResult.ok) return resultToResponse(memberIdResult);

  const service = await buildWorkspaceService();
  if (!service.ok) return resultToResponse(service);

  const result = await service.data.removeMember(session.userId, wsIdResult.data, memberIdResult.data);
  return resultToResponse(result);
}
