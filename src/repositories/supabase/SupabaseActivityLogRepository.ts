/**
 * SupabaseActivityLogRepository (M5, US-E2).
 * Append-only: hanya add dan listByWorkspace.
 * Memakai klien milik pengguna (RLS berlaku).
 */

import { SupabaseBaseRepository } from '@/repositories/supabase/SupabaseBaseRepository';
import type {
  ActivityLogRepository,
  ActivityLogCreateInput,
} from '@/repositories/interfaces/ActivityLogRepository';
import {
  ActivityLog,
  activityLogFromRecord,
  type ActivityLogRecord,
} from '@/domain/entities/ActivityLog';
import { RepositoryError } from '@/repositories/RepositoryError';
import type { SupabaseClient } from '@supabase/supabase-js';

const COLUMNS = 'id, workspace_id, actor_id, action, entity_type, entity_id, metadata, created_at';
const LIST_LIMIT = 50;

export class SupabaseActivityLogRepository
  extends SupabaseBaseRepository<ActivityLog>
  implements ActivityLogRepository
{
  constructor(supabase: SupabaseClient) {
    super(supabase);
  }

  async add(data: ActivityLogCreateInput): Promise<void> {
    const { error } = await this.supabase.from('activity_logs').insert({
      workspace_id: data.workspaceId,
      actor_id: data.actorId,
      action: data.action,
      entity_type: data.entityType,
      entity_id: data.entityId,
      metadata: data.metadata,
    });

    if (error) {
      console.error('[repo/activity] gagal add:', error.code);
      throw new RepositoryError('Gagal mencatat activity log.', error.code);
    }
  }

  async listByWorkspace(workspaceId: string, limit = LIST_LIMIT): Promise<ActivityLog[]> {
    const { data, error } = await this.supabase
      .from('activity_logs')
      .select(COLUMNS)
      .eq('workspace_id', workspaceId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('[repo/activity] gagal listByWorkspace:', error.code);
      throw new RepositoryError('Gagal mengambil activity log.', error.code);
    }

    const results: ActivityLog[] = [];
    for (const row of (data ?? []) as ActivityLogRecord[]) {
      const entity = activityLogFromRecord(row);
      if (entity) results.push(entity);
    }
    return results;
  }
}
