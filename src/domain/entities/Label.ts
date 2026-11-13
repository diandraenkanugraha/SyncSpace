/**
 * Entitas Label (PRD Bagian 8.1, Class 1-4).
 * Encapsulation: state private; perubahan hanya lewat method yang memvalidasi.
 */

import { DomainValidationError } from '@/domain/DomainValidationError';

/** Data mentah label dari database (baris tabel labels). */
export interface LabelRecord {
  id: string;
  workspace_id: string;
  name: string;
  color: string | null;
  created_at: string;
}

const NAME_MIN = 1;
const NAME_MAX = 30;
const COLOR_PATTERN = /^#[0-9A-Fa-f]{6}$/;

/** Buat entitas Label dari baris database; null jika data tidak valid. */
export function labelFromRecord(record: LabelRecord): Label | null {
  try {
    return new Label(record.id, record.workspace_id, record.name, record.color, record.created_at);
  } catch {
    return null;
  }
}

export class Label {
  private _id: string;
  private _workspaceId: string;
  private _name: string;
  private _color: string | null;
  private _createdAt: string;

  constructor(id: string, workspaceId: string, name: string, color: string | null, createdAt: string) {
    const trimmedId = id.trim();
    const trimmedWorkspaceId = workspaceId.trim();
    const trimmedName = name.trim();
    const trimmedColor = color?.trim() ?? null;

    if (!trimmedId) throw new DomainValidationError('ID label tidak boleh kosong.');
    if (!trimmedWorkspaceId) throw new DomainValidationError('ID workspace tidak boleh kosong.');
    if (trimmedName.length < NAME_MIN || trimmedName.length > NAME_MAX)
      throw new DomainValidationError('Nama label harus 1-30 karakter.');
    if (trimmedColor !== null && !COLOR_PATTERN.test(trimmedColor))
      throw new DomainValidationError('Warna label harus format #RRGGBB.');

    this._id = trimmedId;
    this._workspaceId = trimmedWorkspaceId;
    this._name = trimmedName;
    this._color = trimmedColor;
    this._createdAt = createdAt;
  }

  get id(): string { return this._id; }
  get workspaceId(): string { return this._workspaceId; }
  get name(): string { return this._name; }
  get color(): string | null { return this._color; }
  get createdAt(): string { return this._createdAt; }

  /** Ubah nama; melempar error jika tidak valid (1-30 karakter). */
  rename(newName: string): void {
    const trimmed = newName.trim();
    if (trimmed.length < NAME_MIN || trimmed.length > NAME_MAX)
      throw new DomainValidationError('Nama label harus 1-30 karakter.');
    this._name = trimmed;
  }

  /** Ubah warna; null menghapus warna. Harus format #RRGGBB. */
  changeColor(newColor: string | null): void {
    const trimmed = newColor?.trim() ?? null;
    if (trimmed !== null && !COLOR_PATTERN.test(trimmed))
      throw new DomainValidationError('Warna label harus format #RRGGBB.');
    this._color = trimmed;
  }
}
