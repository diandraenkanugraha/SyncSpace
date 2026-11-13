/**
 * SupabaseLabelRepository (PRD Bagian 8.1, Class 5).
 * Extends SupabaseBaseRepository, implements LabelRepository.
 * Memakai klien milik pengguna (RLS berlaku).
 */

import { SupabaseBaseRepository } from '@/repositories/supabase/SupabaseBaseRepository';
import type { LabelRepository, LabelCreateInput } from '@/repositories/interfaces/LabelRepository';
import { Label, labelFromRecord, type LabelRecord } from '@/domain/entities/Label';
import { RepositoryError } from '@/repositories/RepositoryError';
import type { SupabaseClient } from '@supabase/supabase-js';

const COLUMNS = 'id, workspace_id, name, color, created_at';

export class SupabaseLabelRepository extends SupabaseBaseRepository<Label> implements LabelRepository {
  constructor(supabase: SupabaseClient) {
    super(supabase);
  }

  async listByWorkspace(workspaceId: string): Promise<Label[]> {
    const { data, error } = await this.supabase
      .from('labels')
      .select(COLUMNS)
      .eq('workspace_id', workspaceId)
      .order('name');

    if (error) {
      console.error('[repo/label] gagal listByWorkspace:', error.code);
      throw new RepositoryError('Gagal mengambil daftar label.', error.code);
    }

    const results: Label[] = [];
    for (const row of data ?? []) {
      const entity = labelFromRecord(row as LabelRecord);
      if (entity) results.push(entity);
    }
    return results;
  }

  async findById(id: string): Promise<Label | null> {
    const { data, error } = await this.supabase
      .from('labels')
      .select(COLUMNS)
      .eq('id', id)
      .maybeSingle();

    if (error) {
      console.error('[repo/label] gagal findById:', error.code);
      throw new RepositoryError('Gagal mengambil detail label.', error.code);
    }
    if (!data) return null;

    const entity = labelFromRecord(data as LabelRecord);
    if (!entity) throw new RepositoryError('Data label korup di database.');
    return entity;
  }

  async create(data: LabelCreateInput): Promise<Label> {
    const { data: row, error } = await this.supabase
      .from('labels')
      .insert({
        workspace_id: data.workspaceId,
        name: data.name,
        color: data.color,
      })
      .select(COLUMNS)
      .single();

    if (error) {
      console.error('[repo/label] gagal create:', error.code);
      throw new RepositoryError('Gagal membuat label.', error.code);
    }

    const entity = labelFromRecord(row as LabelRecord);
    if (!entity) throw new RepositoryError('Gagal membuat entitas label dari baris baru.');
    return entity;
  }

  async update(label: Label): Promise<Label> {
    const { data: row, error } = await this.supabase
      .from('labels')
      .update({
        name: label.name,
        color: label.color,
      })
      .eq('id', label.id)
      .select(COLUMNS)
      .maybeSingle();

    if (error) {
      console.error('[repo/label] gagal update:', error.code);
      throw new RepositoryError('Gagal memperbarui label.', error.code);
    }
    if (!row) throw new RepositoryError('Label tidak ditemukan saat pembaruan.');

    const entity = labelFromRecord(row as LabelRecord);
    if (!entity) throw new RepositoryError('Data label hasil pembaruan tidak valid.');
    return entity;
  }

  async delete(id: string): Promise<boolean> {
    const { data, error } = await this.supabase
      .from('labels')
      .delete()
      .eq('id', id)
      .select('id');

    if (error) {
      console.error('[repo/label] gagal delete:', error.code);
      throw new RepositoryError('Gagal menghapus label.', error.code);
    }

    return Boolean(data && data.length > 0);
  }
}
