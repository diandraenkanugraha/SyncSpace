/**
 * Unit test AnalyticsController (M6 Fase C, US-G2).
 * Memeriksa urutan validasi (sesi -> UUID), kode HTTP, dan Cache-Control
 * tanpa database: getSession, createClient, dan AnalyticsService di-mock.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  workspaceAnalytics: vi.fn(),
  dashboard: vi.fn(),
}));

vi.mock('@/lib/supabase/session', () => ({ getSession: mocks.getSession }));
vi.mock('@/lib/supabase/server', () => ({ createClient: vi.fn(async () => ({})) }));
vi.mock('@/services/AnalyticsService', () => ({
  AnalyticsService: class {
    workspaceAnalytics(...args: unknown[]) {
      return mocks.workspaceAnalytics(...args);
    }
    dashboard(...args: unknown[]) {
      return mocks.dashboard(...args);
    }
  },
}));

import { getWorkspaceAnalytics, getDashboard } from '@/controllers/analyticsController';

const VALID_WS = '11111111-1111-4111-8111-111111111111';

function context(id: string) {
  return { params: Promise.resolve({ id }) };
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getSession.mockResolvedValue({ userId: 'user-1', email: 'user@test.com' });
  mocks.workspaceAnalytics.mockResolvedValue({
    ok: true,
    data: { workspaceId: VALID_WS, summary: {}, tasksByColumn: [], recentActivity: [] },
  });
  mocks.dashboard.mockResolvedValue({ ok: true, data: { summary: {}, upcomingDeadlines: [] } });
});

describe('getWorkspaceAnalytics', () => {
  it('tanpa sesi -> 401 sebelum validasi UUID dan Service', async () => {
    mocks.getSession.mockResolvedValue(null);
    const response = await getWorkspaceAnalytics(
      new NextRequest('http://localhost/api/workspaces/bukan-uuid/analytics'),
      context('bukan-uuid'),
    );

    expect(response.status).toBe(401);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(mocks.workspaceAnalytics).not.toHaveBeenCalled();
  });

  it('UUID tidak valid -> 400 sebelum Service', async () => {
    const response = await getWorkspaceAnalytics(
      new NextRequest('http://localhost/api/workspaces/bukan-uuid/analytics'),
      context('bukan-uuid'),
    );

    expect(response.status).toBe(400);
    const json = await response.json();
    expect(json.error.code).toBe('VALIDATION_ERROR');
    expect(json.error.message).toBe('ID workspace tidak valid.');
    expect(mocks.workspaceAnalytics).not.toHaveBeenCalled();
  });

  it('sukses -> 200, no-store, meneruskan userId dan id', async () => {
    const response = await getWorkspaceAnalytics(
      new NextRequest(`http://localhost/api/workspaces/${VALID_WS}/analytics`),
      context(VALID_WS),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(mocks.workspaceAnalytics).toHaveBeenCalledWith(
      'user-1',
      VALID_WS,
      expect.any(Date),
    );
  });

  it('Service NOT_FOUND -> 404 dengan pesan Indonesia', async () => {
    mocks.workspaceAnalytics.mockResolvedValue({
      ok: false,
      error: { code: 'NOT_FOUND', message: 'Workspace tidak ditemukan.' },
    });

    const response = await getWorkspaceAnalytics(
      new NextRequest(`http://localhost/api/workspaces/${VALID_WS}/analytics`),
      context(VALID_WS),
    );

    expect(response.status).toBe(404);
    const json = await response.json();
    expect(json.error.message).toBe('Workspace tidak ditemukan.');
  });

  it('Service INTERNAL -> 500', async () => {
    mocks.workspaceAnalytics.mockResolvedValue({
      ok: false,
      error: { code: 'INTERNAL', message: 'Terjadi kesalahan pada sistem. Silakan coba lagi.' },
    });

    const response = await getWorkspaceAnalytics(
      new NextRequest(`http://localhost/api/workspaces/${VALID_WS}/analytics`),
      context(VALID_WS),
    );

    expect(response.status).toBe(500);
  });
});

describe('getDashboard', () => {
  it('tanpa sesi -> 401 sebelum Service', async () => {
    mocks.getSession.mockResolvedValue(null);
    const response = await getDashboard();

    expect(response.status).toBe(401);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(mocks.dashboard).not.toHaveBeenCalled();
  });

  it('sukses -> 200, no-store, meneruskan userId', async () => {
    const response = await getDashboard();

    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(mocks.dashboard).toHaveBeenCalledWith('user-1', expect.any(Date));
  });
});
