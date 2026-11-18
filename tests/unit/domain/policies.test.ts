/**
 * Unit test Policy: matriks LENGKAP PRD Bagian 4 (3 role × 14 method).
 * + PolicyFactory.
 */

import { describe, it, expect } from 'vitest';
import { OwnerPolicy } from '@/domain/policies/OwnerPolicy';
import { AdminPolicy } from '@/domain/policies/AdminPolicy';
import { MemberPolicy } from '@/domain/policies/MemberPolicy';
import { PolicyFactory } from '@/domain/factories/PolicyFactory';
import { MemberRole } from '@/domain/enums/MemberRole';
import { PermissionPolicy } from '@/domain/policies/PermissionPolicy';

function testPolicy(name: string, policy: PermissionPolicy, expected: Record<string, boolean>) {
  describe(name, () => {
    // Workspace
    it(`canUpdateWorkspace = ${expected.canUpdateWorkspace}`, () => expect(policy.canUpdateWorkspace()).toBe(expected.canUpdateWorkspace));
    it(`canDeleteWorkspace = ${expected.canDeleteWorkspace}`, () => expect(policy.canDeleteWorkspace()).toBe(expected.canDeleteWorkspace));

    // Anggota
    it(`canAddMember(owner) = ${expected.canAddMemberOwner}`, () => expect(policy.canAddMember(MemberRole.Owner)).toBe(expected.canAddMemberOwner));
    it(`canAddMember(admin) = ${expected.canAddMemberAdmin}`, () => expect(policy.canAddMember(MemberRole.Admin)).toBe(expected.canAddMemberAdmin));
    it(`canAddMember(member) = ${expected.canAddMemberMember}`, () => expect(policy.canAddMember(MemberRole.Member)).toBe(expected.canAddMemberMember));

    it(`canRemoveMember(owner) = ${expected.canRemoveMemberOwner}`, () => expect(policy.canRemoveMember(MemberRole.Owner)).toBe(expected.canRemoveMemberOwner));
    it(`canRemoveMember(admin) = ${expected.canRemoveMemberAdmin}`, () => expect(policy.canRemoveMember(MemberRole.Admin)).toBe(expected.canRemoveMemberAdmin));
    it(`canRemoveMember(member) = ${expected.canRemoveMemberMember}`, () => expect(policy.canRemoveMember(MemberRole.Member)).toBe(expected.canRemoveMemberMember));

    it(`canChangeRole = ${expected.canChangeRole}`, () => expect(policy.canChangeRole()).toBe(expected.canChangeRole));

    // Board
    it(`canManageBoard = ${expected.canManageBoard}`, () => expect(policy.canManageBoard()).toBe(expected.canManageBoard));

    // Label
    it(`canManageLabels = ${expected.canManageLabels}`, () => expect(policy.canManageLabels()).toBe(expected.canManageLabels));

    // Task
    it(`canWriteTask = ${expected.canWriteTask}`, () => expect(policy.canWriteTask()).toBe(expected.canWriteTask));
    it(`canDeleteTask(own) = ${expected.canDeleteTaskOwn}`, () => expect(policy.canDeleteTask(true)).toBe(expected.canDeleteTaskOwn));
    it(`canDeleteTask(not own) = ${expected.canDeleteTaskNotOwn}`, () => expect(policy.canDeleteTask(false)).toBe(expected.canDeleteTaskNotOwn));

    // Komentar
    it(`canComment = ${expected.canComment}`, () => expect(policy.canComment()).toBe(expected.canComment));
    it(`canEditComment(own) = ${expected.canEditCommentOwn}`, () => expect(policy.canEditComment(true)).toBe(expected.canEditCommentOwn));
    it(`canEditComment(not own) = ${expected.canEditCommentNotOwn}`, () => expect(policy.canEditComment(false)).toBe(expected.canEditCommentNotOwn));
    it(`canDeleteComment(own) = ${expected.canDeleteCommentOwn}`, () => expect(policy.canDeleteComment(true)).toBe(expected.canDeleteCommentOwn));
    it(`canDeleteComment(not own) = ${expected.canDeleteCommentNotOwn}`, () => expect(policy.canDeleteComment(false)).toBe(expected.canDeleteCommentNotOwn));

    // Dokumen
    it(`canWriteDocument = ${expected.canWriteDocument}`, () => expect(policy.canWriteDocument()).toBe(expected.canWriteDocument));
    it(`canDeleteDocument(own) = ${expected.canDeleteDocumentOwn}`, () => expect(policy.canDeleteDocument(true)).toBe(expected.canDeleteDocumentOwn));
    it(`canDeleteDocument(not own) = ${expected.canDeleteDocumentNotOwn}`, () => expect(policy.canDeleteDocument(false)).toBe(expected.canDeleteDocumentNotOwn));

    // Ekspor
    it(`canExportReport = ${expected.canExportReport}`, () => expect(policy.canExportReport()).toBe(expected.canExportReport));
  });
}

const ownerExpected = {
  canUpdateWorkspace: true,
  canDeleteWorkspace: true,
  canAddMemberOwner: false, // transfer Owner ditunda
  canAddMemberAdmin: true,
  canAddMemberMember: true,
  canRemoveMemberOwner: false,
  canRemoveMemberAdmin: true,
  canRemoveMemberMember: true,
  canChangeRole: true,
  canManageBoard: true,
  canManageLabels: true,
  canWriteTask: true,
  canDeleteTaskOwn: true,
  canDeleteTaskNotOwn: true,
  canComment: true,
  canEditCommentOwn: true,
  canEditCommentNotOwn: false,
  canDeleteCommentOwn: true,
  canDeleteCommentNotOwn: true,
  canWriteDocument: true,
  canDeleteDocumentOwn: true,
  canDeleteDocumentNotOwn: true,
  canExportReport: true,
};

const adminExpected = {
  canUpdateWorkspace: true,
  canDeleteWorkspace: false,
  canAddMemberOwner: false,
  canAddMemberAdmin: false,
  canAddMemberMember: true,
  canRemoveMemberOwner: false,
  canRemoveMemberAdmin: false,
  canRemoveMemberMember: true,
  canChangeRole: false,
  canManageBoard: true,
  canManageLabels: true,
  canWriteTask: true,
  canDeleteTaskOwn: true,
  canDeleteTaskNotOwn: true,
  canComment: true,
  canEditCommentOwn: true,
  canEditCommentNotOwn: false,
  canDeleteCommentOwn: true,
  canDeleteCommentNotOwn: true,
  canWriteDocument: true,
  canDeleteDocumentOwn: true,
  canDeleteDocumentNotOwn: true,
  canExportReport: true,
};

const memberExpected = {
  canUpdateWorkspace: false,
  canDeleteWorkspace: false,
  canAddMemberOwner: false,
  canAddMemberAdmin: false,
  canAddMemberMember: false,
  canRemoveMemberOwner: false,
  canRemoveMemberAdmin: false,
  canRemoveMemberMember: false,
  canChangeRole: false,
  canManageBoard: false,
  canManageLabels: true,
  canWriteTask: true,
  canDeleteTaskOwn: true,
  canDeleteTaskNotOwn: false,
  canComment: true,
  canEditCommentOwn: true,
  canEditCommentNotOwn: false,
  canDeleteCommentOwn: true,
  canDeleteCommentNotOwn: false,
  canWriteDocument: true,
  canDeleteDocumentOwn: true,
  canDeleteDocumentNotOwn: false,
  canExportReport: true,
};

testPolicy('OwnerPolicy', new OwnerPolicy(), ownerExpected);
testPolicy('AdminPolicy', new AdminPolicy(), adminExpected);
testPolicy('MemberPolicy', new MemberPolicy(), memberExpected);

describe('PolicyFactory', () => {
  it('forRole(Owner) -> OwnerPolicy', () => {
    const p = PolicyFactory.forRole(MemberRole.Owner);
    expect(p).toBeInstanceOf(OwnerPolicy);
  });

  it('forRole(Admin) -> AdminPolicy', () => {
    const p = PolicyFactory.forRole(MemberRole.Admin);
    expect(p).toBeInstanceOf(AdminPolicy);
  });

  it('forRole(Member) -> MemberPolicy', () => {
    const p = PolicyFactory.forRole(MemberRole.Member);
    expect(p).toBeInstanceOf(MemberPolicy);
  });

  it('semua role memiliki policy (exhaustive)', () => {
    const roles = [MemberRole.Owner, MemberRole.Admin, MemberRole.Member];
    for (const role of roles) {
      expect(() => PolicyFactory.forRole(role)).not.toThrow();
    }
  });
});