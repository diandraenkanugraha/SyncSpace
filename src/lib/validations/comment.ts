/**
 * Skema validasi zod v4 untuk Comment (M5, US-E1).
 * Aturan PRD Bagian 6: komentar 1-1000 karakter.
 */

import { z } from 'zod';

const contentSchema = z
  .string({ error: 'Isi komentar wajib diisi.' })
  .trim()
  .min(1, { error: 'Isi komentar wajib diisi.' })
  .max(1000, { error: 'Komentar maksimal 1000 karakter.' });

/** POST /api/tasks/[id]/comments {content} */
export const createCommentSchema = z.object({
  content: contentSchema,
});

/** PATCH /api/comments/[id] {content} */
export const updateCommentSchema = createCommentSchema;

export type CreateCommentInput = z.infer<typeof createCommentSchema>;
export type UpdateCommentInput = z.infer<typeof updateCommentSchema>;
