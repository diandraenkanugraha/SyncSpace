/**
 * Entitas Workspace (PRD Bagian 8.1, Class 1-4).
 * Encapsulation: state private; perubahan hanya lewat method yang memvalidasi.
 */

import { WorkspaceType, parseWorkspaceType } from '@/domain/enums/WorkspaceType';
import { DomainValidationError } from '@/domain/DomainValidationError';

/** Data mentah workspace dari database (baris tabel workspaces). */
export interface WorkspaceRecord {
  id: string;
  owner_id: string;
  name: string;
  description: string | null;
  type: string;
  created_at: string;
  updated_at: string;
}

const NAME_MIN = 1;
const NAME_MAX = 60;
const DESCRIPTION_MAX = 500;

/** Buat entitas Workspace dari baris database; null jika data tidak valid. */
export function workspaceFromRecord(record: WorkspaceRecord): Workspace | null {
  try {
    return new Workspace(
      record.id,
      record.owner_id,
      record.name,
      record.description,
      record.type,
      record.created_at,
      record.updated_at,
    );
  } catch {
    return null;
  }
}

export class Workspace {
  private _id: string;
  private _ownerId: string;
  private _name: string;
  private _description: string | null;
  private _type: WorkspaceType;
  private _createdAt: string;
  private _updatedAt: string;

  constructor(
    id: string,
    ownerId: string,
    name: string,
    description: string | null,
    type: string,
    createdAt: string,
    updatedAt: string,
  ) {
    const trimmedId = id.trim();
    const trimmedOwnerId = ownerId.trim();
    const trimmedName = name.trim();
    const trimmedDescription = description?.trim() ?? null;
    const typeParsed = parseWorkspaceType(type) ?? WorkspaceType.Group;

    if (!trimmedId) throw new DomainValidationError('ID workspace tidak boleh kosong.');
    if (!trimmedOwnerId) throw new DomainValidationError('ID owner tidak boleh kosong.');
    if (trimmedName.length < NAME_MIN || trimmedName.length > NAME_MAX)
      throw new DomainValidationError('Nama workspace harus 1-60 karakter.');
    if (trimmedDescription !== null && trimmedDescription.length > DESCRIPTION_MAX)
      throw new DomainValidationError('Deskripsi workspace maksimal 500 karakter.');

    this._id = trimmedId;
    this._ownerId = trimmedOwnerId;
    this._name = trimmedName;
    this._description = trimmedDescription;
    this._type = typeParsed;
    this._createdAt = createdAt;
    this._updatedAt = updatedAt;
  }

  get id(): string { return this._id; }
  get ownerId(): string { return this._ownerId; }
  get name(): string { return this._name; }
  get description(): string | null { return this._description; }
  get type(): WorkspaceType { return this._type; }
  get createdAt(): string { return this._createdAt; }
  get updatedAt(): string { return this._updatedAt; }

  /** Ubah nama; melempar error jika tidak valid (1-60 karakter). */
  rename(newName: string): void {
    const trimmed = newName.trim();
    if (trimmed.length < NAME_MIN || trimmed.length > NAME_MAX)
      throw new DomainValidationError('Nama workspace harus 1-60 karakter.');
    this._name = trimmed;
  }

  /** Ubah deskripsi; null menghapus. Melempar error jika > 500 karakter. */
  changeDescription(newDescription: string | null): void {
    const trimmed = newDescription?.trim() ?? null;
    if (trimmed !== null && trimmed.length > DESCRIPTION_MAX)
      throw new DomainValidationError('Deskripsi workspace maksimal 500 karakter.');
    this._description = trimmed;
  }

  /** Cek apakah workspace pribadi (type = personal). */
  isPersonal(): boolean {
    return this._type === WorkspaceType.Personal;
  }

  /** Cek apakah workspace boleh dihapus (bukan personal). */
  canBeDeleted(): boolean {
    return !this.isPersonal();
  }
}