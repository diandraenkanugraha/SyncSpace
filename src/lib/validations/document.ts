/**
 * Skema validasi zod v4 untuk Document (M6, US-C1/C2).
 * Aturan PRD Bagian 6: judul 1-120, isi maks 50.000, kategori maks 40.
 */

import { z } from 'zod';

const titleSchema = z
  .string({ error: 'Judul dokumen wajib diisi.' })
  .trim()
  .min(1, { error: 'Judul dokumen wajib diisi.' })
  .max(120, { error: 'Judul dokumen maksimal 120 karakter.' });

const contentSchema = z
  .string({ error: 'Isi dokumen tidak valid.' })
  .max(50000, { error: 'Isi dokumen maksimal 50000 karakter.' });

const categorySchema = z
  .string({ error: 'Kategori tidak valid.' })
  .trim()
  .max(40, { error: 'Kategori dokumen maksimal 40 karakter.' })
  .nullable();

/** POST /api/workspaces/[id]/documents {title, content?, category?} */
export const createDocumentSchema = z.object({
  title: titleSchema,
  content: contentSchema.optional(),
  category: categorySchema.optional(),
});

/** PATCH /api/documents/[id] {title?, content?, category?} — minimal 1 field */
export const updateDocumentSchema = z
  .object({
    title: titleSchema.optional(),
    content: contentSchema.optional(),
    category: categorySchema.optional(),
  })
  .refine(
    (data) =>
      data.title !== undefined || data.content !== undefined || data.category !== undefined,
    { error: 'Tidak ada perubahan yang dikirim.' },
  );

/** GET /api/workspaces/[id]/documents?q=&category= */
export const listDocumentsQuerySchema = z.object({
  q: z.string({ error: 'Pencarian tidak valid.' }).trim().max(100, {
    error: 'Pencarian maksimal 100 karakter.',
  }).optional(),
  category: z.string({ error: 'Kategori tidak valid.' }).trim().max(40, {
    error: 'Kategori dokumen maksimal 40 karakter.',
  }).optional(),
});

export type CreateDocumentInput = z.infer<typeof createDocumentSchema>;
export type UpdateDocumentInput = z.infer<typeof updateDocumentSchema>;
export type ListDocumentsQueryInput = z.infer<typeof listDocumentsQuerySchema>;
