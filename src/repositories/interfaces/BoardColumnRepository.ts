/**
 * Interface BoardColumnRepository (PRD Bagian 8.1, Class 5).
 * Kontrak untuk akses data kolom board. Galat dilempar sebagai RepositoryError.
 */

import type { Repository } from '@/repositories/interfaces/Repository';
import type { BoardColumn } from '@/domain/entities/BoardColumn';

/** Input untuk pembuatan kolom baru. */
export interface BoardColumnCreateInput {
  boardId: string;
  name: string;
  position: number;
  isDone: boolean;
}

export interface BoardColumnRepository extends Repository<BoardColumn> {
  /** Daftar kolom satu board (diurutkan position naik). */
  listByBoard(boardId: string): Promise<BoardColumn[]>;

  /** Buat kolom baru. */
  create(data: BoardColumnCreateInput): Promise<BoardColumn>;

  /** Simpan pembaruan kolom (nama dan is_done). */
  update(column: BoardColumn): Promise<BoardColumn>;

  /** Hapus kolom by id; false jika 0 baris terhapus (RLS menolak). */
  delete(id: string): Promise<boolean>;
}
