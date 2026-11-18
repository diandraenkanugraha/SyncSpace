/**
 * Interface CommentRepository (M5, US-E1).
 * Kontrak akses data komentar task. Galat dilempar sebagai RepositoryError.
 */

import type { Repository } from '@/repositories/interfaces/Repository';
import type { Comment } from '@/domain/entities/Comment';

export interface CommentCreateInput {
  taskId: string;
  authorId: string;
  content: string;
}

export interface CommentRepository extends Repository<Comment> {
  /** Komentar satu task, urut lama -> baru. */
  listByTask(taskId: string): Promise<Comment[]>;

  /** Simpan komentar baru. */
  create(data: CommentCreateInput): Promise<Comment>;

  /** Simpan perubahan isi komentar. */
  update(comment: Comment): Promise<Comment>;

  /** Hapus komentar; false jika 0 baris terhapus (RLS menolak). */
  delete(id: string): Promise<boolean>;
}
