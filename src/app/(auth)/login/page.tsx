/**
 * Halaman /login (M1): form email + password, validasi sisi klien dengan zod,
 * toast sukses/gagal, redirect ke /dashboard (atau ?next=) setelah login.
 * PRD US-A2: error generik, tidak membocorkan mana yang salah.
 * M8 UI: input rounded-full, tombol submit pill gradasi, AuthShell dengan pill tabs.
 */

'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTheme } from 'next-themes';
import { toast } from 'sonner';
import { loginSchema } from '@/lib/validations/auth';
import { safeNextPath } from '@/lib/utils/safeRedirect';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { AuthShell } from '@/components/auth/AuthShell';

export default function LoginPage() {
  // useSearchParams butuh Suspense boundary saat prerender statis.
  return (
    <Suspense fallback={<LoginFallback />}>
      <LoginForm />
    </Suspense>
  );
}

function LoginFallback() {
  return (
    <AuthShell activeTab="login">
      <Card className="w-full sm:min-h-[420px] flex flex-col" aria-hidden="true">
        <CardHeader className="gap-2">
          <Skeleton className="h-7 w-44" />
          <Skeleton className="h-10 w-60" />
        </CardHeader>
        <CardContent className="flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <Skeleton className="h-10 w-full rounded-full" />
            <Skeleton className="h-10 w-full rounded-full" />
          </div>
          <Skeleton className="h-11 w-full rounded-full" />
        </CardContent>
      </Card>
      <span className="sr-only">Memuat formulir login…</span>
    </AuthShell>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setTheme } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    // Validasi sisi klien (UX) dengan zod; pesan Indonesia.
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? 'Data tidak valid.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });
      const json = (await response.json()) as {
        ok: boolean;
        data?: { themePreference: string };
        error?: { message: string };
      };

      if (!response.ok || !json.ok) {
        toast.error(json.error?.message ?? 'Login gagal. Silakan coba lagi.');
        return;
      }

      toast.success('Login berhasil.');
      // Terapkan tema tersimpan sebelum pindah halaman (US-A4):
      // respons login menyertakan themePreference, klien memanggil setTheme().
      if (json.data?.themePreference === 'light' || json.data?.themePreference === 'dark' || json.data?.themePreference === 'system') {
        setTheme(json.data.themePreference);
      }
      const target = safeNextPath(searchParams.get('next'));
      router.push(target);
      router.refresh();
    } catch {
      toast.error('Terjadi kesalahan jaringan. Silakan coba lagi.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell activeTab="login">
      <Card className="w-full sm:min-h-[420px] flex flex-col">
        <CardHeader className="gap-1.5">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Masuk ke SyncSpace
          </h1>
          <CardDescription className="min-h-10 text-sm">
            Selamat datang kembali. Silakan login untuk melanjutkan.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col">
          <form onSubmit={handleSubmit} className="flex-1 flex flex-col justify-between gap-5">
            <div className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@example.com"
                  className="rounded-full"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="rounded-full"
                />
              </div>
            </div>
            <Button
              type="submit"
              size="lg"
              disabled={submitting}
              className="w-full rounded-full bg-[image:var(--brand-gradient)] hover:opacity-90 text-white shadow-[0_4px_14px_rgba(91,75,231,0.4)] transition-opacity duration-200 motion-reduce:transition-none"
            >
              {submitting ? 'Memproses…' : 'Masuk'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </AuthShell>
  );
}