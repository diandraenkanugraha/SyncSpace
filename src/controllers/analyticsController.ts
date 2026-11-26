/**
 * AnalyticsController (M6 Fase C, US-G2).
 * GET /api/workspaces/[id]/analytics dan GET /api/dashboard.
 * Tipis: sesi, validasi UUID (analytics), Service, lalu Result -> HTTP.
 */

import { NextResponse } from 'next/server';
import { uuidParamSchema } from '@/lib/validations/workspace';
import { AnalyticsService } from '@/services/AnalyticsService';
import { ActivityService } from '@/services/ActivityService';
import { SupabaseActivityLogRepository } from '@/repositories/supabase/SupabaseActivityLogRepository';
import { SupabaseWorkspaceRepository } from '@/repositories/supabase/SupabaseWorkspaceRepository';
import { SupabaseProfileRepository } from '@/repositories/supabase/SupabaseProfileRepository';
import { SupabaseBoardRepository } from '@/repositories/supabase/SupabaseBoardRepository';
import { SupabaseBoardColumnRepository } from '@/repositories/supabase/SupabaseBoardColumnRepository';
import { SupabaseTaskRepository } from '@/repositories/supabase/SupabaseTaskRepository';
import { createClient } from '@/lib/supabase/server';
import { getSession } from '@/lib/supabase/session';
import { fail, type Result } from '@/lib/result';
import { resultToResponse } from '@/controllers/controllerHelpers';

/** Buat AnalyticsService dengan klien milik pengguna (RLS). */
async function buildAnalyticsService(): Promise<Result<AnalyticsService>> {
  try {
    const supabase = await createClient();
    const workspaceRepository = new SupabaseWorkspaceRepository(supabase);
    const activityService = new ActivityService(
      new SupabaseActivityLogRepository(supabase),
      workspaceRepository,
      new SupabaseProfileRepository(supabase),
    );
    return {
      ok: true,
      data: new AnalyticsService(
        workspaceRepository,
        new SupabaseBoardRepository(supabase),
        new SupabaseBoardColumnRepository(supabase),
        new SupabaseTaskRepository(supabase),
        activityService,
      ),
    };
  } catch {
    console.error('[controller/analytics] gagal membuat createClient');
    return fail('INTERNAL', 'Gagal membuat koneksi Supabase.');
  }
}

/** GET /api/workspaces/[id]/analytics — butuh sesi. */
export async function getWorkspaceAnalytics(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const { id } = await context.params;
  const parsedId = uuidParamSchema.safeParse(id);
  if (!parsedId.success) return resultToResponse(fail('VALIDATION_ERROR', 'ID workspace tidak valid.'));

  const service = await buildAnalyticsService();
  if (!service.ok) return resultToResponse(service);

  return resultToResponse(
    await service.data.workspaceAnalytics(session.userId, parsedId.data, new Date()),
  );
}

/** GET /api/dashboard — butuh sesi. */
export async function getDashboard(): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const service = await buildAnalyticsService();
  if (!service.ok) return resultToResponse(service);

  return resultToResponse(await service.data.dashboard(session.userId, new Date()));
}
