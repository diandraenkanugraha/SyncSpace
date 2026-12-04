/**
 * Kerangka tata letak halaman autentikasi (M8 Tahap 3).
 * Presentasional murni: merek, wadah, dan tautan kembali ke beranda.
 * Latar: auth gradient + 2 orb blur. Desktop 2 kolom: kiri kartu promo (3 slide + orbital ikon), kanan logo arch + pill tabs + wadah form.
 */

'use client';

import type { ReactNode } from 'react';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import {
  Analytics01Icon,
  KanbanIcon,
  File01Icon,
  Notification01Icon,
  UserGroupIcon,
  Home01Icon,
} from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';

interface AuthShellProps {
  children: ReactNode;
  activeTab: 'login' | 'register';
}

const slides = [
  [
    'Terhubung dengan mudah',
    'Satu ruang kerja untuk dokumen, task, dan timmu. Tanpa ribet, langsung jalan.',
  ],
  [
    'Kolaborasi tanpa batas',
    'Bagi tugas lewat Kanban, beri komentar, dan pantau deadline dari HP atau laptop.',
  ],
  [
    'Pantau progres tim',
    'Lihat deadline, statistik, dan aktivitas dalam satu dashboard.',
  ],
] as const;

const bubbles = [
  { icon: Analytics01Icon, pos: { left: '44%', top: '4%' }, delay: '0s' },
  { icon: KanbanIcon, pos: { right: '6%', top: '30%' }, delay: '-1s' },
  { icon: File01Icon, pos: { left: '9%', top: '50%' }, delay: '-2s' },
  { icon: Notification01Icon, pos: { left: '41%', top: '40%' }, delay: '-3s' },
  { icon: UserGroupIcon, pos: { right: '18%', top: '76%' }, delay: '-1.5s' },
] as const;

const archSvg = (
  <svg
    viewBox="0 0 90 70"
    width="84"
    fill="none"
    stroke="currentColor"
    strokeWidth={13}
    strokeLinecap="round"
    className="arch"
    aria-hidden="true"
  >
    <path d="M9 64V38a36 36 0 0 1 72 0v26" />
    <path d="M29 64V40a16 16 0 0 1 32 0v24" />
  </svg>
);

export function AuthShell({ children, activeTab }: AuthShellProps) {
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <main
      className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-14 sm:py-16"
      style={{ background: 'var(--auth-gradient)' }}
    >
      {/* 2 orb blur dekoratif */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div
          className="absolute rounded-full opacity-55 blur-[80px] motion-safe:animate-orb-float"
          style={{
            width: '420px',
            height: '420px',
            background: '#6fb4ff',
            top: '8%',
            right: '14%',
          }}
        />
        <div
          className="absolute rounded-full opacity-55 blur-[80px] motion-safe:animate-orb-float"
          style={{
            width: '380px',
            height: '380px',
            background: '#c7b9ff',
            bottom: '-8%',
            left: '18%',
            animationDelay: '-6s',
          }}
        />
      </div>

      {/* ThemeToggle kiri atas */}
      <div className="absolute top-4 left-4 z-30">
        <ThemeToggle />
      </div>

      {/* Link Beranda (ikon home) kanan atas */}
      <Link
        href="/"
        className="absolute top-4 right-4 z-30 inline-flex size-10 items-center justify-center rounded-full bg-[image:var(--brand-gradient)] text-white shadow-xs transition-transform duration-150 hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none"
        aria-label="Kembali ke beranda"
        title="Beranda"
      >
        <HugeiconsIcon icon={Home01Icon} strokeWidth={2} className="size-5" />
      </Link>

      <div className="relative z-20 w-full max-w-5xl">
        <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
          {/* Kolom Kiri: Kartu Promo Ungu dengan 3 Slide + Orbital Ikon */}
          <div className="hidden lg:block">
            <div
              className="relative overflow-hidden rounded-[26px] px-8 py-10 text-center text-white"
              style={{
                background: 'linear-gradient(160deg, #6a54ff, #7c6bff 55%, #917fff)',
                boxShadow: '0 30px 70px #4b3bd755',
                height: 'min(600px, 76vh)',
              }}
            >
              {/* Slides auto-carousel */}
              <div className="relative h-[150px]">
                {slides.map(([title, desc], i) => (
                  <div
                    key={title}
                    className={`absolute inset-0 transition-all duration-500 motion-reduce:transition-none ${
                      i === activeSlide ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0'
                    }`}
                  >
                    <h2 className="font-heading text-3xl font-bold mb-3">{title}</h2>
                    <p className="mx-auto max-w-[340px] text-sm/relaxed text-white/90">{desc}</p>
                  </div>
                ))}
              </div>

              {/* Orbital arcs + bubbles */}
              <div className="absolute inset-x-0 bottom-0 h-[60%]" aria-hidden="true">
                <span className="absolute left-1/2 top-0 aspect-square w-[135%] -translate-x-1/2 rounded-full bg-white/10" />
                <span className="absolute left-1/2 top-[22%] aspect-square w-[95%] -translate-x-1/2 rounded-full bg-white/12" />
                <span className="absolute left-1/2 top-[48%] aspect-square w-[58%] -translate-x-1/2 rounded-full bg-white/15" />
                {bubbles.map(({ icon: Icon, pos, delay }) => (
                  <span
                    key={delay + pos.top}
                    className="absolute flex size-11 items-center justify-center rounded-full border border-white/60 bg-white/20 backdrop-blur-xs motion-safe:animate-bob"
                    style={{ ...pos, animationDelay: delay }}
                  >
                    <HugeiconsIcon icon={Icon} strokeWidth={2} className="size-5 text-white" />
                  </span>
                ))}
                {/* Dots dekoratif */}
                <span className="absolute left-[6%] top-[28%] size-3.5 rounded-full bg-white/50" />
                <span className="absolute left-[64%] top-[12%] size-3.5 rounded-full bg-white/50" />
                <span className="absolute right-[10%] top-[62%] size-3.5 rounded-full bg-white/50" />
                <span className="absolute left-[14%] top-[90%] size-3.5 rounded-full bg-white/50" />
              </div>
            </div>

            {/* Indikator slide (dashes) */}
            <div className="mt-4 flex justify-center gap-2.5">
              {slides.map(([title], i) => (
                <button
                  key={title}
                  type="button"
                  onClick={() => setActiveSlide(i)}
                  aria-label={`Tampilkan slide ${i + 1}: ${title}`}
                  className={`h-2.5 cursor-pointer rounded-full transition-all duration-300 motion-reduce:transition-none ${
                    i === activeSlide ? 'w-14 bg-[#5e4ce8]' : 'w-11 bg-white/90 hover:bg-white'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Kolom Kanan: Logo Arch + Pill Tabs + Wadah Form */}
          <div className="mx-auto flex w-full max-w-[420px] flex-col items-center">
            <div className="mb-2 text-primary" aria-hidden="true">
              {archSvg}
            </div>
            <h2 className="font-heading text-xl font-bold text-foreground mb-4 text-center">
              Selamat datang di SyncSpace
            </h2>

            {/* Pill Tabs */}
            <nav
              className="mb-6 inline-flex w-full max-w-[260px] rounded-full bg-white/65 p-1 backdrop-blur-xs dark:bg-white/12"
              aria-label="Pilih mode autentikasi"
            >
              <Link
                href="/login"
                aria-current={activeTab === 'login' ? 'page' : undefined}
                className={`flex-1 rounded-full px-5 py-2 text-center text-sm font-medium transition-all duration-200 motion-reduce:transition-none ${
                  activeTab === 'login'
                    ? 'bg-[image:var(--brand-gradient)] text-white font-semibold shadow-sm'
                    : 'text-foreground hover:bg-white/50 dark:hover:bg-white/10'
                }`}
              >
                Masuk
              </Link>
              <Link
                href="/register"
                aria-current={activeTab === 'register' ? 'page' : undefined}
                className={`flex-1 rounded-full px-5 py-2 text-center text-sm font-medium transition-all duration-200 motion-reduce:transition-none ${
                  activeTab === 'register'
                    ? 'bg-[image:var(--brand-gradient)] text-white font-semibold shadow-sm'
                    : 'text-foreground hover:bg-white/50 dark:hover:bg-white/10'
                }`}
              >
                Daftar
              </Link>
            </nav>

            {/* Wadah Form - children di-render di sini */}
            <div className="w-full">{children}</div>
          </div>
        </div>
      </div>
    </main>
  );
}