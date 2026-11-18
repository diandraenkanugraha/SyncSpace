/**
 * Unit test WorkspaceService dengan repository palsu in-memory (tanpa database).
 * Menutupi: create, get (non-anggota -> NOT_FOUND), update (forbidden), delete (pribadi -> FORBIDDEN),
 * addMember (admin hanya member, email not found, duplikat, workspace pribadi),
 * changeRole (bukan owner), removeMember (self kecuali owner, orang lain sesuai policy),
 * owner tak bisa dihapus/diubah, keluar sendiri, semantik deskripsi, RepositoryError, dan RLS 0 baris.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { WorkspaceService } from '@/services/WorkspaceService';
import { ActivityService } from '@/services/ActivityService';
import { NotificationService } from '@/services/NotificationService';
import { InMemoryWorkspaceRepository } from '../../fakes/InMemoryWorkspaceRepository';
import { InMemoryUserDirectory } from '../../fakes/InMemoryUserDirectory';
import { InMemoryTaskRepository } from '../../fakes/InMemoryTaskRepository';
import { InMemoryProfileRepository } from '../../fakes/InMemoryProfileRepository';
import { InMemoryActivityLogRepository } from '../../fakes/InMemoryActivityLogRepository';
import { InMemoryNotificationRepository } from '../../fakes/InMemoryNotificationRepository';
import { MemberRole } from '@/domain/enums/MemberRole';
import { WorkspaceType } from '@/domain/enums/WorkspaceType';
import { Workspace } from '@/domain/entities/Workspace';
import { WorkspaceMember } from '@/domain/entities/WorkspaceMember';
import { TaskCard } from '@/domain/entities/TaskCard';
import { Priority } from '@/domain/enums/Priority';
import { ActivityAction } from '@/domain/enums/ActivityAction';
import { NotificationType } from '@/domain/enums/NotificationType';
import { RepositoryError } from '@/repositories/RepositoryError';

let repo: InMemoryWorkspaceRepository;
let taskRepo: InMemoryTaskRepository;
let userDir: InMemoryUserDirectory;
let profileRepo: InMemoryProfileRepository;
let activityRepo: InMemoryActivityLogRepository;
let notificationRepo: InMemoryNotificationRepository;
let service: WorkspaceService;

beforeEach(() => {
  repo = new InMemoryWorkspaceRepository();
  taskRepo = new InMemoryTaskRepository();
  userDir = new InMemoryUserDirectory();
  profileRepo = new InMemoryProfileRepository();
  activityRepo = new InMemoryActivityLogRepository();
  notificationRepo = new InMemoryNotificationRepository();
  service = new WorkspaceService(
    repo,
    userDir,
    taskRepo,
    new ActivityService(activityRepo, repo, profileRepo),
    new NotificationService(notificationRepo, profileRepo, repo),
  );
});

function makeGroupWorkspace(ownerId: string, id = 'ws-group'): Workspace {
  const now = new Date().toISOString();
  return new Workspace(
    id,
    ownerId,
    'Group',
    null,
    WorkspaceType.Group,
    now,
    now,
  );
}

function makeMember(userId: string, role: MemberRole, name = 'User', email = `${userId}@test.com`): WorkspaceMember {
  return new WorkspaceMember(
    userId,
    name,
    email,
    role,
    new Date().toISOString(),
  );
}

describe('WorkspaceService', () => {
  describe('list()', () => {
    it('mengembalikan workspace milik user (owner + anggota)', async () => {
      const ws1 = repo.seedPersonalWorkspace('user-1');
      const ws2 = repo.seedPersonalWorkspace('user-2');
      repo.seedMember(ws2.id, makeMember('user-1', MemberRole.Member, 'User 1', 'u1@test.com'));

      const result = await service.list('user-1');
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.data.length).toBe(2);
        expect(result.data.some((w) => w.workspace.id === ws1.id && w.myRole === MemberRole.Owner)).toBe(true);
        expect(result.data.some((w) => w.workspace.id === ws2.id && w.myRole === MemberRole.Member)).toBe(true);
      }
    });

    it('repo error -> INTERNAL', async () => {
      repo.failList = true;
      const result = await service.list('user-1');
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe('INTERNAL');
    });
  });

  describe('create()', () => {
    it('sukses: type selalu group, owner otomatis, myRole = Owner', async () => {
      const result = await service.create('user-1', { name: 'Workspace Baru', description: 'Desc' });
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.data.workspace.name).toBe('Workspace Baru');
        expect(result.data.workspace.type).toBe(WorkspaceType.Group);
        expect(result.data.workspace.ownerId).toBe('user-1');
        expect(result.data.myRole).toBe(MemberRole.Owner);
      }
    });

    it('repo gagal -> INTERNAL', async () => {
      repo.failCreate = true;
      const result = await service.create('user-1', { name: 'Test', description: 'Desc' });
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe('INTERNAL');
    });
  });

  describe('get()', () => {
    it('sukses: workspace + myRole', async () => {
      const ws = repo.seedPersonalWorkspace('user-1');
      const result = await service.get('user-1', ws.id);
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.data.workspace.id).toBe(ws.id);
        expect(result.data.myRole).toBe(MemberRole.Owner);
      }
    });

    it('non-anggota -> NOT_FOUND', async () => {
      const ws = repo.seedPersonalWorkspace('user-1');
      const result = await service.get('user-2', ws.id);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe('NOT_FOUND');
        expect(result.error.message).toBe('Anda bukan anggota workspace ini.');
      }
    });

    it('workspace tidak ada -> NOT_FOUND', async () => {
      const result = await service.get('user-1', 'ws-tidak-ada');
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe('NOT_FOUND');
    });
  });

  describe('update()', () => {
    it('Owner: sukses', async () => {
      const ws = repo.seedPersonalWorkspace('user-1');
      const result = await service.update('user-1', ws.id, { name: 'Nama Baru' });
      expect(result.ok).toBe(true);
      if (result.ok) expect(result.data.workspace.name).toBe('Nama Baru');
    });

    it('Admin: sukses', async () => {
      const ws = repo.seedPersonalWorkspace('user-1');
      repo.seedMember(ws.id, makeMember('user-2', MemberRole.Admin, 'Admin', 'admin@test.com'));
      const result = await service.update('user-2', ws.id, { name: 'Nama Admin' });
      expect(result.ok).toBe(true);
    });

    it('Member: FORBIDDEN', async () => {
      const ws = repo.seedPersonalWorkspace('user-1');
      repo.seedMember(ws.id, makeMember('user-2', MemberRole.Member, 'Member', 'mem@test.com'));
      const result = await service.update('user-2', ws.id, { name: 'Nama Member' });
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe('FORBIDDEN');
        expect(result.error.message).toBe('Anda tidak berhak mengubah workspace ini.');
      }
    });

    it('semantik deskripsi: undefined tidak mengubah, empty string / null menghapus deskripsi', async () => {
      const ws = repo.seed(new Workspace('ws-desc', 'user-1', 'Test', 'Awal', WorkspaceType.Group, '2026-01-01', '2026-01-01'));
      repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner));

      // 1. undefined -> tetap 'Awal'
      const res1 = await service.update('user-1', ws.id, { name: 'Ganti Nama' });
      expect(res1.ok).toBe(true);
      if (res1.ok) expect(res1.data.workspace.description).toBe('Awal');

      // 2. empty string -> jadi null
      const res2 = await service.update('user-1', ws.id, { description: '   ' });
      expect(res2.ok).toBe(true);
      if (res2.ok) expect(res2.data.workspace.description).toBeNull();
    });

    it('repo gagal -> INTERNAL', async () => {
      const ws = repo.seedPersonalWorkspace('user-1');
      repo.failUpdate = true;
      const result = await service.update('user-1', ws.id, { name: 'Nama Baru' });
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe('INTERNAL');
    });
  });

  describe('delete()', () => {
    it('Owner group: sukses', async () => {
      const ws = repo.seed(makeGroupWorkspace('user-1'));
      repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner, 'Owner', 'o@test.com'));
      const result = await service.delete('user-1', ws.id);
      expect(result.ok).toBe(true);
    });

    it('Owner personal: FORBIDDEN "Workspace Pribadi tidak dapat dihapus."', async () => {
      const ws = repo.seedPersonalWorkspace('user-1');
      const result = await service.delete('user-1', ws.id);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe('FORBIDDEN');
        expect(result.error.message).toBe('Workspace Pribadi tidak dapat dihapus.');
      }
    });

    it('Admin: FORBIDDEN "Hanya Owner yang dapat menghapus workspace."', async () => {
      const ws = repo.seed(makeGroupWorkspace('user-1'));
      repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner, 'Owner', 'o@test.com'));
      repo.seedMember(ws.id, makeMember('user-2', MemberRole.Admin, 'Admin', 'a@test.com'));
      const result = await service.delete('user-2', ws.id);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe('FORBIDDEN');
        expect(result.error.message).toBe('Hanya Owner yang dapat menghapus workspace.');
      }
    });

    it('0 baris terhapus (RLS) -> FORBIDDEN', async () => {
      const ws = repo.seed(makeGroupWorkspace('user-1'));
      repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner));
      // Simulate repo.delete returning false (0 rows deleted)
      repo.delete = async () => false;

      const result = await service.delete('user-1', ws.id);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe('FORBIDDEN');
    });

    it('repo gagal -> INTERNAL', async () => {
      const ws = repo.seed(makeGroupWorkspace('user-1'));
      repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner, 'Owner', 'o@test.com'));
      repo.failDelete = true;
      const result = await service.delete('user-1', ws.id);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe('INTERNAL');
    });
  });

  describe('addMember()', () => {
    const targetEmail = 'target@example.com';
    const targetUser = { id: 'user-target', displayName: 'Target', email: targetEmail };

    beforeEach(() => {
      userDir.seed(targetUser);
    });

    it('Owner tambah Admin: sukses', async () => {
      const ws = repo.seed(makeGroupWorkspace('user-1'));
      repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner, 'Owner', 'o@test.com'));
      const result = await service.addMember('user-1', ws.id, targetEmail, MemberRole.Admin);
      expect(result.ok).toBe(true);
      if (result.ok) expect(result.data.role).toBe(MemberRole.Admin);
    });

    it('Owner tambah Member: sukses', async () => {
      const ws = repo.seed(makeGroupWorkspace('user-1'));
      repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner, 'Owner', 'o@test.com'));
      const result = await service.addMember('user-1', ws.id, targetEmail, MemberRole.Member);
      expect(result.ok).toBe(true);
    });

    it('Admin tambah Member: sukses', async () => {
      const ws = repo.seed(makeGroupWorkspace('user-1'));
      repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner, 'Owner', 'o@test.com'));
      repo.seedMember(ws.id, makeMember('user-2', MemberRole.Admin, 'Admin', 'a@test.com'));
      const result = await service.addMember('user-2', ws.id, targetEmail, MemberRole.Member);
      expect(result.ok).toBe(true);
    });

    it('Admin tambah Admin: FORBIDDEN', async () => {
      const ws = repo.seed(makeGroupWorkspace('user-1'));
      repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner, 'Owner', 'o@test.com'));
      repo.seedMember(ws.id, makeMember('user-2', MemberRole.Admin, 'Admin', 'a@test.com'));
      const result = await service.addMember('user-2', ws.id, targetEmail, MemberRole.Admin);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe('FORBIDDEN');
    });

    it('role Owner di body: VALIDATION_ERROR', async () => {
      const ws = repo.seed(makeGroupWorkspace('user-1'));
      repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner, 'Owner', 'o@test.com'));
      const result = await service.addMember('user-1', ws.id, targetEmail, MemberRole.Owner);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe('VALIDATION_ERROR');
        expect(result.error.message).toBe('Peran Owner tidak dapat diberikan.');
      }
    });

    it('Workspace Pribadi: FORBIDDEN', async () => {
      const ws = repo.seedPersonalWorkspace('user-1');
      const result = await service.addMember('user-1', ws.id, targetEmail, MemberRole.Member);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe('FORBIDDEN');
        expect(result.error.message).toBe('Workspace Pribadi tidak dapat memiliki anggota lain.');
      }
    });

    it('Email tidak ditemukan: NOT_FOUND "Pengguna dengan email itu belum terdaftar."', async () => {
      const ws = repo.seed(makeGroupWorkspace('user-1'));
      repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner, 'Owner', 'o@test.com'));
      const result = await service.addMember('user-1', ws.id, 'tidakada@example.com', MemberRole.Member);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe('NOT_FOUND');
        expect(result.error.message).toBe('Pengguna dengan email itu belum terdaftar.');
      }
    });

    it('Sudah anggota: CONFLICT "Pengguna sudah menjadi anggota."', async () => {
      const ws = repo.seed(makeGroupWorkspace('user-1'));
      repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner, 'Owner', 'o@test.com'));
      repo.seedMember(ws.id, makeMember('user-target', MemberRole.Member, 'Target', targetEmail));
      const result = await service.addMember('user-1', ws.id, targetEmail, MemberRole.Member);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe('CONFLICT');
        expect(result.error.message).toBe('Pengguna sudah menjadi anggota.');
      }
    });

    it('repo addMember 23505 conflict -> CONFLICT', async () => {
      const ws = repo.seed(makeGroupWorkspace('user-1'));
      repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner, 'Owner', 'o@test.com'));
      repo.addMember = async () => {
        throw new RepositoryError('Duplicate key', '23505');
      };
      const result = await service.addMember('user-1', ws.id, targetEmail, MemberRole.Member);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe('CONFLICT');
    });

    it('repo addMember gagal -> INTERNAL', async () => {
      const ws = repo.seed(makeGroupWorkspace('user-1'));
      repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner, 'Owner', 'o@test.com'));
      repo.failAddMember = true;
      const result = await service.addMember('user-1', ws.id, targetEmail, MemberRole.Member);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe('INTERNAL');
    });
  });

  describe('changeRole()', () => {
    it('Owner ubah Member -> Admin: sukses', async () => {
      const ws = repo.seed(makeGroupWorkspace('user-1'));
      repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner, 'Owner', 'o@test.com'));
      repo.seedMember(ws.id, makeMember('user-2', MemberRole.Member, 'Member', 'm@test.com'));
      const result = await service.changeRole('user-1', ws.id, 'user-2', MemberRole.Admin);
      expect(result.ok).toBe(true);
      if (result.ok) expect(result.data.role).toBe(MemberRole.Admin);
    });

    it('Owner ubah Admin -> Member: sukses', async () => {
      const ws = repo.seed(makeGroupWorkspace('user-1'));
      repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner, 'Owner', 'o@test.com'));
      repo.seedMember(ws.id, makeMember('user-2', MemberRole.Admin, 'Admin', 'a@test.com'));
      const result = await service.changeRole('user-1', ws.id, 'user-2', MemberRole.Member);
      expect(result.ok).toBe(true);
      if (result.ok) expect(result.data.role).toBe(MemberRole.Member);
    });

    it('Admin ubah peran: FORBIDDEN', async () => {
      const ws = repo.seed(makeGroupWorkspace('user-1'));
      repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner, 'Owner', 'o@test.com'));
      repo.seedMember(ws.id, makeMember('user-2', MemberRole.Admin, 'Admin', 'a@test.com'));
      repo.seedMember(ws.id, makeMember('user-3', MemberRole.Member, 'Member', 'm@test.com'));
      const result = await service.changeRole('user-2', ws.id, 'user-3', MemberRole.Admin);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe('FORBIDDEN');
    });

    it('target Owner: FORBIDDEN "Peran Owner tidak dapat diubah."', async () => {
      const ws = repo.seed(makeGroupWorkspace('user-1'));
      repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner, 'Owner', 'o@test.com'));
      repo.seedMember(ws.id, makeMember('user-2', MemberRole.Admin, 'Admin', 'a@test.com'));
      const result = await service.changeRole('user-1', ws.id, 'user-1', MemberRole.Admin);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe('FORBIDDEN');
        expect(result.error.message).toBe('Peran Owner tidak dapat diubah.');
      }
    });

    it('newRole Owner: VALIDATION_ERROR', async () => {
      const ws = repo.seed(makeGroupWorkspace('user-1'));
      repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner, 'Owner', 'o@test.com'));
      repo.seedMember(ws.id, makeMember('user-2', MemberRole.Member, 'Member', 'm@test.com'));
      const result = await service.changeRole('user-1', ws.id, 'user-2', MemberRole.Owner);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe('VALIDATION_ERROR');
    });

    it('repo updateMemberRole gagal -> INTERNAL', async () => {
      const ws = repo.seed(makeGroupWorkspace('user-1'));
      repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner, 'Owner', 'o@test.com'));
      repo.seedMember(ws.id, makeMember('user-2', MemberRole.Member, 'Member', 'm@test.com'));
      repo.failUpdateMemberRole = true;
      const result = await service.changeRole('user-1', ws.id, 'user-2', MemberRole.Admin);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe('INTERNAL');
    });
  });

  describe('removeMember()', () => {
    it('Owner hapus Member: sukses', async () => {
      const ws = repo.seed(makeGroupWorkspace('user-1'));
      repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner, 'Owner', 'o@test.com'));
      repo.seedMember(ws.id, makeMember('user-2', MemberRole.Member, 'Member', 'm@test.com'));
      const result = await service.removeMember('user-1', ws.id, 'user-2');
      expect(result.ok).toBe(true);
    });

    it('Owner hapus Admin: sukses', async () => {
      const ws = repo.seed(makeGroupWorkspace('user-1'));
      repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner, 'Owner', 'o@test.com'));
      repo.seedMember(ws.id, makeMember('user-2', MemberRole.Admin, 'Admin', 'a@test.com'));
      const result = await service.removeMember('user-1', ws.id, 'user-2');
      expect(result.ok).toBe(true);
    });

    it('Admin hapus Member: sukses', async () => {
      const ws = repo.seed(makeGroupWorkspace('user-1'));
      repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner, 'Owner', 'o@test.com'));
      repo.seedMember(ws.id, makeMember('user-2', MemberRole.Admin, 'Admin', 'a@test.com'));
      repo.seedMember(ws.id, makeMember('user-3', MemberRole.Member, 'Member', 'm@test.com'));
      const result = await service.removeMember('user-2', ws.id, 'user-3');
      expect(result.ok).toBe(true);
    });

    it('Admin hapus Admin: FORBIDDEN', async () => {
      const ws = repo.seed(makeGroupWorkspace('user-1'));
      repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner, 'Owner', 'o@test.com'));
      repo.seedMember(ws.id, makeMember('user-2', MemberRole.Admin, 'Admin', 'a@test.com'));
      repo.seedMember(ws.id, makeMember('user-3', MemberRole.Admin, 'Admin2', 'a2@test.com'));
      const result = await service.removeMember('user-2', ws.id, 'user-3');
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe('FORBIDDEN');
    });

    it('Member hapus orang lain: FORBIDDEN', async () => {
      const ws = repo.seed(makeGroupWorkspace('user-1'));
      repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner, 'Owner', 'o@test.com'));
      repo.seedMember(ws.id, makeMember('user-2', MemberRole.Member, 'Member', 'm@test.com'));
      repo.seedMember(ws.id, makeMember('user-3', MemberRole.Member, 'Member2', 'm2@test.com'));
      const result = await service.removeMember('user-2', ws.id, 'user-3');
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe('FORBIDDEN');
    });

    it('Keluar sendiri (bukan Owner): sukses', async () => {
      const ws = repo.seed(makeGroupWorkspace('user-1'));
      repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner, 'Owner', 'o@test.com'));
      repo.seedMember(ws.id, makeMember('user-2', MemberRole.Member, 'Member', 'm@test.com'));
      const result = await service.removeMember('user-2', ws.id, 'user-2');
      expect(result.ok).toBe(true);
    });

    it('Owner keluar sendiri: FORBIDDEN "Owner tidak dapat keluar dari workspace sendiri."', async () => {
      const ws = repo.seed(makeGroupWorkspace('user-1'));
      repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner, 'Owner', 'o@test.com'));
      const result = await service.removeMember('user-1', ws.id, 'user-1');
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe('FORBIDDEN');
        expect(result.error.message).toBe('Owner tidak dapat keluar dari workspace sendiri.');
      }
    });

    it('Hapus Owner (orang lain): FORBIDDEN "Owner tidak dapat dikeluarkan."', async () => {
      const ws = repo.seed(makeGroupWorkspace('user-1'));
      repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner, 'Owner', 'o@test.com'));
      repo.seedMember(ws.id, makeMember('user-2', MemberRole.Admin, 'Admin', 'a@test.com'));
      const result = await service.removeMember('user-2', ws.id, 'user-1');
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe('FORBIDDEN');
        expect(result.error.message).toBe('Owner tidak dapat dikeluarkan.');
      }
    });

    it('0 baris terhapus (RLS) -> FORBIDDEN', async () => {
      const ws = repo.seed(makeGroupWorkspace('user-1'));
      repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner));
      repo.seedMember(ws.id, makeMember('user-2', MemberRole.Member));
      repo.removeMember = async () => false;

      const result = await service.removeMember('user-1', ws.id, 'user-2');
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe('FORBIDDEN');
    });

    it('repo removeMember gagal -> INTERNAL', async () => {
      const ws = repo.seed(makeGroupWorkspace('user-1'));
      repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner, 'Owner', 'o@test.com'));
      repo.seedMember(ws.id, makeMember('user-2', MemberRole.Member, 'Member', 'm@test.com'));
      repo.failRemoveMember = true;
      const result = await service.removeMember('user-1', ws.id, 'user-2');
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe('INTERNAL');
    });

    // --- Utang M2 (PRD 16.2): assignee dikosongkan SEBELUM anggota dihapus ---
    function makeTask(id: string, columnId: string, assigneeId: string | null): TaskCard {
      const now = new Date().toISOString();
      return new TaskCard(id, columnId, assigneeId, 'user-1', 'Judul', null, Priority.Medium, null, 1000, now, now);
    }

    it('keluar sendiri: assignee task dikosongkan dulu, baru anggota dihapus', async () => {
      const ws = repo.seed(makeGroupWorkspace('user-1'));
      repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner, 'Owner', 'o@test.com'));
      repo.seedMember(ws.id, makeMember('user-2', MemberRole.Member, 'Member', 'm@test.com'));
      taskRepo.seed(makeTask('task-1', 'col-1', 'user-2'));

      const result = await service.removeMember('user-2', ws.id, 'user-2');
      expect(result.ok).toBe(true);
      expect(taskRepo.tasks.get('task-1')?.assigneeId).toBeNull();
      // Urutan: clearAssigneeInWorkspace sebelum removeMember.
      expect(taskRepo.callLog).toEqual(['clearAssigneeInWorkspace']);
    });

    it('urutan panggilan: clearAssigneeInWorkspace -> workspaceRepository.removeMember', async () => {
      const ws = repo.seed(makeGroupWorkspace('user-1'));
      repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner, 'Owner', 'o@test.com'));
      repo.seedMember(ws.id, makeMember('user-2', MemberRole.Member, 'Member', 'm@test.com'));

      const order: string[] = [];
      const originalClear = taskRepo.clearAssigneeInWorkspace.bind(taskRepo);
      const originalRemove = repo.removeMember.bind(repo);
      taskRepo.clearAssigneeInWorkspace = async (workspaceId: string, userId: string) => {
        order.push('clearAssigneeInWorkspace');
        await originalClear(workspaceId, userId);
      };
      repo.removeMember = async (workspaceId: string, userId: string) => {
        order.push('removeMember');
        return originalRemove(workspaceId, userId);
      };

      await service.removeMember('user-1', ws.id, 'user-2');
      expect(order).toEqual(['clearAssigneeInWorkspace', 'removeMember']);
    });

    it('dikeluarkan: assignee task dikosongkan dulu, baru anggota dihapus', async () => {
      const ws = repo.seed(makeGroupWorkspace('user-1'));
      repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner, 'Owner', 'o@test.com'));
      repo.seedMember(ws.id, makeMember('user-2', MemberRole.Member, 'Member', 'm@test.com'));
      taskRepo.seed(makeTask('task-1', 'col-1', 'user-2'));

      const result = await service.removeMember('user-1', ws.id, 'user-2');
      expect(result.ok).toBe(true);
      expect(taskRepo.tasks.get('task-1')?.assigneeId).toBeNull();
      expect(repo.members.get(ws.id)?.has('user-2')).toBe(false);
    });

    it('clearAssignee gagal -> penghapusan dibatalkan, INTERNAL, anggota tetap ada', async () => {
      const ws = repo.seed(makeGroupWorkspace('user-1'));
      repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner, 'Owner', 'o@test.com'));
      repo.seedMember(ws.id, makeMember('user-2', MemberRole.Member, 'Member', 'm@test.com'));
      taskRepo.failClearAssignee = true;

      const result = await service.removeMember('user-1', ws.id, 'user-2');
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe('INTERNAL');
      // removeMember tidak pernah dipanggil: anggota masih ada.
      expect(repo.members.get(ws.id)?.has('user-2')).toBe(true);
      // callLog hanya clearAssignee yang gagal.
      expect(taskRepo.callLog).toEqual(['clearAssigneeInWorkspace']);
    });

    it('anggota tanpa task: clearAssignee tetap dipanggil (aman), sukses', async () => {
      const ws = repo.seed(makeGroupWorkspace('user-1'));
      repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner, 'Owner', 'o@test.com'));
      repo.seedMember(ws.id, makeMember('user-2', MemberRole.Member, 'Member', 'm@test.com'));

      const result = await service.removeMember('user-1', ws.id, 'user-2');
      expect(result.ok).toBe(true);
      expect(taskRepo.callLog).toEqual(['clearAssigneeInWorkspace']);
    });
  });
});

describe('WorkspaceService activity & notifikasi (M5)', () => {
  const targetEmail = 'target@example.com';

  beforeEach(() => {
    userDir.seed({ id: 'user-target', displayName: 'Target', email: targetEmail });
  });

  it('addMember: activity member_added + notifikasi member_added ke anggota baru', async () => {
    const ws = repo.seed(makeGroupWorkspace('user-1'));
    repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner, 'Owner', 'o@test.com'));

    const result = await service.addMember('user-1', ws.id, targetEmail, MemberRole.Member);
    expect(result.ok).toBe(true);

    expect(activityRepo.added[0]).toMatchObject({
      action: ActivityAction.MemberAdded,
      entityType: 'member',
      entityId: 'user-target',
    });
    expect(notificationRepo.forRecipient('user-target')).toHaveLength(1);
    expect(notificationRepo.forRecipient('user-target')[0].type).toBe(NotificationType.MemberAdded);
  });

  it('changeRole: activity role_changed menyimpan peran lama dan baru', async () => {
    const ws = repo.seed(makeGroupWorkspace('user-1'));
    repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner, 'Owner', 'o@test.com'));
    repo.seedMember(ws.id, makeMember('user-2', MemberRole.Member, 'Member', 'm@test.com'));

    const result = await service.changeRole('user-1', ws.id, 'user-2', MemberRole.Admin);
    expect(result.ok).toBe(true);
    expect(activityRepo.added[0]).toMatchObject({
      action: ActivityAction.RoleChanged,
      metadata: { from: 'member', to: 'admin' },
    });
  });

  it('removeMember orang lain: activity member_removed dicatat setelah hapus berhasil', async () => {
    const ws = repo.seed(makeGroupWorkspace('user-1'));
    repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner, 'Owner', 'o@test.com'));
    repo.seedMember(ws.id, makeMember('user-2', MemberRole.Member, 'Member', 'm@test.com'));

    const result = await service.removeMember('user-1', ws.id, 'user-2');
    expect(result.ok).toBe(true);
    expect(repo.members.get(ws.id)?.has('user-2')).toBe(false);
    expect(activityRepo.added[0]).toMatchObject({
      action: ActivityAction.MemberRemoved,
      entityId: 'user-2',
    });
  });

  it('keluar sendiri: urutan clearAssignee -> activity -> removeMember', async () => {
    const ws = repo.seed(makeGroupWorkspace('user-1'));
    repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner, 'Owner', 'o@test.com'));
    repo.seedMember(ws.id, makeMember('user-2', MemberRole.Member, 'Member', 'm@test.com'));

    const order: string[] = [];
    const originalClear = taskRepo.clearAssigneeInWorkspace.bind(taskRepo);
    const originalAdd = activityRepo.add.bind(activityRepo);
    const originalRemove = repo.removeMember.bind(repo);
    taskRepo.clearAssigneeInWorkspace = async (workspaceId: string, userId: string) => {
      order.push('clearAssigneeInWorkspace');
      await originalClear(workspaceId, userId);
    };
    activityRepo.add = async (data) => {
      order.push('activity');
      await originalAdd(data);
    };
    repo.removeMember = async (workspaceId: string, userId: string) => {
      order.push('removeMember');
      return originalRemove(workspaceId, userId);
    };

    const result = await service.removeMember('user-2', ws.id, 'user-2');
    expect(result.ok).toBe(true);
    expect(order).toEqual(['clearAssigneeInWorkspace', 'activity', 'removeMember']);
  });

  it('recorder gagal: addMember tetap sukses', async () => {
    const ws = repo.seed(makeGroupWorkspace('user-1'));
    repo.seedMember(ws.id, makeMember('user-1', MemberRole.Owner, 'Owner', 'o@test.com'));
    activityRepo.failAdd = true;
    notificationRepo.failAdd = true;

    const result = await service.addMember('user-1', ws.id, targetEmail, MemberRole.Member);
    expect(result.ok).toBe(true);
  });
});
