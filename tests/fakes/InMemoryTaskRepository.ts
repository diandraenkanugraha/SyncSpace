/**
 * Fake in-memory TaskRepository untuk unit test Service (tanpa database).
 * Implementasi TaskRepository interface — bukti polimorfisme.
 * Mencatat urutan panggilan clearAssignee/removeTaskLabels untuk pengujian
 * urutan mutasi (utang M2).
 */

import type {
  TaskRepository,
  TaskCreateInput,
  TaskWithLabels,
} from '@/repositories/interfaces/TaskRepository';
import { TaskCard } from '@/domain/entities/TaskCard';
import { RepositoryError } from '@/repositories/RepositoryError';

export class InMemoryTaskRepository implements TaskRepository {
  /** Task: id -> TaskCard entity. */
  readonly tasks = new Map<string, TaskCard>();
  /** Relasi task-label: taskId -> Set<labelId>. */
  readonly taskLabels = new Map<string, Set<string>>();

  /** Riwayat nama method yang dipanggil (untuk uji urutan). */
  readonly callLog: string[] = [];

  failFind = false;
  failCreate = false;
  failUpdate = false;
  failDelete = false;
  failClearAssignee = false;
  failUpdatePositions = false;

  async findById(id: string): Promise<TaskCard | null> {
    if (this.failFind) throw new RepositoryError('Gagal mencari task.');
    return this.tasks.get(id) ?? null;
  }

  async create(data: TaskCreateInput): Promise<TaskCard> {
    this.callLog.push('create');
    if (this.failCreate) throw new RepositoryError('Gagal membuat task.');
    const id = `task-${this.tasks.size + 1}`;
    const now = new Date().toISOString();
    const task = new TaskCard(
      id,
      data.columnId,
      data.assigneeId,
      data.createdBy,
      data.title,
      data.description,
      data.priority,
      data.dueDate,
      data.position,
      now,
      now,
    );
    this.tasks.set(id, task);
    return task;
  }

  async update(task: TaskCard): Promise<TaskCard> {
    if (this.failUpdate) throw new RepositoryError('Gagal memperbarui task.');
    if (!this.tasks.has(task.id)) throw new RepositoryError('Task tidak ditemukan.');
    this.tasks.set(task.id, task);
    return task;
  }

  async delete(id: string): Promise<boolean> {
    if (this.failDelete) throw new RepositoryError('Gagal menghapus task.');
    return this.tasks.delete(id);
  }

  async listByColumnIds(columnIds: string[]): Promise<TaskWithLabels[]> {
    const set = new Set(columnIds);
    const result: TaskWithLabels[] = [];
    for (const task of this.tasks.values()) {
      if (!set.has(task.columnId)) continue;
      result.push({ task, labelIds: Array.from(this.taskLabels.get(task.id) ?? []) });
    }
    result.sort((a, b) => a.task.position - b.task.position);
    return result;
  }

  async countByColumn(columnId: string): Promise<number> {
    let count = 0;
    for (const task of this.tasks.values()) {
      if (task.columnId === columnId) count += 1;
    }
    return count;
  }

  async listLabelIds(taskId: string): Promise<string[]> {
    return Array.from(this.taskLabels.get(taskId) ?? []);
  }

  async addTaskLabels(taskId: string, labelIds: string[]): Promise<void> {
    this.callLog.push('addTaskLabels');
    const set = this.taskLabels.get(taskId) ?? new Set<string>();
    for (const id of labelIds) set.add(id);
    this.taskLabels.set(taskId, set);
  }

  async removeTaskLabels(taskId: string, labelIds: string[]): Promise<void> {
    this.callLog.push('removeTaskLabels');
    const set = this.taskLabels.get(taskId);
    if (!set) return;
    for (const id of labelIds) set.delete(id);
  }

  async clearAssigneeInWorkspace(workspaceId: string, userId: string): Promise<void> {
    this.callLog.push('clearAssigneeInWorkspace');
    if (this.failClearAssignee) throw new RepositoryError('Gagal mengosongkan assignee task.');
    // Fake tidak tahu mapping task->workspace (task hanya punya columnId);
    // pemanggil Service menyuntikkan id task milik anggota via helper seed.
    for (const task of this.tasks.values()) {
      if (task.assigneeId === userId) task.assignTo(null);
    }
    void workspaceId;
  }

  async updatePositions(updates: Array<{ id: string; position: number }>): Promise<void> {
    this.callLog.push('updatePositions');
    if (this.failUpdatePositions) throw new RepositoryError('Gagal memperbarui posisi task.');
    for (const { id, position } of updates) {
      const task = this.tasks.get(id);
      if (task) {
        // Gunakan method entitas untuk validasi
        task.setColumnAndPosition(task.columnId, position);
      }
    }
  }

  /** Helper test: seed task langsung. */
  seed(task: TaskCard): TaskCard {
    this.tasks.set(task.id, task);
    return task;
  }

  /** Helper test: seed relasi label-task langsung. */
  seedLabels(taskId: string, labelIds: string[]): void {
    this.taskLabels.set(taskId, new Set(labelIds));
  }
}
