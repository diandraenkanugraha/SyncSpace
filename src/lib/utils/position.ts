/**
 * Logika posisi (PRD Bagian 6): tipe numeric.
 * Item baru diletakkan di akhir: maksimum posisi + step.
 * Menyisipkan di antara A dan B (drag M4) memakai (A+B)/2.
 */

const STEP = 1000;

/** Posisi untuk item baru di akhir daftar; 1000 jika daftar kosong. */
export function positionAtEnd(positions: number[]): number {
  if (positions.length === 0) return STEP;
  return Math.max(...positions) + STEP;
}
