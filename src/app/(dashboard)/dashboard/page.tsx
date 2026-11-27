/**
 * Halaman /dashboard (M1): sapaan nama tampilan + tombol Logout.
 * Server Component; sesi dibaca via supabase.auth.getClaims(), profil lewat
 * ProfileService. Halaman dinamis agar tidak di-cache (US-A3: setelah logout,
 * tombol Back tidak boleh menampilkan konten terproteksi).
 */

import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/supabase/session';
import { ProfileService } from '@/services/ProfileService';
import { SupabaseProfileRepository } from '@/repositories/supabase/SupabaseProfileRepository';
import { createClient } from '@/lib/supabase/server';
import { ThemeSync } from '@/components/providers/ThemeSync';
import { LogoutButton } from '@/components/layout/LogoutButton';
import { DashboardOverview } from '@/components/analytics/DashboardOverview';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

// Selalu render per request: konten terproteksi tidak boleh masuk cache.
export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  // Proxy sudah melindungi /dashboard, tapi cek lagi di sini (defense in depth).
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }

  const supabase = await createClient();
  const profileService = new ProfileService(new SupabaseProfileRepository(supabase));
  const profileResult = await profileService.getUser(session.userId);
  const user = profileResult.ok ? profileResult.data : null;

  return (
    <main className="min-h-screen px-4 py-10">
      {/* Tema tersimpan di database diterapkan saat login berikutnya (US-A4). */}
      {user ? <ThemeSync themePreference={user.themePreference} /> : null}
      <div className="mx-auto w-full max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Dashboard</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            <p className="text-sm text-muted-foreground">
              {user ? `Halo, ${user.displayName}!` : 'Halo!'} Selamat datang di SyncSpace.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/workspaces"
                className="inline-flex h-8 items-center justify-center rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Buka Workspace
              </Link>
              <LogoutButton />
            </div>
          </CardContent>
        </Card>
        <div className="mt-6">
          <DashboardOverview />
        </div>
      </div>
    </main>
  );
}
