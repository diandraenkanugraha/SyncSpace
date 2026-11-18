/**
 * ActivityController (M5, US-E2).
 * GET /api/workspaces/[id]/activity: daftar 50 activity terbaru.
 */

import { NextResponse } from 'next/server';
import { uuidParamSchema } from '@/lib/validations/workspace';
import { ActivityService } from '@/services/ActivityService';
import { SupabaseActivityLogRepository } from '@/repositories/supabase/SupabaseActivityLogRepository';
import { SupabaseWorkspaceRepository } from '@/repositories/supabase/SupabaseWorkspaceRepository';
import { SupabaseProfileRepository } from '@/repositories/supabase/SupabaseProfileRepository';
import { createClient } from '@/lib/supabase/server';
import { getSession } from '@/lib/supabase/session';
import { fail, type Result } from '@/lib/result';
import { resultToResponse } from '@/controllers/controllerHelpers';

/** Buat ActivityService dengan klien milik pengguna (RLS). */
async function buildActivityService(): Promise<Result<ActivityService>> {
  try {
    const supabase = await createClient();
    return {
      ok: true,
      data: new ActivityService(
        new SupabaseActivityLogRepository(supabase),
        new SupabaseWorkspaceRepository(supabase),
        new SupabaseProfileRepository(supabase),
      ),
    };
  } catch {
    console.error('[controller/activity] gagal membuat createClient');
    return fail('INTERNAL', 'Gagal membuat koneksi Supabase.');
  }
}

/** GET /api/workspaces/[id]/activity — butuh sesi. */
export async function listActivity(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const session = await getSession();
  if (!session) return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));

  const { id } = await context.params;
  const parsedId = uuidParamSchema.safeParse(id);
  if (!parsedId.success) return resultToResponse(fail('VALIDATION_ERROR', 'ID workspace tidak valid.'));

  const service = await buildActivityService();
  if (!service.ok) return resultToResponse(service);

  return resultToResponse(await service.data.list(session.userId, parsedId.data));
}
