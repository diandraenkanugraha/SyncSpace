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
import { HugeiconsIcon } from '@hugeicons/react';
import { Notification03Icon } from '@hugeicons/core-free-icons';
import { LogoutButton } from '@/components/layout/LogoutButton';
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
        <span className="absolute right-0 top-0 min-w-[18px] rounded-full bg-destructive dark:bg-red-700 px-1 text-center text-[10px] font-semibold leading-[18px] text-white">
          {unreadCount > 99 ? '99+' : unreadCount}
        </span>
      )}
    </Link>
  );
}

export function DashboardHeader() {
  const pathname = usePathname();
  const [unreadCount, setUnreadCount] = useState(0);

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
      <div className="mx-auto flex flex-col gap-1.5 px-4 py-2 sm:h-14 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6 sm:py-0 w-full max-w-6xl">
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-6">
          <div className="flex items-center justify-between gap-2 sm:justify-start">
            <Link
              href="/dashboard"
              className="flex items-center gap-2 font-bold text-lg text-primary tracking-tight min-h-[40px] sm:min-h-0 outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
            >
              SyncSpace
            </Link>
            <div className="sm:hidden flex items-center gap-1">
              <NotificationsLink unreadCount={unreadCount} />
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
                    'rounded-md px-2.5 py-1.5 text-xs sm:text-sm font-medium transition-colors flex items-center min-h-[40px] sm:min-h-0 outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    isActive
                      ? 'bg-muted text-foreground'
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
          <LogoutButton />
        </div>
      </div>
    </header>
  );
}
