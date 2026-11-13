/**
 * Unit test entitas WorkspaceMember.
 */

import { describe, it, expect } from 'vitest';
import { memberFromRecord } from '@/domain/entities/WorkspaceMember';
import { MemberRole } from '@/domain/enums/MemberRole';

describe('WorkspaceMember entity', () => {
  const validRecord = {
    user_id: 'user-1',
    display_name: 'Budi',
    email: 'budi@example.com',
    role: 'member',
    joined_at: '2026-11-12T00:00:00.000Z',
  };

  it('memberFromRecord: data valid -> entitas', () => {
    const m = memberFromRecord(validRecord);
    expect(m).not.toBeNull();
    expect(m!.userId).toBe('user-1');
    expect(m!.displayName).toBe('Budi');
    expect(m!.role).toBe(MemberRole.Member);
  });

  it('memberFromRecord: email tidak valid -> null', () => {
    const rec = { ...validRecord, email: 'bukan-email' };
    expect(memberFromRecord(rec)).toBeNull();
  });

  it('changeRole: admin -> berubah', () => {
    const m = memberFromRecord(validRecord)!;
    m.changeRole(MemberRole.Admin);
    expect(m.role).toBe(MemberRole.Admin);
  });

  it('changeRole: member -> berubah', () => {
    const m = memberFromRecord({ ...validRecord, role: 'admin' })!;
    m.changeRole(MemberRole.Member);
    expect(m.role).toBe(MemberRole.Member);
  });

  it('changeRole: owner -> throw', () => {
    const m = memberFromRecord(validRecord)!;
    expect(() => m.changeRole(MemberRole.Owner)).toThrow('Peran Owner tidak dapat diberikan lewat perubahan peran.');
  });

  it('isOwner: owner -> true', () => {
    const m = memberFromRecord({ ...validRecord, role: 'owner' })!;
    expect(m.isOwner()).toBe(true);
  });

  it('isOwner: admin -> false', () => {
    const m = memberFromRecord({ ...validRecord, role: 'admin' })!;
    expect(m.isOwner()).toBe(false);
  });

  it('isOwner: member -> false', () => {
    const m = memberFromRecord(validRecord)!;
    expect(m.isOwner()).toBe(false);
  });
});