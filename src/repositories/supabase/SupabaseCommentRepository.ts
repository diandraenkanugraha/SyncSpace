/**
 * SupabaseCommentRepository (M5, US-E1).
 * Extends SupabaseBaseRepository, implements CommentRepository.
 * Memakai klien milik pengguna (RLS berlaku).
 * Tanpa embed profiles: nama penulis diambil Service lewat kueri datar.
 */

import { SupabaseBaseRepository } from '@/repositories/supabase/SupabaseBaseRepository';
import type {
  CommentRepository,
  CommentCreateInput,
} from '@/repositories/interfaces/CommentRepository';
import { Comment, commentFromRecord, type CommentRecord } from '@/domain/entities/Comment';
import { RepositoryError } from '@/repositories/RepositoryError';
import type { SupabaseClient } from '@supabase/supabase-js';

const COLUMNS = 'id, task_id, author_id, content, created_at, updated_at';

export class SupabaseCommentRepository
  extends SupabaseBaseRepository<Comment>
  implements CommentRepository
{
  constructor(supabase: SupabaseClient) {
    super(supabase);
  }

  async findById(id: string): Promise<Comment | null> {
    const { data, error } = await this.supabase
      .from('comments')
      .select(COLUMNS)
      .eq('id', id)
      .maybeSingle();

    if (error) {
      console.error('[repo/comment] gagal findById:', error.code);
      throw new RepositoryError('Gagal mengambil komentar.', error.code);
    }
    if (!data) return null;

    const entity = commentFromRecord(data as CommentRecord);
    if (!entity) throw new RepositoryError('Data komentar korup di database.');
    return entity;
  }

  async listByTask(taskId: string): Promise<Comment[]> {
    const { data, error } = await this.supabase
      .from('comments')
      .select(COLUMNS)
      .eq('task_id', taskId)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('[repo/comment] gagal listByTask:', error.code);
      throw new RepositoryError('Gagal mengambil daftar komentar.', error.code);
    }

    const results: Comment[] = [];
    for (const row of (data ?? []) as CommentRecord[]) {
      const entity = commentFromRecord(row);
      if (entity) results.push(entity);
    }
    return results;
  }

  async create(data: CommentCreateInput): Promise<Comment> {
    const { data: row, error } = await this.supabase
      .from('comments')
      .insert({
        task_id: data.taskId,
        author_id: data.authorId,
        content: data.content,
      })
      .select(COLUMNS)
      .single();

    if (error) {
      console.error('[repo/comment] gagal create:', error.code);
      throw new RepositoryError('Gagal menambah komentar.', error.code);
    }

    const entity = commentFromRecord(row as CommentRecord);
    if (!entity) throw new RepositoryError('Gagal membuat entitas komentar dari baris baru.');
    return entity;
  }

  async update(comment: Comment): Promise<Comment> {
    const { data: row, error } = await this.supabase
      .from('comments')
      .update({ content: comment.content })
      .eq('id', comment.id)
      .select(COLUMNS)
      .maybeSingle();

    if (error) {
      console.error('[repo/comment] gagal update:', error.code);
      throw new RepositoryError('Gagal memperbarui komentar.', error.code);
    }
    if (!row) throw new RepositoryError('Komentar tidak ditemukan saat pembaruan.');

    const entity = commentFromRecord(row as CommentRecord);
    if (!entity) throw new RepositoryError('Data komentar hasil pembaruan tidak valid.');
    return entity;
  }

  async delete(id: string): Promise<boolean> {
    const { data, error } = await this.supabase
      .from('comments')
      .delete()
      .eq('id', id)
      .select('id');

    if (error) {
      console.error('[repo/comment] gagal delete:', error.code);
      throw new RepositoryError('Gagal menghapus komentar.', error.code);
    }

    return Boolean(data && data.length > 0);
  }
}
