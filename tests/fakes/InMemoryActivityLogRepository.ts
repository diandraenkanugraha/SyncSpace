/**
 * Fake in-memory ActivityLogRepository (append-only).
 */

import type {
  ActivityLogRepository,
  ActivityLogCreateInput,
} from '@/repositories/interfaces/ActivityLogRepository';
import { ActivityLog } from '@/domain/entities/ActivityLog';
import { RepositoryError } from '@/repositories/RepositoryError';

export class InMemoryActivityLogRepository implements ActivityLogRepository {
  /** Log tersimpan (entity). */
  readonly logs: ActivityLog[] = [];

  /** Input mentah yang pernah dikirim (untuk assertion). */
  readonly added: ActivityLogCreateInput[] = [];

  failAdd = false;
  failList = false;

  async add(data: ActivityLogCreateInput): Promise<void> {
    this.added.push(data);
    if (this.failAdd) throw new RepositoryError('Gagal mencatat activity log.');
    const now = new Date(1700000000000 + this.logs.length * 1000).toISOString();
    this.logs.push(
      new ActivityLog(
        `activity-${this.logs.length + 1}`,
        data.workspaceId,
        data.actorId,
        data.action,
        data.entityType,
        data.entityId,
        data.metadata,
        now,
      ),
    );
  }

  async listByWorkspace(workspaceId: string, limit = 50): Promise<ActivityLog[]> {
    if (this.failList) throw new RepositoryError('Gagal mengambil activity log.');
    return this.logs
      .filter((log) => log.workspaceId === workspaceId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit);
  }
}
