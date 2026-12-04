/**
 * Landing page SyncSpace (M8 Tahap 2).
 * Server Component statis: tanpa state, fetch, atau API. Metadata tetap di layout.tsx.
 */

import Link from 'next/link';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Analytics01Icon,
  Clock01Icon,
  Comment01Icon,
  File01Icon,
  KanbanIcon,
  UserGroupIcon,
} from '@hugeicons/core-free-icons';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { KanbanMockup } from '@/components/landing/KanbanMockup';

const features = [
  {
    icon: UserGroupIcon,
    title: 'Workspace dan peran',
    description:
      'Kelola workspace tim dengan peran Owner, Admin, dan Member yang jelas sesuai tugasnya.',
  },
  {
    icon: KanbanIcon,
    title: 'Kanban drag-and-drop',
    description:
      'Susun task antar kolom dengan drag-and-drop, lengkap dengan prioritas, label, dan deadline.',
  },
  {
    icon: File01Icon,
    title: 'Dokumen teks biasa',
    description:
      'Tulis dokumen teks biasa, kelompokkan per kategori, dan temukan kembali lewat pencarian.',
  },
  {
    icon: Comment01Icon,
    title: 'Komentar dan activity log',
    description:
      'Diskusikan task lewat komentar dan ikuti riwayat aktivitas tim dalam satu alur.',
  },
  {
    icon: Clock01Icon,
    title: 'Deadline dan notifikasi',
    description:
      'Pantau deadline task dan terima notifikasi di dalam aplikasi tanpa berpindah tempat.',
  },
  {
    icon: Analytics01Icon,
    title: 'Analytics dan ekspor laporan',
    description:
      'Lihat ringkasan progres tim dan ekspor laporan dalam format CSV atau TXT.',
  },
];

const steps = [
  {
    title: 'Buat workspace',
    description:
      'Buat workspace baru, lalu undang tim dan tentukan perannya sebagai Owner, Admin, atau Member.',
  },
  {
    title: 'Atur task di board',
    description:
      'Susun board dan task dengan prioritas, label, serta deadline yang jelas untuk setiap anggota.',
  },
  {
    title: 'Pantau progres',
    description:
      'Ikuti progres lewat analytics dan ekspor laporan CSV atau TXT saat butuh rekap.',
  },
];

export default function Home() {
  return (
    <>
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-md focus:bg-background focus:px-4 focus:py-3 focus:text-sm focus:font-medium focus:text-foreground focus:ring-2 focus:ring-ring"
      >
        Lewati ke konten
      </a>

      <div className="flex min-h-screen flex-col bg-background text-foreground">
        <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur">
          <div className="mx-auto flex min-h-14 w-full max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
            <Link
              href="/"
              className="inline-flex min-h-10 items-center rounded-md font-heading text-lg font-semibold tracking-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              SyncSpace
            </Link>
            <nav aria-label="Navigasi utama" className="flex items-center gap-2">
              <Button asChild variant="ghost">
                <Link href="/login">Masuk</Link>
              </Button>
              <Button asChild>
                <Link href="/register">Daftar</Link>
              </Button>
            </nav>
          </div>
        </header>

        <main id="konten" className="flex-1">
          <section
            aria-labelledby="hero-judul"
            className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-24"
          >
            <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
              <div>
                <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground">
                  <span className="size-1.5 rounded-full bg-chart-2" />
                  Workspace, board, dan dokumen dalam satu tempat
                </p>
                <h1
                  id="hero-judul"
                  className="font-heading text-3xl font-semibold tracking-tight text-balance sm:text-4xl lg:text-5xl"
                >
                  One Space. Every Idea. Every Task.
                </h1>
                <p className="mt-4 max-w-xl text-base text-muted-foreground sm:text-lg">
                  Kelola workspace tim, papan Kanban, dokumen, dan deadline dalam
                  satu tempat yang tenang dan fokus.
                </p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Button asChild size="lg">
                    <Link href="/register">Daftar Gratis</Link>
                  </Button>
                  <Button asChild size="lg" variant="outline">
                    <Link href="/login">Masuk</Link>
                  </Button>
                </div>
              </div>
              <KanbanMockup />
            </div>
          </section>

          <section
            id="fitur"
            aria-labelledby="fitur-judul"
            className="border-y border-border bg-muted/30"
          >
            <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
              <h2
                id="fitur-judul"
                className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl"
              >
                Fitur untuk kerja tim sehari-hari
              </h2>
              <p className="mt-3 max-w-2xl text-base text-muted-foreground">
                Enam kemampuan inti SyncSpace, dari mengatur anggota sampai
                mengekspor laporan.
              </p>
              <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {features.map((feature) => (
                  <li key={feature.title}>
                    <Card className="h-full">
                      <CardHeader>
                        <span className="mb-1 inline-flex size-10 items-center justify-center rounded-md bg-primary/10 text-primary">
                          <HugeiconsIcon
                            icon={feature.icon}
                            strokeWidth={2}
                            className="size-5"
                          />
                        </span>
                        <h3 className="font-heading text-base font-semibold">
                          {feature.title}
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          {feature.description}
                        </p>
                      </CardHeader>
                    </Card>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section
            id="cara-kerja"
            aria-labelledby="cara-kerja-judul"
            className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-24"
          >
            <h2
              id="cara-kerja-judul"
              className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl"
            >
              Cara kerja
            </h2>
            <p className="mt-3 max-w-2xl text-base text-muted-foreground">
              Tiga langkah singkat dari workspace baru sampai laporan progres.
            </p>
            <ol className="mt-10 grid gap-8 sm:grid-cols-3">
              {steps.map((step, index) => (
                <li key={step.title}>
                  <span className="flex size-10 items-center justify-center rounded-full bg-primary/10 font-mono text-sm font-semibold text-primary tabular-nums">
                    {index + 1}
                  </span>
                  <h3 className="mt-4 font-heading text-base font-semibold">
                    {step.title}
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {step.description}
                  </p>
                </li>
              ))}
            </ol>
          </section>

          <section
            aria-labelledby="cta-judul"
            className="border-y border-border bg-primary/5"
          >
            <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-6 px-4 py-16 sm:flex-row sm:items-center sm:px-6 sm:py-20">
              <div>
                <h2
                  id="cta-judul"
                  className="font-heading text-2xl font-semibold tracking-tight"
                >
                  Siap memulai?
                </h2>
                <p className="mt-2 text-base text-muted-foreground">
                  Buat workspace pertama dan atur task tim dalam hitungan menit.
                </p>
              </div>
              <Button asChild size="lg">
                <Link href="/register">Daftar Gratis</Link>
              </Button>
            </div>
          </section>
        </main>

        <footer className="border-t border-border">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <p className="font-heading text-base font-semibold">SyncSpace</p>
              <p className="mt-1 text-sm text-muted-foreground">
                One Space. Every Idea. Every Task.
              </p>
            </div>
            <p className="text-sm text-muted-foreground">
              Proyek UAS Pemrograman Berorientasi Objek 2026
            </p>
          </div>
        </footer>
      </div>
    </>
  );
}
