/**
 * Halaman 404 global (M8): Server Component statis.
 */

import Link from 'next/link';
import { HugeiconsIcon } from '@hugeicons/react';
import { Search01Icon } from '@hugeicons/core-free-icons';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-10">
      <Card className="w-full max-w-md p-8 text-center space-y-4">
        <HugeiconsIcon
          icon={Search01Icon}
          className="mx-auto size-10 text-muted-foreground"
        />
        <div className="space-y-2">
          <h1 className="text-2xl font-heading font-semibold tracking-tight text-foreground">
            Halaman Tidak Ditemukan
          </h1>
          <p className="text-sm text-muted-foreground">
            Halaman yang Anda cari tidak tersedia atau telah dipindahkan.
          </p>
        </div>
        <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:justify-center">
          <Button asChild className="h-10">
            <Link href="/dashboard">Kembali ke Dashboard</Link>
          </Button>
          <Button asChild variant="outline" className="h-10">
            <Link href="/">Ke Beranda</Link>
          </Button>
        </div>
      </Card>
    </main>
  );
}
