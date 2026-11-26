/**
 * Util murni filter task (M6, US-G1).
 * Dapat dipakai di server dan klien, tanpa ketergantungan server/database.
 */

import { getDeadlineStatus } from '@/lib/utils/deadline';

export interface FilterableTask {
  id: string;
  columnId: string;
  assigneeId: string | null;
  title: string;
  priority: string;
  dueDate: string | null;
  labelIds: readonly string[] | string[];
}

export interface TaskFilter {
  q?: string;
  column?: string;
  label?: string;
  priority?: string;
  due?: 'overdue' | 'soon' | 'none';
  assignee?: string;
}

/**
 * Filter task secara murni berdasarkan kriteria filter (AND).
 * Mengembalikan array baru tanpa memutasi masukan dan mempertahankan urutan asli.
 */
export function filterTasks<T extends FilterableTask>(
  tasks: readonly T[],
  filter: TaskFilter,
  doneColumnIds: ReadonlySet<string>,
  now: Date,
): T[] {
  const trimmedQ = filter.q?.trim().toLowerCase();
  const hasQ = Boolean(trimmedQ);
  const hasColumn = Boolean(filter.column?.trim());
  const hasLabel = Boolean(filter.label?.trim());
  const hasPriority = Boolean(filter.priority?.trim());
  const hasDue = Boolean(filter.due);
  const hasAssignee = Boolean(filter.assignee?.trim());

  return tasks.filter((task) => {
    if (hasQ && trimmedQ && !task.title.toLowerCase().includes(trimmedQ)) {
      return false;
    }

    if (hasColumn && task.columnId !== filter.column) {
      return false;
    }

    if (hasLabel && filter.label && !task.labelIds.includes(filter.label)) {
      return false;
    }

    if (hasPriority && task.priority !== filter.priority) {
      return false;
    }

    if (hasDue && filter.due) {
      const isDone = doneColumnIds.has(task.columnId);
      if (filter.due === 'overdue') {
        if (getDeadlineStatus(task.dueDate, now, isDone) !== 'overdue') {
          return false;
        }
      } else if (filter.due === 'soon') {
        if (getDeadlineStatus(task.dueDate, now, isDone) !== 'soon') {
          return false;
        }
      } else if (filter.due === 'none') {
        if (task.dueDate !== null) {
          return false;
        }
      }
    }

    if (hasAssignee && filter.assignee) {
      if (filter.assignee === 'unassigned') {
        if (task.assigneeId !== null) {
          return false;
        }
      } else if (task.assigneeId !== filter.assignee) {
        return false;
      }
    }

    return true;
  });
}
