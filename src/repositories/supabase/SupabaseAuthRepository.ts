/**
 * SupabaseAuthRepository (M1, disetujui pemilik proyek).
 * Satu-satunya tempat panggilan auth Supabase dari kode aplikasi.
 * Catatan perilaku terverifikasi dari TSDoc @supabase/auth-js:
 * - Confirm email mati -> signUp sukses mengembalikan user DAN sesi (cookie).
 * - signUp email terdaftar -> error "User already registered"
 *   (kode Auth API: user_already_exists / email_exists).
 * - signIn kredensial salah -> kode invalid_credentials.
 * Generic SupabaseBaseRepository = data yang dikelola (AuthCallResult),
 * bukan entitas domain; T hanya phantom dan tidak dipakai saat runtime.
 */

import { SupabaseBaseRepository } from '@/repositories/supabase/SupabaseBaseRepository';
import type { AuthRepository, AuthCallResult } from '@/repositories/interfaces/AuthRepository';
import type { SupabaseClient } from '@supabase/supabase-js';

export class SupabaseAuthRepository
  extends SupabaseBaseRepository<AuthCallResult>
  implements AuthRepository
{
  constructor(supabase: SupabaseClient) {
    super(supabase);
  }

  async signUp(email: string, password: string, displayName: string): Promise<AuthCallResult> {
    const { data, error } = await this.supabase.auth.signUp({
      email,
      password,
      // Trigger handle_new_user membaca raw_user_meta_data->>'display_name'.
      options: { data: { display_name: displayName } },
    });

    if (error) {
      // Kode duplikat dari daftar ErrorCode resmi + pesan terdokumentasi
      // "User already registered" (Confirm email mati). Tidak menebak lain.
      const code = (error as { code?: string }).code ?? '';
      const duplicate =
        code === 'user_already_exists' ||
        code === 'email_exists' ||
        /already registered/i.test(error.message);
      console.error('[repo/auth] gagal pada tahap: signUp, kode:', code || '(kosong)');
      if (duplicate) return { ok: false, code: 'user_already_exists' };
      return { ok: false, code: 'sign_up_failed' };
    }

    const userId = data.user?.id;
    if (!userId) {
      console.error('[repo/auth] gagal pada tahap: signUp (user id kosong)');
      return { ok: false, code: 'sign_up_failed' };
    }
    return { ok: true, userId };
  }

  async signIn(email: string, password: string): Promise<AuthCallResult> {
    const { data, error } = await this.supabase.auth.signInWithPassword({ email, password });

    if (error) {
      const code = (error as { code?: string }).code ?? '';
      console.error('[repo/auth] gagal pada tahap: signIn, kode:', code || '(kosong)');
      // invalid_credentials sudah generik; kode lain dipetakan sama agar
      // tidak membocorkan mana yang salah (email atau password).
      return { ok: false, code: 'invalid_credentials' };
    }

    const userId = data.user?.id;
    if (!userId) {
      console.error('[repo/auth] gagal pada tahap: signIn (user id kosong)');
      return { ok: false, code: 'invalid_credentials' };
    }
    return { ok: true, userId };
  }

  async signOut(): Promise<void> {
    const { error } = await this.supabase.auth.signOut();
    if (error) {
      console.error('[repo/auth] gagal pada tahap: signOut, kode:', error.code ?? '(kosong)');
    }
  }
}
