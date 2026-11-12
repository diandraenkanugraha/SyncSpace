/**
 * ThemeProvider (M1): next-themes dengan attribute="class", default system.
 * Dipasang di src/app/layout.tsx (root) bersama Toaster sonner.
 */

'use client';

import { ThemeProvider as NextThemesProvider } from 'next-themes';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      {children}
    </NextThemesProvider>
  );
}
