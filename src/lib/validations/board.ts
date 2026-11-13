/**
 * Skema validasi zod v4 untuk Board dan Kolom (M3).
 * Aturan PRD Bagian 6: board nama 1-60, deskripsi maks 500; kolom nama 1-40.
 */

import { z } from 'zod';

const boardNameSchema = z
  .string({ error: 'Nama board wajib diisi.' })
  .trim()
  .min(1, { error: 'Nama board wajib diisi.' })
  .max(60, { error: 'Nama board maksimal 60 karakter.' });

const boardDescriptionSchema = z
  .string({ error: 'Deskripsi tidak valid.' })
  .max(500, { error: 'Deskripsi board maksimal 500 karakter.' })
  .nullable()
  .optional();

/** POST /api/workspaces/:id/boards {name, description?} */
export const createBoardSchema = z.object({
  name: boardNameSchema,
  description: boardDescriptionSchema,
});

/** PATCH /api/boards/:id {name?, description?} — minimal 1 field */
export const updateBoardSchema = z
  .object({
    name: boardNameSchema.optional(),
    description: boardDescriptionSchema,
  })
  .refine(
    (data) => data.name !== undefined || data.description !== undefined,
    { error: 'Tidak ada perubahan yang dikirim.' },
  );

const columnNameSchema = z
  .string({ error: 'Nama kolom wajib diisi.' })
  .trim()
  .min(1, { error: 'Nama kolom wajib diisi.' })
  .max(40, { error: 'Nama kolom maksimal 40 karakter.' });

/** POST /api/boards/:id/columns {name, isDone?} */
export const createColumnSchema = z.object({
  name: columnNameSchema,
  isDone: z.boolean({ error: 'isDone harus berupa boolean.' }).optional(),
});

/** PATCH /api/columns/:id {name?, isDone?} — minimal 1 field */
export const updateColumnSchema = z
  .object({
    name: columnNameSchema.optional(),
    isDone: z.boolean({ error: 'isDone harus berupa boolean.' }).optional(),
  })
  .refine(
    (data) => data.name !== undefined || data.isDone !== undefined,
    { error: 'Tidak ada perubahan yang dikirim.' },
  );

export type CreateBoardInput = z.infer<typeof createBoardSchema>;
export type UpdateBoardInput = z.infer<typeof updateBoardSchema>;
export type CreateColumnInput = z.infer<typeof createColumnSchema>;
export type UpdateColumnInput = z.infer<typeof updateColumnSchema>;
