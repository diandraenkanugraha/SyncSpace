/**
 * Helper Controller (M1, disetujui pemilik proyek).
 * Mengubah Result<T> menjadi NextResponse sesuai PRD Bagian 8.2/9:
 * sukses { ok: true, data }, gagal { ok: false, error } dengan status dari
 * errorCodeToStatus() (400/401/403/404/409/500). Tidak pernah status 200 untuk
 * Result gagal.
 */

import { NextResponse } from 'next/server';
import { errorCodeToStatus, type Result } from '@/lib/result';
import type { ZodError } from 'zod';
import type { User } from '@/domain/entities/User';

/** Bentuk JSON respons auth/profil. */
export interface UserResponseData {
  user: {
    id: string;
    email: string;
    displayName: string;
    avatarUrl: string | null;
  };
  themePreference: string;
}

/** Map entitas User menjadi payload JSON respons. */
export function userToResponse(user: User): UserResponseData {
  return {
    user: {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl,
    },
    themePreference: user.themePreference,
  };
}

/** Ubah Result apa pun menjadi NextResponse dengan status yang benar. */
export function resultToResponse<T>(result: Result<T>): NextResponse {
  const headers = { 'Cache-Control': 'no-store' };
  if (result.ok) {
    return NextResponse.json({ ok: true, data: result.data }, { status: 200, headers });
  }
  return NextResponse.json(
    { ok: false, error: result.error },
    { status: errorCodeToStatus(result.error.code), headers },
  );
}

/** Ubah ZodError menjadi Result gagal dengan pesan Indonesia (validasi pertama). */
export function zodToResult(error: ZodError): Result<never> {
  const first = error.issues[0];
  return {
    ok: false,
    error: {
      code: 'VALIDATION_ERROR',
      message: first?.message ?? 'Data yang dikirim tidak valid.',
    },
  };
}

/** Parse body JSON; null jika bukan JSON valid (dipakai Controller). */
export async function readJson(request: Request): Promise<unknown | null> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}
