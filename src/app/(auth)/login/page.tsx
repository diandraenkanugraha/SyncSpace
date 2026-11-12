/**
 * Halaman /login (M1): form email + password, validasi sisi klien dengan zod,
 * toast sukses/gagal, redirect ke /dashboard (atau ?next=) setelah login.
 * PRD US-A2: error generik, tidak membocorkan mana yang salah.
 */

'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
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
  CardTitle,
} from '@/components/ui/card';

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
    <main className="min-h-screen flex flex-col items-center justify-center px-4">
      <p className="text-sm text-muted-foreground">Memuat…</p>
    </main>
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
    <main className="min-h-screen flex flex-col items-center justify-center px-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-xl">Masuk ke SyncSpace</CardTitle>
          <CardDescription>Selamat datang kembali. Silakan login.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="grid gap-4">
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
              />
            </div>
            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? 'Memproses…' : 'Login'}
            </Button>
          </form>
          <p className="mt-4 text-sm text-muted-foreground text-center">
            Belum punya akun?{' '}
            <Link href="/register" className="text-primary underline-offset-4 hover:underline">
              Daftar
            </Link>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
