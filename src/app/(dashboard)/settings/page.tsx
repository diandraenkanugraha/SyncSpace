/**
 * Halaman /settings (M1): ubah nama tampilan + pilih tema Light/Dark/System.
 * Server Component membaca profil (getClaims + ProfileService), lalu meneruskan
 * data ke komponen klien SettingsForm. Halaman dinamis agar tidak di-cache.
 */

import { redirect } from 'next/navigation';
import { getSession } from '@/lib/supabase/session';
import { ProfileService } from '@/services/ProfileService';
import { SupabaseProfileRepository } from '@/repositories/supabase/SupabaseProfileRepository';
import { createClient } from '@/lib/supabase/server';
import { ThemeSync } from '@/components/providers/ThemeSync';
import { SettingsForm } from '@/app/(dashboard)/settings/SettingsForm';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

// Selalu render per request: konten terproteksi tidak boleh masuk cache.
export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  // Proxy sudah melindungi /settings, tapi cek lagi di sini (defense in depth).
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }

  const supabase = await createClient();
  const profileService = new ProfileService(new SupabaseProfileRepository(supabase));
  const profileResult = await profileService.getProfile(session.userId);

  if (!profileResult.ok) {
    return (
      <main className="min-h-screen px-4 py-10">
        <div className="mx-auto w-full max-w-2xl">
          <Card>
            <CardHeader>
              <CardTitle className="text-2xl">Pengaturan</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                {profileResult.error.message}
              </p>
            </CardContent>
          </Card>
        </div>
      </main>
    );
  }

  const profile = profileResult.data;

  return (
    <main className="min-h-screen px-4 py-10">
      {/* Tema tersimpan di database diterapkan saat login berikutnya (US-A4). */}
      <ThemeSync themePreference={profile.themePreference} />
      <div className="mx-auto w-full max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Pengaturan</CardTitle>
          </CardHeader>
          <CardContent>
            <SettingsForm
              initialDisplayName={profile.displayName}
              initialTheme={profile.themePreference}
            />
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
