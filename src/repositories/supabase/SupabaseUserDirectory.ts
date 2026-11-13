/**
 * SupabaseUserDirectory (PRD Bagian 8.1).
 * Implementasi UserDirectory memakai SupabaseAdminClient.
 * Mengambil client secara lazy di dalam method findByEmail.
 * Melempar RepositoryError untuk error database tak terduga.
 */

import type { UserDirectory, UserDirectoryEntry } from '@/repositories/interfaces/UserDirectory';
import { SupabaseAdminClient } from '@/lib/supabase/admin';
import { RepositoryError } from '@/repositories/RepositoryError';

interface ProfileRow {
  id: string;
  display_name: string;
  email: string;
}

export class SupabaseUserDirectory implements UserDirectory {
  async findByEmail(email: string): Promise<UserDirectoryEntry | null> {
    const adminClient = SupabaseAdminClient.getInstance().client;
    const normalized = email.trim().toLowerCase();

    const { data, error } = await adminClient
      .from('profiles')
      .select('id, display_name, email')
      .eq('email', normalized)
      .maybeSingle();

    if (error) {
      console.error('[userdir] gagal kueri select profiles:', error.code);
      throw new RepositoryError('Gagal mencari pengguna berdasarkan email.', error.code);
    }
    if (!data) return null;

    const row = data as ProfileRow;
    return { id: row.id, displayName: row.display_name, email: row.email };
  }
}
