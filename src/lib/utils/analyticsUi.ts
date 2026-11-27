/**
 * Fungsi murni tampilan analytics (M6 Fase C, US-G2).
 * Dipakai komponen analytics untuk pesan galat, label aksesibilitas,
 * format angka, dan label sumbu grafik. Tanpa impor server.
 */

/** Pesan galat tetap bahasa Indonesia; pesan mentah server tidak dipakai. */
export function analyticsErrorMessage(status: number): string {
  if (status === 401) return 'Sesi Anda berakhir. Silakan login ulang.';
  if (status === 404) return 'Workspace tidak ditemukan.';
  return 'Terjadi kesalahan. Silakan coba lagi.';
}

/** Label aria bilah progres, mis. "Persentase selesai: 33%". */
export function progressAriaLabel(label: string, percent: number): string {
  return `${label}: ${percent}%`;
}

/** Angka gaya Indonesia (pemisah ribuan titik). */
export function formatAnalyticsCount(value: number): string {
  return new Intl.NumberFormat('id-ID').format(value);
}

/** Label sumbu grafik dipotong agar tidak meluber di layar sempit. */
export function chartAxisLabel(name: string, maxLength = 10): string {
  const trimmed = name.trim();
  if (trimmed.length <= maxLength) return trimmed;
  return `${trimmed.slice(0, Math.max(1, maxLength - 1))}…`;
}
