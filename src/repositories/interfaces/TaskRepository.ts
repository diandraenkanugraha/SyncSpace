/**
 * Interface TaskRepository (PRD Bagian 8.1, Class 5).
 * Kontrak untuk akses data task dan relasi task_labels.
 * Galat dilempar sebagai RepositoryError.
 */

import type { Repository } from '@/repositories/interfaces/Repository';
import type { TaskCard } from '@/domain/entities/TaskCard';
import type { Priority } from '@/domain/enums/Priority';

/** Task beserta id label yang terpasang. */
export interface TaskWithLabels {
  task: TaskCard;
  labelIds: string[];
}

/** Input untuk pembuatan task baru (posisi dihitung Service via positionAtEnd). */
export interface TaskCreateInput {
  columnId: string;
  assigneeId: string | null;
  createdBy: string;
  title: string;
  description: string | null;
  priority: Priority;
  dueDate: string | null;
  position: number;
}

export interface TaskRepository extends Repository<TaskCard> {
  /** Buat task baru. */
  create(data: TaskCreateInput): Promise<TaskCard>;

  /** Simpan seluruh perubahan task (judul, deskripsi, prioritas, deadline, assignee, kolom, posisi). */
  update(task: TaskCard): Promise<TaskCard>;

  /** Hapus task by id; false jika 0 baris terhapus (RLS menolak). */
  delete(id: string): Promise<boolean>;

  /** Daftar task dari beberapa kolom sekaligus, beserta labelnya. */
  listByColumnIds(columnIds: string[]): Promise<TaskWithLabels[]>;

  /** Jumlah task di satu kolom (untuk larangan hapus kolom berisi task). */
  countByColumn(columnId: string): Promise<number>;

  /**
   * Perbarui posisi banyak task sekaligus (untuk renumber M4).
   * Satu update per task; gagal -> RepositoryError.
   */
  updatePositions(updates: Array<{ id: string; position: number }>): Promise<void>;

  // --- Relasi task_labels ---
  /** Id label yang terpasang pada task. */
  listLabelIds(taskId: string): Promise<string[]>;

  /** Pasang label ke task (insert task_labels). */
  addTaskLabels(taskId: string, labelIds: string[]): Promise<void>;

  /** Lepas label dari task (delete task_labels). */
  removeTaskLabels(taskId: string, labelIds: string[]): Promise<void>;

  /**
   * Kosongkan assignee semua task milik seorang anggota di workspace tertentu
   * (utang M2/PRD 16.2): dipanggil SEBELUM baris workspace_members dihapus.
   */
  clearAssigneeInWorkspace(workspaceId: string, userId: string): Promise<void>;
}
