/**
 * Entitas BoardColumn (PRD Bagian 8.1, Class 1-4).
 * Encapsulation: state private; perubahan hanya lewat method yang memvalidasi.
 */

import { DomainValidationError } from '@/domain/DomainValidationError';

/** Data mentah kolom dari database (baris tabel board_columns). */
export interface BoardColumnRecord {
  id: string;
  board_id: string;
  name: string;
  position: number;
  is_done: boolean;
  created_at: string;
}

const NAME_MIN = 1;
const NAME_MAX = 40;

/** Buat entitas BoardColumn dari baris database; null jika data tidak valid. */
export function boardColumnFromRecord(record: BoardColumnRecord): BoardColumn | null {
  try {
    return new BoardColumn(
      record.id,
      record.board_id,
      record.name,
      record.position,
      record.is_done,
      record.created_at,
    );
  } catch {
    return null;
  }
}

export class BoardColumn {
  private _id: string;
  private _boardId: string;
  private _name: string;
  private _position: number;
  private _isDone: boolean;
  private _createdAt: string;

  constructor(
    id: string,
    boardId: string,
    name: string,
    position: number,
    isDone: boolean,
    createdAt: string,
  ) {
    const trimmedId = id.trim();
    const trimmedBoardId = boardId.trim();
    const trimmedName = name.trim();

    if (!trimmedId) throw new DomainValidationError('ID kolom tidak boleh kosong.');
    if (!trimmedBoardId) throw new DomainValidationError('ID board tidak boleh kosong.');
    if (trimmedName.length < NAME_MIN || trimmedName.length > NAME_MAX)
      throw new DomainValidationError('Nama kolom harus 1-40 karakter.');
    if (!Number.isFinite(position))
      throw new DomainValidationError('Posisi kolom tidak valid.');

    this._id = trimmedId;
    this._boardId = trimmedBoardId;
    this._name = trimmedName;
    this._position = position;
    this._isDone = isDone;
    this._createdAt = createdAt;
  }

  get id(): string { return this._id; }
  get boardId(): string { return this._boardId; }
  get name(): string { return this._name; }
  get position(): number { return this._position; }
  get isDone(): boolean { return this._isDone; }
  get createdAt(): string { return this._createdAt; }

  /** Ubah nama; melempar error jika tidak valid (1-40 karakter). */
  rename(newName: string): void {
    const trimmed = newName.trim();
    if (trimmed.length < NAME_MIN || trimmed.length > NAME_MAX)
      throw new DomainValidationError('Nama kolom harus 1-40 karakter.');
    this._name = trimmed;
  }

  /** Ubah tanda selesai (is_done). */
  setIsDone(isDone: boolean): void {
    this._isDone = isDone;
  }
}
