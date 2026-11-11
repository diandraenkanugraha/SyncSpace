/**
 * Supabase Server Client untuk Next.js App Router (Server Components, Route Handlers, Server Actions).
 * PRD: Klien dibuat baru di setiap request, pakai cookies() async.
 * Catatan: NEXT_PUBLIC_SUPABASE_ANON_KEY berisi kunci publishable (bukan secret).
 */

import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

/** Buat client Supabase untuk server (Server Component / Route Handler).
 * Harus dipanggil di dalam fungsi async karena cookies() async di Next.js 15+.
 * Jika env hilang, lempar error jelas tanpa menampilkan nilai.
 */
export async function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url) {
    throw new Error('Environment variable NEXT_PUBLIC_SUPABASE_URL tidak disetel.');
  }
  if (!anonKey) {
    throw new Error('Environment variable NEXT_PUBLIC_SUPABASE_ANON_KEY tidak disetel.');
  }

  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet, _headers) {
        // Server Component tidak bisa set cookies; proxy (M1) yang menulis.
        // Bungkus try/catch supaya tidak gagal di Server Component.
        // _headers berisi cache headers (Cache-Control, Expires, Pragma) yang diabaikan di Server Component.
        void _headers;
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Diabaikan: setAll dipanggil dari Server Component, cookies tidak bisa ditulis.
          // Proxy akan menangani penulisan cookies saat refresh token.
        }
      },
    },
  });
}