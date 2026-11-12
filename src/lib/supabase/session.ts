/**
 * Helper pembaca sesi untuk Controller (M1, disetujui pemilik proyek).
 * Satu fungsi: baca claims via supabase.auth.getClaims() (bukan getSession).
 * Pengecualian lapisan: file ini boleh memanggil Supabase di luar Repository
 * karena hanya memverifikasi identitas, bukan data aplikasi.
 */

import { createClient } from '@/lib/supabase/server';
import type { JwtPayload } from '@supabase/auth-js';

/** Claims minimum yang dibutuhkan Controller. */
export interface SessionInfo {
  userId: string;
  email: string;
}

/** Baca sesi dari cookie request; null jika tidak login atau claims tidak valid. */
export async function getSession(): Promise<SessionInfo | null> {
  let supabase;
  try {
    supabase = await createClient();
  } catch {
    console.error('[session] gagal pada tahap: createClient');
    return null;
  }

  const { data, error } = await supabase.auth.getClaims();

  if (error) {
    console.error(
      '[session] gagal pada tahap: getClaims, kode:',
      (error as { code?: string }).code ?? '(kosong)',
    );
    return null;
  }

  // Bentuk return terverifikasi dari TSDoc: data.claims adalah JwtPayload;
  // id pengguna ada di claim "sub", email di "email".
  const claims: JwtPayload | undefined = data?.claims;
  const userId = claims?.sub;
  const email = claims?.email;

  if (!userId || typeof userId !== 'string') return null;
  if (typeof email !== 'string' || !email) return null;

  return { userId, email };
}
