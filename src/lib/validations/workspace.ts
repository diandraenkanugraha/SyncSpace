/**
 * Skema validasi zod v4 untuk Workspace (M2).
 * Aturan PRD Bagian 6: nama 1-60, deskripsi maks 500.
 * Role anggota: admin|member (owner tidak boleh di body).
 */

import { z } from 'zod';
import { MemberRole } from '@/domain/enums/MemberRole';

const nameSchema = z
  .string({ error: 'Nama workspace wajib diisi.' })
  .trim()
  .min(1, { error: 'Nama workspace wajib diisi.' })
  .max(60, { error: 'Nama workspace maksimal 60 karakter.' });

const descriptionSchema = z
  .string({ error: 'Deskripsi tidak valid.' })
  .max(500, { error: 'Deskripsi workspace maksimal 500 karakter.' })
  .nullable()
  .optional();

/** POST /api/workspaces {name, description?} */
export const createWorkspaceSchema = z.object({
  name: nameSchema,
  description: descriptionSchema,
});

/** PATCH /api/workspaces/:id {name?, description?} — minimal 1 field */
export const updateWorkspaceSchema = z
  .object({
    name: nameSchema.optional(),
    description: descriptionSchema,
  })
  .refine(
    (data) => data.name !== undefined || data.description !== undefined,
    { error: 'Tidak ada perubahan yang dikirim.' },
  );

/** POST /api/workspaces/:id/members {email, role} */
export const addMemberSchema = z.object({
  email: z.email({ error: 'Format email tidak valid.' }).trim().toLowerCase(),
  role: z.enum([MemberRole.Admin, MemberRole.Member], {
    error: 'Peran harus admin atau member.',
  }),
});

/** PATCH /api/workspaces/:id/members/:userId {role} */
export const changeMemberRoleSchema = z.object({
  role: z.enum([MemberRole.Admin, MemberRole.Member], {
    error: 'Peran harus admin atau member.',
  }),
});

/** UUID validation untuk path params menggunakan z.uuid() di zod v4 */
export const uuidParamSchema = z.uuid({ error: 'ID tidak valid.' });

export type CreateWorkspaceInput = z.infer<typeof createWorkspaceSchema>;
export type UpdateWorkspaceInput = z.infer<typeof updateWorkspaceSchema>;
export type AddMemberInput = z.infer<typeof addMemberSchema>;
export type ChangeMemberRoleInput = z.infer<typeof changeMemberRoleSchema>;
