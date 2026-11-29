/**
 * Util deadline WIB (PRD Bagian 5 US-F1, FR-17). Fungsi murni; `now` selalu parameter.
 * Semua perhitungan tanggal memakai waktu Indonesia Barat (+07:00).
 */

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^\d{2}:\d{2}$/;

/** Wall-clock WIB (tahun, bulan 1-12, hari, jam, menit) dari ISO string mana pun. */
function toWibWallClock(iso: string): { year: number; month: number; day: number; hour: number; minute: number } {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) throw new Error('Tanggal tidak valid.');
  const shifted = new Date(ms + WIB_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
  };
}

/** Nomor seri hari WIB (jumlah hari sejak epoch WIB) untuk hitung selisih tanggal. */
function wibDayNumber(iso: string): number {
  const w = toWibWallClock(iso);
  // Trik: anggap sebagai UTC lalu pakai Date.UTC untuk nomor hari yang pasti.
  return Date.UTC(w.year, w.month - 1, w.day) / (24 * 60 * 60 * 1000);
}

/**
 * Gabungkan tanggal (YYYY-MM-DD) dan jam (HH:mm, default 23:59) menjadi
 * ISO string dengan offset +07:00.
 */
export function toWibIso(dateStr: string, timeStr = '23:59'): string {
  const date = dateStr.trim();
  const time = timeStr.trim();
  if (!DATE_PATTERN.test(date)) throw new Error('Tanggal harus format YYYY-MM-DD.');
  if (!TIME_PATTERN.test(time)) throw new Error('Jam harus format HH:mm.');
  const hour = Number(time.slice(0, 2));
  const minute = Number(time.slice(3, 5));
  if (hour > 23 || minute > 59) throw new Error('Jam tidak valid.');
  // dateStr + timeStr adalah wall-clock WIB, jadi cukup ditempel offset +07:00.
  return `${date}T${time}:00+07:00`;
}

/** Pecah ISO string menjadi tanggal dan jam wall-clock WIB. */
export function splitWib(iso: string): { date: string; time: string } {
  const w = toWibWallClock(iso);
  const mm = String(w.month).padStart(2, '0');
  const dd = String(w.day).padStart(2, '0');
  const hh = String(w.hour).padStart(2, '0');
  const mi = String(w.minute).padStart(2, '0');
  return { date: `${w.year}-${mm}-${dd}`, time: `${hh}:${mi}` };
}

/** Waktu absolut WIB untuk laporan: "YYYY-MM-DD HH:mm WIB". */
export function wibDateTime(iso: string): string {
  const { date, time } = splitWib(iso);
  return `${date} ${time} WIB`;
}

/**
 * Format deadline untuk kartu task (PRD FR-17):
 * "Hari ini, 23.59" / "Besok, 23.59" / "20 Nov 2026, 23.59".
 * Tanggal lampau tetap ditampilkan tanggal + jam.
 */
export function formatDeadline(iso: string, now: Date): string {
  const target = toWibWallClock(iso);
  const diffDays = wibDayNumber(iso) - wibDayNumber(now.toISOString());
  const time = `${String(target.hour).padStart(2, '0')}.${String(target.minute).padStart(2, '0')}`;

  let datePart: string;
  if (diffDays === 0) {
    datePart = 'Hari ini';
  } else if (diffDays === 1) {
    datePart = 'Besok';
  } else {
    datePart = `${target.day} ${MONTHS_SHORT[target.month - 1]} ${target.year}`;
  }
  return `${datePart}, ${time}`;
}

/** Batas "Segera" pada indikator deadline (PRD US-F1: 48 jam). */
export const SOON_THRESHOLD_HOURS = 48;

/**
 * Status indikator deadline (PRD US-F1):
 * overdue = deadline lewat dan belum selesai; soon = dalam 48 jam ke depan
 * dan belum selesai; selesai atau tanpa deadline = none.
 */
export function getDeadlineStatus(
  dueDate: string | null,
  now: Date,
  isDone: boolean,
): 'overdue' | 'soon' | 'none' {
  if (dueDate === null || isDone) return 'none';

  const diffMs = Date.parse(dueDate) - now.getTime();
  if (diffMs < 0) return 'overdue';
  if (diffMs <= SOON_THRESHOLD_HOURS * 60 * 60 * 1000) return 'soon';
  return 'none';
}
