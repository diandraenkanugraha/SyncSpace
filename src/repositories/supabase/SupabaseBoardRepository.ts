/**
 * SupabaseBoardRepository (PRD Bagian 8.1, Class 5).
 * Extends SupabaseBaseRepository, implements BoardRepository.
 * Memakai klien milik pengguna (RLS berlaku).
 */

import { SupabaseBaseRepository } from '@/repositories/supabase/SupabaseBaseRepository';
import type { BoardRepository, BoardCreateInput } from '@/repositories/interfaces/BoardRepository';
import { Board, boardFromRecord, type BoardRecord } from '@/domain/entities/Board';
import { RepositoryError } from '@/repositories/RepositoryError';
import type { SupabaseClient } from '@supabase/supabase-js';

const COLUMNS = 'id, workspace_id, created_by, name, description, created_at, updated_at';

export class SupabaseBoardRepository extends SupabaseBaseRepository<Board> implements BoardRepository {
  constructor(supabase: SupabaseClient) {
    super(supabase);
  }

  async listByWorkspace(workspaceId: string): Promise<Board[]> {
    const { data, error } = await this.supabase
      .from('boards')
      .select(COLUMNS)
      .eq('workspace_id', workspaceId)
      .order('created_at');

    if (error) {
      console.error('[repo/board] gagal listByWorkspace:', error.code);
      throw new RepositoryError('Gagal mengambil daftar board.', error.code);
    }

    const results: Board[] = [];
    for (const row of data ?? []) {
      const entity = boardFromRecord(row as BoardRecord);
      if (entity) results.push(entity);
    }
    return results;
  }

  async findById(id: string): Promise<Board | null> {
    const { data, error } = await this.supabase
      .from('boards')
      .select(COLUMNS)
      .eq('id', id)
      .maybeSingle();

    if (error) {
      console.error('[repo/board] gagal findById:', error.code);
      throw new RepositoryError('Gagal mengambil detail board.', error.code);
    }
    if (!data) return null;

    const entity = boardFromRecord(data as BoardRecord);
    if (!entity) throw new RepositoryError('Data board korup di database.');
    return entity;
  }

  async create(data: BoardCreateInput): Promise<Board> {
    const { data: row, error } = await this.supabase
      .from('boards')
      .insert({
        workspace_id: data.workspaceId,
        created_by: data.createdBy,
        name: data.name,
        description: data.description,
      })
      .select(COLUMNS)
      .single();

    if (error) {
      console.error('[repo/board] gagal create:', error.code);
      throw new RepositoryError('Gagal membuat board.', error.code);
    }

    const entity = boardFromRecord(row as BoardRecord);
    if (!entity) throw new RepositoryError('Gagal membuat entitas board dari baris baru.');
    return entity;
  }

  async update(board: Board): Promise<Board> {
    const { data: row, error } = await this.supabase
      .from('boards')
      .update({
        name: board.name,
        description: board.description,
      })
      .eq('id', board.id)
      .select(COLUMNS)
      .maybeSingle();

    if (error) {
      console.error('[repo/board] gagal update:', error.code);
      throw new RepositoryError('Gagal memperbarui board.', error.code);
    }
    if (!row) throw new RepositoryError('Board tidak ditemukan saat pembaruan.');

    const entity = boardFromRecord(row as BoardRecord);
    if (!entity) throw new RepositoryError('Data board hasil pembaruan tidak valid.');
    return entity;
  }

  async delete(id: string): Promise<boolean> {
    const { data, error } = await this.supabase
      .from('boards')
      .delete()
      .eq('id', id)
      .select('id');

    if (error) {
      console.error('[repo/board] gagal delete:', error.code);
      throw new RepositoryError('Gagal menghapus board.', error.code);
    }

    return Boolean(data && data.length > 0);
  }
}
