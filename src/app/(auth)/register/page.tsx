/**
 * Halaman /register (M1): form nama, email, password, validasi sisi klien
 * dengan zod, toast sukses/gagal. Setelah sukses sesi langsung aktif
 * (Confirm email dimatikan) dan pengguna diarahkan ke /dashboard. PRD US-A1.
 * M8 UI: input rounded-full, tombol submit pill gradasi, AuthShell dengan pill tabs.
 */

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import { toast } from 'sonner';
import { registerSchema } from '@/lib/validations/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from '@/components/ui/card';
import { AuthShell } from '@/components/auth/AuthShell';

export default function RegisterPage() {
  const router = useRouter();
  const { setTheme } = useTheme();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    // Validasi sisi klien (UX) dengan zod; pesan Indonesia.
    const parsed = registerSchema.safeParse({ displayName, email, password });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? 'Data tidak valid.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/auth/register', {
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
        toast.error(json.error?.message ?? 'Registrasi gagal. Silakan coba lagi.');
        return;
      }

      toast.success('Registrasi berhasil. Selamat datang di SyncSpace!');
      // Registrasi sukses = sesi aktif; profil baru default tema system.
      setTheme('system');
      router.push('/dashboard');
      router.refresh();
    } catch {
      toast.error('Terjadi kesalahan jaringan. Silakan coba lagi.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell activeTab="register">
      <Card className="w-full sm:min-h-[420px] flex flex-col">
        <CardHeader className="gap-1.5">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Daftar SyncSpace
          </h1>
          <CardDescription className="min-h-10 text-sm">
            Buat akun baru. Profil dan Workspace Pribadi dibuat otomatis.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col">
          <form onSubmit={handleSubmit} className="flex-1 flex flex-col justify-between gap-5">
            <div className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="displayName">Nama tampilan</Label>
                <Input
                  id="displayName"
                  type="text"
                  autoComplete="name"
                  required
                  maxLength={60}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Nama Anda"
                  className="rounded-full"
                />
              </div>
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
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 8 karakter"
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
              {submitting ? 'Memproses…' : 'Daftar'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </AuthShell>
  );
}