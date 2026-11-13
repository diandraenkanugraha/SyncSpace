/**
 * Enum MemberRole (PRD Bagian 8.1, Class 1-2).
 * Nilai = nilai kolom workspace_members.role di schema.sql.
 */

export enum MemberRole {
  Owner = 'owner',
  Admin = 'admin',
  Member = 'member',
}

/** Daftar nilai valid, dipakai zod dan UI. */
export const MEMBER_ROLE_VALUES = [
  MemberRole.Owner,
  MemberRole.Admin,
  MemberRole.Member,
] as const;

export type MemberRoleValue = (typeof MEMBER_ROLE_VALUES)[number];

/** Parse string menjadi MemberRole; null jika tidak valid. */
export function parseMemberRole(value: unknown): MemberRole | null {
  if (typeof value !== 'string') return null;
  const found = MEMBER_ROLE_VALUES.find((item) => item === value);
  return found ?? null;
}