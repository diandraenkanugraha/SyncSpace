/**
 * ProfileController (M1, disetujui pemilik proyek).
 * Penghubung Route Handler -> Service: baca sesi via getClaims, validasi zod,
 * panggil ProfileService, ubah Result menjadi respons HTTP.
 * Endpoint butuh sesi: tanpa sesi dibalas 401 UNAUTHENTICATED (bukan proxy).
 */

import { NextResponse } from 'next/server';
import { updateProfileSchema } from '@/lib/validations/auth';
import { ProfileService } from '@/services/ProfileService';
import { SupabaseProfileRepository } from '@/repositories/supabase/SupabaseProfileRepository';
import { createClient } from '@/lib/supabase/server';
import { getSession } from '@/lib/supabase/session';
import { fail, ok, type Result } from '@/lib/result';
import { resultToResponse, zodToResult, readJson } from '@/controllers/controllerHelpers';

/** Buat ProfileService dengan klien milik pengguna (RLS). */
async function buildProfileService(): Promise<Result<ProfileService>> {
  try {
    const supabase = await createClient();
    return { ok: true, data: new ProfileService(new SupabaseProfileRepository(supabase)) };
  } catch {
    console.error('[controller/profile] gagal pada tahap: createClient');
    return fail('INTERNAL', 'Gagal membuat koneksi Supabase.');
  }
}

/** GET /api/profile — butuh sesi. */
export async function getProfile(): Promise<NextResponse> {
  const session = await getSession();
  if (!session) {
    return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));
  }

  const service = await buildProfileService();
  if (!service.ok) return resultToResponse(service);

  const result = await service.data.getProfile(session.userId);
  return resultToResponse(result);
}

/** PATCH /api/profile — butuh sesi. */
export async function updateProfile(request: Request): Promise<NextResponse> {
  const session = await getSession();
  if (!session) {
    return resultToResponse(fail('UNAUTHENTICATED', 'Anda belum login.'));
  }

  const body = await readJson(request);
  if (body === null) {
    return resultToResponse(fail('VALIDATION_ERROR', 'Body harus berupa JSON.'));
  }

  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return resultToResponse(zodToResult(parsed.error));
  }

  const service = await buildProfileService();
  if (!service.ok) return resultToResponse(service);

  const { displayName, avatarUrl, themePreference } = parsed.data;
  const result = await service.data.updateProfile(session.userId, {
    displayName,
    avatarUrl,
    themePreference,
  });

  return resultToResponse(result.ok ? ok(result.data) : result);
}
