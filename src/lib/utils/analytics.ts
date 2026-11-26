/**
 * Fungsi murni analytics (PRD Bagian 5 US-G2, FR-19).
 * Tanpa impor server/Supabase; `now` selalu parameter.
 * Aturan statistik sama dengan ReportService (jangan diubah di sana).
 */

import { getDeadlineStatus } from '@/lib/utils/deadline';

/** Bagian task yang dibutuhkan statistik ringkasan. */
export interface TaskStatInput {
  columnId: string;
  dueDate: string | null;
}

export interface TaskStats {
  total: number;
  done: number;
  overdue: number;
  percentDone: number;
}

/** Kolom butuh id untuk memetakan task -> nama kolom. */
export interface ColumnLike {
  id: string;
  name: string;
}

export interface ColumnTaskCount {
  name: string;
  count: number;
}

export interface DeadlineCandidate {
  taskId: string;
  title: string;
  dueDate: string | null;
  assigneeId: string | null;
  columnId: string;
  boardId: string;
  boardName: string;
  workspaceId: string;
  workspaceName: string;
}

export interface UpcomingDeadline {
  taskId: string;
  title: string;
  dueDate: string;
  status: 'overdue' | 'soon' | 'none';
  boardId: string;
  boardName: string;
  workspaceId: string;
  workspaceName: string;
}

/**
 * Total, selesai, terlambat, persentase selesai satu kumpulan task.
 * Task di kolom is_done tidak pernah terlambat; persentase dibulatkan, 0 bila kosong.
 */
export function computeTaskStats(
  tasks: readonly TaskStatInput[],
  doneColumnIds: readonly string[],
  now: Date,
): TaskStats {
  const doneSet = new Set(doneColumnIds);
  let done = 0;
  let overdue = 0;

  for (const task of tasks) {
    const isDone = doneSet.has(task.columnId);
    if (isDone) done += 1;
    if (getDeadlineStatus(task.dueDate, now, isDone) === 'overdue') overdue += 1;
  }

  const total = tasks.length;
  return {
    total,
    done,
    overdue,
    percentDone: total === 0 ? 0 : Math.round((done / total) * 100),
  };
}

/**
 * Jumlah task per nama kolom, digabung lintas board.
 * Nama dibandingkan tanpa spasi tepi dan tanpa beda huruf besar/kecil;
 * nama tampilan = kemunculan pertama, urutan = urutan kolom masukan.
 */
export function countTasksByColumnName(
  columns: readonly ColumnLike[],
  tasks: readonly { columnId: string }[],
): ColumnTaskCount[] {
  const result: ColumnTaskCount[] = [];
  const indexByKey = new Map<string, number>();
  const keyByColumnId = new Map<string, string>();

  for (const column of columns) {
    const key = column.name.trim().toLowerCase();
    keyByColumnId.set(column.id, key);
    if (!indexByKey.has(key)) {
      indexByKey.set(key, result.length);
      result.push({ name: column.name.trim(), count: 0 });
    }
  }

  for (const task of tasks) {
    const key = keyByColumnId.get(task.columnId);
    const index = key === undefined ? undefined : indexByKey.get(key);
    if (index !== undefined) result[index].count += 1;
  }

  return result;
}

/** Deadline milik pengguna yang belum selesai, terdekat dulu (terlambat di atas). */
export function pickUpcomingDeadlines(
  items: readonly DeadlineCandidate[],
  userId: string,
  doneColumnIds: readonly string[],
  now: Date,
  limit = 5,
): UpcomingDeadline[] {
  const doneSet = new Set(doneColumnIds);

  const candidates = items.filter(
    (item): item is DeadlineCandidate & { dueDate: string } =>
      item.assigneeId === userId && item.dueDate !== null && !doneSet.has(item.columnId),
  );

  return candidates
    .sort((a, b) => Date.parse(a.dueDate) - Date.parse(b.dueDate))
    .slice(0, limit)
    .map((item) => ({
      taskId: item.taskId,
      title: item.title,
      dueDate: item.dueDate,
      status: getDeadlineStatus(item.dueDate, now, false),
      boardId: item.boardId,
      boardName: item.boardName,
      workspaceId: item.workspaceId,
      workspaceName: item.workspaceName,
    }));
}
