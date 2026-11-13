/**
 * Interface BoardRepository (PRD Bagian 8.1, Class 5).
 * Kontrak untuk akses data board. Galat dilempar sebagai RepositoryError.
 */

import type { Repository } from '@/repositories/interfaces/Repository';
import type { Board } from '@/domain/entities/Board';

/** Input untuk pembuatan board baru. */
export interface BoardCreateInput {
  workspaceId: string;
  createdBy: string;
  name: string;
  description: string | null;
}

export interface BoardRepository extends Repository<Board> {
  /** Daftar board milik satu workspace. */
  listByWorkspace(workspaceId: string): Promise<Board[]>;

  /** Buat board baru (trigger DB otomatis menambah 3 kolom default). */
  create(data: BoardCreateInput): Promise<Board>;

  /** Simpan pembaruan board (nama dan deskripsi). */
  update(board: Board): Promise<Board>;

  /** Hapus board by id; false jika 0 baris terhapus (RLS menolak). */
  delete(id: string): Promise<boolean>;
}
