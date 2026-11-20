/**
 * OwnerPolicy (PRD Bagian 4: Owner punya akses penuh kecuali transfer Owner).
 * Inheritance: mewarisi kontrak PermissionPolicy; hanya mengisi aturan Owner.
 */

import { PermissionPolicy } from '@/domain/policies/PermissionPolicy';
import { MemberRole } from '@/domain/enums/MemberRole';

export class OwnerPolicy extends PermissionPolicy {
  constructor() {
    super(MemberRole.Owner);
  }

  canUpdateWorkspace(): boolean { return true; }
  canDeleteWorkspace(): boolean { return true; }

  canAddMember(targetRole: MemberRole): boolean {
    // Owner boleh tambah Admin dan Member, TIDAK boleh tambah Owner (transfer Owner ditunda)
    return targetRole === MemberRole.Admin || targetRole === MemberRole.Member;
  }

  canRemoveMember(targetRole: MemberRole): boolean {
    // Owner boleh hapus Admin dan Member, TIDAK boleh hapus Owner (diri sendiri)
    return targetRole !== MemberRole.Owner;
  }

  canChangeRole(): boolean { return true; }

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
