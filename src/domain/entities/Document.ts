/**
 * Entitas Document (PRD Bagian 8.1, Class 1-4, M6).
 * Encapsulation: state private; perubahan hanya lewat method yang memvalidasi.
 */

import { DomainValidationError } from '@/domain/DomainValidationError';

/** Data mentah dokumen dari database (baris tabel documents). */
export interface DocumentRecord {
  id: string;
  workspace_id: string;
  created_by: string;
  title: string;
  content: string;
  category: string | null;
  created_at: string;
  updated_at: string;
}

const TITLE_MIN = 1;
const TITLE_MAX = 120;
const CONTENT_MAX = 50000;
const CATEGORY_MAX = 40;

/** Kategori kosong/spasi dianggap tidak ada. */
function normalizeCategory(category: string | null): string | null {
  if (category === null) return null;
  const trimmed = category.trim();
  return trimmed === '' ? null : trimmed;
}

/** Buat entitas Document dari baris database; null jika data tidak valid. */
export function documentFromRecord(record: DocumentRecord): Document | null {
  try {
    return new Document(
      record.id,
      record.workspace_id,
      record.created_by,
      record.title,
      record.content,
      record.category,
      record.created_at,
      record.updated_at,
    );
  } catch {
    return null;
  }
}

export class Document {
  private _id: string;
  private _workspaceId: string;
  private _createdBy: string;
  private _title: string;
  private _content: string;
  private _category: string | null;
  private _createdAt: string;
  private _updatedAt: string;

  constructor(
    id: string,
    workspaceId: string,
    createdBy: string,
    title: string,
    content: string,
    category: string | null,
    createdAt: string,
    updatedAt: string,
  ) {
    const trimmedId = id.trim();
    const trimmedWorkspaceId = workspaceId.trim();
    const trimmedCreatedBy = createdBy.trim();
    const trimmedTitle = title.trim();
    const normalizedCategory = normalizeCategory(category);

    if (!trimmedId) throw new DomainValidationError('ID dokumen tidak boleh kosong.');
    if (!trimmedWorkspaceId) throw new DomainValidationError('ID workspace tidak boleh kosong.');
    if (!trimmedCreatedBy) throw new DomainValidationError('ID pembuat dokumen tidak boleh kosong.');
    if (trimmedTitle.length < TITLE_MIN || trimmedTitle.length > TITLE_MAX)
      throw new DomainValidationError('Judul dokumen harus 1-120 karakter.');
    if (content.length > CONTENT_MAX)
      throw new DomainValidationError('Isi dokumen maksimal 50000 karakter.');
    if (normalizedCategory !== null && normalizedCategory.length > CATEGORY_MAX)
      throw new DomainValidationError('Kategori dokumen maksimal 40 karakter.');

    this._id = trimmedId;
    this._workspaceId = trimmedWorkspaceId;
    this._createdBy = trimmedCreatedBy;
    this._title = trimmedTitle;
    this._content = content;
    this._category = normalizedCategory;
    this._createdAt = createdAt;
    this._updatedAt = updatedAt;
  }

  get id(): string { return this._id; }
  get workspaceId(): string { return this._workspaceId; }
  get createdBy(): string { return this._createdBy; }
  get title(): string { return this._title; }
  get content(): string { return this._content; }
  get category(): string | null { return this._category; }
  get createdAt(): string { return this._createdAt; }
  get updatedAt(): string { return this._updatedAt; }

  /** Ubah judul; melempar error jika tidak 1-120 karakter setelah trim. */
  changeTitle(newTitle: string): void {
    const trimmed = newTitle.trim();
    if (trimmed.length < TITLE_MIN || trimmed.length > TITLE_MAX)
      throw new DomainValidationError('Judul dokumen harus 1-120 karakter.');
    this._title = trimmed;
  }

  /** Ubah isi dokumen; melempar error jika lebih dari 50000 karakter. */
  changeContent(newContent: string): void {
    if (newContent.length > CONTENT_MAX)
      throw new DomainValidationError('Isi dokumen maksimal 50000 karakter.');
    this._content = newContent;
  }

  /** Ubah kategori; null atau string kosong menghapus kategori. */
  changeCategory(newCategory: string | null): void {
    const normalized = normalizeCategory(newCategory);
    if (normalized !== null && normalized.length > CATEGORY_MAX)
      throw new DomainValidationError('Kategori dokumen maksimal 40 karakter.');
    this._category = normalized;
  }
}
