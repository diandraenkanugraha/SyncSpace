/**
 * Util waktu relatif berbahasa Indonesia (M5).
 * Fungsi murni; `now` selalu parameter. Perhitungan hari memakai WIB (+07:00).
 */

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

/** Nomor hari WIB untuk menentukan "kemarin" lintas zona waktu. */
function wibDayNumber(ms: number): number {
  const shifted = new Date(ms + WIB_OFFSET_MS);
  return Math.floor(Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate()) / DAY_MS);
}

/** Format tanggal WIB: "20 Nov 2026". */
function formatDate(ms: number): string {
  const shifted = new Date(ms + WIB_OFFSET_MS);
  return `${shifted.getUTCDate()} ${MONTHS_SHORT[shifted.getUTCMonth()]} ${shifted.getUTCFullYear()}`;
}

/**
 * Waktu relatif: "baru saja", "5 menit lalu", "2 jam lalu", "kemarin",
 * lalu tanggal ("20 Nov 2026").
 */
export function formatRelativeTime(iso: string, now: Date): string {
  const targetMs = Date.parse(iso);
  if (Number.isNaN(targetMs)) throw new Error('Tanggal tidak valid.');

  const diffMs = now.getTime() - targetMs;
  if (diffMs < MINUTE_MS) return 'baru saja';
  if (diffMs < HOUR_MS) return `${Math.floor(diffMs / MINUTE_MS)} menit lalu`;
  if (diffMs < DAY_MS) return `${Math.floor(diffMs / HOUR_MS)} jam lalu`;
  if (wibDayNumber(now.getTime()) - wibDayNumber(targetMs) === 1) return 'kemarin';

  return formatDate(targetMs);
}
