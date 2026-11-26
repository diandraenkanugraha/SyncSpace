/**
 * Util UI filter task (M6 fase B, US-G1): hitung filter aktif dan bentuk opsi kontrol.
 * Murni; penyaringan tetap memakai filterTasks di taskFilter.ts.
 */

import type { TaskFilter } from '@/lib/utils/taskFilter';

export const EMPTY_TASK_FILTER: TaskFilter = {};

/** Jumlah kriteria filter yang benar-benar terisi (string spasi tidak dihitung). */
export function countActiveFilters(filter: TaskFilter): number {
  let count = 0;
  if (filter.q?.trim()) count += 1;
  if (filter.column?.trim()) count += 1;
  if (filter.label?.trim()) count += 1;
  if (filter.priority?.trim()) count += 1;
  if (filter.due) count += 1;
  if (filter.assignee?.trim()) count += 1;
  return count;
}

export function isTaskFilterActive(filter: TaskFilter): boolean {
  return countActiveFilters(filter) > 0;
}

export interface TaskFilterOption {
  value: string;
  label: string;
}

export const UNASSIGNED_ASSIGNEE = 'unassigned';

export function buildColumnFilterOptions(
  columns: readonly { id: string; name: string }[],
): TaskFilterOption[] {
  return columns.map((col) => ({ value: col.id, label: col.name }));
}

export function buildLabelFilterOptions(
  labels: readonly { id: string; name: string }[],
): TaskFilterOption[] {
  return labels.map((label) => ({ value: label.id, label: label.name }));
}

export function buildAssigneeFilterOptions(
  members: readonly { userId: string; displayName: string }[],
): TaskFilterOption[] {
  return [
    { value: UNASSIGNED_ASSIGNEE, label: 'Belum ditugaskan' },
    ...members.map((member) => ({ value: member.userId, label: member.displayName })),
  ];
}
