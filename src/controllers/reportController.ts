/**
 * ReportController (M7, US-I1).
 * Penghubung Route Handler -> ReportService: baca sesi, validasi zod (UUID dan
 * format), panggil Service, lalu kirim file mentah atau JSON error standar.
 */

import { NextResponse } from 'next/server';
import { z } from 'zod';
import { uuidParamSchema } from '@/lib/validations/workspace';
import { ReportService } from '@/services/ReportService';
import { SupabaseWorkspaceRepository } from '@/repositories/supabase/SupabaseWorkspaceRepository';
import { SupabaseBoardRepository } from '@/repositories/supabase/SupabaseBoardRepository';
import { SupabaseBoardColumnRepository } from '@/repositories/supabase/SupabaseBoardColumnRepository';
import { SupabaseTaskRepository } from '@/repositories/supabase/SupabaseTaskRepository';
import { SupabaseLabelRepository } from '@/repositories/supabase/SupabaseLabelRepository';
import { createClient } from '@/lib/supabase/server';
import { getSession } from '@/lib/supabase/session';
import { fail, ok, type Result } from '@/lib/result';
import { resultToResponse, zodToResult } from '@/controllers/controllerHelpers';

/** Format ekspor yang diterima (?format=csv|txt). */
export const reportFormatSchema = z.enum(['csv', 'txt'], {
  error: 'Format harus csv atau txt.',
});

/** Buat ReportService dengan klien milik pengguna (RLS). */
async function buildReportService(): Promise<Result<ReportService>> {
  try {
    const supabase = await createClient();
    return {
      ok: true,
      data: new ReportService(
        new SupabaseWorkspaceRepository(supabase),
        new SupabaseBoardRepository(supabase),
        new SupabaseBoardColumnRepository(supabase),
        new SupabaseTaskRepository(supabase),
        new SupabaseLabelRepository(supabase),
      ),
    };
  } catch {
    console.error('[controller/report] gagal membuat createClient');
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

/** GET /api/boards/[id]/report?format=csv|txt — butuh sesi. */
export async function exportReport(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const boardIdResult = await validateUuidParam(context.params, 'id', 'board');
  if (!boardIdResult.ok) return resultToResponse(boardIdResult);

  const formatValue = new URL(request.url).searchParams.get('format');
  const parsedFormat = reportFormatSchema.safeParse(formatValue);
  if (!parsedFormat.success) return resultToResponse(zodToResult(parsedFormat.error));

  const service = await buildReportService();
  if (!service.ok) return resultToResponse(service);

  const result = await service.data.export(
    session.userId,
    boardIdResult.data,
    parsedFormat.data,
    new Date(),
  );
  if (!result.ok) return resultToResponse(result);

  return new NextResponse(result.data.content, {
    status: 200,
    headers: {
      'Content-Type': result.data.contentType,
      'Content-Disposition': `attachment; filename="${result.data.filename}"`,
      'Cache-Control': 'no-store',
    },
  });
}
