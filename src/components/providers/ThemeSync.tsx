/**
 * ThemeSync (M1): menyinkronkan tema tersimpan di profiles.theme_preference
 * ke next-themes. Sumber kebenaran adalah database (profil), bukan localStorage;
 * localStorage hanya cache next-themes. Dipanggil dari Server Component
 * (dashboard, settings) dengan nilai tema profil.
 * setTheme() hanya dipanggil jika berbeda dari tema aktif agar tidak kedip.
 */

'use client';

import { useEffect, useRef } from 'react';
import { useTheme } from 'next-themes';

export function ThemeSync({ themePreference }: { themePreference: string }) {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const syncedPreference = useRef<string | null>(null);

  useEffect(() => {
    // resolvedTheme 'system'/'light'/'dark' muncul setelah mount (SSR aman).
    if (!resolvedTheme) return;
    // Sinkronkan hanya saat nilai profil berubah; setTheme() lokal setelah
    // Simpan tidak boleh dibalikkan oleh prop server yang masih lama.
    if (syncedPreference.current === themePreference) return;
    syncedPreference.current = themePreference;
    if (theme !== themePreference) setTheme(themePreference);
  }, [themePreference, theme, setTheme, resolvedTheme]);

  return null;
}
