/**
 * Layout area terproteksi (dashboard, settings, workspaces).
 * Menampilkan DashboardHeader dan membungkus halaman.
 */

import { DashboardHeader } from '@/components/layout/DashboardHeader';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <DashboardHeader />
      <div className="flex-1">{children}</div>
    </div>
  );
}
