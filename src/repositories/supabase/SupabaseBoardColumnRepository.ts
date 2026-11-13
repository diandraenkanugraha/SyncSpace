/**
 * SupabaseBoardColumnRepository (PRD Bagian 8.1, Class 5).
 * Extends SupabaseBaseRepository, implements BoardColumnRepository.
 * Memakai klien milik pengguna (RLS berlaku).
 */

import { SupabaseBaseRepository } from '@/repositories/supabase/SupabaseBaseRepository';
import type {
  BoardColumnRepository,
  BoardColumnCreateInput,
} from '@/repositories/interfaces/BoardColumnRepository';
import { BoardColumn, boardColumnFromRecord, type BoardColumnRecord } from '@/domain/entities/BoardColumn';
import { RepositoryError } from '@/repositories/RepositoryError';
import type { SupabaseClient } from '@supabase/supabase-js';

const COLUMNS = 'id, board_id, name, position, is_done, created_at';

export class SupabaseBoardColumnRepository
  extends SupabaseBaseRepository<BoardColumn>
  implements BoardColumnRepository
{
  constructor(supabase: SupabaseClient) {
    super(supabase);
  }

  async listByBoard(boardId: string): Promise<BoardColumn[]> {
    const { data, error } = await this.supabase
      .from('board_columns')
      .select(COLUMNS)
      .eq('board_id', boardId)
      .order('position');

    if (error) {
      console.error('[repo/column] gagal listByBoard:', error.code);
      throw new RepositoryError('Gagal mengambil daftar kolom.', error.code);
    }

    const results: BoardColumn[] = [];
    for (const row of data ?? []) {
      const entity = boardColumnFromRecord(row as BoardColumnRecord);
      if (entity) results.push(entity);
    }
    return results;
  }

  async findById(id: string): Promise<BoardColumn | null> {
    const { data, error } = await this.supabase
      .from('board_columns')
      .select(COLUMNS)
      .eq('id', id)
      .maybeSingle();

    if (error) {
      console.error('[repo/column] gagal findById:', error.code);
      throw new RepositoryError('Gagal mengambil detail kolom.', error.code);
    }
    if (!data) return null;

    const entity = boardColumnFromRecord(data as BoardColumnRecord);
    if (!entity) throw new RepositoryError('Data kolom korup di database.');
    return entity;
  }

  async create(data: BoardColumnCreateInput): Promise<BoardColumn> {
    const { data: row, error } = await this.supabase
      .from('board_columns')
      .insert({
        board_id: data.boardId,
        name: data.name,
        position: data.position,
        is_done: data.isDone,
      })
      .select(COLUMNS)
      .single();

    if (error) {
      console.error('[repo/column] gagal create:', error.code);
      throw new RepositoryError('Gagal menambah kolom.', error.code);
    }

    const entity = boardColumnFromRecord(row as BoardColumnRecord);
    if (!entity) throw new RepositoryError('Gagal membuat entitas kolom dari baris baru.');
    return entity;
  }

  async update(column: BoardColumn): Promise<BoardColumn> {
    const { data: row, error } = await this.supabase
      .from('board_columns')
      .update({
        name: column.name,
        is_done: column.isDone,
      })
      .eq('id', column.id)
      .select(COLUMNS)
      .maybeSingle();

    if (error) {
      console.error('[repo/column] gagal update:', error.code);
      throw new RepositoryError('Gagal memperbarui kolom.', error.code);
    }
    if (!row) throw new RepositoryError('Kolom tidak ditemukan saat pembaruan.');

    const entity = boardColumnFromRecord(row as BoardColumnRecord);
    if (!entity) throw new RepositoryError('Data kolom hasil pembaruan tidak valid.');
    return entity;
  }

  async delete(id: string): Promise<boolean> {
    const { data, error } = await this.supabase
      .from('board_columns')
      .delete()
      .eq('id', id)
      .select('id');

    if (error) {
      console.error('[repo/column] gagal delete:', error.code);
      throw new RepositoryError('Gagal menghapus kolom.', error.code);
    }

    return Boolean(data && data.length > 0);
  }
}
