/**
 * updateSession untuk Next.js 16 Proxy (M1, disetujui pemilik proyek).
 * Mengikuti pola resmi @supabase/ssr (dok. creating-a-client, framework=nextjs):
 * 1. createServerClient membaca cookie request.
 * 2. getClaims() memverifikasi token; TIDAK ada kode lain di antara
 *    createServerClient dan getClaims().
 * 3. Saat getClaims() menyegarkan token, setAll() meneruskan cookie baru ke
 *    (a) request.cookies.set agar Server Component berikutnya tidak
 *    menyegarkan token yang sama, (b) supabaseResponse.cookies agar token
 *    baru sampai ke browser, dan (c) menyalin header cache
 *    Cache-Control/Expires/Pragma dari argumen headers.
 * 4. Kembalikan supabaseResponse TERAKHIR; saat redirect, salin cookies dan
 *    header cache dari supabaseResponse tersebut.
 * Perilaku Supabase: getClaims() refresh saat token hampir expired — inilah
 * yang menjaga sesi tetap hidup di request berikutnya.
 */

import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

/** Halaman terproteksi: tanpa sesi -> redirect /login. API tidak di sini. */
const PROTECTED_PREFIXES = [
  '/dashboard',
  '/workspaces',
  '/boards',
  '/documents',
  '/notifications',
  '/settings',
];

export async function updateSession(request: NextRequest): Promise<NextResponse> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    console.error('[proxy/supabase] gagal pada tahap: env tidak lengkap');
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      // Terverifikasi dari dok resmi + tipe SetAllCookies: setAll menerima
      // argumen kedua berupa objek header cache (Cache-Control, Expires,
      // Pragma) yang wajib diteruskan ke response agar CDN tidak menyimpan
      // sesi pengguna lain.
      setAll(cookiesToSet, headers) {
        // 1) Token baru diteruskan ke request agar Server Component tidak
        //    menyegarkan token yang sama.
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        // 2) Response baru agar memakai cookie request terbaru.
        supabaseResponse = NextResponse.next({ request });
        // 3) Token baru diteruskan ke browser.
        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options);
        });
        // 4) Header cache (Cache-Control, Expires, Pragma) agar CDN tidak
        //    menyimpan sesi pengguna lain.
        Object.entries(headers).forEach(([key, value]) => {
          if (typeof value === 'string') supabaseResponse.headers.set(key, value);
        });
      },
    },
  });

  // PENTING: tidak ada kode apa pun antara createServerClient dan getClaims().
  const { data, error } = await supabase.auth.getClaims();

  if (error) {
    console.error(
      '[proxy/supabase] gagal pada tahap: getClaims, kode:',
      (error as { code?: string }).code ?? '(kosong)',
    );
  }

  const hasSession = Boolean(data?.claims?.sub);

  const pathname = request.nextUrl.pathname;
  const isProtectedPage = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  // Hanya halaman terproteksi yang di-redirect. /, /login, /register, /api/**
  // tidak pernah di-redirect; endpoint API membaca sesi sendiri (401).
  if (isProtectedPage && !hasSession) {
    const loginUrl = new URL('/login', request.nextUrl);
    loginUrl.searchParams.set('next', pathname);
    const redirect = NextResponse.redirect(loginUrl);
    // Salin cookies hasil refresh agar tidak hilang saat redirect.
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirect.cookies.set(cookie);
    });
    for (const header of ['cache-control', 'expires', 'pragma']) {
      const value = supabaseResponse.headers.get(header);
      if (value) redirect.headers.set(header, value);
    }
    return redirect;
  }

  return supabaseResponse;
}
