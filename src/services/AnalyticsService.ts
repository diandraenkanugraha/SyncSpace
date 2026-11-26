/**
 * AnalyticsService (PRD Bagian 8, US-G2, FR-19; M6 Fase C).
 * Menghitung statistik workspace dan Dashboard lintas workspace dari data
 * repository yang sudah ada. Semua peran anggota boleh melihat analytics.
 * Bergantung pada interface repository, bukan Supabase.
 */

import type { WorkspaceRepository } from '@/repositories/interfaces/WorkspaceRepository';
import type { BoardRepository } from '@/repositories/interfaces/BoardRepository';
import type { BoardColumnRepository } from '@/repositories/interfaces/BoardColumnRepository';
import type { TaskRepository } from '@/repositories/interfaces/TaskRepository';
import type { Board } from '@/domain/entities/Board';
import type { BoardColumn } from '@/domain/entities/BoardColumn';
import type { Workspace } from '@/domain/entities/Workspace';
import type { ActivityLogResponse } from '@/services/ActivityService';
import type { ActivityService } from '@/services/ActivityService';
import { RepositoryError } from '@/repositories/RepositoryError';
import {
  computeTaskStats,
  countTasksByColumnName,
  pickUpcomingDeadlines,
  type ColumnTaskCount,
  type DeadlineCandidate,
  type TaskStats,
  type UpcomingDeadline,
} from '@/lib/utils/analytics';
import { ok, fail, type Result } from '@/lib/result';

export interface DashboardSummary extends TaskStats {
  workspaceCount: number;
}

export interface WorkspaceAnalytics {
  workspaceId: string;
  summary: TaskStats;
  tasksByColumn: ColumnTaskCount[];
  recentActivity: ActivityLogResponse[];
}

export interface DashboardAnalytics {
  summary: DashboardSummary;
  upcomingDeadlines: UpcomingDeadline[];
}

const NOT_FOUND_MESSAGE = 'Workspace tidak ditemukan.';

export class AnalyticsService {
  constructor(
    private readonly workspaceRepository: WorkspaceRepository,
    private readonly boardRepository: BoardRepository,
    private readonly columnRepository: BoardColumnRepository,
    private readonly taskRepository: TaskRepository,
    private readonly activityService: ActivityService,
  ) {}

  private handleCatch(error: unknown): Result<never> {
    console.error(
      '[service/analytics] terjadi error:',
      error instanceof RepositoryError ? error.message : error,
    );
    return fail('INTERNAL', 'Terjadi kesalahan pada sistem. Silakan coba lagi.');
  }

  /** Statistik satu workspace: ringkasan, jumlah per kolom, 10 activity terbaru. */
  async workspaceAnalytics(
    userId: string,
    workspaceId: string,
    now: Date,
  ): Promise<Result<WorkspaceAnalytics>> {
    try {
      const workspace = await this.workspaceRepository.findById(workspaceId);
      if (!workspace) return fail('NOT_FOUND', NOT_FOUND_MESSAGE);

      const member = await this.workspaceRepository.findMember(workspaceId, userId);
      if (!member) return fail('NOT_FOUND', NOT_FOUND_MESSAGE);

      const boards = await this.boardRepository.listByWorkspace(workspaceId);
      const columns = await this.listColumns(boards);
      const tasks = (await this.taskRepository.listByColumnIds(columns.map((c) => c.id))).map(
        (item) => item.task,
      );

      const doneColumnIds = columns.filter((column) => column.isDone).map((column) => column.id);

      return ok({
        workspaceId,
        summary: computeTaskStats(tasks, doneColumnIds, now),
        tasksByColumn: countTasksByColumnName(columns, tasks),
        recentActivity: await this.loadRecentActivity(userId, workspaceId),
      });
    } catch (error) {
      return this.handleCatch(error);
    }
  }

  /** Ringkasan lintas SEMUA workspace pengguna + 5 deadline terdekat miliknya. */
  async dashboard(userId: string, now: Date): Promise<Result<DashboardAnalytics>> {
    try {
      const workspaces = await this.workspaceRepository.listForUser(userId);

      const allColumns: BoardColumn[] = [];
      const contextByColumnId = new Map<string, { board: Board; workspace: Workspace }>();

      for (const { workspace } of workspaces) {
        const boards = await this.boardRepository.listByWorkspace(workspace.id);
        for (const board of boards) {
          const columns = await this.listColumns([board]);
          allColumns.push(...columns);
          for (const column of columns) contextByColumnId.set(column.id, { board, workspace });
        }
      }

      const tasks = (
        await this.taskRepository.listByColumnIds(allColumns.map((column) => column.id))
      ).map((item) => item.task);

      const doneColumnIds = allColumns.filter((column) => column.isDone).map((column) => column.id);
      const candidates: DeadlineCandidate[] = [];
      for (const task of tasks) {
        const context = contextByColumnId.get(task.columnId);
        if (!context) continue;
        candidates.push({
          taskId: task.id,
          title: task.title,
          dueDate: task.dueDate,
          assigneeId: task.assigneeId,
          columnId: task.columnId,
          boardId: context.board.id,
          boardName: context.board.name,
          workspaceId: context.workspace.id,
          workspaceName: context.workspace.name,
        });
      }

      return ok({
        summary: {
          ...computeTaskStats(tasks, doneColumnIds, now),
          workspaceCount: workspaces.length,
        },
        upcomingDeadlines: pickUpcomingDeadlines(candidates, userId, doneColumnIds, now),
      });
    } catch (error) {
      return this.handleCatch(error);
    }
  }

  /** Kolom semua board, urut posisi dalam tiap board. */
  private async listColumns(boards: Board[]): Promise<BoardColumn[]> {
    const columns: BoardColumn[] = [];
    for (const board of boards) {
      const boardColumns = await this.columnRepository.listByBoard(board.id);
      columns.push(...[...boardColumns].sort((a, b) => a.position - b.position));
    }
    return columns;
  }

  /** Kegagalan activity tidak menggagalkan analytics (keputusan M6 Fase C). */
  private async loadRecentActivity(
    userId: string,
    workspaceId: string,
  ): Promise<ActivityLogResponse[]> {
    try {
      const result = await this.activityService.list(userId, workspaceId);
      if (result.ok) return result.data.slice(0, 10);
      console.error('[service/analytics] gagal mengambil activity:', result.error.code);
    } catch (error) {
      console.error(
        '[service/analytics] gagal mengambil activity:',
        error instanceof RepositoryError ? error.code : 'unknown',
      );
    }
    return [];
  }
}
