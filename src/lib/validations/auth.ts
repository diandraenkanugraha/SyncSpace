/**
 * Skema validasi zod v4 untuk auth dan profil (M1).
 * Aturan PRD Bagian 6: nama tampilan 1-60, password min 8, tema light/dark/system.
 * API zod v4 terverifikasi dari node_modules/zod/v4/classic: z.email() top-level,
 * z.url() top-level, pesan error lewat { error: '...' }, .trim() tersedia.
 */

import { z } from 'zod';
import { THEME_PREFERENCE_VALUES } from '@/domain/enums/ThemePreference';

const displayNameSchema = z
  .string({ error: 'Nama tampilan wajib diisi.' })
  .trim()
  .min(1, { error: 'Nama tampilan wajib diisi.' })
  .max(60, { error: 'Nama tampilan maksimal 60 karakter.' });

const emailSchema = z.email({ error: 'Format email tidak valid.' }).trim().toLowerCase();

const passwordSchema = z
  .string({ error: 'Password wajib diisi.' })
  .min(8, { error: 'Password minimal 8 karakter.' });

/** POST /api/auth/register {displayName, email, password} */
export const registerSchema = z.object({
  displayName: displayNameSchema,
  email: emailSchema,
  password: passwordSchema,
});

/** POST /api/auth/login {email, password} */
export const loginSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

/** PATCH /api/profile {displayName?, avatarUrl?, themePreference?} */
export const updateProfileSchema = z
  .object({
    displayName: displayNameSchema.optional(),
    // URL http/https valid, maks 2048 karakter, atau null (hapus avatar).
    avatarUrl: z
      .union([
        z
          .url({ error: 'URL avatar tidak valid.' })
          .refine((value) => {
            try {
              const protocol = new URL(value).protocol;
              return protocol === 'http:' || protocol === 'https:';
            } catch {
              return false;
            }
          }, { error: 'URL avatar harus berprotokol http atau https.' })
          .refine((value) => value.length <= 2048, {
            error: 'URL avatar maksimal 2048 karakter.',
          }),
        z.null(),
      ])
      .optional(),
    themePreference: z
      .enum(THEME_PREFERENCE_VALUES, { error: 'Preferensi tema tidak valid.' })
      .optional(),
  })
  .refine(
    (data) =>
      data.displayName !== undefined ||
      data.avatarUrl !== undefined ||
      data.themePreference !== undefined,
    { error: 'Tidak ada perubahan yang dikirim.' },
  );

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
