/**
 * Tombol Logout (M1): POST /api/auth/logout, lalu router.push('/login') +
 * router.refresh() agar konten terproteksi tidak tersisa di router cache
 * (US-A3). Ikon Hugeicons sesuai preset components.json.
 */

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { HugeiconsIcon } from '@hugeicons/react';
import { Logout04Icon } from '@hugeicons/core-free-icons';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface LogoutButtonProps {
  className?: string;
}

export function LogoutButton({ className }: LogoutButtonProps) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  async function handleLogout() {
    setSubmitting(true);
    try {
      const response = await fetch('/api/auth/logout', { method: 'POST' });
      const json = (await response.json()) as { ok: boolean; error?: { message: string } };

      if (!response.ok || !json.ok) {
        toast.error(json.error?.message ?? 'Logout gagal. Silakan coba lagi.');
        return;
      }

      router.push('/login');
      router.refresh();
    } catch {
      toast.error('Terjadi kesalahan jaringan. Silakan coba lagi.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      onClick={handleLogout}
      disabled={submitting}
      data-icon="inline-start"
      aria-label="Logout"
      className={cn('min-h-[40px] sm:min-h-0 sm:h-7', className)}
    >
      <HugeiconsIcon icon={Logout04Icon} data-icon="inline-start" />
      {submitting ? 'Keluar…' : 'Logout'}
    </Button>
  );
}
