/**
 * SupabaseWorkspaceRepository (PRD Bagian 8.1, Class 5).
 * Extends SupabaseBaseRepository, implements WorkspaceRepository.
 * Memakai klien milik pengguna (RLS berlaku).
 * Mengembalikan entitas Workspace dan WorkspaceMember.
 * Melempar RepositoryError untuk error database tak terduga.
 */

import { SupabaseBaseRepository } from '@/repositories/supabase/SupabaseBaseRepository';
import type {
  WorkspaceRepository,
  WorkspaceWithRole,
  WorkspaceCreateInput,
} from '@/repositories/interfaces/WorkspaceRepository';
import { Workspace, workspaceFromRecord, type WorkspaceRecord } from '@/domain/entities/Workspace';
import { WorkspaceMember, memberFromRecord } from '@/domain/entities/WorkspaceMember';
import { parseMemberRole, MemberRole } from '@/domain/enums/MemberRole';
import { RepositoryError } from '@/repositories/RepositoryError';
import type { SupabaseClient } from '@supabase/supabase-js';

/** Ekstrak relasi many-to-one profiles dari Supabase embed. */
function extractProfile(profiles: unknown): { display_name: string; email: string } {
  if (Array.isArray(profiles) && profiles.length > 0) {
    return profiles[0] as { display_name: string; email: string };
  }
  if (profiles && typeof profiles === 'object' && 'display_name' in profiles && 'email' in profiles) {
    return profiles as { display_name: string; email: string };
  }
  throw new RepositoryError('Format data profil tidak valid dari database.');
}

/** Ekstrak relasi many-to-one workspaces dari Supabase embed. */
function extractWorkspaceRecord(ws: unknown): WorkspaceRecord {
  if (Array.isArray(ws) && ws.length > 0) {
    return ws[0] as WorkspaceRecord;
  }
  if (ws && typeof ws === 'object' && 'id' in ws && 'name' in ws) {
    return ws as WorkspaceRecord;
  }
  throw new RepositoryError('Format data workspace tidak valid dari database.');
}

export class SupabaseWorkspaceRepository
  extends SupabaseBaseRepository<Workspace>
  implements WorkspaceRepository
{
  constructor(supabase: SupabaseClient) {
    super(supabase);
  }

  async listForUser(userId: string): Promise<WorkspaceWithRole[]> {
    const { data, error } = await this.supabase
      .from('workspace_members')
      .select('role, workspaces!inner(id, owner_id, name, description, type, created_at, updated_at)')
      .eq('user_id', userId);

    if (error) {
      console.error('[repo/workspace] gagal listForUser:', error.code);
      throw new RepositoryError('Gagal mengambil daftar workspace.', error.code);
    }

    const results: WorkspaceWithRole[] = [];
    for (const row of data ?? []) {
      const wsRecord = extractWorkspaceRecord(row.workspaces);
      const wsEntity = workspaceFromRecord(wsRecord);
      if (!wsEntity) continue;
      const role = parseMemberRole(row.role) ?? MemberRole.Member;
      results.push({ workspace: wsEntity, myRole: role });
    }

    return results;
  }

  async findById(id: string): Promise<Workspace | null> {
    const { data, error } = await this.supabase
      .from('workspaces')
      .select('id, owner_id, name, description, type, created_at, updated_at')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      console.error('[repo/workspace] gagal findById:', error.code);
      throw new RepositoryError('Gagal mengambil detail workspace.', error.code);
    }
    if (!data) return null;

    const entity = workspaceFromRecord(data as WorkspaceRecord);
    if (!entity) throw new RepositoryError('Data workspace korup di database.');
    return entity;
  }

  async create(data: WorkspaceCreateInput): Promise<Workspace> {
    const { data: row, error } = await this.supabase
      .from('workspaces')
      .insert({
        owner_id: data.ownerId,
        name: data.name,
        description: data.description,
        type: 'group',
      })
      .select('id, owner_id, name, description, type, created_at, updated_at')
      .single();

    if (error) {
      console.error('[repo/workspace] gagal create:', error.code);
      throw new RepositoryError('Gagal membuat workspace.', error.code);
    }

    const entity = workspaceFromRecord(row as WorkspaceRecord);
    if (!entity) throw new RepositoryError('Gagal membuat entitas workspace dari baris baru.');
    return entity;
  }

  async update(workspace: Workspace): Promise<Workspace> {
    const { data: row, error } = await this.supabase
      .from('workspaces')
      .update({
        name: workspace.name,
        description: workspace.description,
      })
      .eq('id', workspace.id)
      .select('id, owner_id, name, description, type, created_at, updated_at')
      .maybeSingle();

    if (error) {
      console.error('[repo/workspace] gagal update:', error.code);
      throw new RepositoryError('Gagal memperbarui workspace.', error.code);
    }
    if (!row) throw new RepositoryError('Workspace tidak ditemukan saat pembaruan.');

    const entity = workspaceFromRecord(row as WorkspaceRecord);
    if (!entity) throw new RepositoryError('Data workspace hasil pembaruan tidak valid.');
    return entity;
  }

  async delete(id: string): Promise<boolean> {
    const { data, error } = await this.supabase
      .from('workspaces')
      .delete()
      .eq('id', id)
      .select('id');

    if (error) {
      console.error('[repo/workspace] gagal delete:', error.code);
      throw new RepositoryError('Gagal menghapus workspace.', error.code);
    }

    return Boolean(data && data.length > 0);
  }

  async listMembers(workspaceId: string): Promise<WorkspaceMember[]> {
    const { data, error } = await this.supabase
      .from('workspace_members')
      .select('user_id, role, joined_at, profiles!inner(display_name, email)')
      .eq('workspace_id', workspaceId);

    if (error) {
      console.error('[repo/workspace] gagal listMembers:', error.code);
      throw new RepositoryError('Gagal mengambil daftar anggota.', error.code);
    }

    const results: WorkspaceMember[] = [];
    for (const row of data ?? []) {
      const prof = extractProfile(row.profiles);
      const member = memberFromRecord({
        user_id: row.user_id,
        display_name: prof.display_name,
        email: prof.email,
        role: row.role,
        joined_at: row.joined_at,
      });
      if (member) results.push(member);
    }

    return results;
  }

  async findMember(workspaceId: string, userId: string): Promise<WorkspaceMember | null> {
    const { data, error } = await this.supabase
      .from('workspace_members')
      .select('user_id, role, joined_at, profiles!inner(display_name, email)')
      .eq('workspace_id', workspaceId)
      .eq('user_id', userId)
      .maybeSingle();

    if (error) {
      console.error('[repo/workspace] gagal findMember:', error.code);
      throw new RepositoryError('Gagal mencari anggota.', error.code);
    }
    if (!data) return null;

    const prof = extractProfile(data.profiles);
    return memberFromRecord({
      user_id: data.user_id,
      display_name: prof.display_name,
      email: prof.email,
      role: data.role,
      joined_at: data.joined_at,
    });
  }

  async addMember(workspaceId: string, userId: string, role: MemberRole): Promise<WorkspaceMember> {
    const { error } = await this.supabase
      .from('workspace_members')
      .insert({ workspace_id: workspaceId, user_id: userId, role })
      .select('user_id')
      .single();

    if (error) {
      console.error('[repo/workspace] gagal addMember:', error.code);
      throw new RepositoryError('Gagal menambah anggota.', error.code);
    }

    const member = await this.findMember(workspaceId, userId);
    if (!member) {
      throw new RepositoryError('Data anggota tidak ditemukan setelah ditambahkan.');
    }
    return member;
  }

  async updateMemberRole(workspaceId: string, member: WorkspaceMember): Promise<WorkspaceMember> {
    const { data: row, error } = await this.supabase
      .from('workspace_members')
      .update({ role: member.role })
      .eq('workspace_id', workspaceId)
      .eq('user_id', member.userId)
      .select('user_id, role, joined_at, profiles!inner(display_name, email)')
      .maybeSingle();

    if (error) {
      console.error('[repo/workspace] gagal updateMemberRole:', error.code);
      throw new RepositoryError('Gagal mengubah peran anggota.', error.code);
    }
    if (!row) throw new RepositoryError('Anggota tidak ditemukan saat pembaruan peran.');

    const prof = extractProfile(row.profiles);
    const updated = memberFromRecord({
      user_id: row.user_id,
      display_name: prof.display_name,
      email: prof.email,
      role: row.role,
      joined_at: row.joined_at,
    });
    if (!updated) throw new RepositoryError('Data anggota hasil ubah peran tidak valid.');
    return updated;
  }

  async removeMember(workspaceId: string, userId: string): Promise<boolean> {
    const { data, error } = await this.supabase
      .from('workspace_members')
      .delete()
      .eq('workspace_id', workspaceId)
      .eq('user_id', userId)
      .select('id');

    if (error) {
      console.error('[repo/workspace] gagal removeMember:', error.code);
      throw new RepositoryError('Gagal menghapus anggota.', error.code);
    }

    return Boolean(data && data.length > 0);
  }
}
