/**
 * DocumentService (M6, US-C1/C2).
 * Semua anggota boleh melihat, membuat, dan mengubah dokumen.
 * Hapus: Owner/Admin semua dokumen, Member hanya miliknya (lewat PermissionPolicy).
 * Non-anggota atau dokumen tidak ada -> NOT_FOUND (tidak membocorkan keberadaan).
 */

import type {
  DocumentRepository,
  DocumentListFilters,
  DocumentSummary,
} from '@/repositories/interfaces/DocumentRepository';
import type { WorkspaceRepository } from '@/repositories/interfaces/WorkspaceRepository';
import type { ProfileRepository } from '@/repositories/interfaces/ProfileRepository';
import type { Document } from '@/domain/entities/Document';
import { PolicyFactory } from '@/domain/factories/PolicyFactory';
import { DomainValidationError } from '@/domain/DomainValidationError';
import { RepositoryError } from '@/repositories/RepositoryError';
import { ok, fail, type Result } from '@/lib/result';

export interface DocumentSummaryResponse extends DocumentSummary {
  createdByName: string;
}

export interface DocumentResponse {
  id: string;
  workspaceId: string;
  createdBy: string;
  createdByName: string;
  title: string;
  content: string;
  category: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateDocumentParams {
  title: string;
  content?: string;
  category?: string | null;
}

export interface UpdateDocumentParams {
  title?: string;
  content?: string;
  category?: string | null;
}

export class DocumentService {
  constructor(
    private readonly documentRepository: DocumentRepository,
    private readonly workspaceRepository: WorkspaceRepository,
    private readonly profileRepository: ProfileRepository,
  ) {}

  private handleCatch(error: unknown): Result<never> {
    if (error instanceof DomainValidationError) {
      return fail('VALIDATION_ERROR', error.message);
    }
    if (error instanceof RepositoryError) {
      console.error('[service/document] kegagalan repository:', error.code);
      return fail('INTERNAL', 'Terjadi kesalahan pada sistem. Silakan coba lagi.');
    }
    console.error('[service/document] terjadi error:', error instanceof Error ? error.message : error);
    return fail('INTERNAL', 'Terjadi kesalahan pada sistem. Silakan coba lagi.');
  }

  /** Nama pembuat via kueri datar; gagal -> fallback tanpa menggagalkan daftar. */
  private async creatorNames(ids: string[]): Promise<Map<string, string>> {
    try {
      return await this.profileRepository.listDisplayNames(Array.from(new Set(ids)));
    } catch {
      return new Map();
    }
  }

  private toSummary(summary: DocumentSummary, names: Map<string, string>): DocumentSummaryResponse {
    return {
      ...summary,
      createdByName: names.get(summary.createdBy) ?? 'Pengguna',
    };
  }

  private toResponse(document: Document, names: Map<string, string>): DocumentResponse {
    return {
      id: document.id,
      workspaceId: document.workspaceId,
      createdBy: document.createdBy,
      createdByName: names.get(document.createdBy) ?? 'Pengguna',
      title: document.title,
      content: document.content,
      category: document.category,
      createdAt: document.createdAt,
      updatedAt: document.updatedAt,
    };
  }

  /** Daftar dokumen workspace (semua anggota), urut terbaru diubah. */
  async list(
    userId: string,
    workspaceId: string,
    filters: DocumentListFilters,
  ): Promise<Result<DocumentSummaryResponse[]>> {
    try {
      const member = await this.workspaceRepository.findMember(workspaceId, userId);
      if (!member) return fail('NOT_FOUND', 'Workspace tidak ditemukan.');

      const summaries = await this.documentRepository.listByWorkspace(workspaceId, filters);
      const names = await this.creatorNames(summaries.map((summary) => summary.createdBy));
      return ok(summaries.map((summary) => this.toSummary(summary, names)));
    } catch (error) {
      return this.handleCatch(error);
    }
  }

  /** Detail dokumen (dengan isi); semua anggota boleh melihat. */
  async get(userId: string, documentId: string): Promise<Result<DocumentResponse>> {
    try {
      const document = await this.documentRepository.findById(documentId);
      if (!document) return fail('NOT_FOUND', 'Dokumen tidak ditemukan.');

      const member = await this.workspaceRepository.findMember(document.workspaceId, userId);
      if (!member) return fail('NOT_FOUND', 'Dokumen tidak ditemukan.');

      const names = await this.creatorNames([document.createdBy]);
      return ok(this.toResponse(document, names));
    } catch (error) {
      return this.handleCatch(error);
    }
  }

  /** Buat dokumen (semua anggota); created_by selalu dari sesi. */
  async create(
    userId: string,
    workspaceId: string,
    data: CreateDocumentParams,
  ): Promise<Result<DocumentResponse>> {
    try {
      const member = await this.workspaceRepository.findMember(workspaceId, userId);
      if (!member) return fail('NOT_FOUND', 'Workspace tidak ditemukan.');

      const policy = PolicyFactory.forRole(member.role);
      if (!policy.canWriteDocument()) {
        return fail('FORBIDDEN', 'Anda tidak berhak membuat dokumen.');
      }

      const created = await this.documentRepository.create({
        workspaceId,
        createdBy: userId,
        title: data.title,
        content: data.content ?? '',
        category: data.category ?? null,
      });

      const names = await this.creatorNames([created.createdBy]);
      return ok(this.toResponse(created, names));
    } catch (error) {
      return this.handleCatch(error);
    }
  }

  /** Ubah dokumen (semua anggota); field yang tidak dikirim tidak berubah. */
  async update(
    userId: string,
    documentId: string,
    data: UpdateDocumentParams,
  ): Promise<Result<DocumentResponse>> {
    try {
      const document = await this.documentRepository.findById(documentId);
      if (!document) return fail('NOT_FOUND', 'Dokumen tidak ditemukan.');

      const member = await this.workspaceRepository.findMember(document.workspaceId, userId);
      if (!member) return fail('NOT_FOUND', 'Dokumen tidak ditemukan.');

      const policy = PolicyFactory.forRole(member.role);
      if (!policy.canWriteDocument()) {
        return fail('FORBIDDEN', 'Anda tidak berhak mengubah dokumen.');
      }

      if (data.title !== undefined) document.changeTitle(data.title);
      if (data.content !== undefined) document.changeContent(data.content);
      if (data.category !== undefined) document.changeCategory(data.category);

      const updated = await this.documentRepository.update(document);
      const names = await this.creatorNames([updated.createdBy]);
      return ok(this.toResponse(updated, names));
    } catch (error) {
      return this.handleCatch(error);
    }
  }

  /** Hapus dokumen: cek policy lebih dulu, bukan mengandalkan 0 baris RLS. */
  async delete(userId: string, documentId: string): Promise<Result<null>> {
    try {
      const document = await this.documentRepository.findById(documentId);
      if (!document) return fail('NOT_FOUND', 'Dokumen tidak ditemukan.');

      const member = await this.workspaceRepository.findMember(document.workspaceId, userId);
      if (!member) return fail('NOT_FOUND', 'Dokumen tidak ditemukan.');

      const policy = PolicyFactory.forRole(member.role);
      if (!policy.canDeleteDocument(document.createdBy === userId)) {
        return fail('FORBIDDEN', 'Anda tidak berhak menghapus dokumen ini.');
      }

      const deleted = await this.documentRepository.delete(documentId);
      if (!deleted) return fail('NOT_FOUND', 'Dokumen tidak ditemukan.');
      return ok(null);
    } catch (error) {
      return this.handleCatch(error);
    }
  }
}
