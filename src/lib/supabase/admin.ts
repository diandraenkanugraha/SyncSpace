/**
 * SupabaseAdminClient (PRD Bagian 8.1, Class 5, Singleton).
 * HANYA untuk mencari pengguna berdasarkan email via SUPABASE_SERVICE_ROLE_KEY.
 * JANGAN dipakai untuk melewati RLS pada data aplikasi.
 * Hanya di server (variabel tanpa NEXT_PUBLIC; jangan diimpor dari komponen klien).
 */

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

class SupabaseAdminClient {
  private static instance: SupabaseAdminClient;
  private readonly _client: SupabaseClient;

  private constructor() {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url || !serviceRoleKey) {
      throw new Error('SUPABASE_SERVICE_ROLE_KEY dan NEXT_PUBLIC_SUPABASE_URL wajib diset di server.');
    }

    this._client = createClient(url, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  /** Singleton getter. */
  static getInstance(): SupabaseAdminClient {
    if (!SupabaseAdminClient.instance) {
      SupabaseAdminClient.instance = new SupabaseAdminClient();
    }
    return SupabaseAdminClient.instance;
  }

  /** Client Supabase admin (service role). */
  get client(): SupabaseClient {
    return this._client;
  }
}

export { SupabaseAdminClient };