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
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { cn } from '@/lib/utils';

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
      {/* Banner Gradien Profil */}
      <Card className="relative overflow-hidden bg-gradient-to-br from-primary/10 via-primary/5 to-transparent border-primary/20">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/20 via-transparent to-primary/10 opacity-50" />
        <CardContent className="relative py-6 px-4 sm:px-6 flex items-center gap-4">
          <div className="size-16 sm:size-20 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
            <span className="text-2xl sm:text-3xl font-heading font-bold text-primary">
              {displayName.charAt(0).toUpperCase()}
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">Nama tampilan</p>
            <h2 className="text-xl sm:text-2xl font-heading font-semibold text-foreground truncate">
              {displayName}
            </h2>
          </div>
        </CardContent>
      </Card>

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
                className="h-10 sm:flex-1 rounded-full pl-4"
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
            <Label>Tema</Label>
            <div
              className="grid grid-cols-1 gap-3 sm:grid-cols-3"
              role="radiogroup"
              aria-label="Pilih tema"
            >
              {THEME_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={selectedTheme === option.value}
                  onClick={() => handleThemeChange(option.value)}
                  disabled={savingTheme}
                  className={cn(
                    'relative flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 p-4 transition-all duration-150 motion-reduce:transition-none min-h-[140px]',
                    selectedTheme === option.value
                      ? 'border-primary bg-primary/5 shadow-sm'
                      : 'border-border bg-card hover:border-primary/30 hover:bg-accent/30',
                  )}
                >
                  {/* Preview warna mini */}
                  <div className="flex items-center justify-center gap-1.5 w-full">
                    {option.value === 'light' && (
                      <>
                        <div className="flex-1 h-16 rounded-lg border border-[#dfe1f2] bg-[#f1f2fa]" />
                        <div className="flex-1 h-16 rounded-lg border border-[#dfe1f2] bg-[#ffffff]" />
                        <div className="flex-1 h-16 rounded-lg border border-[#5e4ce8]/30 bg-[#5e4ce8]" />
                      </>
                    )}
                    {option.value === 'dark' && (
                      <>
                        <div className="flex-1 h-16 rounded-lg border border-[#2b284d] bg-[#0a0912]" />
                        <div className="flex-1 h-16 rounded-lg border border-[#2b284d] bg-[#14122a]" />
                        <div className="flex-1 h-16 rounded-lg border border-[#8f82ff]/40 bg-[#8f82ff]" />
                      </>
                    )}
                    {option.value === 'system' && (
                      <>
                        <div className="flex-1 h-16 rounded-lg border border-border bg-gradient-to-b from-[#f1f2fa] to-[#0a0912]" />
                        <div className="flex-1 h-16 rounded-lg border border-border bg-gradient-to-b from-[#ffffff] to-[#14122a]" />
                        <div className="flex-1 h-16 rounded-lg border border-primary/30 bg-[image:var(--brand-gradient)]" />
                      </>
                    )}
                  </div>
                  <span className="text-sm font-medium text-foreground">
                    {option.label}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {option.value === 'light' && 'Terang'}
                    {option.value === 'dark' && 'Gelap'}
                    {option.value === 'system' && 'Ikuti sistem'}
                  </span>
                  {selectedTheme === option.value && (
                    <span className="absolute top-2 right-2 size-5 rounded-full bg-primary flex items-center justify-center">
                      <svg className="size-3 text-primary-foreground" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </span>
                  )}
                </button>
              ))}
            </div>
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
