/**
 * Entitas ActivityLog (PRD Bagian 8.1, Class 1-4, M5).
 * Append-only: tidak ada method pengubah (PRD Bagian 7).
 */

import { DomainValidationError } from '@/domain/DomainValidationError';
import { ActivityAction, parseActivityAction } from '@/domain/enums/ActivityAction';

/** Data mentah activity log dari database (baris tabel activity_logs). */
export interface ActivityLogRecord {
  id: string;
  workspace_id: string;
  actor_id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  metadata: unknown;
  created_at: string;
}

/** Buat entitas ActivityLog dari baris database; null jika data tidak valid. */
export function activityLogFromRecord(record: ActivityLogRecord): ActivityLog | null {
  try {
    return new ActivityLog(
      record.id,
      record.workspace_id,
      record.actor_id,
      record.action,
      record.entity_type,
      record.entity_id,
      normalizeMetadata(record.metadata),
      record.created_at,
    );
  } catch {
    return null;
  }
}

/** Metadata jsonb dibaca sebagai objek datar; selain itu dianggap null. */
function normalizeMetadata(value: unknown): Record<string, string> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const result: Record<string, string> = {};
  for (const [key, item] of Object.entries(value)) {
    if (item === null || typeof item === 'string') result[key] = item ?? '';
    else if (typeof item === 'number' || typeof item === 'boolean') result[key] = String(item);
  }
  return result;
}

export class ActivityLog {
  private _id: string;
  private _workspaceId: string;
  private _actorId: string;
  private _action: ActivityAction;
  private _entityType: string;
  private _entityId: string;
  private _metadata: Record<string, string> | null;
  private _createdAt: string;

  constructor(
    id: string,
    workspaceId: string,
    actorId: string,
    action: string,
    entityType: string,
    entityId: string,
    metadata: Record<string, string> | null,
    createdAt: string,
  ) {
    const trimmedId = id.trim();
    const trimmedWorkspaceId = workspaceId.trim();
    const trimmedActorId = actorId.trim();
    const trimmedEntityType = entityType.trim();
    const trimmedEntityId = entityId.trim();
    const parsedAction = parseActivityAction(action);

    if (!trimmedId) throw new DomainValidationError('ID activity tidak boleh kosong.');
    if (!trimmedWorkspaceId) throw new DomainValidationError('Workspace activity tidak boleh kosong.');
    if (!trimmedActorId) throw new DomainValidationError('Pelaku activity tidak boleh kosong.');
    if (!parsedAction) throw new DomainValidationError('Aksi activity tidak valid.');
    if (!trimmedEntityType) throw new DomainValidationError('Tipe entitas activity tidak boleh kosong.');
    if (!trimmedEntityId) throw new DomainValidationError('ID entitas activity tidak boleh kosong.');

    this._id = trimmedId;
    this._workspaceId = trimmedWorkspaceId;
    this._actorId = trimmedActorId;
    this._action = parsedAction;
    this._entityType = trimmedEntityType;
    this._entityId = trimmedEntityId;
    this._metadata = metadata;
    this._createdAt = createdAt;
  }

  get id(): string { return this._id; }
  get workspaceId(): string { return this._workspaceId; }
  get actorId(): string { return this._actorId; }
  get action(): ActivityAction { return this._action; }
  get entityType(): string { return this._entityType; }
  get entityId(): string { return this._entityId; }
  get metadata(): Record<string, string> | null { return this._metadata; }
  get createdAt(): string { return this._createdAt; }
}
