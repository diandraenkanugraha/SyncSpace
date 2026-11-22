/**
 * DocumentController (M6, US-C1/C2).
 * Penghubung Route Handler -> DocumentService: baca sesi, validasi zod,
 * panggil Service, ubah Result menjadi respons HTTP.
 */

import { NextResponse, type NextRequest } from 'next/server';
import {
  createDocumentSchema,
  updateDocumentSchema,
  listDocumentsQuerySchema,
} from '@/lib/validations/document';
import { uuidParamSchema } from '@/lib/validations/workspace';
import { DocumentService } from '@/services/DocumentService';
import { SupabaseDocumentRepository } from '@/repositories/supabase/SupabaseDocumentRepository';
import { SupabaseWorkspaceRepository } from '@/repositories/supabase/SupabaseWorkspaceRepository';
import { SupabaseProfileRepository } from '@/repositories/supabase/SupabaseProfileRepository';
import { createClient } from '@/lib/supabase/server';
import { getSession } from '@/lib/supabase/session';
import { fail, ok, type Result } from '@/lib/result';
import { resultToResponse, zodToResult, readJson } from '@/controllers/controllerHelpers';

/** Buat DocumentService dengan klien milik pengguna (RLS). */
async function buildDocumentService(): Promise<Result<DocumentService>> {
  try {
    const supabase = await createClient();
    return {
      ok: true,
      data: new DocumentService(
        new SupabaseDocumentRepository(supabase),
        new SupabaseWorkspaceRepository(supabase),
        new SupabaseProfileRepository(supabase),
      ),
    };
  } catch {
    console.error('[controller/document] gagal membuat createClient');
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

/** GET /api/workspaces/[id]/documents?q=&category= — butuh sesi. */
export async function listDocuments(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const workspaceIdResult = await validateUuidParam(context.params, 'id', 'workspace');
  if (!workspaceIdResult.ok) return resultToResponse(workspaceIdResult);

  const parsed = listDocumentsQuerySchema.safeParse({
    q: request.nextUrl.searchParams.get('q') ?? undefined,
    category: request.nextUrl.searchParams.get('category') ?? undefined,
  });
  if (!parsed.success) return resultToResponse(zodToResult(parsed.error));

  const service = await buildDocumentService();
  if (!service.ok) return resultToResponse(service);

  return resultToResponse(
    await service.data.list(session.userId, workspaceIdResult.data, parsed.data),
  );
}

/** POST /api/workspaces/[id]/documents — butuh sesi. */
export async function createDocument(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const workspaceIdResult = await validateUuidParam(context.params, 'id', 'workspace');
  if (!workspaceIdResult.ok) return resultToResponse(workspaceIdResult);

  const body = await readJson(request);
  if (body === null) return resultToResponse(fail('VALIDATION_ERROR', 'Body harus berupa JSON.'));

  const parsed = createDocumentSchema.safeParse(body);
  if (!parsed.success) return resultToResponse(zodToResult(parsed.error));

  const service = await buildDocumentService();
  if (!service.ok) return resultToResponse(service);

  return resultToResponse(
    await service.data.create(session.userId, workspaceIdResult.data, parsed.data),
  );
}

/** GET /api/documents/[id] — butuh sesi. */
export async function getDocument(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const documentIdResult = await validateUuidParam(context.params, 'id', 'dokumen');
  if (!documentIdResult.ok) return resultToResponse(documentIdResult);

  const service = await buildDocumentService();
  if (!service.ok) return resultToResponse(service);

  return resultToResponse(await service.data.get(session.userId, documentIdResult.data));
}

/** PATCH /api/documents/[id] — butuh sesi. */
export async function updateDocument(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const documentIdResult = await validateUuidParam(context.params, 'id', 'dokumen');
  if (!documentIdResult.ok) return resultToResponse(documentIdResult);

  const body = await readJson(request);
  if (body === null) return resultToResponse(fail('VALIDATION_ERROR', 'Body harus berupa JSON.'));

  const parsed = updateDocumentSchema.safeParse(body);
  if (!parsed.success) return resultToResponse(zodToResult(parsed.error));

  const service = await buildDocumentService();
  if (!service.ok) return resultToResponse(service);

  return resultToResponse(
    await service.data.update(session.userId, documentIdResult.data, parsed.data),
  );
}

/** DELETE /api/documents/[id] — butuh sesi. */
export async function deleteDocument(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const documentIdResult = await validateUuidParam(context.params, 'id', 'dokumen');
  if (!documentIdResult.ok) return resultToResponse(documentIdResult);

  const service = await buildDocumentService();
  if (!service.ok) return resultToResponse(service);

  return resultToResponse(await service.data.delete(session.userId, documentIdResult.data));
}
