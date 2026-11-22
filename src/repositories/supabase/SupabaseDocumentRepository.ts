/**
 * SupabaseDocumentRepository (M6, US-C1/C2).
 * Extends SupabaseBaseRepository, implements DocumentRepository.
 * Memakai klien milik pengguna (RLS berlaku).
 * Kueri datar: tanpa embed profiles; nama pembuat diambil Service.
 */

import { SupabaseBaseRepository } from '@/repositories/supabase/SupabaseBaseRepository';
import type {
  DocumentRepository,
  DocumentCreateInput,
  DocumentListFilters,
  DocumentSummary,
} from '@/repositories/interfaces/DocumentRepository';
import { Document, documentFromRecord, type DocumentRecord } from '@/domain/entities/Document';
import { RepositoryError } from '@/repositories/RepositoryError';
import type { SupabaseClient } from '@supabase/supabase-js';

const SUMMARY_COLUMNS = 'id, workspace_id, created_by, title, category, created_at, updated_at';
const FULL_COLUMNS = `${SUMMARY_COLUMNS}, content`;

interface DocumentSummaryRow {
  id: string;
  workspace_id: string;
  created_by: string;
  title: string;
  category: string | null;
  created_at: string;
  updated_at: string;
}

/** Escape wildcard LIKE agar teks pengguna dicari sebagai teks biasa. */
export function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}

export class SupabaseDocumentRepository
  extends SupabaseBaseRepository<Document>
  implements DocumentRepository
{
  constructor(supabase: SupabaseClient) {
    super(supabase);
  }

  async findById(id: string): Promise<Document | null> {
    const { data, error } = await this.supabase
      .from('documents')
      .select(FULL_COLUMNS)
      .eq('id', id)
      .maybeSingle();

    if (error) {
      console.error('[repo/document] gagal findById:', error.code);
      throw new RepositoryError('Gagal mengambil dokumen.', error.code);
    }
    if (!data) return null;

    const entity = documentFromRecord(data as DocumentRecord);
    if (!entity) throw new RepositoryError('Data dokumen korup di database.');
    return entity;
  }

  async listByWorkspace(
    workspaceId: string,
    filters: DocumentListFilters,
  ): Promise<DocumentSummary[]> {
    const q = filters.q?.trim();
    const category = filters.category?.trim();

    let query = this.supabase
      .from('documents')
      .select(SUMMARY_COLUMNS)
      .eq('workspace_id', workspaceId);

    if (q) query = query.ilike('title', `%${escapeLikePattern(q)}%`);
    if (category) query = query.eq('category', category);

    const { data, error } = await query.order('updated_at', { ascending: false });

    if (error) {
      console.error('[repo/document] gagal listByWorkspace:', error.code);
      throw new RepositoryError('Gagal mengambil daftar dokumen.', error.code);
    }

    return ((data ?? []) as DocumentSummaryRow[]).map((row) => ({
      id: row.id,
      workspaceId: row.workspace_id,
      createdBy: row.created_by,
      title: row.title,
      category: row.category,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  }

  async create(data: DocumentCreateInput): Promise<Document> {
    const { data: row, error } = await this.supabase
      .from('documents')
      .insert({
        workspace_id: data.workspaceId,
        created_by: data.createdBy,
        title: data.title,
        content: data.content,
        category: data.category,
      })
      .select(FULL_COLUMNS)
      .single();

    if (error) {
      console.error('[repo/document] gagal create:', error.code);
      throw new RepositoryError('Gagal membuat dokumen.', error.code);
    }

    const entity = documentFromRecord(row as DocumentRecord);
    if (!entity) throw new RepositoryError('Gagal membuat entitas dokumen dari baris baru.');
    return entity;
  }

  async update(document: Document): Promise<Document> {
    const { data: row, error } = await this.supabase
      .from('documents')
      .update({
        title: document.title,
        content: document.content,
        category: document.category,
      })
      .eq('id', document.id)
      .select(FULL_COLUMNS)
      .maybeSingle();

    if (error) {
      console.error('[repo/document] gagal update:', error.code);
      throw new RepositoryError('Gagal memperbarui dokumen.', error.code);
    }
    if (!row) throw new RepositoryError('Dokumen tidak ditemukan saat pembaruan.');

    const entity = documentFromRecord(row as DocumentRecord);
    if (!entity) throw new RepositoryError('Data dokumen hasil pembaruan tidak valid.');
    return entity;
  }

  async delete(id: string): Promise<boolean> {
    const { data, error } = await this.supabase
      .from('documents')
      .delete()
      .eq('id', id)
      .select('id');

    if (error) {
      console.error('[repo/document] gagal delete:', error.code);
      throw new RepositoryError('Gagal menghapus dokumen.', error.code);
    }

    return Boolean(data && data.length > 0);
  }
}
