/**
 * TaskService (PRD Bagian 8.1, Class 5, M3 - US-D3, D5).
 * Aturan bisnis task dan label workspace. Bergantung pada interface repository.
 * Sumber daya tidak terlihat (RLS) atau bukan anggota -> NOT_FOUND.
 * Abstraction: hanya bergantung pada interface repository, bukan implementasi
 * Supabase, sehingga bisa diuji dengan repository palsu.
 */

import type { WorkspaceRepository } from '@/repositories/interfaces/WorkspaceRepository';
import type { BoardRepository } from '@/repositories/interfaces/BoardRepository';
import type { BoardColumnRepository } from '@/repositories/interfaces/BoardColumnRepository';
import type { TaskRepository } from '@/repositories/interfaces/TaskRepository';
import type { LabelRepository } from '@/repositories/interfaces/LabelRepository';
import type { TaskCard } from '@/domain/entities/TaskCard';
import type { BoardColumn } from '@/domain/entities/BoardColumn';
import type { Board } from '@/domain/entities/Board';
import type { Label } from '@/domain/entities/Label';
import { Priority } from '@/domain/enums/Priority';
import { ActivityAction } from '@/domain/enums/ActivityAction';
import { PolicyFactory } from '@/domain/factories/PolicyFactory';
import { DomainValidationError } from '@/domain/DomainValidationError';
import { RepositoryError } from '@/repositories/RepositoryError';
import { ActivityService } from '@/services/ActivityService';
import { NotificationService } from '@/services/NotificationService';
import { positionAtEnd, computePlacement, renumberPositions } from '@/lib/utils/position';
import { ok, fail, type Result } from '@/lib/result';

/** Task beserta label dan nama assignee (GET /api/tasks/[id]). */
export interface TaskDetail {
  task: TaskCard;
  labelIds: string[];
  assignee: { id: string; displayName: string } | null;
  boardId: string;
}

export interface CreateTaskParams {
  columnId: string;
  title: string;
  description?: string | null;
  priority?: Priority;
  dueDate?: string | null;
  assigneeId?: string | null;
}

export interface UpdateTaskParams {
  title?: string;
  description?: string | null;
  priority?: Priority;
  dueDate?: string | null;
  assigneeId?: string | null;
  columnId?: string;
}

export interface UpdateLabelParams {
  name?: string;
  color?: string | null;
}

export interface MoveTaskParams {
  columnId: string;
  index: number;
}

export class TaskService {
  constructor(
    private readonly workspaceRepository: WorkspaceRepository,
    private readonly boardRepository: BoardRepository,
    private readonly columnRepository: BoardColumnRepository,
    private readonly taskRepository: TaskRepository,
    private readonly labelRepository: LabelRepository,
    private readonly activityService: ActivityService,
    private readonly notificationService: NotificationService,
  ) {}

  private handleCatch(error: unknown): Result<never> {
    if (error instanceof DomainValidationError) {
      return fail('VALIDATION_ERROR', error.message);
    }
    if (error instanceof RepositoryError && error.code === '23505') {
      return fail('CONFLICT', 'Data sudah ada (konflik unik).');
    }
    console.error('[service/task] terjadi error:', error instanceof Error ? error.message : error);
    return fail('INTERNAL', 'Terjadi kesalahan pada sistem. Silakan coba lagi.');
  }

  /**
   * Rantai task -> kolom -> board (kueri datar; task tidak tahu workspace-nya).
   * Salah satu tidak ditemukan -> NOT_FOUND.
   */
  private async resolveTask(taskId: string): Promise<{ task: TaskCard; column: BoardColumn; board: Board } | null> {
    const task = await this.taskRepository.findById(taskId);
    if (!task) return null;

    const column = await this.columnRepository.findById(task.columnId);
    if (!column) return null;

    const board = await this.boardRepository.findById(column.boardId);
    if (!board) return null;

    return { task, column, board };
  }

  /** Assignee harus anggota workspace tempat task berada (trigger DB sebagai cadangan). */
  private async validateAssignee(workspaceId: string, assigneeId: string | null): Promise<Result<null>> {
    if (assigneeId === null) return ok(null);
    const member = await this.workspaceRepository.findMember(workspaceId, assigneeId);
    if (!member) return fail('VALIDATION_ERROR', 'Assignee harus anggota workspace.');
    return ok(null);
  }

  /** Bentuk detail: entitas + label terpasang + nama assignee (query datar via anggota). */
  private async toDetail(task: TaskCard, workspaceId: string, boardId: string): Promise<TaskDetail> {
    const labelIds = await this.taskRepository.listLabelIds(task.id);
    let assignee: TaskDetail['assignee'] = null;
    if (task.assigneeId) {
      const assigneeMember = await this.workspaceRepository.findMember(workspaceId, task.assigneeId);
      assignee = assigneeMember
        ? { id: assigneeMember.userId, displayName: assigneeMember.displayName }
        : null;
    }
    return { task, labelIds, assignee, boardId };
  }

  /** Buat task (semua peran); posisi di akhir kolom. */
  async create(userId: string, data: CreateTaskParams): Promise<Result<TaskDetail>> {
    try {
      const column = await this.columnRepository.findById(data.columnId);
      if (!column) return fail('NOT_FOUND', 'Kolom tidak ditemukan.');

      const board = await this.boardRepository.findById(column.boardId);
      if (!board) return fail('NOT_FOUND', 'Board tidak ditemukan.');

      const member = await this.workspaceRepository.findMember(board.workspaceId, userId);
      if (!member) return fail('NOT_FOUND', 'Anda bukan anggota workspace ini.');

      const policy = PolicyFactory.forRole(member.role);
      if (!policy.canWriteTask()) {
        return fail('FORBIDDEN', 'Anda tidak berhak membuat task.');
      }

      const assignee = data.assigneeId ?? null;
      const assigneeResult = await this.validateAssignee(board.workspaceId, assignee);
      if (!assigneeResult.ok) return assigneeResult;

      const existing = await this.taskRepository.listByColumnIds([data.columnId]);
      const task = await this.taskRepository.create({
        columnId: data.columnId,
        assigneeId: assignee,
        createdBy: userId,
        title: data.title,
        description: data.description === null || data.description?.trim() === ''
          ? null
          : data.description?.trim() ?? null,
        priority: data.priority ?? Priority.Medium,
        dueDate: data.dueDate ?? null,
        position: positionAtEnd(existing.map((t) => t.task.position)),
      });

      await this.activityService.record(
        userId,
        board.workspaceId,
        ActivityAction.Created,
        'task',
        task.id,
        { title: task.title },
      );
      if (task.assigneeId) {
        await this.notificationService.notifyTaskAssigned(
          userId,
          board.workspaceId,
          task.id,
          task.title,
          task.assigneeId,
        );
      }

      return ok(await this.toDetail(task, board.workspaceId, board.id));
    } catch (error) {
      return this.handleCatch(error);
    }
  }

  /** Detail task. */
  async get(userId: string, taskId: string): Promise<Result<TaskDetail>> {
    try {
      const resolved = await this.resolveTask(taskId);
      if (!resolved) return fail('NOT_FOUND', 'Task tidak ditemukan.');

      const member = await this.workspaceRepository.findMember(resolved.board.workspaceId, userId);
      if (!member) return fail('NOT_FOUND', 'Anda bukan anggota workspace ini.');

      return ok(await this.toDetail(resolved.task, resolved.board.workspaceId, resolved.board.id));
    } catch (error) {
      return this.handleCatch(error);
    }
  }

  /**
   * Update task (semua peran); field yang tidak dikirim tidak diubah.
   * columnId dikirim -> pindah kolom ke posisi akhir kolom tujuan (US-D4 M4 untuk posisi presisi).
   * Activity `updated` hanya bila ada field berubah; `moved` hanya bila kolom berubah.
   */
  async update(userId: string, taskId: string, data: UpdateTaskParams): Promise<Result<TaskDetail>> {
    try {
      const resolved = await this.resolveTask(taskId);
      if (!resolved) return fail('NOT_FOUND', 'Task tidak ditemukan.');

      const member = await this.workspaceRepository.findMember(resolved.board.workspaceId, userId);
      if (!member) return fail('NOT_FOUND', 'Anda bukan anggota workspace ini.');

      const policy = PolicyFactory.forRole(member.role);
      if (!policy.canWriteTask()) {
        return fail('FORBIDDEN', 'Anda tidak berhak mengubah task.');
      }

      const { task, board } = resolved;
      const before = {
        title: task.title,
        description: task.description,
        priority: task.priority,
        dueDate: task.dueDate,
        assigneeId: task.assigneeId,
        columnId: task.columnId,
      };
      let targetColumnName: string | null = null;

      if (data.title !== undefined) task.changeTitle(data.title);
      if (data.description !== undefined) {
        task.changeDescription(data.description === null || data.description.trim() === '' ? null : data.description);
      }
      if (data.priority !== undefined) task.changePriority(data.priority);
      if (data.dueDate !== undefined) task.changeDeadline(data.dueDate);
      if (data.assigneeId !== undefined) {
        const assigneeResult = await this.validateAssignee(board.workspaceId, data.assigneeId);
        if (!assigneeResult.ok) return assigneeResult;
        task.assignTo(data.assigneeId);
      }
      if (data.columnId !== undefined && data.columnId !== task.columnId) {
        const target = await this.columnRepository.findById(data.columnId);
        if (!target) return fail('NOT_FOUND', 'Kolom tujuan tidak ditemukan.');
        targetColumnName = target.name;
        const targetTasks = await this.taskRepository.listByColumnIds([data.columnId]);
        task.moveToColumn(data.columnId, positionAtEnd(targetTasks.map((t) => t.task.position)));
      }

      const updated = await this.taskRepository.update(task);

      const columnChanged = updated.columnId !== before.columnId;
      const assigneeChanged = updated.assigneeId !== before.assigneeId;
      const fieldsChanged =
        updated.title !== before.title ||
        updated.description !== before.description ||
        updated.priority !== before.priority ||
        updated.dueDate !== before.dueDate ||
        assigneeChanged;

      if (fieldsChanged) {
        await this.activityService.record(
          userId,
          board.workspaceId,
          ActivityAction.Updated,
          'task',
          taskId,
          { title: updated.title },
        );
      }
      if (assigneeChanged && updated.assigneeId) {
        await this.notificationService.notifyTaskAssigned(
          userId,
          board.workspaceId,
          taskId,
          updated.title,
          updated.assigneeId,
        );
      }
      if (columnChanged) {
        await this.activityService.record(
          userId,
          board.workspaceId,
          ActivityAction.Moved,
          'task',
          taskId,
          { from: resolved.column.name, to: targetColumnName ?? '' },
        );
        if (updated.assigneeId) {
          await this.notificationService.notifyTaskMoved(
            userId,
            board.workspaceId,
            taskId,
            updated.title,
            updated.assigneeId,
            targetColumnName ?? '',
          );
        }
      }

      return ok(await this.toDetail(updated, board.workspaceId, board.id));
    } catch (error) {
      return this.handleCatch(error);
    }
  }

  /**
   * Pindah task ke kolom/posisi presisi (M4).
   * Body: { columnId, index } — index = indeks tujuan di kolom tujuan (tanpa task yg dipindah).
   * Idempoten: pindah ke kolom yg sama dgn index yg sama -> sukses.
   * Catatan: pembaruan renumber tidak atomik; konflik pindah bersamaan menang yang terakhir (keterbatasan, bukan bug).
   */
  async move(userId: string, taskId: string, data: MoveTaskParams): Promise<Result<TaskDetail>> {
    try {
      const resolved = await this.resolveTask(taskId);
      if (!resolved) return fail('NOT_FOUND', 'Task tidak ditemukan.');

      const member = await this.workspaceRepository.findMember(resolved.board.workspaceId, userId);
      if (!member) return fail('NOT_FOUND', 'Anda bukan anggota workspace ini.');

      const policy = PolicyFactory.forRole(member.role);
      if (!policy.canWriteTask()) {
        return fail('FORBIDDEN', 'Anda tidak berhak memindahkan task.');
      }

      const { task, board } = resolved;
      const originColumnId = task.columnId;
      const originColumnName = resolved.column.name;

      // Validasi index: integer >= 0
      if (!Number.isInteger(data.index) || data.index < 0) {
        return fail('VALIDATION_ERROR', 'Index harus bilangan bulat non-negatif.');
      }

      // Kolom tujuan
      const targetColumn = await this.columnRepository.findById(data.columnId);
      if (!targetColumn) return fail('NOT_FOUND', 'Kolom tujuan tidak ditemukan.');

      // Kolom tujuan harus workspace yg sama dengan task (trigger DB guard_task_immutable cadangan)
      if (targetColumn.boardId !== board.id) {
        return fail('VALIDATION_ERROR', 'Kolom tujuan bukan milik workspace yang sama.');
      }

      // Jika pindah ke kolom yg sama dgn index yg sama -> idempoten, baca ulang & return
      const currentColumnTasks = await this.taskRepository.listByColumnIds([task.columnId]);
      const currentIndex = currentColumnTasks.findIndex((t) => t.task.id === task.id);
      if (data.columnId === task.columnId && data.index === currentIndex) {
        return ok(await this.toDetail(task, board.workspaceId, board.id));
      }

      // Ambil task kolom tujuan URUT POSISI, KECUALI task yg dipindah
      const targetTasks = await this.taskRepository.listByColumnIds([data.columnId]);
      const otherPositions = targetTasks
        .filter((t) => t.task.id !== task.id)
        .map((t) => t.task.position);

      // Hitung placement
      const { position, renumber } = computePlacement(otherPositions, data.index);

      if (renumber) {
        // Renumber: urutkan ids dengan task dipindah disisipkan di index
        const targetIds = targetTasks
          .filter((t) => t.task.id !== task.id)
          .map((t) => t.task.id);
        targetIds.splice(data.index, 0, task.id);

        // Jika pindah kolom, update kolom task dulu (posisi dummy, akan ditimpa updatePositions)
        if (data.columnId !== task.columnId) {
          task.setColumnAndPosition(data.columnId, 1000);
          await this.taskRepository.update(task);
        }

        // Update posisi SEMUA task di kolom tujuan (urutan ids sudah final, termasuk task yg dipindah)
        const updates = renumberPositions(targetIds);
        await this.taskRepository.updatePositions(updates);
      } else {
        // Tidak renumber: single update task (kolom + posisi)
        task.setColumnAndPosition(data.columnId, position);
        await this.taskRepository.update(task);
      }

      // Baca ulang task untuk respons (jangan insert/embed)
      const fresh = await this.taskRepository.findById(taskId);
      if (!fresh) return fail('NOT_FOUND', 'Task tidak ditemukan setelah dipindahkan.');

      // Activity/notifikasi hanya bila kolom benar-benar berubah (urutan dalam kolom tidak dicatat).
      if (fresh.columnId !== originColumnId) {
        await this.activityService.record(
          userId,
          board.workspaceId,
          ActivityAction.Moved,
          'task',
          taskId,
          { from: originColumnName, to: targetColumn.name },
        );
        if (fresh.assigneeId) {
          await this.notificationService.notifyTaskMoved(
            userId,
            board.workspaceId,
            taskId,
            fresh.title,
            fresh.assigneeId,
            targetColumn.name,
          );
        }
      }

      return ok(await this.toDetail(fresh, board.workspaceId, board.id));
    } catch (error) {
      return this.handleCatch(error);
    }
  }

  /** Hapus task: semua peran boleh milik sendiri; Owner/Admin semua. */
  async delete(userId: string, taskId: string): Promise<Result<null>> {
    try {
      const resolved = await this.resolveTask(taskId);
      if (!resolved) return fail('NOT_FOUND', 'Task tidak ditemukan.');

      const member = await this.workspaceRepository.findMember(resolved.board.workspaceId, userId);
      if (!member) return fail('NOT_FOUND', 'Anda bukan anggota workspace ini.');

      const policy = PolicyFactory.forRole(member.role);
      if (!policy.canDeleteTask(resolved.task.createdBy === userId)) {
        return fail('FORBIDDEN', 'Anda hanya dapat menghapus task milik sendiri.');
      }

      const deleted = await this.taskRepository.delete(taskId);
      if (!deleted) {
        return fail('FORBIDDEN', 'Gagal menghapus task. Anda tidak memiliki izin.');
      }

      // Entitas sudah hilang: simpan judul di metadata agar log tetap informatif.
      await this.activityService.record(
        userId,
        resolved.board.workspaceId,
        ActivityAction.Deleted,
        'task',
        taskId,
        { title: resolved.task.title },
      );
      return ok(null);
    } catch (error) {
      return this.handleCatch(error);
    }
  }

  /**
   * Set label task (PUT): insert yang baru dulu, lalu hapus yang dilepas.
   * Label harus satu workspace dengan task.
   */
  async setLabels(userId: string, taskId: string, labelIds: string[]): Promise<Result<TaskDetail>> {
    try {
      const resolved = await this.resolveTask(taskId);
      if (!resolved) return fail('NOT_FOUND', 'Task tidak ditemukan.');

      const member = await this.workspaceRepository.findMember(resolved.board.workspaceId, userId);
      if (!member) return fail('NOT_FOUND', 'Anda bukan anggota workspace ini.');

      const policy = PolicyFactory.forRole(member.role);
      if (!policy.canWriteTask()) {
        return fail('FORBIDDEN', 'Anda tidak berhak mengubah task.');
      }

      // Semua label yang dikirim harus milik workspace yang sama dengan task.
      const workspaceLabels = await this.labelRepository.listByWorkspace(resolved.board.workspaceId);
      const workspaceLabelIds = new Set(workspaceLabels.map((l) => l.id));
      for (const labelId of labelIds) {
        if (!workspaceLabelIds.has(labelId)) {
          return fail('NOT_FOUND', 'Label tidak ditemukan di workspace ini.');
        }
      }

      const current = await this.taskRepository.listLabelIds(taskId);
      const currentSet = new Set(current);
      const nextSet = new Set(labelIds);
      const toAdd = labelIds.filter((id) => !currentSet.has(id));
      const toRemove = current.filter((id) => !nextSet.has(id));

      // Urutan wajib: pasang dulu, baru lepas (menghindari hilang bila gagal di tengah).
      await this.taskRepository.addTaskLabels(taskId, toAdd);
      await this.taskRepository.removeTaskLabels(taskId, toRemove);

      if (toAdd.length > 0 || toRemove.length > 0) {
        await this.activityService.record(
          userId,
          resolved.board.workspaceId,
          ActivityAction.Updated,
          'task',
          taskId,
          { title: resolved.task.title },
        );
      }

      return ok(await this.toDetail(resolved.task, resolved.board.workspaceId, resolved.board.id));
    } catch (error) {
      return this.handleCatch(error);
    }
  }

  // --- Label workspace (US-D5) ---

  /** Daftar label workspace. */
  async listLabels(userId: string, workspaceId: string): Promise<Result<Label[]>> {
    try {
      const member = await this.workspaceRepository.findMember(workspaceId, userId);
      if (!member) return fail('NOT_FOUND', 'Anda bukan anggota workspace ini.');
      return ok(await this.labelRepository.listByWorkspace(workspaceId));
    } catch (error) {
      return this.handleCatch(error);
    }
  }

  /** Buat label workspace (semua peran); nama unik per workspace (23505 -> CONFLICT). */
  async createLabel(
    userId: string,
    workspaceId: string,
    data: { name: string; color?: string | null },
  ): Promise<Result<Label>> {
    try {
      const member = await this.workspaceRepository.findMember(workspaceId, userId);
      if (!member) return fail('NOT_FOUND', 'Anda bukan anggota workspace ini.');

      const policy = PolicyFactory.forRole(member.role);
      if (!policy.canManageLabels()) {
        return fail('FORBIDDEN', 'Anda tidak berhak mengelola label.');
      }

      const label = await this.labelRepository.create({
        workspaceId,
        name: data.name.trim(),
        color: data.color ?? null,
      });
      return ok(label);
    } catch (error) {
      return this.handleCatch(error);
    }
  }

  /** Ubah label; field yang tidak dikirim tidak diubah. */
  async updateLabel(userId: string, labelId: string, data: UpdateLabelParams): Promise<Result<Label>> {
    try {
      const label = await this.labelRepository.findById(labelId);
      if (!label) return fail('NOT_FOUND', 'Label tidak ditemukan.');

      const member = await this.workspaceRepository.findMember(label.workspaceId, userId);
      if (!member) return fail('NOT_FOUND', 'Anda bukan anggota workspace ini.');

      const policy = PolicyFactory.forRole(member.role);
      if (!policy.canManageLabels()) {
        return fail('FORBIDDEN', 'Anda tidak berhak mengelola label.');
      }

      if (data.name !== undefined) label.rename(data.name);
      if (data.color !== undefined) label.changeColor(data.color);

      return ok(await this.labelRepository.update(label));
    } catch (error) {
      return this.handleCatch(error);
    }
  }

  /** Hapus label (task_labels ikut lewat on delete cascade). */
  async deleteLabel(userId: string, labelId: string): Promise<Result<null>> {
    try {
      const label = await this.labelRepository.findById(labelId);
      if (!label) return fail('NOT_FOUND', 'Label tidak ditemukan.');

      const member = await this.workspaceRepository.findMember(label.workspaceId, userId);
      if (!member) return fail('NOT_FOUND', 'Anda bukan anggota workspace ini.');

      const policy = PolicyFactory.forRole(member.role);
      if (!policy.canManageLabels()) {
        return fail('FORBIDDEN', 'Anda tidak berhak mengelola label.');
      }

      const deleted = await this.labelRepository.delete(labelId);
      if (!deleted) {
        return fail('FORBIDDEN', 'Gagal menghapus label. Anda tidak memiliki izin.');
      }
      return ok(null);
    } catch (error) {
      return this.handleCatch(error);
    }
  }
}
