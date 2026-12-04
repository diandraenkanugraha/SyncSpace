/**
 * Tombol cepat ganti tema (ikon matahari/bulan) ala ui_buatanTeman.
 * Presentasional: di halaman publik langsung memakai setTheme(), sedangkan di area
 * terproteksi dapat menerima callback onSelectTheme agar ikut menyimpan ke /api/profile.
 */

'use client';

import { useSyncExternalStore } from 'react';
import { useTheme } from 'next-themes';
import { HugeiconsIcon } from '@hugeicons/react';
import { Moon02Icon, Sun02Icon } from '@hugeicons/core-free-icons';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const emptySubscribe = () => () => {};

interface ThemeToggleProps {
  className?: string;
  onSelectTheme?: (nextTheme: 'light' | 'dark') => void | Promise<void>;
  disabled?: boolean;
}

export function ThemeToggle({ className, onSelectTheme, disabled }: ThemeToggleProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const isDark = mounted && resolvedTheme === 'dark';
  const nextTheme: 'light' | 'dark' = isDark ? 'light' : 'dark';

  async function handleClick() {
    if (onSelectTheme) {
      await onSelectTheme(nextTheme);
      return;
    }
    setTheme(nextTheme);
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      onClick={handleClick}
      disabled={disabled || !mounted}
      aria-label={isDark ? 'Ganti ke tema terang' : 'Ganti ke tema gelap'}
      title={isDark ? 'Mode Terang' : 'Mode Gelap'}
      className={cn(
        'rounded-full border-border bg-card/90 text-foreground shadow-xs hover:border-primary/40 hover:bg-accent [&_svg]:transition-transform [&_svg]:duration-300 motion-reduce:[&_svg]:transition-none hover:[&_svg]:rotate-12',
        className,
      )}
    >
      <HugeiconsIcon icon={isDark ? Sun02Icon : Moon02Icon} strokeWidth={2} className="size-4" />
    </Button>
  );
}
