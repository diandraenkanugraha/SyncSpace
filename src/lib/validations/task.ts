/**
 * Skema validasi zod v4 untuk Task (M3).
 * Aturan PRD Bagian 6: judul 1-120, deskripsi maks 2000,
 * prioritas low|medium|high|urgent, deadline ISO datetime (boleh null).
 */

import { z } from 'zod';
import { PRIORITY_VALUES } from '@/domain/enums/Priority';

const titleSchema = z
  .string({ error: 'Judul task wajib diisi.' })
  .trim()
  .min(1, { error: 'Judul task wajib diisi.' })
  .max(120, { error: 'Judul task maksimal 120 karakter.' });

const descriptionSchema = z
  .string({ error: 'Deskripsi tidak valid.' })
  .max(2000, { error: 'Deskripsi task maksimal 2000 karakter.' })
  .nullable()
  .optional();

/** Deadline: ISO datetime dengan offset (mis. +07:00 atau Z); boleh null. */
const dueDateSchema = z.iso
  .datetime({ offset: true, error: 'Deadline harus ISO datetime dengan offset zona waktu.' })
  .nullable()
  .optional();

const assigneeIdSchema = z
  .uuid({ error: 'ID assignee tidak valid.' })
  .nullable()
  .optional();

const columnIdSchema = z.uuid({ error: 'ID kolom tidak valid.' });

/** POST /api/tasks {columnId, title, description?, priority?, dueDate?, assigneeId?} */
export const createTaskSchema = z.object({
  columnId: columnIdSchema,
  title: titleSchema,
  description: descriptionSchema,
  priority: z.enum(PRIORITY_VALUES, { error: 'Prioritas harus salah satu dari: low, medium, high, urgent.' }).optional(),
  dueDate: dueDateSchema,
  assigneeId: assigneeIdSchema,
});

/** PATCH /api/tasks/:id — semua field opsional, minimal 1 yang dikirim. */
export const updateTaskSchema = z
  .object({
    title: titleSchema.optional(),
    description: descriptionSchema,
    priority: z.enum(PRIORITY_VALUES, { error: 'Prioritas harus salah satu dari: low, medium, high, urgent.' }).optional(),
    dueDate: dueDateSchema,
    assigneeId: assigneeIdSchema,
    columnId: columnIdSchema.optional(),
  })
  .refine(
    (data) =>
      data.title !== undefined ||
      data.description !== undefined ||
      data.priority !== undefined ||
      data.dueDate !== undefined ||
      data.assigneeId !== undefined ||
      data.columnId !== undefined,
    { error: 'Tidak ada perubahan yang dikirim.' },
  );

/** PUT /api/tasks/:id/labels {labelIds[]} */
export const setTaskLabelsSchema = z.object({
  labelIds: z.array(z.uuid({ error: 'ID label tidak valid.' }), {
    error: 'labelIds harus berupa array.',
  }),
});

/** POST /api/tasks/:id/move {columnId, index} */
export const moveTaskSchema = z.object({
  columnId: z.uuid({ error: 'ID kolom tidak valid.' }),
  index: z.int({ error: 'Index harus bilangan bulat.' }).min(0, { error: 'Index tidak boleh negatif.' }).max(10000, { error: 'Index terlalu besar.' }),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type SetTaskLabelsInput = z.infer<typeof setTaskLabelsSchema>;
export type MoveTaskInput = z.infer<typeof moveTaskSchema>;
