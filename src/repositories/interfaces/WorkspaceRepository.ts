/**
 * Interface WorkspaceRepository (PRD Bagian 8.1, Class 5).
 * Kontrak untuk akses data workspace dan anggota.
 * Seluruh method mengembalikan entitas Workspace atau WorkspaceMember, bukan raw data.
 */

import type { Workspace } from '@/domain/entities/Workspace';
import type { WorkspaceMember } from '@/domain/entities/WorkspaceMember';
import type { MemberRole } from '@/domain/enums/MemberRole';

/** Workspace beserta peran pengguna yang membacanya. */
export interface WorkspaceWithRole {
  workspace: Workspace;
  myRole: MemberRole;
}

/** Input untuk pembuatan workspace baru. */
export interface WorkspaceCreateInput {
  name: string;
  description: string | null;
  ownerId: string;
}

export interface WorkspaceRepository {
  /** Daftar workspace milik user beserta peran pengguna (query via workspace_members embed workspaces). */
  listForUser(userId: string): Promise<WorkspaceWithRole[]>;

  /** Cari workspace by id; null jika tidak ada. */
  findById(id: string): Promise<Workspace | null>;

  /** Buat workspace baru (trigger DB otomatis menambahkan owner ke workspace_members). */
  create(data: WorkspaceCreateInput): Promise<Workspace>;

  /** Simpan pembaruan workspace (nama dan deskripsi). */
  update(workspace: Workspace): Promise<Workspace>;

  /** Hapus workspace by id; mengembalikan false jika 0 baris dihapus (RLS menolak). */
  delete(id: string): Promise<boolean>;

  // --- Anggota ---
  /** Daftar anggota workspace (join profiles). */
  listMembers(workspaceId: string): Promise<WorkspaceMember[]>;

  /** Cari anggota by userId; null jika bukan anggota. */
  findMember(workspaceId: string, userId: string): Promise<WorkspaceMember | null>;

  /** Tambah anggota baru ke workspace. */
  addMember(workspaceId: string, userId: string, role: MemberRole): Promise<WorkspaceMember>;

  /** Simpan perubahan peran anggota ke database. */
  updateMemberRole(workspaceId: string, member: WorkspaceMember): Promise<WorkspaceMember>;

  /** Hapus anggota; mengembalikan false jika 0 baris dihapus (RLS menolak). */
  removeMember(workspaceId: string, userId: string): Promise<boolean>;
}
