/**
 * Logika posisi (PRD Bagian 6): tipe numeric.
 * Item baru diletakkan di akhir: maksimum posisi + step.
 * Menyisipkan di antara A dan B (drag M4) memakai (A+B)/2.
 */

const POSITION_STEP = 1000;
const MIN_POSITION_GAP = 0.001;

/** Posisi untuk item baru di akhir daftar; 1000 jika daftar kosong. */
export function positionAtEnd(positions: number[]): number {
  if (positions.length === 0) return POSITION_STEP;
  return Math.max(...positions) + POSITION_STEP;
}

/**
 * Hitung posisi sisipan untuk index di kolom tujuan.
 * @param others - posisi task lain di kolom tujuan, urut naik (tanpa task yang dipindah)
 * @param index - indeks tujuan 0..others.length (dijepit otomatis)
 * @returns { position, renumber } — renumber=true bila celah < MIN_POSITION_GAP
 */
export function computePlacement(
  others: number[],
  index: number
): { position: number; renumber: boolean } {
  const clampedIndex = Math.max(0, Math.min(index, others.length));

  // Kolom kosong
  if (others.length === 0) {
    return { position: POSITION_STEP, renumber: false };
  }

  // Index 0: di atas elemen pertama
  if (clampedIndex === 0) {
    const b = others[0];
    const position = b / 2;
    const renumber = b < MIN_POSITION_GAP;
    return { position, renumber };
  }

  // Index di ujung: di bawah elemen terakhir
  if (clampedIndex === others.length) {
    const a = others[others.length - 1];
    const position = a + POSITION_STEP;
    return { position, renumber: false };
  }

  // Di tengah: antara a dan b
  const a = others[clampedIndex - 1];
  const b = others[clampedIndex];
  const position = (a + b) / 2;
  // Floating-point safe: epsilon ~1e-10 cukup untuk posisi ~ribuan
  const EPS = 1e-10;
  const gap = b - a;
  const renumber = gap < MIN_POSITION_GAP - EPS;
  return { position, renumber };
}

/**
 * Bangun ulang posisi seluruh kolom: 1000, 2000, 3000...
 * @param ids - id task dalam urutan final (sudah termasuk task yang dipindah)
 * @returns array { id, position } tidak memutasi input
 */
export function renumberPositions(ids: string[]): Array<{ id: string; position: number }> {
  return ids.map((id, i) => ({ id, position: POSITION_STEP * (i + 1) }));
}