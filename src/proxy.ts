/**
 * Proxy Next.js 16 (pengganti middleware). Dibuat tipis; logika sesi ada di
 * src/lib/supabase/proxy.ts (updateSession).
 * Dilarang export const runtime: Proxy memakai Node.js dan opsi runtime
 * menimbulkan error (dok API reference proxy.md, bagian Runtime).
 *
 * Matcher mengecualikan HANYA aset statis: _next/static, _next/image,
 * favicon.ico, dan berkas gambar. /api/** tetap diproses supaya token
 * ikut tersegar; API tidak pernah di-redirect (Controller yang membalas 401).
 */

import type { NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/proxy';

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon\\.ico|.*\\.(?:png|jpg|jpeg|gif|webp|svg|avif|ico)$).*)',
  ],
};
