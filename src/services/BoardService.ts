/**
 * BoardService (PRD Bagian 8.1, Class 5, M3 - US-D1, D2).
 * Aturan bisnis board dan kolom. Bergantung pada interface repository.
 * Sumber daya tidak terlihat (RLS) atau bukan anggota -> NOT_FOUND.
 */

import type { WorkspaceRepository } from '@/repositories/interfaces/WorkspaceRepository';
import type { BoardRepository } from '@/repositories/interfaces/BoardRepository';
import type { BoardColumnRepository } from '@/repositories/interfaces/BoardColumnRepository';
import type { TaskRepository } from '@/repositories/interfaces/TaskRepository';
import type { LabelRepository } from '@/repositories/interfaces/LabelRepository';
import type { Board } from '@/domain/entities/Board';
import type { BoardColumn } from '@/domain/entities/BoardColumn';
import type { TaskCard } from '@/domain/entities/TaskCard';
import type { Label } from '@/domain/entities/Label';
import type { MemberRole } from '@/domain/enums/MemberRole';
import { PolicyFactory } from '@/domain/factories/PolicyFactory';
import { DomainValidationError } from '@/domain/DomainValidationError';
import { RepositoryError } from '@/repositories/RepositoryError';
import { positionAtEnd } from '@/lib/utils/position';
import { filterTasks, type TaskFilter } from '@/lib/utils/taskFilter';
import { ok, fail, type Result } from '@/lib/result';

/** Task untuk daftar board: entitas + label + nama assignee. */
export interface TaskListItem {
  task: TaskCard;
  labelIds: string[];
  assignee: { id: string; displayName: string } | null;
}

/** Bentuk balikan task pada pencarian/filter (sama dengan task di GET /api/boards/[id]). */
export interface BoardTaskItem {
  id: string;
  columnId: string;
  assigneeId: string | null;
  createdBy: string;
  title: string;
  description: string | null;
  priority: string;
  dueDate: string | null;
  position: number;
  createdAt: string;
  updatedAt: string;
  labelIds: string[];
  assignee: { id: string; displayName: string } | null;
}

/** Kolom untuk detail board: entitas + task terurut posisi. */
export interface BoardColumnDetail {
  column: BoardColumn;
  tasks: TaskListItem[];
}

/** Bentuk balikan detail board (GET /api/boards/[id]). */
export interface BoardDetail {
  board: Board;
  workspaceId: string;
  myRole: MemberRole;
  columns: BoardColumnDetail[];
  labels: Label[];
}

/** Bentuk balikan pembuatan board (kolom default dibaca ulang terpisah). */
export interface CreatedBoard {
  board: Board;
  myRole: MemberRole;
  columns: BoardColumn[];
}

export interface UpdateBoardParams {
  name?: string;
  description?: string | null;
}

export interface UpdateColumnParams {
  name?: string;
  isDone?: boolean;
}

export class BoardService {
  constructor(
    private readonly workspaceRepository: WorkspaceRepository,
    private readonly boardRepository: BoardRepository,
    private readonly columnRepository: BoardColumnRepository,
    private readonly taskRepository: TaskRepository,
    private readonly labelRepository: LabelRepository,
  ) {}

  private handleCatch(error: unknown): Result<never> {
    if (error instanceof DomainValidationError) {
      return fail('VALIDATION_ERROR', error.message);
    }
    if (error instanceof RepositoryError && error.code === '23505') {
      return fail('CONFLICT', 'Data sudah ada (konflik unik).');
    }
    console.error('[service/board] terjadi error:', error instanceof Error ? error.message : error);
    return fail('INTERNAL', 'Terjadi kesalahan pada sistem. Silakan coba lagi.');
  }

  /** Anggota workspace tempat board berada; null -> pemanggil harus NOT_FOUND. */
  private async getMemberRole(board: Board, userId: string): Promise<MemberRole | null> {
    const member = await this.workspaceRepository.findMember(board.workspaceId, userId);
    return member ? member.role : null;
  }

  /** Daftar board satu workspace. */
  async list(userId: string, workspaceId: string): Promise<Result<Board[]>> {
    try {
      const member = await this.workspaceRepository.findMember(workspaceId, userId);
      if (!member) return fail('NOT_FOUND', 'Anda bukan anggota workspace ini.');

      const boards = await this.boardRepository.listByWorkspace(workspaceId);
      return ok(boards);
    } catch (error) {
      return this.handleCatch(error);
    }
  }

  /** Buat board (Owner/Admin); kolom default To Do/In Progress/Dibaca ulang terpisah. */
  async create(
    userId: string,
    workspaceId: string,
    data: { name: string; description?: string | null },
  ): Promise<Result<CreatedBoard>> {
    try {
      const member = await this.workspaceRepository.findMember(workspaceId, userId);
      if (!member) return fail('NOT_FOUND', 'Anda bukan anggota workspace ini.');

      const policy = PolicyFactory.forRole(member.role);
      if (!policy.canManageBoard()) {
        return fail('FORBIDDEN', 'Anda tidak berhak mengelola board.');
      }

      const description = data.description === null || data.description?.trim() === ''
        ? null
        : data.description?.trim() ?? null;

      const board = await this.boardRepository.create({
        workspaceId,
        createdBy: userId,
        name: data.name.trim(),
        description,
      });

      // Board baru dibaca ulang kolomnya terpisah (pola M2: insert+embed gagal karena RLS).
      const columns = await this.columnRepository.listByBoard(board.id);
      return ok({ board, myRole: member.role, columns });
    } catch (error) {
      return this.handleCatch(error);
    }
  }

  /** Detail board: kolom + task (label + nama assignee) + label workspace. */
  async get(userId: string, boardId: string): Promise<Result<BoardDetail>> {
    try {
      const board = await this.boardRepository.findById(boardId);
      if (!board) return fail('NOT_FOUND', 'Board tidak ditemukan.');

      const role = await this.getMemberRole(board, userId);
      if (!role) return fail('NOT_FOUND', 'Anda bukan anggota workspace ini.');

      const columns = (await this.columnRepository.listByBoard(boardId))
        .sort((a, b) => a.position - b.position);
      const tasks = await this.taskRepository.listByColumnIds(columns.map((c) => c.id));
      const labels = await this.labelRepository.listByWorkspace(board.workspaceId);

      // Nama assignee dari daftar anggota (query datar, bukan embed profiles dari tasks).
      const members = await this.workspaceRepository.listMembers(board.workspaceId);
      const nameById = new Map(members.map((m) => [m.userId, m.displayName]));

      const byColumn = new Map<string, TaskListItem[]>();
      for (const { task, labelIds } of tasks) {
        const item: TaskListItem = {
          task,
          labelIds,
          assignee: task.assigneeId
            ? { id: task.assigneeId, displayName: nameById.get(task.assigneeId) ?? '(anggota)' }
            : null,
        };
        const list = byColumn.get(task.columnId) ?? [];
        list.push(item);
        byColumn.set(task.columnId, list);
      }
      for (const list of byColumn.values()) {
        list.sort((a, b) => a.task.position - b.task.position);
      }

      return ok({
        board,
        workspaceId: board.workspaceId,
        myRole: role,
        columns: columns.map((column) => ({ column, tasks: byColumn.get(column.id) ?? [] })),
        labels,
      });
    } catch (error) {
      return this.handleCatch(error);
    }
  }

  /**
   * Daftar task terfilter pada suatu board (US-G1).
   * Memakai ulang jalur pemuatan get(); hak akses identik (semua anggota).
   * Non-anggota atau board tidak ada -> NOT_FOUND dengan pesan identik.
   */
  async listTasks(
    userId: string,
    boardId: string,
    filter: TaskFilter,
    now: Date,
  ): Promise<Result<BoardTaskItem[]>> {
    try {
      const detailResult = await this.get(userId, boardId);
      if (!detailResult.ok) {
        if (detailResult.error.code === 'NOT_FOUND') {
          return fail('NOT_FOUND', 'Board tidak ditemukan.');
        }
        return detailResult;
      }

      const detail = detailResult.data;
      const doneColumnIds = new Set(
        detail.columns.filter((c) => c.column.isDone).map((c) => c.column.id),
      );

      const allTasks: BoardTaskItem[] = [];
      for (const col of detail.columns) {
        for (const item of col.tasks) {
          allTasks.push({
            id: item.task.id,
            columnId: item.task.columnId,
            assigneeId: item.task.assigneeId,
            createdBy: item.task.createdBy,
            title: item.task.title,
            description: item.task.description,
            priority: item.task.priority,
            dueDate: item.task.dueDate,
            position: item.task.position,
            createdAt: item.task.createdAt,
            updatedAt: item.task.updatedAt,
            labelIds: item.labelIds,
            assignee: item.assignee,
          });
        }
      }

      return ok(filterTasks(allTasks, filter, doneColumnIds, now));
    } catch (error) {
      return this.handleCatch(error);
    }
  }

  /** Update board (Owner/Admin); field yang tidak dikirim tidak diubah. */
  async update(userId: string, boardId: string, data: UpdateBoardParams): Promise<Result<Board>> {
    try {
      const board = await this.boardRepository.findById(boardId);
      if (!board) return fail('NOT_FOUND', 'Board tidak ditemukan.');

      const role = await this.getMemberRole(board, userId);
      if (!role) return fail('NOT_FOUND', 'Anda bukan anggota workspace ini.');

      const policy = PolicyFactory.forRole(role);
      if (!policy.canManageBoard()) {
        return fail('FORBIDDEN', 'Anda tidak berhak mengelola board.');
      }

      if (data.name !== undefined) board.rename(data.name);
      if (data.description !== undefined) {
        const desc = data.description === null || data.description.trim() === ''
          ? null
          : data.description.trim();
        board.changeDescription(desc);
      }

      return ok(await this.boardRepository.update(board));
    } catch (error) {
      return this.handleCatch(error);
    }
  }

  /** Hapus board (Owner/Admin). */
  async delete(userId: string, boardId: string): Promise<Result<null>> {
    try {
      const board = await this.boardRepository.findById(boardId);
      if (!board) return fail('NOT_FOUND', 'Board tidak ditemukan.');

      const role = await this.getMemberRole(board, userId);
      if (!role) return fail('NOT_FOUND', 'Anda bukan anggota workspace ini.');

      const policy = PolicyFactory.forRole(role);
      if (!policy.canManageBoard()) {
        return fail('FORBIDDEN', 'Anda tidak berhak mengelola board.');
      }

      const deleted = await this.boardRepository.delete(boardId);
      if (!deleted) {
        return fail('FORBIDDEN', 'Gagal menghapus board. Anda tidak memiliki izin.');
      }
      return ok(null);
    } catch (error) {
      return this.handleCatch(error);
    }
  }

  /** Tambah kolom ke board (Owner/Admin); posisi di akhir. */
  async addColumn(
    userId: string,
    boardId: string,
    data: { name: string; isDone?: boolean },
  ): Promise<Result<BoardColumn>> {
    try {
      const board = await this.boardRepository.findById(boardId);
      if (!board) return fail('NOT_FOUND', 'Board tidak ditemukan.');

      const role = await this.getMemberRole(board, userId);
      if (!role) return fail('NOT_FOUND', 'Anda bukan anggota workspace ini.');

      const policy = PolicyFactory.forRole(role);
      if (!policy.canManageBoard()) {
        return fail('FORBIDDEN', 'Anda tidak berhak mengelola board.');
      }

      const existing = await this.columnRepository.listByBoard(boardId);
      const column = await this.columnRepository.create({
        boardId,
        name: data.name,
        position: positionAtEnd(existing.map((c) => c.position)),
        isDone: data.isDone ?? false,
      });
      return ok(column);
    } catch (error) {
      return this.handleCatch(error);
    }
  }

  /** Ubah kolom (nama / is_done); field yang tidak dikirim tidak diubah. */
  async updateColumn(userId: string, columnId: string, data: UpdateColumnParams): Promise<Result<BoardColumn>> {
    try {
      const column = await this.columnRepository.findById(columnId);
      if (!column) return fail('NOT_FOUND', 'Kolom tidak ditemukan.');

      const board = await this.boardRepository.findById(column.boardId);
      if (!board) return fail('NOT_FOUND', 'Board tidak ditemukan.');

      const role = await this.getMemberRole(board, userId);
      if (!role) return fail('NOT_FOUND', 'Anda bukan anggota workspace ini.');

      const policy = PolicyFactory.forRole(role);
      if (!policy.canManageBoard()) {
        return fail('FORBIDDEN', 'Anda tidak berhak mengelola board.');
      }

      if (data.name !== undefined) column.rename(data.name);
      if (data.isDone !== undefined) column.setIsDone(data.isDone);

      return ok(await this.columnRepository.update(column));
    } catch (error) {
      return this.handleCatch(error);
    }
  }

  /**
   * Hapus kolom (Owner/Admin). Ditolak CONFLICT jika masih ada task atau
   * tinggal satu kolom (PRD Bagian 6; penolakan ada di Service, bukan database).
   */
  async deleteColumn(userId: string, columnId: string): Promise<Result<null>> {
    try {
      const column = await this.columnRepository.findById(columnId);
      if (!column) return fail('NOT_FOUND', 'Kolom tidak ditemukan.');

      const board = await this.boardRepository.findById(column.boardId);
      if (!board) return fail('NOT_FOUND', 'Board tidak ditemukan.');

      const role = await this.getMemberRole(board, userId);
      if (!role) return fail('NOT_FOUND', 'Anda bukan anggota workspace ini.');

      const policy = PolicyFactory.forRole(role);
      if (!policy.canManageBoard()) {
        return fail('FORBIDDEN', 'Anda tidak berhak mengelola board.');
      }

      const taskCount = await this.taskRepository.countByColumn(columnId);
      if (taskCount > 0) {
        return fail('CONFLICT', 'Kolom masih berisi task dan tidak dapat dihapus.');
      }

      const columnCount = (await this.columnRepository.listByBoard(column.boardId)).length;
      if (columnCount <= 1) {
        return fail('CONFLICT', 'Board harus memiliki minimal 1 kolom.');
      }

      const deleted = await this.columnRepository.delete(columnId);
      if (!deleted) {
        return fail('FORBIDDEN', 'Gagal menghapus kolom. Anda tidak memiliki izin.');
      }
      return ok(null);
    } catch (error) {
      return this.handleCatch(error);
    }
  }
}
