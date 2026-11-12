/**
 * Form settings (M1, klien): ubah nama tampilan dan pilih tema.
 * Alur tema: setTheme() (next-themes) lalu PATCH /api/profile; jika PATCH
 * gagal, tampilkan toast error. localStorage next-themes hanya cache —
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
import { Separator } from '@/components/ui/separator';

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

    // Terapkan di klien dulu (tampilan), lalu simpan ke database.
    setSelectedTheme(value);
    setTheme(value as 'light' | 'dark' | 'system');

    setSavingTheme(true);
    try {
      const success = await patchProfile({ themePreference: value });
      if (success) {
        toast.success('Preferensi tema berhasil disimpan.');
      } else {
        // Gagal simpan: kembalikan pilihan ke nilai semula (database tetap
        // sumber kebenaran; localStorage hanya cache).
        setSelectedTheme(initialTheme);
        setTheme(initialTheme as 'light' | 'dark' | 'system');
      }
    } catch {
      toast.error('Terjadi kesalahan jaringan. Silakan coba lagi.');
      setSelectedTheme(initialTheme);
      setTheme(initialTheme as 'light' | 'dark' | 'system');
    } finally {
      setSavingTheme(false);
    }
  }

  return (
    <div className="grid gap-8">
      <form onSubmit={handleSaveName} className="grid gap-3">
        <Label htmlFor="displayName">Nama tampilan</Label>
        <div className="flex gap-2">
          <Input
            id="displayName"
            type="text"
            required
            maxLength={60}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
          <Button type="submit" disabled={savingName}>
            {savingName ? 'Menyimpan…' : 'Simpan'}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">1-60 karakter.</p>
      </form>

      <Separator />

      <div className="grid gap-3">
        <Label htmlFor="theme">Tema</Label>
        <Select value={selectedTheme} onValueChange={handleThemeChange} disabled={savingTheme}>
          <SelectTrigger id="theme" className="w-44">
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
        <p className="text-xs text-muted-foreground">
          Light, Dark, atau mengikuti System. Tema tersimpan ke profil dan dipakai
          saat login berikutnya.
        </p>
      </div>
    </div>
  );
}
