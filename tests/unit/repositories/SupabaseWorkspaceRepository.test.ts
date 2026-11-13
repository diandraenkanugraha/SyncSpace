/**
 * Unit test SupabaseWorkspaceRepository (fokus addMember dua tahap: insert lalu findMember).
 */

import { describe, it, expect, vi } from 'vitest';
import { SupabaseWorkspaceRepository } from '@/repositories/supabase/SupabaseWorkspaceRepository';
import { MemberRole } from '@/domain/enums/MemberRole';
import { RepositoryError } from '@/repositories/RepositoryError';
import type { SupabaseClient } from '@supabase/supabase-js';

describe('SupabaseWorkspaceRepository', () => {
  describe('addMember()', () => {
    it('sukses: insert select user_id saja lalu panggil findMember', async () => {
      const insertedRow = { user_id: 'u-123' };
      const memberProfileRow = {
        user_id: 'u-123',
        role: 'member',
        joined_at: new Date().toISOString(),
        profiles: { display_name: 'Test User', email: 'test@example.com' },
      };

      const mockFrom = vi.fn().mockImplementation((table: string) => {
        if (table === 'workspace_members') {
          return {
            insert: vi.fn().mockReturnValue({
              select: vi.fn().mockReturnValue({
                single: vi.fn().mockResolvedValue({ data: insertedRow, error: null }),
              }),
            }),
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  maybeSingle: vi.fn().mockResolvedValue({ data: memberProfileRow, error: null }),
                }),
              }),
            }),
          };
        }
        return {};
      });

      const mockSupabase = { from: mockFrom } as unknown as SupabaseClient;
      const repo = new SupabaseWorkspaceRepository(mockSupabase);

      const member = await repo.addMember('ws-1', 'u-123', MemberRole.Member);

      expect(member.userId).toBe('u-123');
      expect(member.displayName).toBe('Test User');
      expect(member.email).toBe('test@example.com');
      expect(member.role).toBe(MemberRole.Member);
      expect(mockFrom).toHaveBeenCalledWith('workspace_members');
    });

    it('gagal insert -> lempar RepositoryError', async () => {
      const mockFrom = vi.fn().mockReturnValue({
        insert: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({
              data: null,
              error: { code: '23505', message: 'duplicate key' },
            }),
          }),
        }),
      });

      const mockSupabase = { from: mockFrom } as unknown as SupabaseClient;
      const repo = new SupabaseWorkspaceRepository(mockSupabase);

      await expect(repo.addMember('ws-1', 'u-123', MemberRole.Member)).rejects.toThrow(
        RepositoryError,
      );
    });

    it('insert sukses tapi findMember null -> lempar RepositoryError', async () => {
      const mockFrom = vi.fn().mockImplementation((table: string) => {
        if (table === 'workspace_members') {
          return {
            insert: vi.fn().mockReturnValue({
              select: vi.fn().mockReturnValue({
                single: vi.fn().mockResolvedValue({ data: { user_id: 'u-123' }, error: null }),
              }),
            }),
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
                }),
              }),
            }),
          };
        }
        return {};
      });

      const mockSupabase = { from: mockFrom } as unknown as SupabaseClient;
      const repo = new SupabaseWorkspaceRepository(mockSupabase);

      await expect(repo.addMember('ws-1', 'u-123', MemberRole.Member)).rejects.toThrow(
        'Data anggota tidak ditemukan setelah ditambahkan.',
      );
    });
  });
});
