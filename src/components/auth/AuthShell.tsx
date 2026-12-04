/**
 * Kerangka tata letak halaman autentikasi (M8 Tahap 3).
 * Presentasional murni: merek, wadah, dan tautan kembali ke beranda.
 */

import type { ReactNode } from 'react';
import Link from 'next/link';

interface AuthShellProps {
  children: ReactNode;
}

export function AuthShell({ children }: AuthShellProps) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10 sm:py-16">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center gap-1 text-center">
          <Link
            href="/"
            className="inline-flex min-h-10 items-center rounded-sm px-1 font-heading text-xl font-semibold tracking-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            SyncSpace
          </Link>
          <p className="text-sm text-muted-foreground">
            One Space. Every Idea. Every Task.
          </p>
        </div>
        {children}
        <p className="mt-6 text-center text-sm text-muted-foreground">
          <Link
            href="/"
            className="-mx-2 inline-flex min-h-10 items-center rounded-sm px-2 underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            Kembali ke beranda
          </Link>
        </p>
      </div>
    </main>
  );
}
