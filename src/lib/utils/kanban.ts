/**
 * Util logika murni Kanban (M3): pengurutan kolom & task, pemetaan prioritas,
 * dan pengelompokan task per kolom.
 * M4: tambahkan applyMove & resolveDropIndex untuk drag-and-drop.
 */

import { Priority } from '@/domain/enums/Priority';
import { computePlacement, renumberPositions } from '@/lib/utils/position';

export interface HasPosition {
  position: number;
}

export interface HasColumnId {
  columnId: string;
}

/** Bentuk lokal kolom & task di sisi klien (mirip ColumnResponseData/TaskResponseData). */
export interface KanbanTaskLocal {
  id: string;
  columnId: string;
  position: number;
  // properti lain dibawa tanpa validasi ketat
  [key: string]: unknown;
}

export interface KanbanColumnLocal {
  id: string;
  tasks: KanbanTaskLocal[];
  // properti lain dibawa
  [key: string]: unknown;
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

/**
 * Terapkan pemindahan task ke kolom/indeks baru.
 * Mengembalikan SALINAN BARU (deep clone kolom & task yang berubah), tidak memutasi input.
 * @param columns - array kolom lokal (dengan tasks[] berisi position)
 * @param taskId - id task yang dipindah
 * @param toColumnId - id kolom tujuan
 * @param index - indeks tujuan di kolom tujuan pada daftar TANPA task yang dipindah, urut posisi naik
 * @returns columns baru atau input apa adanya jika task/kolom tidak ditemukan
 */
export function applyMove(
  columns: readonly KanbanColumnLocal[],
  taskId: string,
  toColumnId: string,
  index: number,
): KanbanColumnLocal[] {
  // Cari task aktif & kolom asal
  let activeTask: KanbanTaskLocal | null = null;
  let fromColumnIndex = -1;
  let activeTaskIndex = -1;

  for (let ci = 0; ci < columns.length; ci++) {
    const col = columns[ci];
    const taskIdx = col.tasks.findIndex((t) => t.id === taskId);
    if (taskIdx !== -1) {
      activeTask = col.tasks[taskIdx];
      fromColumnIndex = ci;
      activeTaskIndex = taskIdx;
      break;
    }
  }

  if (!activeTask || fromColumnIndex === -1) {
    return [...columns]; // task tidak ditemukan -> kembalikan salinan
  }

  // Cari kolom tujuan
  const toColumnIndex = columns.findIndex((c) => c.id === toColumnId);
  if (toColumnIndex === -1) {
    return [...columns]; // kolom tujuan tidak ditemukan -> kembalikan salinan
  }

  // Deep clone kolom yang berubah
  const newColumns = columns.map((c) => ({
    ...c,
    tasks: [...c.tasks],
  }));

  const fromCol = newColumns[fromColumnIndex];
  const toCol = newColumns[toColumnIndex];

  // Hapus task dari kolom asal
  fromCol.tasks.splice(activeTaskIndex, 1);

  // Siapkan posisi task lain di kolom tujuan (tanpa active task)
  const otherPositions = toCol.tasks.map((t) => t.position).sort((a, b) => a - b);
  const { position, renumber } = computePlacement(otherPositions, index);

  // Sisipkan task ke kolom tujuan dengan posisi baru
  const movedTask = { ...activeTask, columnId: toColumnId, position };
  toCol.tasks.splice(index, 0, movedTask);

  // Jika renumber: nomori ulang seluruh kolom tujuan
  if (renumber) {
    const sortedIds = [...toCol.tasks].sort((a, b) => a.position - b.position).map((t) => t.id);
    const renumbered = renumberPositions(sortedIds);
    const posMap = new Map(renumbered.map((r) => [r.id, r.position]));
    toCol.tasks = toCol.tasks.map((t) => ({ ...t, position: posMap.get(t.id) ?? t.position }));
  }

  // Urutkan ulang tasks di kolom asal & tujuan berdasarkan position (konsisten dengan server)
  fromCol.tasks.sort((a, b) => a.position - b.position);
  toCol.tasks.sort((a, b) => a.position - b.position);

  return newColumns;
}

export interface ResolveDropIndexParams {
  columns: readonly KanbanColumnLocal[];
  activeId: string;
  overId: string;
  isBelowOver: boolean;
}

/**
 * Tentukan {columnId, index} tempat task aktif harus disisipkan saat drop.
 * overId bisa id task atau id kolom (kolom kosong / area kolom).
 * Aturan:
 * - over = kolom -> index = jumlah task kolom itu TANPA active
 * - over = task di kolom yang SAMA -> index = indeks over di daftar penuh (semantik arrayMove)
 * - over = task di kolom LAIN -> index = indeks over di kolom itu + (isBelowOver ? 1 : 0)
 * - activeId sama dengan overId atau tidak ditemukan -> null
 */
export function resolveDropIndex({
  columns,
  activeId,
  overId,
  isBelowOver,
}: ResolveDropIndexParams): { columnId: string; index: number } | null {
  if (activeId === overId) return null;

  // Cari active task
  let activeTask: KanbanTaskLocal | null = null;
  let activeColumnId: string | null = null;
  for (const col of columns) {
    const found = col.tasks.find((t) => t.id === activeId);
    if (found) {
      activeTask = found;
      activeColumnId = col.id;
      break;
    }
  }
  if (!activeTask || !activeColumnId) return null;

  // Cek apakah overId adalah kolom
  const overColumn = columns.find((c) => c.id === overId);
  if (overColumn) {
    // Drop ke area kolom (kolom kosong atau area kolom)
    const countWithoutActive = overColumn.tasks.filter((t) => t.id !== activeId).length;
    return { columnId: overId, index: countWithoutActive };
  }

  // Cari over task
  let overTask: KanbanTaskLocal | null = null;
  let overColumnId: string | null = null;
  let overTaskIndex = -1;
  for (const col of columns) {
    const idx = col.tasks.findIndex((t) => t.id === overId);
    if (idx !== -1) {
      overTask = col.tasks[idx];
      overColumnId = col.id;
      overTaskIndex = idx;
      break;
    }
  }
  if (!overTask || !overColumnId) return null;

  if (overColumnId === activeColumnId) {
    // Sama kolom: index = indeks over di daftar penuh (arrayMove semantics)
    return { columnId: overColumnId, index: overTaskIndex };
  } else {
    // Kolom lain: index = indeks over di kolom itu + (isBelowOver ? 1 : 0)
    return { columnId: overColumnId, index: overTaskIndex + (isBelowOver ? 1 : 0) };
  }
}

export interface ClientRectLike {
  top: number;
  left: number;
  width: number;
  height: number;
}

/**
 * Cek apakah titik tengah vertikal active berada di bawah titik tengah vertikal over.
 * Mengembalikan false jika salah satu rect tidak valid.
 */
export function isBelowMidpoint(activeRect: ClientRectLike | null, overRect: ClientRectLike | null): boolean {
  if (!activeRect || !overRect) return false;
  const activeMid = activeRect.top + activeRect.height / 2;
  const overMid = overRect.top + overRect.height / 2;
  return activeMid > overMid;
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
        className: 'border-red-600/30 text-red-700 dark:text-red-400 bg-red-500/10',
      };
    case Priority.High:
      return {
        label: 'High',
        variant: 'default',
        className: 'border-amber-600/30 text-amber-800 dark:text-amber-400 bg-amber-500/10',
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
