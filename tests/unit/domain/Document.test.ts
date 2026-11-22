/**
 * Unit test entitas Document (M6, US-C1/C2).
 */

import { describe, it, expect } from 'vitest';
import { Document, documentFromRecord, type DocumentRecord } from '@/domain/entities/Document';
import { DomainValidationError } from '@/domain/DomainValidationError';

const NOW = '2026-11-22T00:00:00Z';

function record(overrides: Partial<DocumentRecord> = {}): DocumentRecord {
  return {
    id: 'doc-1',
    workspace_id: 'ws-1',
    created_by: 'user-1',
    title: 'Judul',
    content: 'Isi',
    category: null,
    created_at: NOW,
    updated_at: NOW,
    ...overrides,
  };
}

describe('Document', () => {
  it('memangkas judul dan kategori, kategori kosong menjadi null', () => {
    const document = new Document('doc-1', 'ws-1', 'user-1', '  Judul  ', ' Isi ', '  ', NOW, NOW);
    expect(document.title).toBe('Judul');
    expect(document.content).toBe(' Isi ');
    expect(document.category).toBeNull();
  });

  it('menolak judul kosong/terlalu panjang, isi > 50000, kategori > 40', () => {
    expect(() => new Document('doc-1', 'ws-1', 'user-1', '   ', '', null, NOW, NOW))
      .toThrow(DomainValidationError);
    expect(() => new Document('doc-1', 'ws-1', 'user-1', 'x'.repeat(121), '', null, NOW, NOW))
      .toThrow(DomainValidationError);
    expect(() => new Document('doc-1', 'ws-1', 'user-1', 'Judul', 'x'.repeat(50001), null, NOW, NOW))
      .toThrow(DomainValidationError);
    expect(() => new Document('doc-1', 'ws-1', 'user-1', 'Judul', '', 'x'.repeat(41), NOW, NOW))
      .toThrow(DomainValidationError);
  });

  it('menolak id/workspace/pembuat kosong', () => {
    expect(() => new Document(' ', 'ws-1', 'user-1', 'Judul', '', null, NOW, NOW))
      .toThrow(DomainValidationError);
    expect(() => new Document('doc-1', ' ', 'user-1', 'Judul', '', null, NOW, NOW))
      .toThrow(DomainValidationError);
    expect(() => new Document('doc-1', 'ws-1', ' ', 'Judul', '', null, NOW, NOW))
      .toThrow(DomainValidationError);
  });

  it('changeTitle memvalidasi dan memangkas', () => {
    const document = new Document('doc-1', 'ws-1', 'user-1', 'Awal', '', null, NOW, NOW);
    document.changeTitle('  Baru  ');
    expect(document.title).toBe('Baru');
    expect(() => document.changeTitle('')).toThrow(DomainValidationError);
  });

  it('changeContent memvalidasi batas 50000', () => {
    const document = new Document('doc-1', 'ws-1', 'user-1', 'Awal', '', null, NOW, NOW);
    document.changeContent('x'.repeat(50000));
    expect(document.content).toHaveLength(50000);
    expect(() => document.changeContent('x'.repeat(50001))).toThrow(DomainValidationError);
  });

  it('changeCategory memangkas dan mengosongkan kategori', () => {
    const document = new Document('doc-1', 'ws-1', 'user-1', 'Awal', '', null, NOW, NOW);
    document.changeCategory('  Catatan  ');
    expect(document.category).toBe('Catatan');
    document.changeCategory('   ');
    expect(document.category).toBeNull();
    document.changeCategory(null);
    expect(document.category).toBeNull();
    expect(() => document.changeCategory('x'.repeat(41))).toThrow(DomainValidationError);
  });
});

describe('documentFromRecord', () => {
  it('mengembalikan entitas untuk data valid', () => {
    const document = documentFromRecord(record());
    expect(document?.id).toBe('doc-1');
    expect(document?.workspaceId).toBe('ws-1');
  });

  it('mengembalikan null untuk data tidak valid', () => {
    expect(documentFromRecord(record({ title: '' }))).toBeNull();
    expect(documentFromRecord(record({ content: 'x'.repeat(50001) }))).toBeNull();
    expect(documentFromRecord(record({ category: 'x'.repeat(41) }))).toBeNull();
  });
});
