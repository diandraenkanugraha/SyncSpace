/**
 * Interface ActivityLogRepository (PRD Bagian 8.1, Class 5).
 * Append-only (PRD Bagian 7): hanya add dan listByWorkspace,
 * tanpa update/delete. Karena itu tidak extend Repository<T>.
 */

import type { ActivityLog } from '@/domain/entities/ActivityLog';
import type { ActivityAction } from '@/domain/enums/ActivityAction';

export interface ActivityLogCreateInput {
  workspaceId: string;
  actorId: string;
  action: ActivityAction;
  entityType: string;
  entityId: string;
  metadata: Record<string, string> | null;
}

export interface ActivityLogRepository {
  /** Tambah satu baris activity log. */
  add(data: ActivityLogCreateInput): Promise<void>;

  /** Activity workspace, terbaru dulu. */
  listByWorkspace(workspaceId: string, limit?: number): Promise<ActivityLog[]>;
}
