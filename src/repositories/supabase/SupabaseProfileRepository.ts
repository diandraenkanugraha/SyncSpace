/**
 * SupabaseProfileRepository (M1, disetujui pemilik proyek).
 * Satu-satunya tempat query tabel profiles. Memakai klien milik pengguna (RLS).
 * Profil dibuat trigger database (schema.sql handle_new_user); kode aplikasi
 * hanya membaca dan mengubah.
 */

import { SupabaseBaseRepository } from '@/repositories/supabase/SupabaseBaseRepository';
import type { ProfileRepository, ProfileData, ProfileUpdateData } from '@/repositories/interfaces/ProfileRepository';
import { RepositoryError } from '@/repositories/RepositoryError';
import { parseThemePreference, ThemePreference, type ThemePreferenceValue } from '@/domain/enums/ThemePreference';
import type { SupabaseClient } from '@supabase/supabase-js';

/** Bentuk baris tabel profiles yang dipakai. */
interface ProfileRow {
  id: string;
  email: string;
  display_name: string;
  theme_preference: string;
  avatar_url: string | null;
  created_at: string;
}

function rowToData(row: ProfileRow): ProfileData {
  const theme = parseThemePreference(row.theme_preference) ?? ThemePreference.System;
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    themePreference: theme,
    avatarUrl: row.avatar_url,
    createdAt: row.created_at,
  };
}

export class SupabaseProfileRepository
  extends SupabaseBaseRepository<ProfileData>
  implements ProfileRepository
{
  constructor(supabase: SupabaseClient) {
    super(supabase);
  }

  async findByUserId(userId: string): Promise<ProfileData | null> {
    const { data, error } = await this.supabase
      .from('profiles')
      .select('id, email, display_name, theme_preference, avatar_url, created_at')
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      console.error('[repo/profiles] gagal pada tahap: select, kode:', error.code);
      return null;
    }
    if (!data) return null;
    return rowToData(data as ProfileRow);
  }

  async listDisplayNames(userIds: string[]): Promise<Map<string, string>> {
    const unique = Array.from(new Set(userIds));
    if (unique.length === 0) return new Map();

    const { data, error } = await this.supabase
      .from('profiles')
      .select('id, display_name')
      .in('id', unique);

    if (error) {
      console.error('[repo/profiles] gagal listDisplayNames:', error.code);
      throw new RepositoryError('Gagal mengambil nama pengguna.', error.code);
    }

    const names = new Map<string, string>();
    for (const row of (data ?? []) as Array<{ id: string; display_name: string }>) {
      names.set(row.id, row.display_name);
    }
    return names;
  }

    async update(userId: string, data: ProfileUpdateData): Promise<ProfileData | null> {
    // Map data domain ke kolom database; undefined = tidak diubah.
    const patch: Partial<ProfileRow> = {};
    if (data.displayName !== undefined) patch.display_name = data.displayName;
    if (data.avatarUrl !== undefined) patch.avatar_url = data.avatarUrl;
    if (data.themePreference !== undefined)
      patch.theme_preference = data.themePreference as ThemePreferenceValue;

    const { data: rows, error } = await this.supabase
      .from('profiles')
      .update(patch)
      .eq('id', userId)
      .select('id, email, display_name, theme_preference, avatar_url, created_at')
      .maybeSingle();

    if (error) {
      console.error('[repo/profiles] gagal pada tahap: update, kode:', error.code);
      return null;
    }
    if (!rows) return null;
    return rowToData(rows as ProfileRow);
  }
}
