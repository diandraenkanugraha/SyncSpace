/**
 * Entitas TaskCard (PRD Bagian 8.1, Class 1-4).
 * Encapsulation: state private; perubahan hanya lewat method yang memvalidasi.
 */

import { DomainValidationError } from '@/domain/DomainValidationError';
import { Priority, parsePriority } from '@/domain/enums/Priority';

/** Data mentah task dari database (baris tabel tasks). */
export interface TaskRecord {
  id: string;
  column_id: string;
  assignee_id: string | null;
  created_by: string;
  title: string;
  description: string | null;
  priority: string;
  due_date: string | null;
  position: number;
  created_at: string;
  updated_at: string;
}

const TITLE_MIN = 1;
const TITLE_MAX = 120;
const DESCRIPTION_MAX = 2000;

/** Buat entitas TaskCard dari baris database; null jika data tidak valid. */
export function taskFromRecord(record: TaskRecord): TaskCard | null {
  try {
    return new TaskCard(
      record.id,
      record.column_id,
      record.assignee_id,
      record.created_by,
      record.title,
      record.description,
      record.priority,
      record.due_date,
      record.position,
      record.created_at,
      record.updated_at,
    );
  } catch {
    return null;
  }
}

export class TaskCard {
  private _id: string;
  private _columnId: string;
  private _assigneeId: string | null;
  private _createdBy: string;
  private _title: string;
  private _description: string | null;
  private _priority: Priority;
  private _dueDate: string | null;
  private _position: number;
  private _createdAt: string;
  private _updatedAt: string;

  constructor(
    id: string,
    columnId: string,
    assigneeId: string | null,
    createdBy: string,
    title: string,
    description: string | null,
    priority: string,
    dueDate: string | null,
    position: number,
    createdAt: string,
    updatedAt: string,
  ) {
    const trimmedId = id.trim();
    const trimmedColumnId = columnId.trim();
    const trimmedAssigneeId = assigneeId?.trim() ?? null;
    const trimmedCreatedBy = createdBy.trim();
    const trimmedTitle = title.trim();
    const trimmedDescription = description?.trim() ? description.trim() : null;
    const priorityParsed = parsePriority(priority) ?? Priority.Medium;

    if (!trimmedId) throw new DomainValidationError('ID task tidak boleh kosong.');
    if (!trimmedColumnId) throw new DomainValidationError('ID kolom tidak boleh kosong.');
    if (!trimmedCreatedBy) throw new DomainValidationError('ID pembuat task tidak boleh kosong.');
    if (trimmedTitle.length < TITLE_MIN || trimmedTitle.length > TITLE_MAX)
      throw new DomainValidationError('Judul task harus 1-120 karakter.');
    if (trimmedDescription !== null && trimmedDescription.length > DESCRIPTION_MAX)
      throw new DomainValidationError('Deskripsi task maksimal 2000 karakter.');
    if (dueDate !== null && Number.isNaN(Date.parse(dueDate)))
      throw new DomainValidationError('Deadline tidak valid.');
    if (!Number.isFinite(position))
      throw new DomainValidationError('Posisi task tidak valid.');

    this._id = trimmedId;
    this._columnId = trimmedColumnId;
    this._assigneeId = trimmedAssigneeId;
    this._createdBy = trimmedCreatedBy;
    this._title = trimmedTitle;
    this._description = trimmedDescription;
    this._priority = priorityParsed;
    this._dueDate = dueDate;
    this._position = position;
    this._createdAt = createdAt;
    this._updatedAt = updatedAt;
  }

  get id(): string { return this._id; }
  get columnId(): string { return this._columnId; }
  get assigneeId(): string | null { return this._assigneeId; }
  get createdBy(): string { return this._createdBy; }
  get title(): string { return this._title; }
  get description(): string | null { return this._description; }
  get priority(): Priority { return this._priority; }
  get dueDate(): string | null { return this._dueDate; }
  get position(): number { return this._position; }
  get createdAt(): string { return this._createdAt; }
  get updatedAt(): string { return this._updatedAt; }

  /** Ubah judul; melempar error jika tidak valid (1-120 karakter). */
  changeTitle(newTitle: string): void {
    const trimmed = newTitle.trim();
    if (trimmed.length < TITLE_MIN || trimmed.length > TITLE_MAX)
      throw new DomainValidationError('Judul task harus 1-120 karakter.');
    this._title = trimmed;
  }

  /** Ubah deskripsi; null atau string kosong menghapus. Melempar error jika > 2000 karakter. */
  changeDescription(newDescription: string | null): void {
    const trimmed = newDescription === null ? null : (newDescription.trim() || null);
    if (trimmed !== null && trimmed.length > DESCRIPTION_MAX)
      throw new DomainValidationError('Deskripsi task maksimal 2000 karakter.');
    this._description = trimmed;
  }

  /** Ubah prioritas; salah satu dari 4 nilai enum. */
  changePriority(newPriority: Priority): void {
    if (!Object.values(Priority).includes(newPriority))
      throw new DomainValidationError('Prioritas tidak valid.');
    this._priority = newPriority;
  }

  /** Ubah deadline; null menghapus. ISO string harus bisa diparse. */
  changeDeadline(newDueDate: string | null): void {
    if (newDueDate !== null && Number.isNaN(Date.parse(newDueDate)))
      throw new DomainValidationError('Deadline tidak valid.');
    this._dueDate = newDueDate;
  }

  /** Tetapkan assignee; null melepas penugasan. */
  assignTo(userId: string | null): void {
    this._assigneeId = userId?.trim() ?? null;
  }

  /** Pindah task ke kolom lain dengan posisi baru. */
  moveToColumn(newColumnId: string, newPosition: number): void {
    const trimmed = newColumnId.trim();
    if (!trimmed) throw new DomainValidationError('ID kolom tujuan tidak boleh kosong.');
    if (!Number.isFinite(newPosition))
      throw new DomainValidationError('Posisi task tidak valid.');
    this._columnId = trimmed;
    this._position = newPosition;
  }

  /**
   * Tetapkan kolom dan posisi sekaligus (untuk renumber M4).
   * Validasi: columnId tidak kosong, posisi finite > 0.
   */
  setColumnAndPosition(columnId: string, position: number): void {
    const trimmed = columnId.trim();
    if (!trimmed) throw new DomainValidationError('ID kolom tidak boleh kosong.');
    if (!Number.isFinite(position) || position <= 0)
      throw new DomainValidationError('Posisi task harus number positif dan finite.');
    this._columnId = trimmed;
    this._position = position;
  }

  /**
   * Terlambat = deadline lewat dan kolom belum is_done (PRD Bagian 5, US-F1).
   * Task tanpa deadline tidak pernah terlambat.
   */
  isOverdue(now: Date, isDone: boolean): boolean {
    if (this._dueDate === null) return false;
    if (isDone) return false;
    return Date.parse(this._dueDate) < now.getTime();
  }
}
