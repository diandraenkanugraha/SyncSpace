/**
 * Header navigasi terproteksi (Dashboard, Workspace, Pengaturan, Logout).
 * Komponen klien agar dapat membaca usePathname untuk status tautan aktif.
 * M5: ikon notifikasi dengan badge jumlah belum dibaca (US-E3).
 * Responsif mendukung layar >= 360 px; target sentuh >= 40 px.
 */

'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTheme } from 'next-themes';
import { toast } from 'sonner';
import { HugeiconsIcon } from '@hugeicons/react';
import { Notification03Icon } from '@hugeicons/core-free-icons';
import { LogoutButton } from '@/components/layout/LogoutButton';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { NOTIFICATIONS_CHANGED_EVENT } from '@/lib/utils/notificationEvents';
import { cn } from '@/lib/utils';

function NotificationsLink({ unreadCount }: { unreadCount: number }) {
  return (
    <Link
      href="/notifications"
      aria-label={unreadCount > 0 ? `Notifikasi, ${unreadCount} belum dibaca` : 'Notifikasi'}
      title="Notifikasi"
      className="relative flex size-10 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <HugeiconsIcon icon={Notification03Icon} className="size-5" />
      {unreadCount > 0 && (
        <span className="absolute right-0 top-0 h-5 min-w-5 rounded-full bg-destructive px-1 text-center text-xs font-semibold leading-5 text-white dark:bg-red-700">
          {unreadCount > 99 ? '99+' : unreadCount}
        </span>
      )}
    </Link>
  );
}

export function DashboardHeader() {
  const pathname = usePathname();
  const { setTheme } = useTheme();
  const [unreadCount, setUnreadCount] = useState(0);
  const [savingTheme, setSavingTheme] = useState(false);

  async function handleSelectTheme(nextTheme: 'light' | 'dark') {
    setSavingTheme(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ themePreference: nextTheme }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: { message?: string } };
      if (!res.ok || !json.ok) {
        toast.error(json.error?.message ?? 'Gagal menyimpan tema. Silakan coba lagi.');
        return;
      }
      setTheme(nextTheme);
    } catch {
      toast.error('Terjadi kesalahan jaringan saat menyimpan tema.');
    } finally {
      setSavingTheme(false);
    }
  }

  useEffect(() => {
    let ignore = false;
    // Badge gagal dimuat = diamkan; angka terakhir tetap tampil.
    async function loadUnread() {
      try {
        const res = await fetch('/api/notifications?unread=true');
        const json = await res.json();
        if (ignore) return;
        if (!res.ok || !json.ok) return;
        setUnreadCount(typeof json.data?.unreadCount === 'number' ? json.data.unreadCount : 0);
      } catch {
        // Diam saja: badge bukan aksi utama pengguna.
      }
    }
    function handleNotificationsChanged() {
      void loadUnread();
    }

    void loadUnread();
    window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, handleNotificationsChanged);
    return () => {
      ignore = true;
      window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, handleNotificationsChanged);
    };
  }, [pathname]);

  const navLinks = [
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/workspaces', label: 'Workspace' },
    { href: '/settings', label: 'Pengaturan' },
  ];

  return (
    <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-40">
      <div className="mx-auto flex min-h-14 w-full max-w-6xl flex-col gap-1.5 px-4 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6 sm:py-0">
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-6">
          <div className="flex items-center justify-between gap-2 sm:justify-start">
            <Link
              href="/"
              aria-label="SyncSpace, kembali ke halaman utama"
              className="flex min-h-10 items-center gap-2 rounded-md font-heading text-lg font-bold tracking-tight text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="relative inline-flex size-8 items-center justify-center rounded-md bg-[image:var(--brand-gradient)] text-white font-heading text-sm font-bold shrink-0">
                S
              </span>
              SyncSpace
            </Link>
            <div className="sm:hidden flex items-center gap-1">
              <NotificationsLink unreadCount={unreadCount} />
              <ThemeToggle onSelectTheme={handleSelectTheme} disabled={savingTheme} />
              <LogoutButton />
            </div>
          </div>
          <nav className="flex items-center gap-1 sm:gap-2">
            {navLinks.map((item) => {
              const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex min-h-10 items-center justify-center rounded-full px-4 py-1.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    isActive
                      ? 'bg-[image:var(--brand-gradient)] text-white shadow-sm'
                      : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground',
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="hidden sm:flex items-center gap-2">
          <NotificationsLink unreadCount={unreadCount} />
          <ThemeToggle onSelectTheme={handleSelectTheme} disabled={savingTheme} />
          <LogoutButton />
        </div>
      </div>
    </header>
  );
}
