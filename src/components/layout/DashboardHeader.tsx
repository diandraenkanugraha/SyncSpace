/**
 * Header navigasi terproteksi (Dashboard, Workspace, Pengaturan, Logout).
 * Komponen klien agar dapat membaca usePathname untuk status tautan aktif.
 * Responsif mendukung layar >= 360 px.
 */

'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogoutButton } from '@/components/layout/LogoutButton';
import { cn } from '@/lib/utils';

export function DashboardHeader() {
  const pathname = usePathname();

  const navLinks = [
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/workspaces', label: 'Workspace' },
    { href: '/settings', label: 'Pengaturan' },
  ];

  return (
    <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-40">
      <div className="mx-auto flex flex-col gap-1.5 px-4 py-2 sm:h-14 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6 sm:py-0 w-full max-w-6xl">
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-6">
          <div className="flex items-center justify-between sm:justify-start">
            <Link
              href="/dashboard"
              className="flex items-center gap-2 font-bold text-lg text-primary tracking-tight min-h-[40px] sm:min-h-0 outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
            >
              SyncSpace
            </Link>
            <div className="sm:hidden flex items-center">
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
          <LogoutButton />
        </div>
      </div>
    </header>
  );
}
