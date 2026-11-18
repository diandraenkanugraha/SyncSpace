/**
 * Enum NotificationType (PRD Bagian 8.1, Class 1-2).
 * Nilai = nilai kolom notifications.type di schema.sql.
 */

export enum NotificationType {
  TaskAssigned = 'task_assigned',
  TaskCommented = 'task_commented',
  TaskMoved = 'task_moved',
  MemberAdded = 'member_added',
}

/** Daftar nilai valid, dipakai zod dan UI. */
export const NOTIFICATION_TYPE_VALUES = [
  NotificationType.TaskAssigned,
  NotificationType.TaskCommented,
  NotificationType.TaskMoved,
  NotificationType.MemberAdded,
] as const;

export type NotificationTypeValue = (typeof NOTIFICATION_TYPE_VALUES)[number];

/** Parse string menjadi NotificationType; null jika tidak valid. */
export function parseNotificationType(value: unknown): NotificationType | null {
  if (typeof value !== 'string') return null;
  const found = NOTIFICATION_TYPE_VALUES.find((item) => item === value);
  return found ?? null;
}
