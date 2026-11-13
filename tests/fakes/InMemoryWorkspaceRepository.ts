/**
 * Fake in-memory WorkspaceRepository untuk unit test Service (tanpa database).
 * Implementasi WorkspaceRepository interface — bukti polimorfisme.
 * Mengembalikan entitas Workspace dan WorkspaceMember.
 */

import type {
  WorkspaceRepository,
  WorkspaceWithRole,
  WorkspaceCreateInput,
} from '@/repositories/interfaces/WorkspaceRepository';
import { Workspace } from '@/domain/entities/Workspace';
import { WorkspaceMember } from '@/domain/entities/WorkspaceMember';
import { WorkspaceType } from '@/domain/enums/WorkspaceType';
import { MemberRole } from '@/domain/enums/MemberRole';
import { RepositoryError } from '@/repositories/RepositoryError';

export class InMemoryWorkspaceRepository implements WorkspaceRepository {
  /** Workspace: id -> Workspace entity. */
  readonly workspaces = new Map<string, Workspace>();
  /** Anggota: workspaceId -> Map<userId, WorkspaceMember entity>. */
  readonly members = new Map<string, Map<string, WorkspaceMember>>();

  failList = false;
  failFind = false;
  failCreate = false;
  failUpdate = false;
  failDelete = false;
  failListMembers = false;
  failFindMember = false;
  failAddMember = false;
  failUpdateMemberRole = false;
  failRemoveMember = false;

  async listForUser(userId: string): Promise<WorkspaceWithRole[]> {
    if (this.failList) throw new RepositoryError('Gagal mengambil daftar workspace.');
    const result: WorkspaceWithRole[] = [];
    for (const ws of this.workspaces.values()) {
      const wsMembers = this.members.get(ws.id);
      const member = wsMembers?.get(userId);
      if (member) {
        result.push({ workspace: ws, myRole: member.role });
      } else if (ws.ownerId === userId) {
        result.push({ workspace: ws, myRole: MemberRole.Owner });
      }
    }
    return result;
  }

  async findById(id: string): Promise<Workspace | null> {
    if (this.failFind) throw new RepositoryError('Gagal mencari workspace.');
    return this.workspaces.get(id) ?? null;
  }

  async create(data: WorkspaceCreateInput): Promise<Workspace> {
    if (this.failCreate) throw new RepositoryError('Gagal membuat workspace.');
    const id = `ws-${this.workspaces.size + 1}`;
    const now = new Date().toISOString();
    const workspace = new Workspace(
      id,
      data.ownerId,
      data.name,
      data.description,
      WorkspaceType.Group,
      now,
      now,
    );
    this.workspaces.set(id, workspace);

    // Owner otomatis jadi anggota (mirip trigger database)
    this.seedMember(id, new WorkspaceMember(
      data.ownerId,
      'Owner',
      `owner-${id}@example.com`,
      MemberRole.Owner,
      now,
    ));

    return workspace;
  }

  async update(workspace: Workspace): Promise<Workspace> {
    if (this.failUpdate) throw new RepositoryError('Gagal memperbarui workspace.');
    const existing = this.workspaces.get(workspace.id);
    if (!existing) throw new RepositoryError('Workspace tidak ditemukan.');

    this.workspaces.set(workspace.id, workspace);
    return workspace;
  }

  async delete(id: string): Promise<boolean> {
    if (this.failDelete) throw new RepositoryError('Gagal menghapus workspace.');
    const existed = this.workspaces.has(id);
    this.workspaces.delete(id);
    this.members.delete(id);
    return existed;
  }

  async listMembers(workspaceId: string): Promise<WorkspaceMember[]> {
    if (this.failListMembers) throw new RepositoryError('Gagal mengambil daftar anggota.');
    const wsMembers = this.members.get(workspaceId);
    if (!wsMembers) return [];
    return Array.from(wsMembers.values());
  }

  async findMember(workspaceId: string, userId: string): Promise<WorkspaceMember | null> {
    if (this.failFindMember) throw new RepositoryError('Gagal mencari anggota.');
    const wsMembers = this.members.get(workspaceId);
    if (!wsMembers) return null;
    return wsMembers.get(userId) ?? null;
  }

  async addMember(workspaceId: string, userId: string, role: MemberRole): Promise<WorkspaceMember> {
    if (this.failAddMember) throw new RepositoryError('Gagal menambah anggota.');
    const now = new Date().toISOString();
    const member = new WorkspaceMember(
      userId,
      `User ${userId}`,
      `user-${userId}@example.com`,
      role,
      now,
    );
    let wsMembers = this.members.get(workspaceId);
    if (!wsMembers) {
      wsMembers = new Map();
      this.members.set(workspaceId, wsMembers);
    }
    wsMembers.set(userId, member);
    return member;
  }

  async updateMemberRole(workspaceId: string, member: WorkspaceMember): Promise<WorkspaceMember> {
    if (this.failUpdateMemberRole) throw new RepositoryError('Gagal mengubah peran anggota.');
    const wsMembers = this.members.get(workspaceId);
    if (!wsMembers) throw new RepositoryError('Anggota tidak ditemukan.');
    const existing = wsMembers.get(member.userId);
    if (!existing) throw new RepositoryError('Anggota tidak ditemukan.');

    wsMembers.set(member.userId, member);
    return member;
  }

  async removeMember(workspaceId: string, userId: string): Promise<boolean> {
    if (this.failRemoveMember) throw new RepositoryError('Gagal menghapus anggota.');
    const wsMembers = this.members.get(workspaceId);
    if (!wsMembers) return false;
    return wsMembers.delete(userId);
  }

  /** Helper test: seed workspace entity langsung. */
  seed(workspace: Workspace): Workspace {
    this.workspaces.set(workspace.id, workspace);
    return workspace;
  }

  /** Helper test: seed member entity langsung. */
  seedMember(workspaceId: string, member: WorkspaceMember): WorkspaceMember {
    let wsMembers = this.members.get(workspaceId);
    if (!wsMembers) {
      wsMembers = new Map();
      this.members.set(workspaceId, wsMembers);
    }
    wsMembers.set(member.userId, member);
    return member;
  }

  /** Helper test: buat workspace pribadi. */
  seedPersonalWorkspace(ownerId: string, name = 'Workspace Pribadi'): Workspace {
    const id = `ws-personal-${ownerId}`;
    const now = new Date().toISOString();
    const ws = new Workspace(
      id,
      ownerId,
      name,
      null,
      WorkspaceType.Personal,
      now,
      now,
    );
    this.workspaces.set(id, ws);
    this.seedMember(id, new WorkspaceMember(
      ownerId,
      'Owner',
      `owner-${ownerId}@example.com`,
      MemberRole.Owner,
      now,
    ));
    return ws;
  }
}
