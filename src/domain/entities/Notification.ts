/**
 * Entitas Notification (PRD Bagian 8.1, Class 1-4, M5).
 * Encapsulation: state private; perubahan hanya lewat method yang memvalidasi.
 */

import { DomainValidationError } from '@/domain/DomainValidationError';
import { NotificationType, parseNotificationType } from '@/domain/enums/NotificationType';

/** Data mentah notifikasi dari database (baris tabel notifications). */
export interface NotificationRecord {
  id: string;
  recipient_id: string;
  workspace_id: string | null;
  type: string;
  message: string;
  entity_type: string | null;
  entity_id: string | null;
  is_read: boolean;
  created_at: string;
}

const MESSAGE_MAX = 300;

/** Buat entitas Notification dari baris database; null jika data tidak valid. */
export function notificationFromRecord(record: NotificationRecord): Notification | null {
  try {
    // workspace_id wajib untuk notifikasi aplikasi ini; baris lama tanpa workspace dilewati.
    if (!record.workspace_id) return null;
    return new Notification(
      record.id,
      record.recipient_id,
      record.workspace_id,
      record.type,
      record.message,
      record.entity_type,
      record.entity_id,
      record.is_read,
      record.created_at,
    );
  } catch {
    return null;
  }
}

export class Notification {
  private _id: string;
  private _recipientId: string;
  private _workspaceId: string;
  private _type: NotificationType;
  private _message: string;
  private _entityType: string | null;
  private _entityId: string | null;
  private _isRead: boolean;
  private _createdAt: string;

  constructor(
    id: string,
    recipientId: string,
    workspaceId: string,
    type: string,
    message: string,
    entityType: string | null,
    entityId: string | null,
    isRead: boolean,
    createdAt: string,
  ) {
    const trimmedId = id.trim();
    const trimmedRecipientId = recipientId.trim();
    const trimmedWorkspaceId = workspaceId.trim();
    const trimmedMessage = message.trim();
    const trimmedEntityType = entityType?.trim() || null;
    const trimmedEntityId = entityId?.trim() || null;
    const parsedType = parseNotificationType(type);

    if (!trimmedId) throw new DomainValidationError('ID notifikasi tidak boleh kosong.');
    if (!trimmedRecipientId) throw new DomainValidationError('Penerima notifikasi tidak boleh kosong.');
    if (!trimmedWorkspaceId) throw new DomainValidationError('Workspace notifikasi tidak boleh kosong.');
    if (!parsedType) throw new DomainValidationError('Tipe notifikasi tidak valid.');
    if (trimmedMessage.length === 0 || trimmedMessage.length > MESSAGE_MAX)
      throw new DomainValidationError('Pesan notifikasi maksimal 300 karakter.');

    this._id = trimmedId;
    this._recipientId = trimmedRecipientId;
    this._workspaceId = trimmedWorkspaceId;
    this._type = parsedType;
    this._message = trimmedMessage;
    this._entityType = trimmedEntityType;
    this._entityId = trimmedEntityId;
    this._isRead = isRead;
    this._createdAt = createdAt;
  }

  get id(): string { return this._id; }
  get recipientId(): string { return this._recipientId; }
  get workspaceId(): string { return this._workspaceId; }
  get type(): NotificationType { return this._type; }
  get message(): string { return this._message; }
  get entityType(): string | null { return this._entityType; }
  get entityId(): string | null { return this._entityId; }
  get isRead(): boolean { return this._isRead; }
  get createdAt(): string { return this._createdAt; }

  /** Tandai notifikasi sudah dibaca (idempoten). */
  markRead(): void {
    this._isRead = true;
  }
}
