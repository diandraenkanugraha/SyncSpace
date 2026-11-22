/**
 * Interface DocumentRepository (M6, US-C1/C2).
 * Kontrak akses data dokumen. Galat dilempar sebagai RepositoryError.
 */

import type { Repository } from '@/repositories/interfaces/Repository';
import type { Document } from '@/domain/entities/Document';

/** Ringkasan dokumen untuk daftar: tanpa isi (content). */
export interface DocumentSummary {
  id: string;
  workspaceId: string;
  createdBy: string;
  title: string;
  category: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Filter daftar dokumen (US-C2). */
export interface DocumentListFilters {
  q?: string;
  category?: string;
}

/** Input pembuatan dokumen; createdBy berasal dari sesi. */
export interface DocumentCreateInput {
  workspaceId: string;
  createdBy: string;
  title: string;
  content: string;
  category: string | null;
}

export interface DocumentRepository extends Repository<Document> {
  /** Daftar ringkasan satu workspace, urut updated_at menurun. */
  listByWorkspace(workspaceId: string, filters: DocumentListFilters): Promise<DocumentSummary[]>;

  /** Simpan dokumen baru. */
  create(data: DocumentCreateInput): Promise<Document>;

  /** Simpan perubahan judul/isi/kategori. */
  update(document: Document): Promise<Document>;

  /** Hapus dokumen; false jika 0 baris terhapus (RLS menolak). */
  delete(id: string): Promise<boolean>;
}
