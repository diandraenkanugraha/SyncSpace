/**
 * Health check infrastruktur Supabase.
 * Pengecualian: file ini boleh memanggil Supabase di luar Repository karena
 * ini pemeriksaan infrastruktur, bukan data aplikasi.
 * PRD: Query ringan profiles head count, ukur latensi, kembalikan Result.
 */

import { createClient } from '@/lib/supabase/server';
import { ok, fail, type Result } from '@/lib/result';

export interface SupabaseHealthData {
  connected: boolean;
  latencyMs: number;
  checkedAt: string;
}

/** Cek koneksi Supabase dengan query ringan. */
export async function checkSupabaseConnection(): Promise<Result<SupabaseHealthData>> {
  const start = Date.now();
  let supabase;

  try {
    supabase = await createClient();
  } catch {
    // Hanya tahap yang gagal; jangan log nilai env atau pesan mentah.
    console.error('[health] gagal pada tahap: createClient');
    return fail('INTERNAL', 'Gagal membuat koneksi Supabase.');
  }

  try {
    const { error } = await supabase
      .from('profiles')
      .select('id', { count: 'exact', head: true });

    const latencyMs = Date.now() - start;

    if (error) {
      // Hanya kode error dan tahap; tidak pernah pesan mentah Supabase.
      console.error('[health] gagal pada tahap: query profiles, kode:', error.code);
      return fail('INTERNAL', 'Gagal memeriksa koneksi Supabase.');
    }

    // Tanpa sesi login RLS menyaring semua baris, jadi count = 0 tanpa error itu normal:
    // URL & key valid, Data API aktif, tabel ada, hak akses tabel terbentuk.
    return ok({
      connected: true,
      latencyMs,
      checkedAt: new Date().toISOString(),
    });
  } catch {
    console.error('[health] gagal pada tahap: query profiles (exception)');
    return fail('INTERNAL', 'Gagal memeriksa koneksi Supabase.');
  }
}