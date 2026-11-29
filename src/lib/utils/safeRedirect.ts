/**
 * Validasi parameter ?next= untuk mencegah open redirect (M1).
 * Hanya path relatif dalam aplikasi yang diterima; selain itu fallback.
 */

/** Path bawaan saat parameter next tidak valid. */
const DEFAULT_PATH = '/dashboard';

/**
 * Terima hanya jika diawali "/" DAN tidak diawali "//" DAN tidak mengandung
 * backslash atau karakter kontrol; selain itu kembalikan "/dashboard".
 */
export function safeNextPath(next: string | null | undefined): string {
  if (!next) return DEFAULT_PATH;
  if (!next.startsWith('/')) return DEFAULT_PATH;
  if (next.startsWith('//')) return DEFAULT_PATH;
  if (next.includes('\\')) return DEFAULT_PATH;
  // Browser membuang tab/newline pada URL, sehingga "/\t/host" bisa jadi "//host".
  if (/[\u0000-\u001F\u007F]/.test(next)) return DEFAULT_PATH;
  return next;
}
