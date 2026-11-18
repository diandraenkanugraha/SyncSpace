/**
 * Enum ActivityAction (PRD Bagian 8.1, Class 1-2).
 * Nilai = nilai kolom activity_logs.action di schema.sql.
 */

export enum ActivityAction {
  Created = 'created',
  Updated = 'updated',
  Moved = 'moved',
  Deleted = 'deleted',
  Commented = 'commented',
  MemberAdded = 'member_added',
  MemberRemoved = 'member_removed',
  RoleChanged = 'role_changed',
}

/** Daftar nilai valid, dipakai zod dan UI. */
export const ACTIVITY_ACTION_VALUES = [
  ActivityAction.Created,
  ActivityAction.Updated,
  ActivityAction.Moved,
  ActivityAction.Deleted,
  ActivityAction.Commented,
  ActivityAction.MemberAdded,
  ActivityAction.MemberRemoved,
  ActivityAction.RoleChanged,
] as const;

export type ActivityActionValue = (typeof ACTIVITY_ACTION_VALUES)[number];

/** Parse string menjadi ActivityAction; null jika tidak valid. */
export function parseActivityAction(value: unknown): ActivityAction | null {
  if (typeof value !== 'string') return null;
  const found = ACTIVITY_ACTION_VALUES.find((item) => item === value);
  return found ?? null;
}
