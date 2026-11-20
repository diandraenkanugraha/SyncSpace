/**
 * AdminPolicy (PRD Bagian 4: Admin punya akses terbatas).
 * Inheritance: mewarisi kontrak PermissionPolicy; hanya mengisi aturan Admin.
 */

import { PermissionPolicy } from '@/domain/policies/PermissionPolicy';
import { MemberRole } from '@/domain/enums/MemberRole';

export class AdminPolicy extends PermissionPolicy {
  constructor() {
    super(MemberRole.Admin);
  }

  canUpdateWorkspace(): boolean { return true; }
  canDeleteWorkspace(): boolean { return false; }

  canAddMember(targetRole: MemberRole): boolean {
    // Admin HANYA boleh tambah Member
    return targetRole === MemberRole.Member;
  }

  canRemoveMember(targetRole: MemberRole): boolean {
    // Admin HANYA boleh hapus Member
    return targetRole === MemberRole.Member;
  }

  canChangeRole(): boolean { return false; }

  canManageBoard(): boolean { return true; }

  canManageLabels(): boolean { return true; }

  canWriteTask(): boolean { return true; }
  canDeleteTask(): boolean { return true; }

  canComment(): boolean { return true; }
  canDeleteComment(): boolean { return true; }
  canEditComment(isAuthor: boolean): boolean { return isAuthor; }

  canWriteDocument(): boolean { return true; }
  canDeleteDocument(): boolean { return true; }

  canExportReport(): boolean { return true; }
}
