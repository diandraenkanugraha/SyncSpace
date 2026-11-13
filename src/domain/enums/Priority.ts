/**
 * Enum Priority (PRD Bagian 8.1, Class 1-2).
 * Nilai = nilai kolom tasks.priority di schema.sql.
 */

export enum Priority {
  Low = 'low',
  Medium = 'medium',
  High = 'high',
  Urgent = 'urgent',
}

/** Daftar nilai valid, dipakai zod dan UI. */
export const PRIORITY_VALUES = [
  Priority.Low,
  Priority.Medium,
  Priority.High,
  Priority.Urgent,
] as const;

export type PriorityValue = (typeof PRIORITY_VALUES)[number];

/** Parse string menjadi Priority; null jika tidak valid. */
export function parsePriority(value: unknown): Priority | null {
  if (typeof value !== 'string') return null;
  const found = PRIORITY_VALUES.find((item) => item === value);
  return found ?? null;
}
