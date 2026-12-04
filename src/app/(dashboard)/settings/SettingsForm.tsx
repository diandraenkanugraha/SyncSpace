/**
 * Form settings (M1, klien): ubah nama tampilan dan pilih tema.
 * Alur tema: PATCH /api/profile dulu; hanya jika sukses setTheme() diterapkan
 * dan nilai disimpan sebagai savedTheme. Jika gagal, Select kembali ke
 * savedTheme tanpa mengubah tema. localStorage next-themes hanya cache —
 * sumber kebenaran tetap profiles.theme_preference di database.
 */

'use client';

import { useState } from 'react';
import { useTheme } from 'next-themes';
import { toast } from 'sonner';
import { updateProfileSchema } from '@/lib/validations/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

interface SettingsFormProps {
  initialDisplayName: string;
  initialTheme: string;
}

const THEME_OPTIONS = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
];

export function SettingsForm({ initialDisplayName, initialTheme }: SettingsFormProps) {
  const { setTheme } = useTheme();
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [selectedTheme, setSelectedTheme] = useState(initialTheme);
  const [savedTheme, setSavedTheme] = useState(initialTheme);
  const [savingName, setSavingName] = useState(false);
  const [savingTheme, setSavingTheme] = useState(false);

  async function patchProfile(body: {
    displayName?: string;
    themePreference?: string;
  }): Promise<boolean> {
    const response = await fetch('/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const json = (await response.json()) as {
      ok: boolean;
      data?: { themePreference: string; displayName: string };
      error?: { message: string };
    };

    if (!response.ok || !json.ok || !json.data) {
      toast.error(json.error?.message ?? 'Gagal menyimpan profil. Silakan coba lagi.');
      return false;
    }
    return true;
  }

  async function handleSaveName(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    // Validasi sisi klien dengan zod (hanya field yang diubah di sini).
    const parsed = updateProfileSchema.safeParse({ displayName });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? 'Data tidak valid.');
      return;
    }

    setSavingName(true);
    try {
      const success = await patchProfile({ displayName: parsed.data.displayName });
      if (success) toast.success('Nama tampilan berhasil disimpan.');
    } catch {
      toast.error('Terjadi kesalahan jaringan. Silakan coba lagi.');
    } finally {
      setSavingName(false);
    }
  }

  async function handleThemeChange(value: string) {
    if (value === selectedTheme) return;

    // Simpan dulu; tampilan baru diterapkan hanya setelah PATCH sukses.
    setSavingTheme(true);
    try {
      const success = await patchProfile({ themePreference: value });
      if (success) {
        setSelectedTheme(value);
        setSavedTheme(value);
        setTheme(value as 'light' | 'dark' | 'system');
        toast.success('Preferensi tema berhasil disimpan.');
      } else {
        // Gagal simpan: kembalikan ke tema yang benar-benar tersimpan.
        setSelectedTheme(savedTheme);
      }
    } catch {
      toast.error('Terjadi kesalahan jaringan. Silakan coba lagi.');
      setSelectedTheme(savedTheme);
    } finally {
      setSavingTheme(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-heading font-semibold">Profil</CardTitle>
          <CardDescription className="text-sm">
            Perbarui nama tampilan Anda di workspace.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveName} className="grid gap-3">
            <Label htmlFor="displayName">Nama tampilan</Label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                id="displayName"
                type="text"
                required
                maxLength={60}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="h-10 sm:flex-1"
              />
              <Button type="submit" disabled={savingName} className="h-10 shrink-0">
                {savingName ? 'Menyimpan…' : 'Simpan'}
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">1-60 karakter.</p>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-heading font-semibold">Tampilan</CardTitle>
          <CardDescription className="text-sm">
            Pilih tema antarmuka SyncSpace.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3">
            <Label htmlFor="theme">Tema</Label>
            <Select value={selectedTheme} onValueChange={handleThemeChange} disabled={savingTheme}>
              <SelectTrigger id="theme" className="h-10! w-full sm:w-48">
                <SelectValue placeholder="Pilih tema" />
              </SelectTrigger>
              <SelectContent>
                {THEME_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-sm text-muted-foreground">
              Light, Dark, atau mengikuti System. Tema tersimpan ke profil dan dipakai
              saat login berikutnya.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
