/**
 * ReportService (PRD Bagian 8.1, Class 7; M7 - US-I1).
 * Menyusun ReportData dari board lalu memilih exporter CSV/TXT lewat
 * interface ReportExporter. Bergantung pada interface repository, bukan Supabase.
 * Sumber daya tidak terlihat atau bukan anggota -> NOT_FOUND.
 */

import type { WorkspaceRepository } from '@/repositories/interfaces/WorkspaceRepository';
import type { BoardRepository } from '@/repositories/interfaces/BoardRepository';
import type { BoardColumnRepository } from '@/repositories/interfaces/BoardColumnRepository';
import type { TaskRepository, TaskWithLabels } from '@/repositories/interfaces/TaskRepository';
import type { LabelRepository } from '@/repositories/interfaces/LabelRepository';
import type { ReportData, ReportRow } from '@/lib/exporters/ReportData';
import type { ReportExporter } from '@/lib/exporters/ReportExporter';
import { CsvReportExporter } from '@/lib/exporters/CsvReportExporter';
import { TextReportExporter } from '@/lib/exporters/TextReportExporter';
import { PolicyFactory } from '@/domain/factories/PolicyFactory';
import { RepositoryError } from '@/repositories/RepositoryError';
import { getDeadlineStatus, splitWib } from '@/lib/utils/deadline';
import { ok, fail, type Result } from '@/lib/result';

export type ReportFormat = 'csv' | 'txt';

export interface ReportFile {
  content: string;
  contentType: string;
  filename: string;
}

/** Pemilihan exporter: satu titik, tanpa switch tersebar. */
const EXPORTERS: Record<ReportFormat, ReportExporter> = {
  csv: new CsvReportExporter(),
  txt: new TextReportExporter(),
};

/** Slug aman untuk nama file: a-z, 0-9, tanda hubung; kosong -> "board". */
function slugify(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'board';
}

/** Deadline absolut WIB: "YYYY-MM-DD HH:mm WIB". */
function formatWibDateTime(iso: string): string {
  const { date, time } = splitWib(iso);
  return `${date} ${time} WIB`;
}

export class ReportService {
  constructor(
    private readonly workspaceRepository: WorkspaceRepository,
    private readonly boardRepository: BoardRepository,
    private readonly columnRepository: BoardColumnRepository,
    private readonly taskRepository: TaskRepository,
    private readonly labelRepository: LabelRepository,
  ) {}

  private handleCatch(error: unknown): Result<never> {
    console.error('[service/report] terjadi error:', error instanceof RepositoryError ? error.message : error);
    return fail('INTERNAL', 'Terjadi kesalahan pada sistem. Silakan coba lagi.');
  }

  /**
   * Ekspor laporan board. Semua peran anggota boleh; non-anggota dan board
   * yang tidak ada sama-sama NOT_FOUND (tidak membocorkan keberadaan board).
   */
  async export(
    userId: string,
    boardId: string,
    format: ReportFormat,
    now: Date,
  ): Promise<Result<ReportFile>> {
    try {
      const board = await this.boardRepository.findById(boardId);
      if (!board) return fail('NOT_FOUND', 'Board tidak ditemukan.');

      const member = await this.workspaceRepository.findMember(board.workspaceId, userId);
      if (!member) return fail('NOT_FOUND', 'Anda bukan anggota workspace ini.');

      const policy = PolicyFactory.forRole(member.role);
      if (!policy.canExportReport()) {
        return fail('FORBIDDEN', 'Anda tidak berhak mengekspor laporan.');
      }

      const columns = (await this.columnRepository.listByBoard(boardId))
        .sort((a, b) => a.position - b.position);
      const tasks = await this.taskRepository.listByColumnIds(columns.map((c) => c.id));
      const labels = await this.labelRepository.listByWorkspace(board.workspaceId);
      const members = await this.workspaceRepository.listMembers(board.workspaceId);

      const labelNameById = new Map(labels.map((label) => [label.id, label.name]));
      const memberNameById = new Map(members.map((m) => [m.userId, m.displayName]));

      const byColumn = new Map<string, TaskWithLabels[]>();
      for (const item of tasks) {
        const list = byColumn.get(item.task.columnId) ?? [];
        list.push(item);
        byColumn.set(item.task.columnId, list);
      }
      for (const list of byColumn.values()) {
        list.sort((a, b) => a.task.position - b.task.position);
      }

      const rows: ReportRow[] = [];
      let done = 0;
      let overdue = 0;

      for (const column of columns) {
        for (const { task, labelIds } of byColumn.get(column.id) ?? []) {
          const isDone = column.isDone;
          if (isDone) done += 1;
          if (getDeadlineStatus(task.dueDate, now, isDone) === 'overdue') overdue += 1;

          const labelNames = labelIds
            .map((labelId) => labelNameById.get(labelId))
            .filter((name): name is string => name !== undefined);

          rows.push({
            title: task.title,
            columnName: column.name,
            priority: task.priority,
            deadline: task.dueDate ? formatWibDateTime(task.dueDate) : '',
            assignee: task.assigneeId ? memberNameById.get(task.assigneeId) ?? '' : '',
            labels: labelNames.join(', '),
          });
        }
      }

      const total = rows.length;
      const data: ReportData = {
        summary: {
          boardName: board.name,
          generatedAt: now.toISOString(),
          total,
          done,
          overdue,
          percentage: total === 0 ? 0 : Math.round((done / total) * 100),
        },
        rows,
      };

      const exporter = EXPORTERS[format];
      const date = splitWib(now.toISOString()).date;
      return ok({
        content: exporter.export(data),
        contentType: exporter.contentType,
        filename: `laporan-${slugify(board.name)}-${date}.${exporter.fileExtension}`,
      });
    } catch (error) {
      return this.handleCatch(error);
    }
  }
}
