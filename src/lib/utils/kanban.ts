/**
 * Util logika murni Kanban (M3): pengurutan kolom & task, pemetaan prioritas,
 * dan pengelompokan task per kolom.
 */

import { Priority } from '@/domain/enums/Priority';

export interface HasPosition {
  position: number;
}

export interface HasColumnId {
  columnId: string;
}

/** Urutkan daftar berdasarkan field position secara ascending (menghasilkan array baru). */
export function sortByPosition<T extends HasPosition>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => a.position - b.position);
}

/** Kelompokkan task berdasarkan ID kolom, dengan array kosong sebagai nilai default. */
export function groupTasksByColumn<T extends HasColumnId>(
  tasks: readonly T[],
  columnIds: readonly string[],
): Record<string, T[]> {
  const map: Record<string, T[]> = {};
  for (const colId of columnIds) {
    map[colId] = [];
  }
  for (const task of tasks) {
    if (map[task.columnId]) {
      map[task.columnId].push(task);
    } else {
      map[task.columnId] = [task];
    }
  }
  return map;
}

/** Teks tampilan prioritas. */
export function formatPriority(priority: string): string {
  switch (priority.toLowerCase()) {
    case Priority.Urgent:
      return 'Urgent';
    case Priority.High:
      return 'High';
    case Priority.Medium:
      return 'Medium';
    case Priority.Low:
      return 'Low';
    default:
      return priority;
  }
}

export interface PriorityBadgeMeta {
  label: string;
  variant: 'default' | 'secondary' | 'destructive' | 'outline';
  className: string;
}

/** Metadata visual badge prioritas (warna netral/jelas sesuai dark & light mode). */
export function getPriorityMeta(priority: string): PriorityBadgeMeta {
  const norm = priority.toLowerCase();
  switch (norm) {
    case Priority.Urgent:
      return {
        label: 'Urgent',
        variant: 'destructive',
        className: 'border-red-600/30 text-red-600 dark:text-red-400 bg-red-500/10',
      };
    case Priority.High:
      return {
        label: 'High',
        variant: 'default',
        className: 'border-amber-600/30 text-amber-600 dark:text-amber-400 bg-amber-500/10',
      };
    case Priority.Medium:
      return {
        label: 'Medium',
        variant: 'secondary',
        className: 'border-blue-600/30 text-blue-600 dark:text-blue-400 bg-blue-500/10',
      };
    case Priority.Low:
      return {
        label: 'Low',
        variant: 'outline',
        className: 'border-muted text-muted-foreground bg-muted/20',
      };
    default:
      return {
        label: priority,
        variant: 'outline',
        className: '',
      };
  }
}
