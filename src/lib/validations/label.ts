/**
 * Skema validasi zod v4 untuk Label (M3).
 * Aturan PRD Bagian 6: nama 1-30 unik per workspace; warna #RRGGBB.
 */

import { z } from 'zod';

const labelNameSchema = z
  .string({ error: 'Nama label wajib diisi.' })
  .trim()
  .min(1, { error: 'Nama label wajib diisi.' })
  .max(30, { error: 'Nama label maksimal 30 karakter.' });

const colorSchema = z
  .string({ error: 'Warna tidak valid.' })
  .regex(/^#[0-9A-Fa-f]{6}$/, { error: 'Warna harus format #RRGGBB.' })
  .nullable()
  .optional();

/** POST /api/workspaces/:id/labels {name, color?} */
export const createLabelSchema = z.object({
  name: labelNameSchema,
  color: colorSchema,
});

/** PATCH /api/labels/:id {name?, color?} — minimal 1 field */
export const updateLabelSchema = z
  .object({
    name: labelNameSchema.optional(),
    color: colorSchema,
  })
  .refine(
    (data) => data.name !== undefined || data.color !== undefined,
    { error: 'Tidak ada perubahan yang dikirim.' },
  );

export type CreateLabelInput = z.infer<typeof createLabelSchema>;
export type UpdateLabelInput = z.infer<typeof updateLabelSchema>;
