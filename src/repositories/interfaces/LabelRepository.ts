/**
 * Interface LabelRepository (PRD Bagian 8.1, Class 5).
 * Kontrak untuk akses data label workspace. Galat dilempar sebagai RepositoryError.
 */

import type { Repository } from '@/repositories/interfaces/Repository';
import type { Label } from '@/domain/entities/Label';

/** Input untuk pembuatan label baru. */
export interface LabelCreateInput {
  workspaceId: string;
  name: string;
  color: string | null;
}

export interface LabelRepository extends Repository<Label> {
  /** Daftar label satu workspace. */
  listByWorkspace(workspaceId: string): Promise<Label[]>;

  /** Buat label baru (nama unik per workspace; 23505 -> CONFLICT). */
  create(data: LabelCreateInput): Promise<Label>;

  /** Simpan pembaruan label (nama dan warna). */
  update(label: Label): Promise<Label>;

  /** Hapus label by id; false jika 0 baris terhapus (RLS menolak). */
  delete(id: string): Promise<boolean>;
}
