/**
 * Skema validasi zod v4 untuk Task Filter (M6, US-G1).
 * Digunakan untuk memvalidasi query parameter pencarian dan filter task.
 * Parameter kosong ("") atau tidak dikenal diabaikan.
 */

import { z } from 'zod';
import { uuidParamSchema } from '@/lib/validations/workspace';
import { PRIORITY_VALUES } from '@/domain/enums/Priority';

const emptyToUndefined = (val: unknown) => {
  if (val === null || val === undefined) return undefined;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    return trimmed === '' ? undefined : trimmed;
  }
  return val;
};

export const DUE_FILTER_VALUES = ['overdue', 'soon', 'none'] as const;
export type DueFilterValue = (typeof DUE_FILTER_VALUES)[number];

export const taskFilterQuerySchema = z.object({
  q: z.preprocess(
    emptyToUndefined,
    z.string({ error: 'Pencarian tidak valid.' }).max(100, {
      error: 'Pencarian maksimal 100 karakter.',
    }).optional(),
  ),
  column: z.preprocess(emptyToUndefined, uuidParamSchema.optional()),
  label: z.preprocess(emptyToUndefined, uuidParamSchema.optional()),
  priority: z.preprocess(
    emptyToUndefined,
    z.enum(PRIORITY_VALUES, {
      error: 'Prioritas harus salah satu dari: low, medium, high, urgent.',
    }).optional(),
  ),
  due: z.preprocess(
    emptyToUndefined,
    z.enum(DUE_FILTER_VALUES, {
      error: 'Status deadline harus salah satu dari: overdue, soon, none.',
    }).optional(),
  ),
  assignee: z.preprocess(
    emptyToUndefined,
    z.union([uuidParamSchema, z.literal('unassigned')], {
      error: 'ID assignee tidak valid.',
    }).optional(),
  ),
});

export type TaskFilterQueryInput = z.infer<typeof taskFilterQuerySchema>;
