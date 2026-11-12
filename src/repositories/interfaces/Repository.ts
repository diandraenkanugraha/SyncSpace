/**
 * Interface Repository<T> (PRD Bagian 8.1, Class 5).
 * Dibuat seminimal mungkin untuk M1: hanya yang benar-benar dipakai.
 */

export interface Repository<T> {
  /** Ambil satu entitas berdasarkan id; null jika tidak ada. */
  findById(id: string): Promise<T | null>;
}
