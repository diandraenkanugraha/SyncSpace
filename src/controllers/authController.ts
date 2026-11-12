/**
 * AuthController (M1, disetujui pemilik proyek).
 * Penghubung Route Handler -> Service: baca sesi (bila perlu), validasi zod,
 * panggil Service, ubah Result menjadi respons HTTP.
 */

import { NextResponse } from 'next/server';
import { registerSchema, loginSchema } from '@/lib/validations/auth';
import { AuthService } from '@/services/AuthService';
import { SupabaseAuthRepository } from '@/repositories/supabase/SupabaseAuthRepository';
import { SupabaseProfileRepository } from '@/repositories/supabase/SupabaseProfileRepository';
import { createClient } from '@/lib/supabase/server';
import { fail, type Result } from '@/lib/result';
import type { User } from '@/domain/entities/User';
import { resultToResponse, zodToResult, readJson, userToResponse } from '@/controllers/controllerHelpers';

/** Buat AuthService dengan klien milik pengguna (RLS). */
async function buildAuthService(): Promise<Result<AuthService>> {
  try {
    const supabase = await createClient();
    return {
      ok: true,
      data: new AuthService(
        new SupabaseAuthRepository(supabase),
        new SupabaseProfileRepository(supabase),
      ),
    };
  } catch {
    console.error('[controller/auth] gagal pada tahap: createClient');
    return fail('INTERNAL', 'Gagal membuat koneksi Supabase.');
  }
}

/** POST /api/auth/register — publik. */
export async function register(request: Request): Promise<NextResponse> {
  const body = await readJson(request);
  if (body === null) {
    return resultToResponse(fail('VALIDATION_ERROR', 'Body harus berupa JSON.'));
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return resultToResponse(zodToResult(parsed.error));
  }

  const service = await buildAuthService();
  if (!service.ok) return resultToResponse(service);

  const result = await service.data.register(
    parsed.data.email,
    parsed.data.password,
    parsed.data.displayName,
  );

  return authResultToResponse(result);
}

/** POST /api/auth/login — publik. */
export async function login(request: Request): Promise<NextResponse> {
  const body = await readJson(request);
  if (body === null) {
    return resultToResponse(fail('VALIDATION_ERROR', 'Body harus berupa JSON.'));
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return resultToResponse(zodToResult(parsed.error));
  }

  const service = await buildAuthService();
  if (!service.ok) return resultToResponse(service);

  const result = await service.data.login(parsed.data.email, parsed.data.password);

  return authResultToResponse(result);
}

/** POST /api/auth/logout — tidak mewajibkan sesi dan selalu membalas sukses (idempoten) supaya pengguna yang sesinya habis tetap bisa membersihkan cookie. */
export async function logout(): Promise<NextResponse> {
  const service = await buildAuthService();
  if (!service.ok) return resultToResponse(service);

  const result = await service.data.logout();
  return resultToResponse(result);
}

/** Map User menjadi payload respons (dengan preferensi tema). */
function authResultToResponse(result: Result<User>): NextResponse {
  return resultToResponse(
    result.ok ? { ok: true, data: userToResponse(result.data) } : result,
  );
}
