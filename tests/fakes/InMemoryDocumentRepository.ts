/**
 * Fake in-memory DocumentRepository untuk unit test Service (tanpa database).
 */

import type {
  DocumentRepository,
  DocumentCreateInput,
  DocumentListFilters,
  DocumentSummary,
} from '@/repositories/interfaces/DocumentRepository';
import { Document } from '@/domain/entities/Document';
import { RepositoryError } from '@/repositories/RepositoryError';

export class InMemoryDocumentRepository implements DocumentRepository {
  /** Dokumen: id -> Document entity. */
  readonly documents = new Map<string, Document>();

  failFind = false;
  failList = false;
  failCreate = false;
  failUpdate = false;
  failDelete = false;

  /** Jumlah pemanggilan delete; dipakai test izin. */
  deleteCalls = 0;

  async findById(id: string): Promise<Document | null> {
    if (this.failFind) throw new RepositoryError('Gagal mencari dokumen.');
    return this.documents.get(id) ?? null;
  }

  async listByWorkspace(
    workspaceId: string,
    filters: DocumentListFilters,
  ): Promise<DocumentSummary[]> {
    if (this.failList) throw new RepositoryError('Gagal mengambil dokumen.');
    const q = filters.q?.trim().toLowerCase();
    const category = filters.category?.trim();

    return Array.from(this.documents.values())
      .filter((document) => document.workspaceId === workspaceId)
      .filter((document) => !q || document.title.toLowerCase().includes(q))
      .filter((document) => !category || document.category === category)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((document) => ({
        id: document.id,
        workspaceId: document.workspaceId,
        createdBy: document.createdBy,
        title: document.title,
        category: document.category,
        createdAt: document.createdAt,
        updatedAt: document.updatedAt,
      }));
  }

  async create(data: DocumentCreateInput): Promise<Document> {
    if (this.failCreate) throw new RepositoryError('Gagal membuat dokumen.');
    const id = `doc-${this.documents.size + 1}`;
    const now = new Date(1700000000000 + this.documents.size * 1000).toISOString();
    const document = new Document(
      id,
      data.workspaceId,
      data.createdBy,
      data.title,
      data.content,
      data.category,
      now,
      now,
    );
    this.documents.set(id, document);
    return document;
  }

  async update(document: Document): Promise<Document> {
    if (this.failUpdate) throw new RepositoryError('Gagal memperbarui dokumen.');
    if (!this.documents.has(document.id)) throw new RepositoryError('Dokumen tidak ditemukan.');
    this.documents.set(document.id, document);
    return document;
  }

  async delete(id: string): Promise<boolean> {
    this.deleteCalls += 1;
    if (this.failDelete) throw new RepositoryError('Gagal menghapus dokumen.');
    return this.documents.delete(id);
  }

  /** Helper test: seed dokumen langsung. */
  seed(document: Document): Document {
    this.documents.set(document.id, document);
    return document;
  }
}
