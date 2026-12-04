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
import { Button } from '@/components/ui/button';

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
    <main className="min-h-screen bg-background px-4 py-8 sm:px-6 sm:py-10">
      {/* Tema tersimpan di database diterapkan saat login berikutnya (US-A4). */}
      {user ? <ThemeSync themePreference={user.themePreference} /> : null}
      <div className="mx-auto w-full max-w-5xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
              {user ? `Halo, ${user.displayName}!` : 'Halo!'}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              Selamat datang di SyncSpace. Berikut ringkasan task dan deadline
              terdekat Anda di semua workspace.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild size="lg">
              <Link href="/workspaces">Buka Workspace</Link>
            </Button>
            <LogoutButton />
          </div>
        </div>
        <DashboardOverview />
      </div>
    </main>
  );
}
