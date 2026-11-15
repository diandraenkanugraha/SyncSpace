/**
 * SupabaseTaskRepository (PRD Bagian 8.1, Class 5).
 * Extends SupabaseBaseRepository, implements TaskRepository.
 * Memakai klien milik pengguna (RLS berlaku).
 * Query datar: tidak meng-embed profiles (dua FK ambigu); nama assignee
 * dicari terpisah lewat WorkspaceRepository.listMembers.
 */

import { SupabaseBaseRepository } from '@/repositories/supabase/SupabaseBaseRepository';
import type {
  TaskRepository,
  TaskCreateInput,
  TaskWithLabels,
} from '@/repositories/interfaces/TaskRepository';
import { TaskCard, taskFromRecord, type TaskRecord } from '@/domain/entities/TaskCard';
import { RepositoryError } from '@/repositories/RepositoryError';
import type { SupabaseClient } from '@supabase/supabase-js';

const COLUMNS = 'id, column_id, assignee_id, created_by, title, description, priority, due_date, position, created_at, updated_at';

export class SupabaseTaskRepository extends SupabaseBaseRepository<TaskCard> implements TaskRepository {
  constructor(supabase: SupabaseClient) {
    super(supabase);
  }

  async findById(id: string): Promise<TaskCard | null> {
    const { data, error } = await this.supabase
      .from('tasks')
      .select(COLUMNS)
      .eq('id', id)
      .maybeSingle();

    if (error) {
      console.error('[repo/task] gagal findById:', error.code);
      throw new RepositoryError('Gagal mengambil detail task.', error.code);
    }
    if (!data) return null;

    const entity = taskFromRecord(data as TaskRecord);
    if (!entity) throw new RepositoryError('Data task korup di database.');
    return entity;
  }

  async create(data: TaskCreateInput): Promise<TaskCard> {
    const { data: row, error } = await this.supabase
      .from('tasks')
      .insert({
        column_id: data.columnId,
        assignee_id: data.assigneeId,
        created_by: data.createdBy,
        title: data.title,
        description: data.description,
        priority: data.priority,
        due_date: data.dueDate,
        position: data.position,
      })
      .select(COLUMNS)
      .single();

    if (error) {
      console.error('[repo/task] gagal create:', error.code);
      throw new RepositoryError('Gagal membuat task.', error.code);
    }

    const entity = taskFromRecord(row as TaskRecord);
    if (!entity) throw new RepositoryError('Gagal membuat entitas task dari baris baru.');
    return entity;
  }

  async update(task: TaskCard): Promise<TaskCard> {
    const { data: row, error } = await this.supabase
      .from('tasks')
      .update({
        column_id: task.columnId,
        assignee_id: task.assigneeId,
        title: task.title,
        description: task.description,
        priority: task.priority,
        due_date: task.dueDate,
        position: task.position,
      })
      .eq('id', task.id)
      .select(COLUMNS)
      .maybeSingle();

    if (error) {
      console.error('[repo/task] gagal update:', error.code);
      throw new RepositoryError('Gagal memperbarui task.', error.code);
    }
    if (!row) throw new RepositoryError('Task tidak ditemukan saat pembaruan.');

    const entity = taskFromRecord(row as TaskRecord);
    if (!entity) throw new RepositoryError('Data task hasil pembaruan tidak valid.');
    return entity;
  }

  async delete(id: string): Promise<boolean> {
    const { data, error } = await this.supabase
      .from('tasks')
      .delete()
      .eq('id', id)
      .select('id');

    if (error) {
      console.error('[repo/task] gagal delete:', error.code);
      throw new RepositoryError('Gagal menghapus task.', error.code);
    }

    return Boolean(data && data.length > 0);
  }

  async listByColumnIds(columnIds: string[]): Promise<TaskWithLabels[]> {
    if (columnIds.length === 0) return [];

    const { data, error } = await this.supabase
      .from('tasks')
      .select(`${COLUMNS}, task_labels(label_id)`)
      .in('column_id', columnIds)
      .order('position');

    if (error) {
      console.error('[repo/task] gagal listByColumnIds:', error.code);
      throw new RepositoryError('Gagal mengambil daftar task.', error.code);
    }

    const results: TaskWithLabels[] = [];
    for (const row of (data ?? []) as Array<TaskRecord & { task_labels?: Array<{ label_id: string }> }>) {
      const entity = taskFromRecord(row);
      if (!entity) continue;
      const labelIds = (row.task_labels ?? []).map((tl) => tl.label_id);
      results.push({ task: entity, labelIds });
    }
    return results;
  }

  async countByColumn(columnId: string): Promise<number> {
    const { count, error } = await this.supabase
      .from('tasks')
      .select('id', { count: 'exact', head: true })
      .eq('column_id', columnId);

    if (error) {
      console.error('[repo/task] gagal countByColumn:', error.code);
      throw new RepositoryError('Gagal menghitung task.', error.code);
    }
    return count ?? 0;
  }

  async listLabelIds(taskId: string): Promise<string[]> {
    const { data, error } = await this.supabase
      .from('task_labels')
      .select('label_id')
      .eq('task_id', taskId);

    if (error) {
      console.error('[repo/task] gagal listLabelIds:', error.code);
      throw new RepositoryError('Gagal mengambil label task.', error.code);
    }
    return (data ?? []).map((row) => row.label_id);
  }

  async addTaskLabels(taskId: string, labelIds: string[]): Promise<void> {
    if (labelIds.length === 0) return;

    const { error } = await this.supabase
      .from('task_labels')
      .insert(labelIds.map((labelId) => ({ task_id: taskId, label_id: labelId })));

    if (error) {
      console.error('[repo/task] gagal addTaskLabels:', error.code);
      throw new RepositoryError('Gagal memasang label.', error.code);
    }
  }

  async removeTaskLabels(taskId: string, labelIds: string[]): Promise<void> {
    if (labelIds.length === 0) return;

    const { error } = await this.supabase
      .from('task_labels')
      .delete()
      .eq('task_id', taskId)
      .in('label_id', labelIds);

    if (error) {
      console.error('[repo/task] gagal removeTaskLabels:', error.code);
      throw new RepositoryError('Gagal melepas label.', error.code);
    }
  }

  /**
   * Utang M2 (PRD 16.2): kosongkan assignee task milik seorang anggota di
   * workspace, dua langkah: ambil id kolom semua board workspace, lalu update
   * tasks dengan .in('column_id', ids).eq('assignee_id', userId).
   */
  async clearAssigneeInWorkspace(workspaceId: string, userId: string): Promise<void> {
    const { data: boards, error: boardsError } = await this.supabase
      .from('boards')
      .select('id')
      .eq('workspace_id', workspaceId);

    if (boardsError) {
      console.error('[repo/task] gagal mengambil board workspace:', boardsError.code);
      throw new RepositoryError('Gagal mengosongkan assignee task.', boardsError.code);
    }

    const boardIds = (boards ?? []).map((row) => row.id);
    if (boardIds.length === 0) return;

    const { data: columns, error: columnsError } = await this.supabase
      .from('board_columns')
      .select('id')
      .in('board_id', boardIds);

    if (columnsError) {
      console.error('[repo/task] gagal mengambil kolom board:', columnsError.code);
      throw new RepositoryError('Gagal mengosongkan assignee task.', columnsError.code);
    }

    const columnIds = (columns ?? []).map((row) => row.id);
    if (columnIds.length === 0) return;

    const { error: updateError } = await this.supabase
      .from('tasks')
      .update({ assignee_id: null })
      .in('column_id', columnIds)
      .eq('assignee_id', userId);

    if (updateError) {
      console.error('[repo/task] gagal clearAssigneeInWorkspace:', updateError.code);
      throw new RepositoryError('Gagal mengosongkan assignee task.', updateError.code);
    }
  }

  /**
   * Perbarui posisi banyak task (M4 renumber).
   * Satu .update({ position }).eq('id', id) per task.
   * Gagal -> RepositoryError.
   */
  async updatePositions(updates: Array<{ id: string; position: number }>): Promise<void> {
    for (const { id, position } of updates) {
      const { error } = await this.supabase
        .from('tasks')
        .update({ position })
        .eq('id', id);

      if (error) {
        console.error('[repo/task] gagal updatePositions:', error.code);
        throw new RepositoryError('Gagal memperbarui posisi task.', error.code);
      }
    }
  }
}
