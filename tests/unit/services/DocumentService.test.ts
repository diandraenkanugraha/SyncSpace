/**
 * Unit test DocumentService (M6, US-C1/C2) dengan repository palsu in-memory.
 * Menutupi semua peran x semua aksi, non-anggota 404, izin hapus, PATCH parsial,
 * created_by dari sesi, dan fallback nama pembuat.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { DocumentService } from '@/services/DocumentService';
import { InMemoryDocumentRepository } from '../../fakes/InMemoryDocumentRepository';
import { InMemoryWorkspaceRepository } from '../../fakes/InMemoryWorkspaceRepository';
import { InMemoryProfileRepository } from '../../fakes/InMemoryProfileRepository';
import { Document } from '@/domain/entities/Document';
import { Workspace } from '@/domain/entities/Workspace';
import { WorkspaceMember } from '@/domain/entities/WorkspaceMember';
import { MemberRole } from '@/domain/enums/MemberRole';
import { WorkspaceType } from '@/domain/enums/WorkspaceType';
import { ThemePreference } from '@/domain/enums/ThemePreference';

const NOW = '2026-11-22T00:00:00Z';
const OWNER = 'owner-1';
const ADMIN = 'admin-1';
const MEMBER = 'member-1';
const STRANGER = 'orang-lain';
const ALL_MEMBERS = [OWNER, ADMIN, MEMBER];

let documentRepo: InMemoryDocumentRepository;
let wsRepo: InMemoryWorkspaceRepository;
let profileRepo: InMemoryProfileRepository;
let service: DocumentService;

function seedProfile(id: string, displayName: string): void {
  profileRepo.seed({
    id,
    email: `${id}@test.com`,
    displayName,
    themePreference: ThemePreference.System,
    avatarUrl: null,
    createdAt: NOW,
  });
}

function seedDocument(
  id: string,
  createdBy: string,
  title: string,
  content = 'Isi',
  category: string | null = null,
  updatedAt = NOW,
): Document {
  const document = new Document(id, 'ws-1', createdBy, title, content, category, NOW, updatedAt);
  return documentRepo.seed(document);
}

beforeEach(() => {
  documentRepo = new InMemoryDocumentRepository();
  wsRepo = new InMemoryWorkspaceRepository();
  profileRepo = new InMemoryProfileRepository();
  service = new DocumentService(documentRepo, wsRepo, profileRepo);

  wsRepo.seed(new Workspace('ws-1', OWNER, 'Grup', null, WorkspaceType.Group, NOW, NOW));
  wsRepo.seedMember('ws-1', new WorkspaceMember(OWNER, 'Owner', 'owner@test.com', MemberRole.Owner, NOW));
  wsRepo.seedMember('ws-1', new WorkspaceMember(ADMIN, 'Admin', 'admin@test.com', MemberRole.Admin, NOW));
  wsRepo.seedMember('ws-1', new WorkspaceMember(MEMBER, 'Member', 'member@test.com', MemberRole.Member, NOW));

  seedProfile(OWNER, 'Owner');
  seedProfile(ADMIN, 'Admin');
  seedProfile(MEMBER, 'Member');

  seedDocument('doc-owner', OWNER, 'Rapat Owner', 'Isi owner', 'Catatan', '2026-11-22T01:00:00Z');
  seedDocument('doc-member', MEMBER, 'Rapat Member', 'Isi member', null, '2026-11-22T02:00:00Z');
});

describe('DocumentService.list()', () => {
  it('semua peran anggota dapat melihat daftar, urut terbaru diubah', async () => {
    for (const userId of ALL_MEMBERS) {
      const result = await service.list(userId, 'ws-1', {});
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.data.map((document) => document.id)).toEqual(['doc-member', 'doc-owner']);
        expect('content' in result.data[0]).toBe(false);
      }
    }
  });

  it('meneruskan filter pencarian dan kategori ke repository', async () => {
    const result = await service.list(MEMBER, 'ws-1', { q: 'rapat', category: 'Catatan' });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data).toHaveLength(1);
      expect(result.data[0].id).toBe('doc-owner');
    }
  });

  it('non-anggota -> NOT_FOUND, bukan daftar kosong', async () => {
    const result = await service.list(STRANGER, 'ws-1', {});
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('NOT_FOUND');
  });
});

describe('DocumentService.get()', () => {
  it('semua peran anggota dapat melihat detail dengan isi', async () => {
    for (const userId of ALL_MEMBERS) {
      const result = await service.get(userId, 'doc-owner');
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.data.content).toBe('Isi owner');
        expect(result.data.createdByName).toBe('Owner');
      }
    }
  });

  it('dokumen tidak ada -> NOT_FOUND', async () => {
    const result = await service.get(MEMBER, 'doc-tidak-ada');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('NOT_FOUND');
  });

  it('non-anggota -> NOT_FOUND', async () => {
    const result = await service.get(STRANGER, 'doc-owner');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('NOT_FOUND');
  });

  it('nama pembuat tidak ditemukan -> fallback "Pengguna"', async () => {
    profileRepo.profiles.delete(OWNER);
    const result = await service.get(MEMBER, 'doc-owner');
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.createdByName).toBe('Pengguna');
  });
});

describe('DocumentService.create()', () => {
  it('semua peran anggota dapat membuat; created_by dari sesi', async () => {
    for (const userId of ALL_MEMBERS) {
      const result = await service.create(userId, 'ws-1', {
        title: '  Dokumen Baru  ',
        content: 'Isi baru',
        category: '  Catatan  ',
      });
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.data.createdBy).toBe(userId);
        expect(result.data.title).toBe('Dokumen Baru');
        expect(result.data.category).toBe('Catatan');
        expect(documentRepo.documents.get(result.data.id)?.createdBy).toBe(userId);
      }
    }
  });

  it('non-anggota -> NOT_FOUND dan tidak membuat baris', async () => {
    const result = await service.create(STRANGER, 'ws-1', { title: 'Dokumen' });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('NOT_FOUND');
    expect(documentRepo.documents.size).toBe(2);
  });

  it('judul tidak valid -> VALIDATION_ERROR', async () => {
    const result = await service.create(MEMBER, 'ws-1', { title: '   ' });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('DocumentService.update()', () => {
  it('semua peran anggota dapat mengubah dokumen milik orang lain', async () => {
    for (const userId of ALL_MEMBERS) {
      const result = await service.update(userId, 'doc-owner', { title: `Diubah ${userId}` });
      expect(result.ok).toBe(true);
      if (result.ok) expect(result.data.title).toBe(`Diubah ${userId}`);
    }
  });

  it('PATCH parsial: field yang tidak dikirim tidak berubah', async () => {
    const result = await service.update(MEMBER, 'doc-owner', { title: 'Judul Saja' });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.title).toBe('Judul Saja');
      expect(result.data.content).toBe('Isi owner');
      expect(result.data.category).toBe('Catatan');
    }
  });

  it('category null atau kosong mengosongkan kategori', async () => {
    const first = await service.update(MEMBER, 'doc-owner', { category: null });
    expect(first.ok).toBe(true);
    if (first.ok) expect(first.data.category).toBeNull();

    const second = await service.update(MEMBER, 'doc-owner', { category: '   ' });
    expect(second.ok).toBe(true);
    if (second.ok) expect(second.data.category).toBeNull();
  });

  it('judul tidak valid -> VALIDATION_ERROR', async () => {
    const result = await service.update(MEMBER, 'doc-owner', { title: '' });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('VALIDATION_ERROR');
  });

  it('non-anggota -> NOT_FOUND', async () => {
    const result = await service.update(STRANGER, 'doc-owner', { title: 'Tidak boleh' });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('NOT_FOUND');
  });
});

describe('DocumentService.delete()', () => {
  it('semua peran dapat menghapus dokumen miliknya', async () => {
    for (const userId of ALL_MEMBERS) {
      const own = seedDocument(`doc-own-${userId}`, userId, `Milik ${userId}`);
      const result = await service.delete(userId, own.id);
      expect(result.ok).toBe(true);
      expect(documentRepo.documents.has(own.id)).toBe(false);
    }
  });

  it('Owner dan Admin dapat menghapus dokumen orang lain', async () => {
    const ownerResult = await service.delete(OWNER, 'doc-member');
    expect(ownerResult.ok).toBe(true);

    const adminResult = await service.delete(ADMIN, 'doc-owner');
    expect(adminResult.ok).toBe(true);
  });

  it('Member tidak dapat menghapus dokumen orang lain dan repository.delete tidak dipanggil', async () => {
    const result = await service.delete(MEMBER, 'doc-owner');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('FORBIDDEN');
    expect(documentRepo.deleteCalls).toBe(0);
    expect(documentRepo.documents.has('doc-owner')).toBe(true);
  });

  it('non-anggota -> NOT_FOUND dan repository.delete tidak dipanggil', async () => {
    const result = await service.delete(STRANGER, 'doc-owner');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('NOT_FOUND');
    expect(documentRepo.deleteCalls).toBe(0);
  });

  it('dokumen tidak ada -> NOT_FOUND', async () => {
    const result = await service.delete(MEMBER, 'doc-tidak-ada');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('NOT_FOUND');
    expect(documentRepo.deleteCalls).toBe(0);
  });
});
