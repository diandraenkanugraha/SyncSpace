/**
 * WorkspaceService (PRD Bagian 8.1, Class 5).
 * Aturan bisnis workspace & anggota.
 * Bergantung pada interface repository dan mengalirkan entitas Workspace & WorkspaceMember.
 * Menangkap RepositoryError dan mengembalikan Result gagal (INTERNAL / CONFLICT).
 */

import type {
  WorkspaceRepository,
  WorkspaceWithRole,
} from '@/repositories/interfaces/WorkspaceRepository';
import type { UserDirectory } from '@/repositories/interfaces/UserDirectory';
import type { TaskRepository } from '@/repositories/interfaces/TaskRepository';
import type { WorkspaceMember } from '@/domain/entities/WorkspaceMember';
import { PolicyFactory } from '@/domain/factories/PolicyFactory';
import { MemberRole } from '@/domain/enums/MemberRole';
import { ActivityAction } from '@/domain/enums/ActivityAction';
import { RepositoryError } from '@/repositories/RepositoryError';
import { ActivityService } from '@/services/ActivityService';
import { NotificationService } from '@/services/NotificationService';
import { ok, fail, type Result } from '@/lib/result';

export type { WorkspaceWithRole };

export interface UpdateWorkspaceParams {
  name?: string;
  description?: string | null;
}

export class WorkspaceService {
  private readonly workspaceRepository: WorkspaceRepository;
  private readonly userDirectory: UserDirectory;
  private readonly taskRepository: TaskRepository;
  private readonly activityService: ActivityService;
  private readonly notificationService: NotificationService;

  constructor(
    workspaceRepository: WorkspaceRepository,
    userDirectory: UserDirectory,
    taskRepository: TaskRepository,
    activityService: ActivityService,
    notificationService: NotificationService,
  ) {
    this.workspaceRepository = workspaceRepository;
    this.userDirectory = userDirectory;
    this.taskRepository = taskRepository;
    this.activityService = activityService;
    this.notificationService = notificationService;
  }

  private handleCatch(error: unknown): Result<never> {
    // Entitas Workspace melempar Error polos (bukan DomainValidationError),
    // jadi pesan validasi dikenali dari teksnya.
    if (error instanceof Error && error.message.includes('1-60 karakter')) {
      return fail('VALIDATION_ERROR', error.message);
    }
    if (error instanceof Error && error.message.includes('maksimal 500')) {
      return fail('VALIDATION_ERROR', error.message);
    }
    if (error instanceof RepositoryError) {
      if (error.code === '23505') {
        return fail('CONFLICT', 'Data sudah ada (konflik unik).');
      }
    }
    console.error('[service/workspace] terjadi error:', error instanceof Error ? error.message : error);
    return fail('INTERNAL', 'Terjadi kesalahan pada sistem. Silakan coba lagi.');
  }

  /** Daftar workspace milik user beserta peran pengguna (tanpa N+1). */
  async list(userId: string): Promise<Result<WorkspaceWithRole[]>> {
    try {
      const workspaces = await this.workspaceRepository.listForUser(userId);
      return ok(workspaces);
    } catch (error) {
      return this.handleCatch(error);
    }
  }

  /** Buat workspace baru (type selalu 'group'). */
  async create(userId: string, data: { name: string; description?: string | null }): Promise<Result<WorkspaceWithRole>> {
    try {
      const trimmedName = data.name.trim();
      const trimmedDescription = data.description?.trim() ? data.description.trim() : null;

      const workspace = await this.workspaceRepository.create({
        ownerId: userId,
        name: trimmedName,
        description: trimmedDescription,
      });

      return ok({ workspace, myRole: MemberRole.Owner });
    } catch (error) {
      return this.handleCatch(error);
    }
  }

  /** Detail workspace + myRole. Non-anggota -> NOT_FOUND. */
  async get(userId: string, workspaceId: string): Promise<Result<WorkspaceWithRole>> {
    try {
      const workspace = await this.workspaceRepository.findById(workspaceId);
      if (!workspace) return fail('NOT_FOUND', 'Workspace tidak ditemukan.');

      const member = await this.workspaceRepository.findMember(workspaceId, userId);
      if (!member) return fail('NOT_FOUND', 'Anda bukan anggota workspace ini.');

      return ok({ workspace, myRole: member.role });
    } catch (error) {
      return this.handleCatch(error);
    }
  }

  /**
   * Update workspace (Owner/Admin).
   * Semantik description: tidak dikirim = tidak diubah; null atau string kosong setelah trim = dikosongkan.
   */
  async update(
    userId: string,
    workspaceId: string,
    data: UpdateWorkspaceParams,
  ): Promise<Result<WorkspaceWithRole>> {
    try {
      const wsResult = await this.get(userId, workspaceId);
      if (!wsResult.ok) return wsResult;

      const policy = PolicyFactory.forRole(wsResult.data.myRole);
      if (!policy.canUpdateWorkspace()) {
        return fail('FORBIDDEN', 'Anda tidak berhak mengubah workspace ini.');
      }

      const ws = wsResult.data.workspace;

      if (data.name !== undefined) {
        ws.rename(data.name);
      }

      if (data.description !== undefined) {
        const desc = data.description === null || data.description.trim() === ''
          ? null
          : data.description.trim();
        ws.changeDescription(desc);
      }

      const updated = await this.workspaceRepository.update(ws);
      return ok({ workspace: updated, myRole: wsResult.data.myRole });
    } catch (error) {
      return this.handleCatch(error);
    }
  }

  /** Hapus workspace (Owner DAN workspace.canBeDeleted). */
  async delete(userId: string, workspaceId: string): Promise<Result<null>> {
    try {
      const wsResult = await this.get(userId, workspaceId);
      if (!wsResult.ok) return wsResult;

      const policy = PolicyFactory.forRole(wsResult.data.myRole);
      if (!policy.canDeleteWorkspace()) {
        return fail('FORBIDDEN', 'Hanya Owner yang dapat menghapus workspace.');
      }

      // Validasi bisnis lewat method entitas
      if (!wsResult.data.workspace.canBeDeleted()) {
        return fail('FORBIDDEN', 'Workspace Pribadi tidak dapat dihapus.');
      }

      const deleted = await this.workspaceRepository.delete(workspaceId);
      if (!deleted) {
        return fail('FORBIDDEN', 'Gagal menghapus workspace. Anda tidak memiliki izin.');
      }

      return ok(null);
    } catch (error) {
      return this.handleCatch(error);
    }
  }

  /** Daftar anggota workspace. */
  async listMembers(userId: string, workspaceId: string): Promise<Result<WorkspaceMember[]>> {
    try {
      const wsResult = await this.get(userId, workspaceId);
      if (!wsResult.ok) return wsResult;

      const members = await this.workspaceRepository.listMembers(workspaceId);
      return ok(members);
    } catch (error) {
      return this.handleCatch(error);
    }
  }

  /** Tambah anggota via email. */
  async addMember(
    userId: string,
    workspaceId: string,
    email: string,
    role: MemberRole,
  ): Promise<Result<WorkspaceMember>> {
    try {
      // Validasi role: owner tidak boleh ditambah
      if (role === MemberRole.Owner) {
        return fail('VALIDATION_ERROR', 'Peran Owner tidak dapat diberikan.');
      }

      // Cek keanggotaan pemanggil
      const wsResult = await this.get(userId, workspaceId);
      if (!wsResult.ok) return wsResult;

      const policy = PolicyFactory.forRole(wsResult.data.myRole);
      if (!policy.canAddMember(role)) {
        return fail('FORBIDDEN', 'Anda tidak berhak menambah anggota dengan peran ini.');
      }

      // Workspace pribadi tidak boleh tambah anggota
      if (wsResult.data.workspace.isPersonal()) {
        return fail('FORBIDDEN', 'Workspace Pribadi tidak dapat memiliki anggota lain.');
      }

      // Cari user by email
      const normalizedEmail = email.trim().toLowerCase();
      const targetUser = await this.userDirectory.findByEmail(normalizedEmail);
      if (!targetUser) {
        return fail('NOT_FOUND', 'Pengguna dengan email itu belum terdaftar.');
      }

      // Cek sudah anggota
      const existing = await this.workspaceRepository.findMember(workspaceId, targetUser.id);
      if (existing) {
        return fail('CONFLICT', 'Pengguna sudah menjadi anggota.');
      }

      // Tambah anggota
      const member = await this.workspaceRepository.addMember(workspaceId, targetUser.id, role);

      // Baru setelah baris anggota sukses: catat log dan beri notifikasi ke anggota baru.
      await this.activityService.record(
        userId,
        workspaceId,
        ActivityAction.MemberAdded,
        'member',
        targetUser.id,
        { role },
      );
      await this.notificationService.notifyMemberAdded(userId, workspaceId, targetUser.id);

      return ok(member);
    } catch (error) {
      return this.handleCatch(error);
    }
  }

  /** Ubah peran anggota (hanya Owner). */
  async changeRole(
    userId: string,
    workspaceId: string,
    targetUserId: string,
    newRole: MemberRole,
  ): Promise<Result<WorkspaceMember>> {
    try {
      // Validasi newRole: hanya admin|member
      if (newRole === MemberRole.Owner) {
        return fail('VALIDATION_ERROR', 'Peran Owner tidak dapat diberikan lewat perubahan peran.');
      }

      const wsResult = await this.get(userId, workspaceId);
      if (!wsResult.ok) return wsResult;

      const policy = PolicyFactory.forRole(wsResult.data.myRole);
      if (!policy.canChangeRole()) {
        return fail('FORBIDDEN', 'Hanya Owner yang dapat mengubah peran anggota.');
      }

      // Cari target
      const target = await this.workspaceRepository.findMember(workspaceId, targetUserId);
      if (!target) return fail('NOT_FOUND', 'Anggota tidak ditemukan.');

      // Target tidak boleh Owner (dicek via method entitas)
      if (target.isOwner()) {
        return fail('FORBIDDEN', 'Peran Owner tidak dapat diubah.');
      }

      // Ubah role via method entitas
      const previousRole = target.role;
      target.changeRole(newRole);

      const updated = await this.workspaceRepository.updateMemberRole(workspaceId, target);

      await this.activityService.record(
        userId,
        workspaceId,
        ActivityAction.RoleChanged,
        'member',
        targetUserId,
        { from: previousRole, to: newRole },
      );

      return ok(updated);
    } catch (error) {
      return this.handleCatch(error);
    }
  }

  /** Hapus/keluarkan anggota. */
  async removeMember(
    userId: string,
    workspaceId: string,
    targetUserId: string,
  ): Promise<Result<null>> {
    try {
      const wsResult = await this.get(userId, workspaceId);
      if (!wsResult.ok) return wsResult;

      // Cari target
      const target = await this.workspaceRepository.findMember(workspaceId, targetUserId);
      if (!target) return fail('NOT_FOUND', 'Anggota tidak ditemukan.');

      // Jika target adalah pemanggil sendiri -> keluar sendiri
      if (targetUserId === userId) {
        // Owner tidak boleh keluar sendiri (tidak ada transfer ownership)
        if (target.isOwner()) {
          return fail('FORBIDDEN', 'Owner tidak dapat keluar dari workspace sendiri.');
        }
        // Kosongkan assignee task milik anggota SEBELUM baris anggota dihapus,
        // agar pengguna itu masih punya hak update atas task-nya (RLS).
        await this.taskRepository.clearAssigneeInWorkspace(workspaceId, targetUserId);

        // Catat log SEBELUM menghapus: al_insert mensyaratkan pelaku masih anggota.
        await this.activityService.record(
          userId,
          workspaceId,
          ActivityAction.MemberRemoved,
          'member',
          targetUserId,
          null,
        );

        const removed = await this.workspaceRepository.removeMember(workspaceId, targetUserId);
        if (!removed) {
          return fail('FORBIDDEN', 'Gagal keluar dari workspace. Anda tidak memiliki izin.');
        }
        return ok(null);
      }

      // Owner tidak pernah bisa dikeluarkan (cek sebelum policy)
      if (target.isOwner()) {
        return fail('FORBIDDEN', 'Owner tidak dapat dikeluarkan.');
      }

      // Jika target orang lain -> policy.canRemoveMember(targetRole)
      const policy = PolicyFactory.forRole(wsResult.data.myRole);
      if (!policy.canRemoveMember(target.role)) {
        return fail('FORBIDDEN', 'Anda tidak berhak menghapus anggota ini.');
      }

      // Kosongkan assignee task milik anggota SEBELUM baris anggota dihapus,
      // agar pengguna itu masih punya hak update atas task-nya (RLS).
      await this.taskRepository.clearAssigneeInWorkspace(workspaceId, targetUserId);

      const removed = await this.workspaceRepository.removeMember(workspaceId, targetUserId);
      if (!removed) {
        return fail('FORBIDDEN', 'Gagal menghapus anggota. Anda tidak memiliki izin.');
      }

      await this.activityService.record(
        userId,
        workspaceId,
        ActivityAction.MemberRemoved,
        'member',
        targetUserId,
        null,
      );
      return ok(null);
    } catch (error) {
      return this.handleCatch(error);
    }
  }
}
