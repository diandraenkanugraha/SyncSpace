/**
 * Enum WorkspaceType (PRD Bagian 8.1, Class 1-2).
 * Nilai = nilai kolom workspaces.type di schema.sql.
 */

export enum WorkspaceType {
  Personal = 'personal',
  Group = 'group',
}

/** Daftar nilai valid, dipakai zod dan UI. */
export const WORKSPACE_TYPE_VALUES = [
  WorkspaceType.Personal,
  WorkspaceType.Group,
] as const;

export type WorkspaceTypeValue = (typeof WORKSPACE_TYPE_VALUES)[number];

/** Parse string menjadi WorkspaceType; null jika tidak valid. */
export function parseWorkspaceType(value: unknown): WorkspaceType | null {
  if (typeof value !== 'string') return null;
  const found = WORKSPACE_TYPE_VALUES.find((item) => item === value);
  return found ?? null;
}