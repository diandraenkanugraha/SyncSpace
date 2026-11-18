/**
 * Entitas Comment (PRD Bagian 8.1, Class 1-4, M5)
 * Encapsulation: state private; perubahan hanya lewat method yang memvalidasi.
 */

import { DomainValidationError } from '@/domain/DomainValidationError';

/** Data mentah komentar dari database (baris tabel comments). */
export interface CommentRecord {
  id: string;
  task_id: string;
  author_id: string;
  content: string;
  created_at: string;
  updated_at: string;
}

const CONTENT_MIN = 1;
const CONTENT_MAX = 1000;

/** Buat entitas Comment dari baris database; null jika data tidak valid. */
export function commentFromRecord(record: CommentRecord): Comment | null {
  try {
    return new Comment(
      record.id,
      record.task_id,
      record.author_id,
      record.content,
      record.created_at,
      record.updated_at,
    );
  } catch {
    return null;
  }
}

export class Comment {
  private _id: string;
  private _taskId: string;
  private _authorId: string;
  private _content: string;
  private _createdAt: string;
  private _updatedAt: string;

  constructor(
    id: string,
    taskId: string,
    authorId: string,
    content: string,
    createdAt: string,
    updatedAt: string,
  ) {
    const trimmedId = id.trim();
    const trimmedTaskId = taskId.trim();
    const trimmedAuthorId = authorId.trim();
    const trimmedContent = content.trim();

    if (!trimmedId) throw new DomainValidationError('ID komentar tidak boleh kosong.');
    if (!trimmedTaskId) throw new DomainValidationError('ID task tidak boleh kosong.');
    if (!trimmedAuthorId) throw new DomainValidationError('ID penulis komentar tidak boleh kosong.');
    if (trimmedContent.length < CONTENT_MIN || trimmedContent.length > CONTENT_MAX)
      throw new DomainValidationError('Komentar harus 1-1000 karakter.');

    this._id = trimmedId;
    this._taskId = trimmedTaskId;
    this._authorId = trimmedAuthorId;
    this._content = trimmedContent;
    this._createdAt = createdAt;
    this._updatedAt = updatedAt;
  }

  get id(): string { return this._id; }
  get taskId(): string { return this._taskId; }
  get authorId(): string { return this._authorId; }
  get content(): string { return this._content; }
  get createdAt(): string { return this._createdAt; }
  get updatedAt(): string { return this._updatedAt; }

  /** Ubah isi komentar; melempar error jika tidak 1-1000 karakter setelah trim. */
  changeContent(newContent: string): void {
    const trimmed = newContent.trim();
    if (trimmed.length < CONTENT_MIN || trimmed.length > CONTENT_MAX)
      throw new DomainValidationError('Komentar harus 1-1000 karakter.');
    this._content = trimmed;
  }
}
