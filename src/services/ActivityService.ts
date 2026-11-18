/**
 * ActivityService (M5, US-E2).
 * Pencatatan activity log append-only. `record` tidak pernah melempar:
 * kegagalan dicatat ke console dan aksi utama tetap sukses (keputusan final M5).
 */

import type { ActivityLogRepository } from '@/repositories/interfaces/ActivityLogRepository';
import type { WorkspaceRepository } from '@/repositories/interfaces/WorkspaceRepository';
import type { ProfileRepository } from '@/repositories/interfaces/ProfileRepository';
import type { ActivityAction } from '@/domain/enums/ActivityAction';
import { RepositoryError } from '@/repositories/RepositoryError';
import { ok, fail, type Result } from '@/lib/result';

export interface ActivityLogResponse {
  id: string;
  workspaceId: string;
  actorId: string;
  actorName: string;
  action: ActivityAction;
  entityType: string;
  entityId: string;
  metadata: Record<string, string> | null;
  createdAt: string;
}

export class ActivityService {
  constructor(
    private readonly activityLogRepository: ActivityLogRepository,
    private readonly workspaceRepository: WorkspaceRepository,
    private readonly profileRepository: ProfileRepository,
  ) {}

  /** Catat satu aktivitas; kegagalan ditelan (tidak menggagalkan aksi utama). */
  async record(
    actorId: string,
    workspaceId: string,
    action: ActivityAction,
    entityType: string,
    entityId: string,
    metadata: Record<string, string> | null = null,
  ): Promise<void> {
    try {
      await this.activityLogRepository.add({
        workspaceId,
        actorId,
        action,
        entityType,
        entityId,
        metadata,
      });
    } catch (error) {
      console.error(
        '[service/activity] gagal mencatat activity:',
        error instanceof RepositoryError ? error.code : 'unknown',
      );
    }
  }

  /** Daftar 50 activity terbaru; hanya anggota workspace. */
  async list(userId: string, workspaceId: string): Promise<Result<ActivityLogResponse[]>> {
    try {
      const member = await this.workspaceRepository.findMember(workspaceId, userId);
      if (!member) return fail('NOT_FOUND', 'Anda bukan anggota workspace ini.');

      const logs = await this.activityLogRepository.listByWorkspace(workspaceId, 50);

      let names = new Map<string, string>();
      try {
        names = await this.profileRepository.listDisplayNames(
          Array.from(new Set(logs.map((log) => log.actorId))),
        );
      } catch {
        // Nama gagal dimuat: daftar tetap tampil dengan nama fallback.
      }

      return ok(
        logs.map((log) => ({
          id: log.id,
          workspaceId: log.workspaceId,
          actorId: log.actorId,
          actorName: names.get(log.actorId) ?? 'Pengguna',
          action: log.action,
          entityType: log.entityType,
          entityId: log.entityId,
          metadata: log.metadata,
          createdAt: log.createdAt,
        })),
      );
    } catch (error) {
      console.error('[service/activity] gagal mengambil activity:', error instanceof Error ? error.message : error);
      return fail('INTERNAL', 'Terjadi kesalahan pada sistem. Silakan coba lagi.');
    }
  }
}
