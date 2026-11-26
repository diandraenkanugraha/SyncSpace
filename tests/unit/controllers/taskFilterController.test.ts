/**
 * Unit test TaskFilterController (M6, US-G1).
 * Menguji urutan validasi (sesi -> UUID -> query) dan kode HTTP tanpa database:
 * getSession, createClient, dan BoardService di-mock.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  listTasks: vi.fn(),
}));

vi.mock('@/lib/supabase/session', () => ({ getSession: mocks.getSession }));
vi.mock('@/lib/supabase/server', () => ({ createClient: vi.fn(async () => ({})) }));
vi.mock('@/services/BoardService', () => ({
  BoardService: class {
    listTasks(...args: unknown[]) {
      return mocks.listTasks(...args);
    }
  },
}));

import { listBoardTasks } from '@/controllers/taskFilterController';

const VALID_BOARD = '11111111-1111-4111-8111-111111111111';
const VALID_COL = '22222222-2222-4222-8222-222222222222';
const VALID_LABEL = '33333333-3333-4333-8333-333333333333';
const VALID_USER = '44444444-4444-4444-8444-444444444444';

function context(id: string) {
  return { params: Promise.resolve({ id }) };
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getSession.mockResolvedValue({ userId: 'user-1', email: 'user@test.com' });
  mocks.listTasks.mockResolvedValue({ ok: true, data: [] });
});

describe('listBoardTasks', () => {
  it('tanpa sesi -> 401 UNAUTHENTICATED sebelum validasi parameter apa pun', async () => {
    mocks.getSession.mockResolvedValue(null);
    const req = new NextRequest(`http://localhost/api/boards/bukan-uuid/tasks?q=${'a'.repeat(105)}`);
    const res = await listBoardTasks(req, context('bukan-uuid'));

    expect(res.status).toBe(401);
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    expect(mocks.listTasks).not.toHaveBeenCalled();
  });

  it('UUID board tidak valid -> 400 VALIDATION_ERROR sebelum query divalidasi', async () => {
    const req = new NextRequest(`http://localhost/api/boards/bukan-uuid/tasks?q=${'a'.repeat(105)}`);
    const res = await listBoardTasks(req, context('bukan-uuid'));

    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error.code).toBe('VALIDATION_ERROR');
    expect(json.error.message).toBe('ID board tidak valid.');
    expect(mocks.listTasks).not.toHaveBeenCalled();
  });

  it('query q melebihi 100 karakter -> 400 VALIDATION_ERROR', async () => {
    const req = new NextRequest(`http://localhost/api/boards/${VALID_BOARD}/tasks?q=${'x'.repeat(101)}`);
    const res = await listBoardTasks(req, context(VALID_BOARD));

    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error.code).toBe('VALIDATION_ERROR');
    expect(json.error.message).toBe('Pencarian maksimal 100 karakter.');
    expect(mocks.listTasks).not.toHaveBeenCalled();
  });

  it('query priority tidak valid -> 400 VALIDATION_ERROR', async () => {
    const req = new NextRequest(`http://localhost/api/boards/${VALID_BOARD}/tasks?priority=super`);
    const res = await listBoardTasks(req, context(VALID_BOARD));

    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error.code).toBe('VALIDATION_ERROR');
    expect(mocks.listTasks).not.toHaveBeenCalled();
  });

  it('query param kosong ("") atau null dianggap tanpa filter dan diteruskan sebagai objek TaskFilter murni', async () => {
    const req = new NextRequest(
      `http://localhost/api/boards/${VALID_BOARD}/tasks?q=&column=&label=&priority=&due=&assignee=`,
    );
    const res = await listBoardTasks(req, context(VALID_BOARD));

    expect(res.status).toBe(200);
    expect(mocks.listTasks).toHaveBeenCalledWith(
      'user-1',
      VALID_BOARD,
      {},
      expect.any(Date),
    );
  });

  it('sukses -> 200 dengan filter lengkap dan Cache-Control no-store', async () => {
    const req = new NextRequest(
      `http://localhost/api/boards/${VALID_BOARD}/tasks?q=desain&column=${VALID_COL}&label=${VALID_LABEL}&priority=high&due=overdue&assignee=${VALID_USER}`,
    );
    mocks.listTasks.mockResolvedValue({
      ok: true,
      data: [{ id: 'task-1', title: 'Desain Halaman' }],
    });

    const res = await listBoardTasks(req, context(VALID_BOARD));

    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    expect(mocks.listTasks).toHaveBeenCalledWith(
      'user-1',
      VALID_BOARD,
      {
        q: 'desain',
        column: VALID_COL,
        label: VALID_LABEL,
        priority: 'high',
        due: 'overdue',
        assignee: VALID_USER,
      },
      expect.any(Date),
    );
  });

  it('Service mengembalikan NOT_FOUND -> 404', async () => {
    mocks.listTasks.mockResolvedValue({
      ok: false,
      error: { code: 'NOT_FOUND', message: 'Board tidak ditemukan.' },
    });

    const req = new NextRequest(`http://localhost/api/boards/${VALID_BOARD}/tasks`);
    const res = await listBoardTasks(req, context(VALID_BOARD));

    expect(res.status).toBe(404);
    const json = await res.json();
    expect(json.error.code).toBe('NOT_FOUND');
    expect(json.error.message).toBe('Board tidak ditemukan.');
  });
});
