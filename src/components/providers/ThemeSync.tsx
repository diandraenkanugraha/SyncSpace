/**
 * ThemeSync (M1): menyinkronkan tema tersimpan di profiles.theme_preference
 * ke next-themes. Sumber kebenaran adalah database (profil), bukan localStorage;
 * localStorage hanya cache next-themes. Dipanggil dari Server Component
 * (dashboard, settings) dengan nilai tema profil.
 * setTheme() hanya dipanggil jika berbeda dari tema aktif agar tidak kedip.
 */

'use client';

import { useEffect } from 'react';
import { useTheme } from 'next-themes';

export function ThemeSync({ themePreference }: { themePreference: string }) {
  const { theme, setTheme, resolvedTheme } = useTheme();

  useEffect(() => {
    // resolvedTheme 'system'/'light'/'dark' muncul setelah mount (SSR aman).
    if (!resolvedTheme) return;
    if (theme === themePreference) return;
    setTheme(themePreference);
  }, [themePreference, theme, setTheme, resolvedTheme]);

  return null;
}
