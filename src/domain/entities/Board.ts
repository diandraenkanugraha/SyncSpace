/**
 * Entitas Board (PRD Bagian 8.1, Class 1-4).
 * Encapsulation: state private; perubahan hanya lewat method yang memvalidasi.
 */

import { DomainValidationError } from '@/domain/DomainValidationError';

/** Data mentah board dari database (baris tabel boards). */
export interface BoardRecord {
  id: string;
  workspace_id: string;
  created_by: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

const NAME_MIN = 1;
const NAME_MAX = 60;
const DESCRIPTION_MAX = 500;

/** Buat entitas Board dari baris database; null jika data tidak valid. */
export function boardFromRecord(record: BoardRecord): Board | null {
  try {
    return new Board(
      record.id,
      record.workspace_id,
      record.created_by,
      record.name,
      record.description,
      record.created_at,
      record.updated_at,
    );
  } catch {
    return null;
  }
}

export class Board {
  private _id: string;
  private _workspaceId: string;
  private _createdBy: string;
  private _name: string;
  private _description: string | null;
  private _createdAt: string;
  private _updatedAt: string;

  constructor(
    id: string,
    workspaceId: string,
    createdBy: string,
    name: string,
    description: string | null,
    createdAt: string,
    updatedAt: string,
  ) {
    const trimmedId = id.trim();
    const trimmedWorkspaceId = workspaceId.trim();
    const trimmedCreatedBy = createdBy.trim();
    const trimmedName = name.trim();
    const trimmedDescription = description?.trim() ?? null;

    if (!trimmedId) throw new DomainValidationError('ID board tidak boleh kosong.');
    if (!trimmedWorkspaceId) throw new DomainValidationError('ID workspace tidak boleh kosong.');
    if (!trimmedCreatedBy) throw new DomainValidationError('ID pembuat board tidak boleh kosong.');
    if (trimmedName.length < NAME_MIN || trimmedName.length > NAME_MAX)
      throw new DomainValidationError('Nama board harus 1-60 karakter.');
    if (trimmedDescription !== null && trimmedDescription.length > DESCRIPTION_MAX)
      throw new DomainValidationError('Deskripsi board maksimal 500 karakter.');

    this._id = trimmedId;
    this._workspaceId = trimmedWorkspaceId;
    this._createdBy = trimmedCreatedBy;
    this._name = trimmedName;
    this._description = trimmedDescription;
    this._createdAt = createdAt;
    this._updatedAt = updatedAt;
  }

  get id(): string { return this._id; }
  get workspaceId(): string { return this._workspaceId; }
  get createdBy(): string { return this._createdBy; }
  get name(): string { return this._name; }
  get description(): string | null { return this._description; }
  get createdAt(): string { return this._createdAt; }
  get updatedAt(): string { return this._updatedAt; }

  /** Ubah nama; melempar error jika tidak valid (1-60 karakter). */
  rename(newName: string): void {
    const trimmed = newName.trim();
    if (trimmed.length < NAME_MIN || trimmed.length > NAME_MAX)
      throw new DomainValidationError('Nama board harus 1-60 karakter.');
    this._name = trimmed;
  }

  /** Ubah deskripsi; null menghapus. Melempar error jika > 500 karakter. */
  changeDescription(newDescription: string | null): void {
    const trimmed = newDescription?.trim() ?? null;
    if (trimmed !== null && trimmed.length > DESCRIPTION_MAX)
      throw new DomainValidationError('Deskripsi board maksimal 500 karakter.');
    this._description = trimmed;
  }
}
