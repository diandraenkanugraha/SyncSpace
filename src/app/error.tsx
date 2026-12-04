/**
 * Boundary error global (M8): Client Component ramah pengguna tanpa detail error mentah.
 */

'use client';

import Link from 'next/link';
import { HugeiconsIcon } from '@hugeicons/react';
import { AlertCircleIcon } from '@hugeicons/core-free-icons';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-10">
      <Card className="w-full max-w-md p-8 text-center space-y-4">
        <HugeiconsIcon
          icon={AlertCircleIcon}
          className="mx-auto size-10 text-destructive"
        />
        <div className="space-y-2">
          <h1 className="text-2xl font-heading font-semibold tracking-tight text-foreground">
            Terjadi Kesalahan
          </h1>
          <p className="text-sm text-muted-foreground">
            Terjadi kesalahan. Silakan coba lagi.
          </p>
        </div>
        <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:justify-center">
          <Button type="button" onClick={reset} className="h-10">
            Coba lagi
          </Button>
          <Button asChild variant="outline" className="h-10">
            <Link href="/dashboard">Kembali ke Dashboard</Link>
          </Button>
        </div>
      </Card>
    </main>
  );
}
