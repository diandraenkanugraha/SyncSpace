/**
 * MemberPolicy (PRD Bagian 4: Member punya akses dasar).
 * Inheritance: mewarisi kontrak PermissionPolicy; hanya mengisi aturan Member.
 */

import { PermissionPolicy } from '@/domain/policies/PermissionPolicy';
import { MemberRole } from '@/domain/enums/MemberRole';

export class MemberPolicy extends PermissionPolicy {
  constructor() {
    super(MemberRole.Member);
  }

  canUpdateWorkspace(): boolean { return false; }
  canDeleteWorkspace(): boolean { return false; }

  canAddMember(): boolean { return false; }
  canRemoveMember(): boolean { return false; }
  canChangeRole(): boolean { return false; }

  canManageBoard(): boolean { return false; }

  canManageLabels(): boolean { return true; }

  canWriteTask(): boolean { return true; }
  canDeleteTask(isOwnContent: boolean): boolean { return isOwnContent; }

  canComment(): boolean { return true; }
  canDeleteComment(isOwnContent: boolean): boolean { return isOwnContent; }
  canEditComment(isAuthor: boolean): boolean { return isAuthor; }

  canWriteDocument(): boolean { return true; }
  canDeleteDocument(isOwnContent: boolean): boolean { return isOwnContent; }

  canExportReport(): boolean { return true; }
}
