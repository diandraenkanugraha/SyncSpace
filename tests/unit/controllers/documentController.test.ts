/**
 * Unit test DocumentController (M6, US-C1/C2).
 * Memeriksa urutan validasi (sesi -> UUID -> body/query) dan kode HTTP
 * tanpa database: sesi, createClient, dan DocumentService di-mock.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  list: vi.fn(),
  get: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
}));

vi.mock('@/lib/supabase/session', () => ({ getSession: mocks.getSession }));
vi.mock('@/lib/supabase/server', () => ({ createClient: vi.fn(async () => ({})) }));
vi.mock('@/services/DocumentService', () => ({
  DocumentService: class {
    list(...args: unknown[]) { return mocks.list(...args); }
    get(...args: unknown[]) { return mocks.get(...args); }
    create(...args: unknown[]) { return mocks.create(...args); }
    update(...args: unknown[]) { return mocks.update(...args); }
    delete(...args: unknown[]) { return mocks.delete(...args); }
  },
}));

import {
  listDocuments,
  createDocument,
  getDocument,
  updateDocument,
  deleteDocument,
} from '@/controllers/documentController';

const VALID_WS = '11111111-1111-4111-8111-111111111111';
const VALID_DOC = '22222222-2222-4222-8222-222222222222';

function context(id: string) {
  return { params: Promise.resolve({ id }) };
}

function jsonRequest(url: string, method: string, body: unknown): NextRequest {
  return new NextRequest(url, {
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getSession.mockResolvedValue({ userId: 'user-1', email: 'user@test.com' });
  mocks.list.mockResolvedValue({ ok: true, data: [] });
  mocks.get.mockResolvedValue({ ok: true, data: { id: VALID_DOC } });
  mocks.create.mockResolvedValue({ ok: true, data: { id: VALID_DOC } });
  mocks.update.mockResolvedValue({ ok: true, data: { id: VALID_DOC } });
  mocks.delete.mockResolvedValue({ ok: true, data: null });
});

describe('listDocuments', () => {
  it('tanpa sesi -> 401 sebelum validasi apa pun', async () => {
    mocks.getSession.mockResolvedValue(null);
    const response = await listDocuments(
      new NextRequest('http://localhost/api/workspaces/bukan-uuid/documents'),
      context('bukan-uuid'),
    );
    expect(response.status).toBe(401);
    expect(mocks.list).not.toHaveBeenCalled();
  });

  it('UUID tidak valid -> 400 sebelum query dan Service', async () => {
    const response = await listDocuments(
      new NextRequest('http://localhost/api/workspaces/bukan-uuid/documents?q=' + 'x'.repeat(101)),
      context('bukan-uuid'),
    );
    expect(response.status).toBe(400);
    expect(mocks.list).not.toHaveBeenCalled();
  });

  it('query q > 100 karakter -> 400 sebelum Service', async () => {
    const response = await listDocuments(
      new NextRequest(
        `http://localhost/api/workspaces/${VALID_WS}/documents?q=${'x'.repeat(101)}`,
      ),
      context(VALID_WS),
    );
    expect(response.status).toBe(400);
    expect(mocks.list).not.toHaveBeenCalled();
  });

  it('sukses -> 200 dan meneruskan q/category ke Service', async () => {
    const response = await listDocuments(
      new NextRequest(
        `http://localhost/api/workspaces/${VALID_WS}/documents?q=rapat&category=Catatan`,
      ),
      context(VALID_WS),
    );
    expect(response.status).toBe(200);
    expect(mocks.list).toHaveBeenCalledWith('user-1', VALID_WS, {
      q: 'rapat',
      category: 'Catatan',
    });
  });
});

describe('createDocument', () => {
  it('body bukan JSON -> 400', async () => {
    const response = await createDocument(
      new NextRequest(`http://localhost/api/workspaces/${VALID_WS}/documents`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{',
      }),
      context(VALID_WS),
    );
    expect(response.status).toBe(400);
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it('judul kosong -> 400 sebelum Service', async () => {
    const response = await createDocument(
      jsonRequest(`http://localhost/api/workspaces/${VALID_WS}/documents`, 'POST', {
        title: '   ',
      }),
      context(VALID_WS),
    );
    expect(response.status).toBe(400);
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it('sukses -> 200 dan data divalidasi/dipangkas', async () => {
    const response = await createDocument(
      jsonRequest(`http://localhost/api/workspaces/${VALID_WS}/documents`, 'POST', {
        title: '  Judul  ',
        content: 'Isi',
        category: '  Catatan  ',
      }),
      context(VALID_WS),
    );
    expect(response.status).toBe(200);
    expect(mocks.create).toHaveBeenCalledWith('user-1', VALID_WS, {
      title: 'Judul',
      content: 'Isi',
      category: 'Catatan',
    });
  });
});

describe('getDocument', () => {
  it('UUID tidak valid -> 400 sebelum Service', async () => {
    const response = await getDocument(
      new NextRequest('http://localhost/api/documents/bukan-uuid'),
      context('bukan-uuid'),
    );
    expect(response.status).toBe(400);
    expect(mocks.get).not.toHaveBeenCalled();
  });

  it('sukses -> 200', async () => {
    const response = await getDocument(
      new NextRequest(`http://localhost/api/documents/${VALID_DOC}`),
      context(VALID_DOC),
    );
    expect(response.status).toBe(200);
    expect(mocks.get).toHaveBeenCalledWith('user-1', VALID_DOC);
  });
});

describe('updateDocument', () => {
  it('tanpa field -> 400 sebelum Service', async () => {
    const response = await updateDocument(
      jsonRequest(`http://localhost/api/documents/${VALID_DOC}`, 'PATCH', {}),
      context(VALID_DOC),
    );
    expect(response.status).toBe(400);
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it('sukses PATCH parsial -> 200', async () => {
    const response = await updateDocument(
      jsonRequest(`http://localhost/api/documents/${VALID_DOC}`, 'PATCH', { title: 'Baru' }),
      context(VALID_DOC),
    );
    expect(response.status).toBe(200);
    expect(mocks.update).toHaveBeenCalledWith('user-1', VALID_DOC, { title: 'Baru' });
  });
});

describe('deleteDocument', () => {
  it('sukses -> 200', async () => {
    const response = await deleteDocument(
      new NextRequest(`http://localhost/api/documents/${VALID_DOC}`, { method: 'DELETE' }),
      context(VALID_DOC),
    );
    expect(response.status).toBe(200);
    expect(mocks.delete).toHaveBeenCalledWith('user-1', VALID_DOC);
  });

  it('Service FORBIDDEN -> 403', async () => {
    mocks.delete.mockResolvedValue({
      ok: false,
      error: { code: 'FORBIDDEN', message: 'Anda tidak berhak menghapus dokumen ini.' },
    });
    const response = await deleteDocument(
      new NextRequest(`http://localhost/api/documents/${VALID_DOC}`, { method: 'DELETE' }),
      context(VALID_DOC),
    );
    expect(response.status).toBe(403);
  });

  it('Service NOT_FOUND -> 404', async () => {
    mocks.delete.mockResolvedValue({
      ok: false,
      error: { code: 'NOT_FOUND', message: 'Dokumen tidak ditemukan.' },
    });
    const response = await deleteDocument(
      new NextRequest(`http://localhost/api/documents/${VALID_DOC}`, { method: 'DELETE' }),
      context(VALID_DOC),
    );
    expect(response.status).toBe(404);
  });
});
